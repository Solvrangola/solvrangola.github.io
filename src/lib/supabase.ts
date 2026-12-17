type SupabaseConfig = {
  url: string;
  anonKey: string;
  serviceKey: string;
  bucket: string;
};

import { loadDeployConfig } from "./config";

loadDeployConfig();

function config(): SupabaseConfig | null {
  const url = process.env.SUPABASE_URL?.trim().replace(/\/+$/, "");
  const anonKey = process.env.SUPABASE_ANON_KEY?.trim();
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!url || !anonKey || !serviceKey) return null;
  return { url, anonKey, serviceKey, bucket: process.env.SUPABASE_STORAGE_BUCKET?.trim() || "media" };
}

export function supabaseAuthEnabled() {
  return Boolean(config());
}

export function supabaseStorageEnabled() {
  return Boolean(config());
}

function authError(payload: unknown, fallback: string) {
  const body = (payload ?? {}) as Record<string, unknown>;
  const message = typeof body.error_description === "string" ? body.error_description : body.msg ?? body.error;
  if (typeof message !== "string" || !message) return fallback;
  if (/invalid login credentials|invalid_grant/i.test(message)) return "Email ou palavra-passe incorretos.";
  if (/email not confirmed/i.test(message)) return "O email da conta ainda não foi confirmado no Supabase.";
  return message;
}

export type SignedIn = { uid: string; email: string };

export async function signInWithPassword(
  email: string,
  password: string,
): Promise<{ ok: true; user: SignedIn } | { ok: false; error: string }> {
  const settings = config();
  if (!settings) return { ok: false, error: "Supabase Auth não está configurado." };

  const response = await fetch(`${settings.url}/auth/v1/token?grant_type=password`, {
    method: "POST",
    headers: {
      apikey: settings.anonKey,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ email, password }),
    cache: "no-store",
  });

  const payload = (await response.json().catch(() => ({}))) as {
    user?: { id?: string; email?: string };
  };

  if (!response.ok || !payload.user?.id) {
    return { ok: false, error: authError(payload, "Não foi possível iniciar sessão.") };
  }

  return {
    ok: true,
    user: { uid: payload.user.id, email: (payload.user.email || email).toLowerCase() },
  };
}

export async function updateAuthUser(
  uid: string,
  changes: { email?: string; password?: string },
): Promise<{ ok: true } | { ok: false; error: string }> {
  const settings = config();
  if (!settings) return { ok: false, error: "Supabase Auth não está configurado." };

  const body: Record<string, unknown> = { email_confirm: true };
  if (changes.email) body.email = changes.email;
  if (changes.password) body.password = changes.password;

  const response = await fetch(`${settings.url}/auth/v1/admin/users/${uid}`, {
    method: "PUT",
    headers: {
      apikey: settings.serviceKey,
      Authorization: `Bearer ${settings.serviceKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
    cache: "no-store",
  });

  if (!response.ok) {
    const payload = await response.json().catch(() => ({}));
    return { ok: false, error: authError(payload, "Não foi possível atualizar as credenciais.") };
  }
  return { ok: true };
}

export function storagePublicUrl(name: string) {
  const settings = config();
  if (!settings) return `/media/${name}`;
  return `${settings.url}/storage/v1/object/public/${settings.bucket}/${name}`;
}

export async function uploadToStorage(name: string, contents: Buffer, contentType: string) {
  const settings = config();
  if (!settings) return null;

  const response = await fetch(
    `${settings.url}/storage/v1/object/${settings.bucket}/${encodeURIComponent(name)}`,
    {
      method: "POST",
      headers: {
        apikey: settings.serviceKey,
        Authorization: `Bearer ${settings.serviceKey}`,
        "Content-Type": contentType,
        "x-upsert": "true",
        "cache-control": "public, max-age=31536000, immutable",
      },
      body: new Uint8Array(contents),
      cache: "no-store",
    },
  );

  if (!response.ok) return null;
  return storagePublicUrl(name);
}
