import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { prisma } from "./prisma.ts";

const COOKIE = "devdocs_session";
const secret = () => process.env.SESSION_SECRET || "change-this-in-production";

export type SessionPayload = { userId: string; exp: number };

export function signSession(payload: SessionPayload) {
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const signature = createHmac("sha256", secret()).update(body).digest("base64url");
  return `${body}.${signature}`;
}

export function verifySession(token?: string): SessionPayload | null {
  if (!token) return null;
  const [body, signature] = token.split(".");
  if (!body || !signature) return null;
  const expected = createHmac("sha256", secret()).update(body).digest();
  let supplied: Buffer;
  try { supplied = Buffer.from(signature, "base64url"); } catch { return null; }
  if (supplied.length !== expected.length || !timingSafeEqual(supplied, expected)) return null;
  try {
    const payload = JSON.parse(Buffer.from(body, "base64url").toString()) as SessionPayload;
    return payload.exp > Date.now() ? payload : null;
  } catch { return null; }
}

export async function currentUser() {
  const token = (await cookies()).get(COOKIE)?.value;
  const payload = verifySession(token);
  if (!payload) return null;
  return prisma.user.findUnique({ where: { id: payload.userId }, select: { id: true, name: true, email: true, role: true, active: true } });
}

export const sessionCookie = COOKIE;
