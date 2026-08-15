import test from "node:test";
import assert from "node:assert/strict";
import { validateUpload } from "../src/lib/parser.ts";

test("upload aceita formatos previstos", () => { assert.doesNotThrow(() => validateUpload({ name: "manual.md", size: 100, type: "text/markdown" }, 1)); });
test("upload recusa formato executável", () => { assert.throws(() => validateUpload({ name: "malware.exe", size: 100, type: "application/octet-stream" }, 1), /Formato não suportado/); });
test("upload recusa arquivo acima do limite", () => { assert.throws(() => validateUpload({ name: "grande.pdf", size: 2 * 1024 * 1024, type: "application/pdf" }, 1), /até 1 MB/); });
