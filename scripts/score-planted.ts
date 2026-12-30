/**
 * Says which planted bugs the suite caught (REQ-PLANT-002). Usage:
 *   tsx scripts/score-planted.ts <folder with one <bug id>/results.json per bug>
 * Prints Markdown. Fails unless every bug was caught.
 */
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { parse } from "yaml";
import { judge, plantedBugs, readReport, type TestResult } from "../src/lib/planted.ts";

const [folder] = process.argv.slice(2);
if (!folder) throw new Error("Usage: tsx scripts/score-planted.ts <folder>");

function resultsOf(id: string, folder: string): TestResult[] | null {
  const file = join(folder, id, "results.json");
  if (!existsSync(file)) return null;
  try {
    return readReport(JSON.parse(readFileSync(file, "utf8")));
  } catch (error) {
    console.error(`${id}: ${error instanceof Error ? error.message : String(error)}`);
    return null;
  }
}

const ids = (titles: string[]) => [...new Set(titles.map((title) => title.split(":")[0]))].join(", ") || "none";

const bugs = plantedBugs.parse(parse(readFileSync("planted-bugs.yaml", "utf8")));
const verdicts = bugs.map((bug) => judge(bug, resultsOf(bug.id, folder)));
const caught = verdicts.filter((v) => v.verdict === "caught").length;
console.log(`## ${caught} of ${bugs.length} planted bugs caught\n`);
console.log("| Planted bug | Verdict | Expected tests that failed | Other tests that failed |\n| --- | --- | --- | --- |");
for (const v of verdicts) {
  console.log(`| ${v.what} | ${v.verdict} | ${ids(v.failed)} | ${ids(v.alsoFailed)} |`);
}
if (caught < bugs.length) process.exitCode = 1;
