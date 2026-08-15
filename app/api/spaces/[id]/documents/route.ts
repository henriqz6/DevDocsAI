import { createHash, randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import { currentUser } from "@/src/lib/auth";
import { requireSpaceAccess } from "@/src/lib/access";
import { extractAndChunk, validateUpload } from "@/src/lib/parser";
import { prisma } from "@/src/lib/prisma";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await currentUser(); const { id } = await params;
  if (!user?.active) return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  if (!(await requireSpaceAccess(id, user.id, user.role, "EDITOR"))) return NextResponse.json({ error: "Sem permissão para enviar arquivos." }, { status: 403 });
  const form = await request.formData(); const file = form.get("file");
  if (!(file instanceof File)) return NextResponse.json({ error: "Arquivo obrigatório." }, { status: 400 });
  try { validateUpload(file); } catch (error) { return NextResponse.json({ error: (error as Error).message }, { status: 400 }); }
  const buffer = Buffer.from(await file.arrayBuffer());
  const hash = createHash("sha256").update(buffer).digest("hex");
  const duplicate = await prisma.document.findFirst({ where: { spaceId: id, contentHash: hash } });
  if (duplicate) return NextResponse.json({ error: "Este conteúdo já existe no espaço." }, { status: 409 });
  const safeExtension = file.name.toLowerCase().endsWith(".pdf") ? ".pdf" : file.name.toLowerCase().endsWith(".md") ? ".md" : ".txt";
  const storedName = `${randomUUID()}${safeExtension}`;
  const uploadDir = path.join(process.cwd(), "uploads"); await mkdir(uploadDir, { recursive: true }); await writeFile(path.join(uploadDir, storedName), buffer);
  const document = await prisma.document.create({ data: { spaceId: id, uploadedById: user.id, name: file.name.slice(0, 190), storedName, mimeType: file.type || "text/plain", size: file.size, contentHash: hash, status: "PROCESSING" } });
  try {
    const chunks = await extractAndChunk(buffer, document.mimeType, file.name);
    const ready = await prisma.$transaction(async (tx) => {
      await tx.documentChunk.createMany({ data: chunks.map((chunk) => ({ documentId: document.id, chunkIndex: chunk.index, page: chunk.page, content: chunk.content, normalized: chunk.normalized, tokenCount: chunk.tokenCount })) });
      return tx.document.update({ where: { id: document.id }, data: { status: "READY", processedAt: new Date() }, include: { _count: { select: { chunks: true } } } });
    });
    return NextResponse.json({ document: ready }, { status: 201 });
  } catch (error) {
    await prisma.document.update({ where: { id: document.id }, data: { status: "ERROR", errorMessage: (error as Error).message } });
    return NextResponse.json({ error: "Falha ao processar o documento.", documentId: document.id }, { status: 422 });
  }
}
