import { compare } from "bcryptjs";
import { NextResponse } from "next/server";
import { prisma } from "@/src/lib/prisma";
import { sessionCookie, signSession } from "@/src/lib/auth";

export async function POST(request: Request) {
  const { email, password } = await request.json() as { email?: string; password?: string };
  const user = email ? await prisma.user.findUnique({ where: { email: email.toLowerCase().trim() } }) : null;
  if (!user || !user.active || !password || !(await compare(password, user.passwordHash))) return NextResponse.json({ error: "Credenciais inválidas." }, { status: 401 });
  const response = NextResponse.json({ user: { id: user.id, name: user.name, email: user.email, role: user.role } });
  response.cookies.set(sessionCookie, signSession({ userId: user.id, exp: Date.now() + 7 * 86400000 }), { httpOnly: true, sameSite: "lax", secure: process.env.COOKIE_SECURE === "true", path: "/", maxAge: 604800 });
  return response;
}
