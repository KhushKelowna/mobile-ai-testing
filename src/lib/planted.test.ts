import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { parse } from "yaml";
import { judge, plant, plantedBugs, readReport, type PlantedBug } from "./planted.ts";

const bug: PlantedBug = { id: "a-bug", what: "Breaks", file: "src/a.ts", find: "yes()", replace: "$&no()", caught_by: ["REQ-PHONE-001"] };
const one = (title: string, ok: boolean, status = ok ? "expected" : "unexpected") => ({ title, ok, tests: [{ status }] });

describe("planted bugs", () => {
  it("REQ-PLANT-001: replaces the one place, taking the new text literally", () => {
    expect(plant("a; yes(); b", bug)).toBe("a; $&no(); b");
  });

  it("REQ-PLANT-001: refuses an edit that fits no place or several", () => {
    expect(() => plant("nothing", bug)).toThrow(/occurs 0 times/);
    expect(() => plant("yes() yes()", bug)).toThrow(/occurs 2 times/);
  });

  it("REQ-PLANT-001: the list is valid, and every expected catch is a test that exists", () => {
    const bugs = plantedBugs.parse(parse(readFileSync("planted-bugs.yaml", "utf8")));
    const tests = ["basics", "network", "phone"].map((f) => readFileSync(`tests/${f}.spec.ts`, "utf8")).join();
    for (const id of bugs.flatMap((b) => b.caught_by)) expect(tests).toContain(`test("${id}:`);
  });

  it("REQ-PLANT-002: reads results from nested suites", () => {
    const report = { errors: [], suites: [{ specs: [one("REQ-PHONE-001: a", true)], suites: [{ specs: [one("REQ-PHONE-002: b", false)] }] }] };
    expect(readReport(report)).toEqual([
      { title: "REQ-PHONE-001: a", passed: true },
      { title: "REQ-PHONE-002: b", passed: false },
    ]);
  });

  it("REQ-PLANT-002: refuses a run that skipped a test, found none, or broke outside a test", () => {
    expect(() => readReport({ errors: [], suites: [{ specs: [one("x", true, "skipped")] }] })).toThrow(/did not run/);
    expect(() => readReport({ errors: [], suites: [] })).toThrow(/no tests/);
    expect(() => readReport({ errors: [{}], suites: [{ specs: [one("x", true)] }] })).toThrow(/errors outside/);
  });

  it("REQ-PLANT-002: only a failure of an expected requirement counts as caught", () => {
    expect(judge(bug, [{ title: "REQ-PHONE-001: a", passed: false }]).verdict).toBe("caught");
    expect(judge(bug, [{ title: "REQ-PHONE-002: b", passed: false }])).toMatchObject({ verdict: "missed", failed: [], alsoFailed: ["REQ-PHONE-002: b"] });
    expect(judge(bug, null).verdict).toBe("not measured");
  });
});
