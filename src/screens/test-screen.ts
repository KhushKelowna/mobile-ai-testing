import { expect } from "@playwright/test";
import { parsePageSource, partsWithId, touchesEdge } from "../lib/page-source.ts";
import { Screen } from "./screen.ts";

/** One test: its score, label, results and latest failure. */
export class TestScreen extends Screen {
  async expectTest(name: string, score: string): Promise<void> {
    await expect.poll(() => this.shows("test-name"), { timeout: 60_000, message: "the test's page is open" }).toBe(true);
    expect(await this.textOf("test-name")).toBe(name);
    expect(await this.textOf("test-score")).toBe(score);
  }

  async scrollToRunLink(): Promise<void> {
    await this.scrollTo("latest-failure-run");
  }

  /** Scrolls until the part below the results shows, so that the results are on screen too. */
  async scrollToResults(): Promise<void> {
    await this.scrollTo("latest-failure");
  }

  /** Which parts whose id starts like this reach the screen's edge. Fails if there are none at all. */
  async cutOff(idPrefix: string): Promise<string[]> {
    const { width } = await this.driver.getWindowSize();
    const parts = partsWithId(parsePageSource(await this.driver.getPageSource()), idPrefix);
    expect(parts.length, `parts called ${idPrefix}… on screen`).toBeGreaterThan(0);
    return parts.filter((part) => touchesEdge(part, width)).map((part) => part.attributes["resource-id"] ?? "");
  }
}
