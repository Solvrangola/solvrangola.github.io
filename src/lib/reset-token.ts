import crypto from "node:crypto";
import { signingSecret } from "./auth";

const TTL_MS = 2 * 60 * 60 * 1000;

type Payload = { uid: string; exp: number };

function sign(payload: string) {
  return crypto.createHmac("sha256", signingSecret()).update(`reset:${payload}`).digest("base64url");
}

export function createResetToken(uid: string) {
  const payload = Buffer.from(JSON.stringify({ uid, exp: Date.now() + TTL_MS })).toString("base64url");
  return `${payload}.${sign(payload)}`;
}

export function readResetToken(token: string | undefined): { uid: string } | null {
  if (!token) return null;
  const [payload, signature] = token.split(".");
  if (!payload || !signature) return null;

  const expected = Buffer.from(sign(payload));
  const received = Buffer.from(signature);
  if (expected.length !== received.length || !crypto.timingSafeEqual(expected, received)) return null;

  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString()) as Payload;
    if (!data.uid || !data.exp || data.exp < Date.now()) return null;
    return { uid: data.uid };
  } catch {
    return null;
  }
}
