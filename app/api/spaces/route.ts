import { NextResponse } from "next/server";
import { currentUser } from "@/src/lib/auth";
import { prisma } from "@/src/lib/prisma";

export async function GET() {
  const user = await currentUser();
  if (!user?.active) return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  const where = user.role === "ADMIN" ? {} : { members: { some: { userId: user.id } } };
  const spaces = await prisma.knowledgeSpace.findMany({ where, include: { _count: { select: { documents: true, conversations: true } }, members: { where: { userId: user.id }, select: { role: true } } }, orderBy: { updatedAt: "desc" } });
  return NextResponse.json({ spaces });
}

export async function POST(request: Request) {
  const user = await currentUser();
  if (!user?.active) return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  const { name, description } = await request.json() as { name?: string; description?: string };
  if (!name?.trim()) return NextResponse.json({ error: "Nome obrigatório." }, { status: 400 });
  const space = await prisma.knowledgeSpace.create({ data: { name: name.trim(), description: description?.trim(), ownerId: user.id, members: { create: { userId: user.id, role: "OWNER" } } } });
  return NextResponse.json({ space }, { status: 201 });
}
