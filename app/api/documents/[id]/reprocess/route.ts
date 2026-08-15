import { readFile } from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import { currentUser } from "@/src/lib/auth";
import { requireSpaceAccess } from "@/src/lib/access";
import { extractAndChunk } from "@/src/lib/parser";
import { prisma } from "@/src/lib/prisma";

export async function POST(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await currentUser(); const { id } = await params;
  if (!user?.active) return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  const document = await prisma.document.findUnique({ where: { id } });
  if (!document || !(await requireSpaceAccess(document.spaceId, user.id, user.role, "EDITOR"))) return NextResponse.json({ error: "Sem acesso." }, { status: 403 });
  await prisma.document.update({ where: { id }, data: { status: "PROCESSING", errorMessage: null } });
  try {
    const chunks = await extractAndChunk(await readFile(path.join(process.cwd(), "uploads", document.storedName)), document.mimeType, document.name);
    await prisma.$transaction(async (tx) => { await tx.documentChunk.deleteMany({ where: { documentId: id } }); await tx.documentChunk.createMany({ data: chunks.map((chunk) => ({ documentId: id, chunkIndex: chunk.index, page: chunk.page, content: chunk.content, normalized: chunk.normalized, tokenCount: chunk.tokenCount })) }); await tx.document.update({ where: { id }, data: { status: "READY", processedAt: new Date() } }); });
    return NextResponse.json({ ok: true, chunks: chunks.length });
  } catch (error) { await prisma.document.update({ where: { id }, data: { status: "ERROR", errorMessage: (error as Error).message } }); return NextResponse.json({ error: "Falha no reprocessamento." }, { status: 422 }); }
}
