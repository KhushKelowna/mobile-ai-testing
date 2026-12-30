import { expect } from "@playwright/test";
import { Screen } from "./screen.ts";

const ROW = "flaky-row-";

/** The app's first screen: project chips and the flakiest tests. */
export class ListScreen extends Screen {
  /** The test ids of the rows on screen, top to bottom. Empty while loading. */
  async rows(): Promise<string[]> {
    const source = await this.driver.getPageSource();
    return [...source.matchAll(/resource-id="flaky-row-([^"]+)"/g)].map((m) => m[1] ?? "");
  }

  async expectRows(ids: string[], timeout = 60_000): Promise<void> {
    await expect.poll(() => this.rows(), { timeout, message: "rows on the list" }).toEqual(ids);
  }

  async chooseProject(slug: string): Promise<void> {
    const chip = this.byId(`filter-project-${slug}`);
    await chip.waitForDisplayed({ timeout: 30_000 });
    await chip.click();
    await expect.poll(() => this.chosen(slug), { message: `${slug} is chosen` }).toBe(true);
  }

  async chosen(slug: string): Promise<boolean> {
    return (await this.byId(`filter-project-${slug}`).getAttribute("selected")) === "true";
  }

  async openTest(id: string): Promise<void> {
    await this.byId(ROW + id).click();
  }

  async scrollToRow(id: string): Promise<void> {
    await this.scrollTo(ROW + id);
  }
}
