/** Writes one Android run's results as Markdown (REQ-RUN-005). Usage: tsx scripts/summary.ts <results.json> */
import { readFileSync } from "node:fs";
import { readReport } from "../src/lib/planted.ts";

const [file] = process.argv.slice(2);
if (!file) throw new Error("Usage: tsx scripts/summary.ts <results.json>");
const results = readReport(JSON.parse(readFileSync(file, "utf8")));
console.log(`## ${results.filter((r) => r.passed).length} of ${results.length} Android tests passed\n`);
for (const { title, passed } of results) console.log(`- ${passed ? "✅" : "❌"} ${title}`);
