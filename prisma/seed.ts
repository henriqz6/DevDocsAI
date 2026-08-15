import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { hash } from "bcryptjs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import path from "node:path";
import { chunkPages } from "../src/lib/retrieval.ts";

const prisma = new PrismaClient();

async function main() {
  const passwordHash = await hash("DevDocs123!", 10);
  const user = await prisma.user.upsert({ where: { email: "usuario@demo.com" }, update: { passwordHash, active: true }, create: { name: "Marina Costa", email: "usuario@demo.com", passwordHash } });
  const admin = await prisma.user.upsert({ where: { email: "admin@demo.com" }, update: { passwordHash, active: true, role: "ADMIN" }, create: { name: "Rafael Admin", email: "admin@demo.com", passwordHash, role: "ADMIN" } });
  let space = await prisma.knowledgeSpace.findFirst({ where: { name: "Operações Aurora", ownerId: user.id } });
  if (!space) space = await prisma.knowledgeSpace.create({ data: { name: "Operações Aurora", description: "Políticas e rotinas internas usadas na demonstração.", ownerId: user.id, members: { create: [{ userId: user.id, role: "OWNER" }, { userId: admin.id, role: "READER" }] } } });
  for (const fileName of ["politica-trabalho-remoto.md", "manual-incidentes.md", "politica-reembolsos.md"]) {
    const content = await readFile(path.join(process.cwd(), "evaluation", "documents", fileName), "utf8");
    await mkdir(path.join(process.cwd(), "uploads"), { recursive: true });
    await writeFile(path.join(process.cwd(), "uploads", `seed-${fileName}`), content);
    const contentHash = createHash("sha256").update(content).digest("hex");
    if (await prisma.document.findFirst({ where: { spaceId: space.id, contentHash } })) continue;
    const document = await prisma.document.create({ data: { spaceId: space.id, uploadedById: user.id, name: fileName, storedName: `seed-${fileName}`, mimeType: "text/markdown", size: Buffer.byteLength(content), contentHash, status: "READY", processedAt: new Date() } });
    const chunks = chunkPages([{ text: content }], 110, 20);
    await prisma.documentChunk.createMany({ data: chunks.map((chunk) => ({ documentId: document.id, chunkIndex: chunk.index, page: chunk.page, content: chunk.content, normalized: chunk.normalized, tokenCount: chunk.tokenCount })) });
  }
  console.log("Seed concluído: usuario@demo.com e admin@demo.com (senha DevDocs123!)");
}

main().finally(() => prisma.$disconnect());
