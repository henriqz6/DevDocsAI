import { PDFParse } from "pdf-parse";
import { chunkPages, type PageText } from "./retrieval.ts";

const allowed = new Set(["text/plain", "text/markdown", "application/pdf"]);

export function validateUpload(file: Pick<File, "name" | "size" | "type">, maxMb = Number(process.env.MAX_UPLOAD_MB || 8)) {
  const extension = file.name.toLowerCase().split(".").pop();
  if (!allowed.has(file.type) && !["txt", "md", "pdf"].includes(extension || "")) throw new Error("Formato não suportado. Envie PDF textual, TXT ou Markdown.");
  if (file.size <= 0 || file.size > maxMb * 1024 * 1024) throw new Error(`O arquivo deve ter até ${maxMb} MB.`);
}

export async function extractPages(buffer: Buffer, mimeType: string, fileName: string): Promise<PageText[]> {
  if (mimeType === "application/pdf" || fileName.toLowerCase().endsWith(".pdf")) {
    const parser = new PDFParse({ data: buffer });
    try {
      const result = await parser.getText();
      return result.pages.map((page, index) => ({ page: index + 1, text: page.text }));
    } finally { await parser.destroy(); }
  }
  return [{ text: buffer.toString("utf8") }];
}

export async function extractAndChunk(buffer: Buffer, mimeType: string, fileName: string) {
  const pages = await extractPages(buffer, mimeType, fileName);
  const chunks = chunkPages(pages);
  if (!chunks.length) throw new Error("Nenhum texto utilizável foi encontrado no documento.");
  return chunks;
}
