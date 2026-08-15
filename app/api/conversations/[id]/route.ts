import { NextResponse } from "next/server";
import { currentUser } from "@/src/lib/auth";
import { prisma } from "@/src/lib/prisma";

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await currentUser(); const { id } = await params;
  if (!user?.active) return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  const conversation = await prisma.conversation.findFirst({ where: { id, ...(user.role === "ADMIN" ? {} : { userId: user.id }) }, include: { messages: { orderBy: { createdAt: "asc" } } } });
  return conversation ? NextResponse.json({ conversation }) : NextResponse.json({ error: "Conversa não encontrada." }, { status: 404 });
}
