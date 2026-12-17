import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { dataDir, readDb, updateDb } from "./db";
import { hashPassword, verifyPassword } from "./password";
import { pgIsAuthorizedAdmin, pgSetAdminEmail, postgresEnabled } from "./pg";
import { signInWithPassword, updateAuthUser } from "./supabase";
import { supabaseAuthConfigured, verifySupabasePassword } from "./supabase-auth";

const COOKIE = "solvra_session";
const MAX_AGE = 60 * 60 * 24 * 7;
const ALLOW_CACHE_MS = 60_000;

export type Admin = { email: string; uid?: string };

export function signingSecret() {
  const configured = process.env.SESSION_SECRET?.trim();
  if (configured) {
    if (configured.length < 32) {
      throw new Error("SESSION_SECRET demasiado curto (mínimo 32 caracteres).");
    }
    return configured;
  }

  if (process.env.VERCEL) {
    // Em serverless o ficheiro seria criado por instância e invalidaria sessões a cada pedido.
    throw new Error("Defina SESSION_SECRET nas variáveis de ambiente antes de publicar.");
  }

  const file = path.join(dataDir(), ".session-secret");
  if (!fs.existsSync(file)) {
    fs.mkdirSync(dataDir(), { recursive: true });
    fs.writeFileSync(file, crypto.randomBytes(48).toString("hex"), { mode: 0o600 });
  }
  return fs.readFileSync(file, "utf8").trim();
}

function sign(payload: string) {
  return crypto.createHmac("sha256", signingSecret()).update(payload).digest("base64url");
}

type Session = { sub: string; uid?: string; iat: number; exp: number };

export function createToken(email: string, uid?: string) {
  const issued = Date.now();
  const payload = Buffer.from(
    JSON.stringify({ sub: email, uid, iat: issued, exp: issued + MAX_AGE * 1000 }),
  ).toString("base64url");
  return `${payload}.${sign(payload)}`;
}

export function readToken(token: string | undefined): Session | null {
  if (!token) return null;
  const [payload, signature] = token.split(".");
  if (!payload || !signature) return null;
  const expected = sign(payload);
  const a = Buffer.from(signature);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString()) as Session;
    if (!data.exp || data.exp < Date.now()) return null;
    return data;
  } catch {
    return null;
  }
}

const allowCache = new Map<string, { allowed: boolean; expires: number }>();

async function isAuthorizedAdmin(uid: string) {
  const pinned = process.env.ADMIN_UID?.trim();
  if (pinned) return pinned.toLowerCase() === uid.toLowerCase();
  if (!postgresEnabled()) return false;

  const cached = allowCache.get(uid);
  if (cached && cached.expires > Date.now()) return cached.allowed;

  let allowed = false;
  try {
    allowed = await pgIsAuthorizedAdmin(uid);
  } catch (error) {
    console.error("Falha ao verificar o administrador na base de dados:", error);
  }
  allowCache.set(uid, { allowed, expires: Date.now() + ALLOW_CACHE_MS });
  return allowed;
}

export async function currentAdmin(): Promise<Admin | null> {
  const store = await cookies();
  const session = readToken(store.get(COOKIE)?.value);
  if (!session) return null;

  if (supabaseAuthConfigured()) {
    if (!session.uid) return null;
    if (!(await isAuthorizedAdmin(session.uid))) return null;
    return { email: session.sub, uid: session.uid };
  }

  const db = await readDb();
  if (db.admin.email !== session.sub) return null;
  // Alterar credenciais marca `updatedAt`; tokens emitidos antes deixam de valer.
  if (db.admin.updatedAt && session.iat < new Date(db.admin.updatedAt).getTime()) return null;
  return { email: session.sub };
}

export async function requireAdmin() {
  const admin = await currentAdmin();
  if (!admin) redirect("/admin/login");
  return admin;
}

export const sessionCookie = {
  name: COOKIE,
  maxAge: MAX_AGE,
};

