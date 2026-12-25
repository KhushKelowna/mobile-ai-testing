import { expect } from "@playwright/test";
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

  /** Whether these parts are fully inside the screen's width. */
  async fitsWidth(...ids: string[]): Promise<Record<string, boolean>> {
    const { width } = await this.driver.getWindowSize();
    const fits: Record<string, boolean> = {};
    for (const id of ids) {
      const element = await this.byId(id).getElement();
      const [{ x }, size] = [await element.getLocation(), await element.getSize()];
      fits[id] = size.width > 0 && x >= 0 && x + size.width <= width;
    }
    return fits;
  }
}
