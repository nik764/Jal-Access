export type DemoRole = "farmer" | "owner" | "administrator";

export type DemoSession = {
  role: DemoRole;
  userId: string;
  name: string;
  phone: string;
  expiresAt: number;
};

const cookieName = "jal-demo-session";
const sessionLifetime = 8 * 60 * 60 * 1000;

function isDemoRole(value: unknown): value is DemoRole {
  return value === "farmer" || value === "owner" || value === "administrator";
}

function encode(value: Uint8Array) {
  let binary = "";
  value.forEach(byte => { binary += String.fromCharCode(byte); });
  return btoa(binary).replace(/=/g, "").replace(/\+/g, "-").replace(/\//g, "_");
}

function decode(value: string) {
  const normalized = value.replace(/-/g, "+").replace(/_/g, "/");
  const binary = atob(normalized + "=".repeat((4 - normalized.length % 4) % 4));
  return Uint8Array.from(binary, character => character.charCodeAt(0));
}

async function signingKey() {
  const secret = process.env.DEMO_SESSION_SECRET;
  if (!secret) throw new Error("DEMO_SESSION_SECRET is required when demo mode is enabled.");
  return crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]);
}

export async function createDemoSession(session: Omit<DemoSession, "expiresAt">) {
  const payload = encode(new TextEncoder().encode(JSON.stringify({ ...session, expiresAt: Date.now() + sessionLifetime })));
  const signature = await crypto.subtle.sign("HMAC", await signingKey(), new TextEncoder().encode(payload));
  return `${payload}.${encode(new Uint8Array(signature))}`;
}

export async function verifyDemoSession(token: string | undefined): Promise<DemoSession | null> {
  if (process.env.DEMO_MODE !== "true" || !token) return null;
  const [payload, signature, extra] = token.split(".");
  if (!payload || !signature || extra) return null;
  try {
    const valid = await crypto.subtle.verify("HMAC", await signingKey(), decode(signature), new TextEncoder().encode(payload));
    if (!valid) return null;
    const session: unknown = JSON.parse(new TextDecoder().decode(decode(payload)));
    if (!session || typeof session !== "object") return null;
    const value = session as Partial<DemoSession>;
    if (!isDemoRole(value.role) || typeof value.userId !== "string" || typeof value.name !== "string" ||
      typeof value.phone !== "string" || typeof value.expiresAt !== "number" || value.expiresAt <= Date.now()) return null;
    return value as DemoSession;
  } catch {
    return null;
  }
}

export function demoSessionCookie(token: string) {
  return {
    name: cookieName,
    value: token,
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: sessionLifetime / 1000,
  };
}

export const demoSessionCookieName = cookieName;
