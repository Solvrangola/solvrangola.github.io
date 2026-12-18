import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { logSecurity } from "@/lib/security-log";
import { trackEvent, type EventType } from "@/lib/analytics";
import { clientIp, enforce } from "@/lib/ratelimit";

const TYPES = new Set<EventType>(["view", "click", "download", "search", "form", "outbound"]);
const SESSION_COOKIE = "solvra_sid";
const SESSION_MAX_AGE = 60 * 60 * 24 * 365;

function deviceFor(userAgent: string) {
  if (/ipad|tablet|playbook|silk/i.test(userAgent)) return "tablete";
  if (/mobi|android|iphone/i.test(userAgent)) return "móvel";
  return "computador";
}

export async function POST(request: Request) {
  const limited = await enforce(`track:${clientIp(request)}`, 300, 60_000);
  if (!limited.allowed) {
    void logSecurity("rate_limited", request);
    return new NextResponse(null, { status: 429 });
  }

  let payload: Record<string, unknown> = {};
  try {
    payload = (await request.json()) as Record<string, unknown>;
  } catch {
    return new NextResponse(null, { status: 204 });
  }

  const type = String(payload.type ?? "") as EventType;
  const response = new NextResponse(null, { status: 204 });
  if (!TYPES.has(type)) return response;

  const cookie = request.headers.get("cookie") ?? "";
  const existing = new RegExp(`${SESSION_COOKIE}=([^;]+)`).exec(cookie)?.[1];
  const session = existing ?? crypto.randomUUID();
  if (!existing) {
    response.cookies.set({
      name: SESSION_COOKIE,
      value: session,
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: SESSION_MAX_AGE,
    });
  }

  const text = (key: string) => (typeof payload[key] === "string" ? (payload[key] as string) : "");

  await trackEvent({
    type,
    path: text("path"),
    label: text("label"),
    target: text("target"),
    referrer: text("referrer") || request.headers.get("referer") || "",
    device: deviceFor(request.headers.get("user-agent") ?? ""),
    country: request.headers.get("x-vercel-ip-country") ?? "",
    session,
  });

  return response;
}
