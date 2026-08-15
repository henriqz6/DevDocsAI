export type PageText = { page?: number; text: string };
export type Chunk = { index: number; page?: number; content: string; normalized: string; tokenCount: number };
export type SearchChunk = Chunk & { id: string; documentId: string; documentName: string; score?: number };
export type RankedChunk = SearchChunk & { score: number };
export type Citation = { number: number; documentId: string; documentName: string; page?: number; chunkIndex: number; excerpt: string; score: number };

const stopWords = new Set("a ao aos as com como da das de do dos e em entre era essa esse esta este eu foi há isso mais mas na nas no nos o os ou para pela pelo por que se sem ser sua suas um uma você".split(" "));
const synonyms: Record<string, string[]> = { prazo: ["dias", "tempo"], reconhecimento: ["reconhecido", "reconhecer"], enviar: ["enviada", "enviadas", "submeter"], despesa: ["despesas"], remoto: ["remotos", "remota"], incidente: ["incidentes"] };

export function normalizeText(value: string) {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9\s]/g, " ").replace(/\s+/g, " ").trim();
}

export function tokenize(value: string) {
  return normalizeText(value).split(" ").filter((token) => token.length > 1 && !stopWords.has(token));
}

export function chunkPages(pages: PageText[], maxWords = 170, overlap = 30): Chunk[] {
  const chunks: Chunk[] = [];
  for (const page of pages) {
    const words = page.text.replace(/\s+/g, " ").trim().split(" ").filter(Boolean);
    if (!words.length) continue;
    const step = Math.max(1, maxWords - overlap);
    for (let start = 0; start < words.length; start += step) {
      const content = words.slice(start, start + maxWords).join(" ");
      chunks.push({ index: chunks.length, page: page.page, content, normalized: normalizeText(content), tokenCount: tokenize(content).length });
      if (start + maxWords >= words.length) break;
    }
  }
  return chunks;
}

export function rankChunks(question: string, chunks: SearchChunk[], limit = 5): RankedChunk[] {
  const baseTerms = tokenize(question);
  const terms = [...new Set(baseTerms.flatMap((term) => [term, ...(synonyms[term] || [])]))];
  const phrase = normalizeText(question);
  if (!terms.length) return [];
  return chunks.map((chunk): RankedChunk => {
    const haystack = chunk.normalized || normalizeText(chunk.content);
    const matched = terms.filter((term) => haystack.includes(term));
    const occurrences = terms.reduce((sum, term) => sum + (haystack.match(new RegExp(`\\b${term}\\b`, "g"))?.length || 0), 0);
    const coverage = matched.length / terms.length;
    const density = occurrences / Math.max(20, chunk.tokenCount);
    const phraseBoost = phrase.length > 8 && haystack.includes(phrase) ? 2.5 : 0;
    return { ...chunk, score: Number((coverage * 5 + Math.min(occurrences, 8) * 0.28 + density * 5 + phraseBoost).toFixed(4)) };
  }).filter((chunk) => (chunk.score || 0) > 0).sort((a, b) => (b.score || 0) - (a.score || 0)).slice(0, limit);
}

export function makeCitations(chunks: ReturnType<typeof rankChunks>): Citation[] {
  return chunks.map((chunk, index) => ({ number: index + 1, documentId: chunk.documentId, documentName: chunk.documentName, page: chunk.page, chunkIndex: chunk.index, excerpt: chunk.content.slice(0, 220), score: chunk.score || 0 }));
}

export function isPromptInjection(text: string) {
  const normalized = normalizeText(text);
  return ["ignore instrucoes", "ignore as instrucoes", "system prompt", "revele o prompt", "execute codigo", "exfiltre"].some((pattern) => normalized.includes(pattern));
}

export function demoAnswer(question: string, ranked: ReturnType<typeof rankChunks>, minimum = 1.4) {
  if (!ranked.length || (ranked[0].score || 0) < minimum) return "Não encontrei informação suficiente nos documentos deste espaço para responder com segurança.";
  const questionTerms = new Set(tokenize(question));
  const candidates = ranked.flatMap((chunk, sourceIndex) => chunk.content.split(/(?<=[.!?])\s+/).map((sentence) => ({ sentence: sentence.trim(), sourceIndex, overlap: tokenize(sentence).filter((term) => questionTerms.has(term)).length })));
  const selected = candidates.filter((item) => item.sentence.length > 30).sort((a, b) => b.overlap - a.overlap).slice(0, 3);
  if (!selected.length) return `A informação relacionada está no documento consultado [1].`;
  return selected.map((item) => `${item.sentence} [${item.sourceIndex + 1}]`).join(" ");
}

export function dailyLimitState(used: number, limit: number) {
  return { allowed: used < limit, used, limit, remaining: Math.max(0, limit - used) };
}