export function authMode() {
  if (supabaseAuthConfigured()) return "supabase" as const;
  return postgresEnabled() ? ("postgres" as const) : ("json" as const);
}

export async function ensureAdminPassword() {
  if (supabaseAuthConfigured()) return;
  const db = await readDb();
  if (db.admin.passwordHash) return;

  const configured = process.env.ADMIN_PASSWORD?.trim();
  const initial = configured || crypto.randomBytes(12).toString("base64url");
  if (!configured) {
    const file = path.join(dataDir(), ".admin-initial-password");
    fs.mkdirSync(dataDir(), { recursive: true });
    fs.writeFileSync(file, `${initial}\n`, { mode: 0o600 });
    console.warn(
      `Sem ADMIN_PASSWORD definido. Palavra-passe inicial gerada e guardada em ${file}.`,
    );
  }

  await updateDb((draft) => {
    draft.admin.passwordHash = hashPassword(initial);
    draft.admin.updatedAt = new Date().toISOString();
  });
}

type AuthResult = { ok: true; admin: Admin } | { ok: false; error: string };

export async function authenticate(email: string, password: string): Promise<AuthResult> {
  const normalized = email.trim().toLowerCase();

  if (supabaseAuthConfigured()) {
    const result = await verifySupabasePassword(normalized, password);
    if (!result.ok) return { ok: false, error: result.error };
    if (!(await isAuthorizedAdmin(result.user.uid))) {
      return { ok: false, error: "Esta conta não tem acesso ao painel da SOLVRA." };
    }
    return { ok: true, admin: { email: result.user.email, uid: result.user.uid } };
  }

  await ensureAdminPassword();
  const db = await readDb();
  if (normalized !== db.admin.email.toLowerCase()) {
    return { ok: false, error: "Email ou palavra-passe incorretos." };
  }
  if (!verifyPassword(password, db.admin.passwordHash)) {
    return { ok: false, error: "Email ou palavra-passe incorretos." };
  }
  return { ok: true, admin: { email: normalized } };
}

type CredentialChange = {
  currentPassword: string;
  email: string;
  newPassword: string;
};

export async function changeCredentials(
  admin: Admin,
  { currentPassword, email, newPassword }: CredentialChange,
): Promise<{ ok: true; email: string } | { ok: false; error: string }> {
  const normalized = email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)) {
    return { ok: false, error: "Indique um email válido." };
  }
  if (newPassword && newPassword.length < 8) {
    return { ok: false, error: "A nova palavra-passe deve ter pelo menos 8 caracteres." };
  }

  if (supabaseAuthConfigured()) {
    if (!admin.uid) return { ok: false, error: "Sessão sem identificador do Supabase. Volte a entrar." };
    if (!process.env.SUPABASE_SERVICE_ROLE_KEY?.trim()) {
      return {
        ok: false,
        error: "A conta é gerida no Supabase Auth. Altere o email ou a palavra-passe em Supabase → Authentication.",
      };
    }

    const check = await signInWithPassword(admin.email, currentPassword);
    if (!check.ok) return { ok: false, error: "Palavra-passe atual incorreta." };

    const update = await updateAuthUser(admin.uid, {
      email: normalized !== admin.email ? normalized : undefined,
      password: newPassword || undefined,
    });
    if (!update.ok) return { ok: false, error: update.error };

    if (normalized !== admin.email) await pgSetAdminEmail(admin.uid, normalized);
    return { ok: true, email: normalized };
  }

  const db = await readDb();
  if (!verifyPassword(currentPassword, db.admin.passwordHash)) {
    return { ok: false, error: "Palavra-passe atual incorreta." };
  }
  await updateDb((draft) => {
    draft.admin.email = normalized;
    if (newPassword) draft.admin.passwordHash = hashPassword(newPassword);
    draft.admin.updatedAt = new Date().toISOString();
  });
  return { ok: true, email: normalized };
}
