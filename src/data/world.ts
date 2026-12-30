import type { Project, TestDetail, TestScore } from "../lib/contract.ts";

/** Everything the stand-in radar knows. Tests change it to make "new data" appear. */
export interface World {
  projects: Project[];
  tests: Record<string, TestScore[]>;
}

const DAY = Date.parse("2026-12-20T12:00:00.000Z");

const labelFor = (score: number | null): TestScore["label"] => {
  if (score === null) return null;
  if (score >= 0.1) return "Flaky";
  return score >= 0.01 ? "Watch" : "Stable";
};

export function makeTest(testId: string, name: string, score: number | null, suite = "web/checkout"): TestScore {
  return {
    testId,
    suite,
    name,
    score,
    label: labelFor(score),
    countedResults: 40,
    repeatedCommits: 20,
    flippedCommits: Math.round((score ?? 0) * 20),
    lastFailureAt: score ? new Date(DAY).toISOString() : null,
  };
}

/** Three made-up projects. Every test id starts with its project's slug, so a mix-up is visible. */
export function makeWorld(): World {
  return {
    projects: [
      { slug: "bakery", name: "Bakery" },
      { slug: "library", name: "Library" },
      { slug: "museum", name: "Museum" },
    ],
    tests: {
      bakery: [
        makeTest("bakery-1", "adds a loaf to the basket", 0.35),
        makeTest("bakery-2", "shows opening hours", 0.05),
        makeTest("bakery-3", "prints the receipt", 0),
      ],
      library: [
        makeTest("library-1", "renews a book twice", 0.25, "api/loans"),
        makeTest("library-2", "searches by author", 0.1, "web/search"),
      ],
      museum: [
        makeTest("museum-1", "books a guided tour", 0.45, "web/tours"),
        makeTest("museum-2", "changes the language", null, "web/settings"),
      ],
    },
  };
}

export const FAILURE_MESSAGE = "Expected 2 loaves in the basket but found 1";

/** The detail page's data for one test, built from its row so that both screens agree. */
export function detailOf(world: World, testId: string): TestDetail | null {
  for (const project of world.projects) {
    const row = world.tests[project.slug]?.find((t) => t.testId === testId);
    if (!row) continue;
    const history = Array.from({ length: 30 }, (_, i) => ({
      resultId: `${testId}-r${i}`,
      status: row.score && i % 4 === 1 ? ("failed" as const) : ("passed" as const),
      commitSha: `${i.toString(16).padStart(2, "0")}abcdef1234567`,
      branch: "main",
      runUrl: `https://example.com/runs/${i}`,
      startedAt: new Date(DAY + i * 60_000).toISOString(),
      durationMs: 1200,
    }));
    const failed = history.findLast((h) => h.status === "failed");
    return {
      id: testId,
      suite: row.suite,
      name: row.name,
      project,
      score: { score: row.score, label: row.label, countedResults: row.countedResults },
      history,
      latestFailure: failed
        ? { message: FAILURE_MESSAGE, runUrl: failed.runUrl, startedAt: failed.startedAt, commitSha: failed.commitSha }
        : null,
    };
  }
  return null;
}
