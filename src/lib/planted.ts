import { z } from "zod";

export const plantedBugs = z
  .array(
    z.strictObject({
      id: z.string().regex(/^[a-z][a-z-]+$/),
      what: z.string().min(1),
      file: z.string().regex(/^src\/[\w./[\]-]+$/),
      find: z.string().min(1),
      replace: z.string(),
      caught_by: z.array(z.string().regex(/^REQ-PHONE-\d{3}$/)).min(1),
    }),
  )
  .refine((bugs) => new Set(bugs.map((b) => b.id)).size === bugs.length, "Two planted bugs have the same id");

export type PlantedBug = z.infer<typeof plantedBugs>[number];

/** Puts one bug into a file's text. Refuses unless the edit fits exactly one place (REQ-PLANT-001). */
export function plant(source: string, bug: PlantedBug): string {
  const places = source.split(bug.find).length - 1;
  if (places !== 1) throw new Error(`${bug.id}: the text to replace occurs ${places} times in ${bug.file}, expected once`);
  return source.replace(bug.find, () => bug.replace);
}

/** One Android test's result, from Playwright's JSON report. */
export interface TestResult {
  title: string;
  passed: boolean;
}

const spec = z.object({ title: z.string(), ok: z.boolean(), tests: z.array(z.object({ status: z.string() })) });
interface Suite {
  specs?: z.infer<typeof spec>[] | undefined;
  suites?: Suite[] | undefined;
}
const suite: z.ZodType<Suite> = z.lazy(() => z.object({ specs: z.array(spec).optional(), suites: z.array(suite).optional() }));
const report = z.object({ suites: z.array(suite), errors: z.array(z.unknown()) });

/** Reads Playwright's report. Refuses one with skipped tests or errors outside tests (REQ-PLANT-002). */
export function readReport(json: unknown): TestResult[] {
  const { suites, errors } = report.parse(json);
  if (errors.length > 0) throw new Error("The run had errors outside its tests");
  const collect = (s: Suite): z.infer<typeof spec>[] => [...(s.specs ?? []), ...(s.suites ?? []).flatMap(collect)];
  const specs = suites.flatMap(collect);
  if (specs.length === 0) throw new Error("The run has no tests");
  const skipped = specs.find((s) => s.tests.length === 0 || s.tests.some((t) => t.status === "skipped"));
  if (skipped) throw new Error(`"${skipped.title}" did not run`);
  return specs.map((s) => ({ title: s.title, passed: s.ok }));
}

export interface Verdict {
  id: string;
  what: string;
  verdict: "caught" | "missed" | "not measured";
  /** Failed tests for a requirement in `caught_by`. */
  failed: string[];
  /** Failed tests for any other requirement: a side effect of the bug, or a flaky test. */
  alsoFailed: string[];
}

export function judge(bug: PlantedBug, results: TestResult[] | null): Verdict {
  if (!results) return { id: bug.id, what: bug.what, verdict: "not measured", failed: [], alsoFailed: [] };
  const expected = (title: string) => bug.caught_by.some((id) => title.startsWith(`${id}:`));
  const all = results.filter((r) => !r.passed).map((r) => r.title);
  const failed = all.filter(expected);
  return { id: bug.id, what: bug.what, verdict: failed.length > 0 ? "caught" : "missed", failed, alsoFailed: all.filter((t) => !expected(t)) };
}
