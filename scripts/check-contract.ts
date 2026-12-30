/** Checks that the live radar still answers the way the stand-in server does (REQ-SRV-002). Only reads. */
import { projectsResponse, projectTestsResponse, testResponse } from "../src/lib/contract.ts";

const base = process.env.RADAR_URL ?? "https://flaky-test-radar.vercel.app";

async function get(path: string): Promise<unknown> {
  const response = await fetch(base + path);
  if (!response.ok) throw new Error(`${path} answered ${response.status}`);
  return response.json();
}

const { projects } = projectsResponse.parse(await get("/api/projects"));
let checked = 0;
for (const { slug } of projects) {
  const { tests } = projectTestsResponse.parse(await get(`/api/projects/${encodeURIComponent(slug)}/tests`));
  const [first] = tests;
  if (!first) continue;
  testResponse.parse(await get(`/api/tests/${encodeURIComponent(first.testId)}`));
  checked++;
}
if (checked === 0) throw new Error("The live radar has no project with tests, so nothing was checked");
console.log(`The live radar's answers match the contract (${projects.length} projects, ${checked} test pages).`);
