import { createServer, type IncomingMessage, type Server, type ServerResponse } from "node:http";
import type { AddressInfo } from "node:net";
import { detailOf, makeWorld, type World } from "../data/world.ts";

/** What can go wrong between a phone and the server (REQ-SRV-003). */
export type Fault =
  | { kind: "slow"; ms: number }
  /** Accepts the request and never answers, like a train entering a tunnel. */
  | { kind: "silent" }
  | { kind: "error"; status: number }
  /** Answers 200 with a sign-in page, like the Wi-Fi in a hotel or an airport. */
  | { kind: "wifi-login" };

interface Rule {
  path: string | null;
  fault: Fault;
}

const LOGIN_PAGE = "<!doctype html><title>Guest Wi-Fi</title><h1>Sign in to use the Wi-Fi</h1>";

/**
 * A stand-in for the radar's read API (REQ-SRV-001). It serves made-up data, breaks on demand and
 * remembers which requests it has answered.
 */
export class RadarServer {
  world: World = makeWorld();
  private rules: Rule[] = [];
  private answered: string[] = [];
  private received: string[] = [];
  private timers = new Set<NodeJS.Timeout>();
  private readonly server: Server;

  constructor() {
    this.server = createServer((request, response) => {
      this.handle(request, response);
    });
  }

  async start(port = 0): Promise<string> {
    await new Promise<void>((resolve, reject) => {
      this.server.once("error", reject);
      this.server.listen(port, "127.0.0.1", resolve);
    });
    return `http://127.0.0.1:${(this.server.address() as AddressInfo).port}`;
  }

  async stop(): Promise<void> {
    this.reset();
    await new Promise((resolve) => this.server.close(resolve));
  }

  /** Back to fresh data and a healthy network. Cuts requests that are still waiting. */
  reset(): void {
    this.world = makeWorld();
    this.rules = [];
    this.answered = [];
    this.received = [];
    for (const timer of this.timers) clearTimeout(timer);
    this.timers.clear();
    this.server.closeAllConnections();
  }

  /** Breaks every request, or only those to one path. The newest matching rule wins. */
  breakWith(fault: Fault, path: string | null = null): void {
    this.rules.unshift({ path, fault });
  }

  heal(): void {
    this.rules = [];
  }

  /** How many requests to this path have been fully answered. */
  answeredCount(path: string): number {
    return this.answered.filter((p) => p === path).length;
  }

  receivedCount(path: string): number {
    return this.received.filter((p) => p === path).length;
  }

  private handle(request: IncomingMessage, response: ServerResponse): void {
    // One request per connection, so that cutting connections in reset() never hits a later request.
    response.setHeader("connection", "close");
    const path = decodeURIComponent(new URL(request.url ?? "/", "http://stand-in").pathname);
    this.received.push(path);
    response.on("finish", () => this.answered.push(path));
    const fault = this.rules.find((r) => r.path === null || r.path === path)?.fault;
    switch (fault?.kind) {
      case undefined:
        this.answer(path, response);
        return;
      case "slow": {
        const timer = setTimeout(() => {
          this.timers.delete(timer);
          this.answer(path, response);
        }, fault.ms);
        this.timers.add(timer);
        return;
      }
      case "silent":
        return;
      case "error":
        send(response, fault.status, { error: "Something broke on the server" });
        return;
      case "wifi-login":
        response.writeHead(200, { "content-type": "text/html" }).end(LOGIN_PAGE);
        return;
    }
  }

  private answer(path: string, response: ServerResponse): void {
    const generatedAt = new Date().toISOString();
    if (path === "/api/projects") {
      send(response, 200, { generatedAt, projects: this.world.projects });
      return;
    }
    const slug = /^\/api\/projects\/([^/]+)\/tests$/.exec(path)?.[1];
    const project = this.world.projects.find((p) => p.slug === slug);
    if (project) {
      send(response, 200, { generatedAt, project, tests: this.world.tests[project.slug] ?? [] });
      return;
    }
    const id = /^\/api\/tests\/([^/]+)$/.exec(path)?.[1];
    const test = id ? detailOf(this.world, id) : null;
    if (test) send(response, 200, { generatedAt, test });
    else send(response, 404, { error: "Not found" });
  }
}

function send(response: ServerResponse, status: number, body: unknown): void {
  response.writeHead(status, { "content-type": "application/json", "access-control-allow-origin": "*" }).end(JSON.stringify(body));
}
