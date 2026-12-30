/**
 * Plants one bug in the app, or lists them. Usage:
 *   npm run planted -- list                  prints the ids as JSON, for the workflow's matrix
 *   npm run planted -- apply <id> <app dir>  edits the app checkout
 */
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parse } from "yaml";
import { plant, plantedBugs } from "../src/lib/planted.ts";

const bugs = plantedBugs.parse(parse(readFileSync("planted-bugs.yaml", "utf8")));
const [command, id, app] = process.argv.slice(2);
if (command === "list") {
  console.log(JSON.stringify(bugs.map((b) => b.id)));
} else if (command === "apply" && id && app) {
  const bug = bugs.find((b) => b.id === id);
  if (!bug) throw new Error(`No planted bug is called ${id}`);
  const file = join(app, "mobile", bug.file);
  writeFileSync(file, plant(readFileSync(file, "utf8"), bug));
  console.error(`Planted ${id} in ${file}`);
} else {
  throw new Error("Usage: npm run planted -- list | apply <id> <app dir>");
}
