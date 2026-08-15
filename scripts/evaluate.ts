import { readFile, mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { chunkPages, demoAnswer, normalizeText, rankChunks } from "../src/lib/retrieval.ts";

type Question = { question: string; expected: string[]; document: string | null; insufficient?: boolean };
const root = process.cwd();
const questions = JSON.parse(await readFile(path.join(root, "evaluation", "questions.json"), "utf8")) as Question[];
const documents = await Promise.all(["politica-trabalho-remoto.md", "manual-incidentes.md", "politica-reembolsos.md"].map(async (name) => ({ name, text: await readFile(path.join(root, "evaluation", "documents", name), "utf8") })));
const corpus = documents.flatMap((document) => chunkPages([{ text: document.text }], 110, 20).map((chunk) => ({ ...chunk, id: `${document.name}-${chunk.index}`, documentId: document.name, documentName: document.name })));
const results = questions.map((item) => {
  const ranked = rankChunks(item.question, corpus, 5); const answer = demoAnswer(item.question, ranked, 1.4); const normalizedAnswer = normalizeText(answer);
  const groundedDocument = item.document ? ranked.slice(0, 3).some((chunk) => chunk.documentName === item.document) : true;
  const contentMatch = item.insufficient ? normalizedAnswer.includes("informacao suficiente") : item.expected.some((value) => normalizedAnswer.includes(normalizeText(value)));
  return { ...item, answer, topSources: ranked.map((chunk) => ({ document: chunk.documentName, score: chunk.score })), passed: groundedDocument && contentMatch };
});
const passed = results.filter((result) => result.passed).length; const score = Number((passed / results.length * 100).toFixed(1));
const report = { generatedAt: new Date().toISOString(), mode: "deterministic-demo", total: results.length, passed, score, results };
const output = path.join(root, "evaluation", "results"); await mkdir(output, { recursive: true }); await writeFile(path.join(output, "report.json"), JSON.stringify(report, null, 2));
const markdown = `# Relatório de avaliação\n\n- Modo: demo determinístico\n- Resultado: **${passed}/${results.length} (${score}%)**\n\n| # | Pergunta | Aprovada | Fonte principal |\n|---:|---|:---:|---|\n${results.map((result, index) => `| ${index + 1} | ${result.question} | ${result.passed ? "sim" : "não"} | ${result.topSources[0]?.document || "nenhuma"} |`).join("\n")}\n`;
await writeFile(path.join(output, "report.md"), markdown); console.log(`Avaliação concluída: ${passed}/${results.length} (${score}%)`);
