import { NextResponse } from "next/server";
import { currentUser } from "@/src/lib/auth";
import { requireSpaceAccess } from "@/src/lib/access";
import { answerQuestion } from "@/src/lib/provider";
import { dailyLimitState, makeCitations, rankChunks } from "@/src/lib/retrieval";
import { prisma } from "@/src/lib/prisma";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await currentUser(); const { id } = await params;
  if (!user?.active) return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  if (!(await requireSpaceAccess(id, user.id, user.role))) return NextResponse.json({ error: "Sem acesso." }, { status: 403 });
  const { question, conversationId } = await request.json() as { question?: string; conversationId?: string };
  if (!question?.trim() || question.trim().length > 1000) return NextResponse.json({ error: "Pergunta inválida." }, { status: 400 });
  const start = new Date(); start.setHours(0, 0, 0, 0);
  const used = await prisma.usageLog.count({ where: { userId: user.id, action: "QUESTION", createdAt: { gte: start } } });
  const usage = dailyLimitState(used, Number(process.env.DAILY_QUESTION_LIMIT || 25));
  if (!usage.allowed) return NextResponse.json({ error: "Limite diário de perguntas atingido.", usage }, { status: 429 });
  const rows = await prisma.documentChunk.findMany({ where: { document: { spaceId: id, status: "READY" } }, include: { document: { select: { id: true, name: true } } } });
  const ranked = rankChunks(question, rows.map((row) => ({ id: row.id, documentId: row.document.id, documentName: row.document.name, index: row.chunkIndex, page: row.page ?? undefined, content: row.content, normalized: row.normalized, tokenCount: row.tokenCount })), Number(process.env.TOP_K_CHUNKS || 5));
  const citations = makeCitations(ranked);
  const result = await answerQuestion(question.trim(), ranked, citations);
  const conversation = conversationId ? await prisma.conversation.findFirst({ where: { id: conversationId, userId: user.id, spaceId: id } }) : null;
  const activeConversation = conversation ?? await prisma.conversation.create({ data: { spaceId: id, userId: user.id, title: question.trim().slice(0, 80) } });
  const [, assistant] = await prisma.$transaction([
    prisma.message.create({ data: { conversationId: activeConversation.id, role: "USER", content: question.trim() } }),
    prisma.message.create({ data: { conversationId: activeConversation.id, role: "ASSISTANT", content: result.answer, citations, mode: result.mode } }),
    prisma.usageLog.create({ data: { userId: user.id, action: "QUESTION", metadata: { spaceId: id, mode: result.mode, sources: citations.length } } }),
    prisma.conversation.update({ where: { id: activeConversation.id }, data: { updatedAt: new Date() } }),
  ]);
  return NextResponse.json({ answer: { id: assistant.id, content: result.answer, citations, mode: result.mode }, conversationId: activeConversation.id, usage: dailyLimitState(used + 1, usage.limit) });
}
