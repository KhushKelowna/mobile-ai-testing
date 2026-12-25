import { get as httpGet } from "node:http";
import { text } from "node:stream/consumers";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { projectsResponse, projectTestsResponse, testResponse } from "../lib/contract.ts";
import { RadarServer } from "./radar-server.ts";

const server = new RadarServer();
let url = "";
beforeAll(async () => {
  url = await server.start();
});
beforeEach(() => {
  server.reset();
});
afterAll(() => server.stop());

/** A new connection per request: fetch would reuse one that reset() has just cut. */
function get(path: string, timeout = 5000): Promise<Response> {
  return new Promise((resolve, reject) => {
    const request = httpGet(url + path, { agent: false, signal: AbortSignal.timeout(timeout) }, (response) => {
      text(response).then((body) => {
        resolve(new Response(body, { status: response.statusCode ?? 0 }));
      }, reject);
    });
    request.on("error", reject);
  });
}

describe("the stand-in radar", () => {
  it("REQ-SRV-002: every answer matches the contract that the live API is checked against", async () => {
    const { projects } = projectsResponse.parse(await (await get("/api/projects")).json());
    for (const { slug } of projects) {
      const { tests } = projectTestsResponse.parse(await (await get(`/api/projects/${slug}/tests`)).json());
      expect(tests.length).toBeGreaterThan(0);
      for (const t of tests) {
        const { test } = testResponse.parse(await (await get(`/api/tests/${t.testId}`)).json());
        expect([test.id, test.name, test.score.score]).toEqual([t.testId, t.name, t.score]);
      }
    }
  });

  it("REQ-SRV-002: lists tests flakiest first, like the real API", () => {
    for (const tests of Object.values(server.world.tests)) {
      const scores = tests.map((t) => t.score ?? -1);
      expect(scores).toEqual([...scores].sort((a, b) => b - a));
    }
  });

  it("REQ-SRV-001: answers 404 for an unknown project, test or path", async () => {
    for (const path of ["/api/projects/nope/tests", "/api/tests/nope", "/nope"]) expect((await get(path)).status).toBe(404);
  });

  it("REQ-SRV-003: breaks only the chosen path", async () => {
    server.breakWith({ kind: "error", status: 503 }, "/api/projects/bakery/tests");
    expect((await get("/api/projects/bakery/tests")).status).toBe(503);
    expect((await get("/api/projects/library/tests")).status).toBe(200);
  });

  it("REQ-SRV-003: answers with a Wi-Fi sign-in page and status 200", async () => {
    server.breakWith({ kind: "wifi-login" });
    const response = await get("/api/projects");
    expect(response.status).toBe(200);
    expect(await response.text()).toContain("Sign in");
  });

  it("REQ-SRV-003: never answers when silent, and works again once healed", async () => {
    server.breakWith({ kind: "silent" });
    await expect(get("/api/projects", 200)).rejects.toThrow();
    expect(server.receivedCount("/api/projects")).toBe(1);
    expect(server.answeredCount("/api/projects")).toBe(0);
    server.heal();
    expect((await get("/api/projects")).status).toBe(200);
  });

  it("REQ-SRV-003: a slow answer arrives late and counts only once it is sent", async () => {
    server.breakWith({ kind: "slow", ms: 150 });
    const pending = get("/api/projects");
    await expect.poll(() => server.receivedCount("/api/projects")).toBe(1);
    expect(server.answeredCount("/api/projects")).toBe(0);
    expect((await pending).status).toBe(200);
    await expect.poll(() => server.answeredCount("/api/projects")).toBe(1);
  });
});
