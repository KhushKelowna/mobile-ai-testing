import { z } from "zod";

/**
 * The radar's read API as the app uses it (REQ-MOB-005 to 008 in flaky-test-radar's specs). The
 * stand-in server's data is typed by these schemas, and `npm run contract` checks the live API
 * against the same ones, so the stand-in cannot drift from the real thing (REQ-SRV-002).
 */
const iso = z.iso.datetime();
const label = z.enum(["Flaky", "Watch", "Stable"]).nullable();
const project = z.object({ slug: z.string().min(1), name: z.string().min(1) });

export const projectsResponse = z.object({ generatedAt: iso, projects: z.array(project) });

export const testScore = z.object({
  testId: z.string().min(1),
  suite: z.string(),
  name: z.string(),
  score: z.number().min(0).max(1).nullable(),
  label,
  countedResults: z.number().int(),
  repeatedCommits: z.number().int(),
  flippedCommits: z.number().int(),
  lastFailureAt: iso.nullable(),
});

export const projectTestsResponse = z.object({ generatedAt: iso, project, tests: z.array(testScore) });

export const testResponse = z.object({
  generatedAt: iso,
  test: z.object({
    id: z.string().min(1),
    suite: z.string(),
    name: z.string(),
    project,
    score: z.object({ score: z.number().min(0).max(1).nullable(), label, countedResults: z.number().int() }),
    history: z.array(
      z.object({
        resultId: z.string(),
        status: z.enum(["passed", "failed", "skipped"]),
        commitSha: z.string(),
        branch: z.string(),
        runUrl: z.string(),
        startedAt: iso,
        durationMs: z.number().nullable(),
      }),
    ),
    latestFailure: z
      .object({ message: z.string().nullable(), runUrl: z.string(), startedAt: iso, commitSha: z.string() })
      .nullable(),
  }),
});

export type Project = z.infer<typeof project>;
export type TestScore = z.infer<typeof testScore>;
export type TestDetail = z.infer<typeof testResponse>["test"];
