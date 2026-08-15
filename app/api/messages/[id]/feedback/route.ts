import { NextResponse } from "next/server";
import { currentUser } from "@/src/lib/auth";
import { prisma } from "@/src/lib/prisma";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await currentUser(); const { id } = await params;
  if (!user?.active) return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  const { helpful, comment } = await request.json() as { helpful?: boolean; comment?: string };
  if (typeof helpful !== "boolean") return NextResponse.json({ error: "Avaliação inválida." }, { status: 400 });
  const message = await prisma.message.findFirst({ where: { id, role: "ASSISTANT", conversation: { userId: user.id } } });
  if (!message) return NextResponse.json({ error: "Mensagem não encontrada." }, { status: 404 });
  const feedback = await prisma.feedback.upsert({ where: { messageId_userId: { messageId: id, userId: user.id } }, create: { messageId: id, userId: user.id, helpful, comment: comment?.slice(0, 500) }, update: { helpful, comment: comment?.slice(0, 500) } });
  return NextResponse.json({ feedback });
}
