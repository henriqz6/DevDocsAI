import { NextResponse } from "next/server";
import { currentUser } from "@/src/lib/auth";
import { requireSpaceAccess } from "@/src/lib/access";
import { prisma } from "@/src/lib/prisma";

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await currentUser(); const { id } = await params;
  if (!user?.active) return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  if (!(await requireSpaceAccess(id, user.id, user.role))) return NextResponse.json({ error: "Sem acesso." }, { status: 403 });
  const space = await prisma.knowledgeSpace.findUnique({ where: { id }, include: { documents: { orderBy: { createdAt: "desc" }, select: { id: true, name: true, size: true, status: true, errorMessage: true, createdAt: true, processedAt: true, _count: { select: { chunks: true } } } }, conversations: { where: { userId: user.id }, orderBy: { updatedAt: "desc" }, take: 20 } } });
  return NextResponse.json({ space });
}

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await currentUser(); const { id } = await params;
  if (!user?.active) return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  if (!(await requireSpaceAccess(id, user.id, user.role, "OWNER"))) return NextResponse.json({ error: "Apenas o proprietário pode editar." }, { status: 403 });
  const { name, description } = await request.json() as { name?: string; description?: string };
  const space = await prisma.knowledgeSpace.update({ where: { id }, data: { ...(name?.trim() ? { name: name.trim() } : {}), ...(description !== undefined ? { description: description.trim() } : {}) } });
  return NextResponse.json({ space });
}

export async function DELETE(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await currentUser(); const { id } = await params;
  if (!user?.active) return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  if (!(await requireSpaceAccess(id, user.id, user.role, "OWNER"))) return NextResponse.json({ error: "Apenas o proprietário pode excluir." }, { status: 403 });
  await prisma.knowledgeSpace.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
