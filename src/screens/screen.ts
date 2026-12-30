import { expect } from "@playwright/test";
import type { Driver } from "../phone/phone.ts";

/** React Native exposes `testID` as the Android resource-id, so every locator starts from one. */
export abstract class Screen {
  constructor(protected readonly driver: Driver) {}

  protected byId(id: string) {
    return this.driver.$(`android=new UiSelector().resourceId("${id}")`);
  }

  protected allByIdPrefix(prefix: string) {
    return this.driver.$$(`android=new UiSelector().resourceIdMatches("^${prefix}.*")`);
  }

  /**
   * Scrolls down until this part is on screen. Android's own search (UiScrollable) sometimes gives
   * up halfway, so this stops only when several swipes in a row change nothing.
   */
  protected async scrollTo(id: string): Promise<void> {
    const { width, height } = await this.driver.getWindowSize();
    const area = { left: Math.round(width * 0.1), top: Math.round(height * 0.3), width: Math.round(width * 0.8), height: Math.round(height * 0.6) };
    let before = "";
    let unchanged = 0;
    while (!(await this.shows(id))) {
      const now = await this.driver.getPageSource();
      unchanged = now === before ? unchanged + 1 : 0;
      if (unchanged === 3) throw new Error(`Scrolled to the end without finding ${id}`);
      before = now;
      await this.driver.execute("mobile: scrollGesture", { ...area, direction: "down", percent: 0.9 });
    }
  }

  async shows(id: string): Promise<boolean> {
    return this.byId(id).isDisplayed();
  }

  async textOf(id: string): Promise<string> {
    const element = this.byId(id);
    await element.waitForDisplayed({ timeout: 20_000 });
    return element.getText();
  }

  /** The app's "Updated just now" line, which starts with "Offline." for remembered data. */
  updatedLine(): Promise<string> {
    return this.textOf("last-updated");
  }

  async retry(): Promise<void> {
    await this.byId("retry").click();
  }

  /** The app offers "Try again" instead of a spinner or an empty screen. */
  async expectError(timeout = 30_000): Promise<void> {
    await expect.poll(() => this.shows("retry"), { timeout, message: "the app offers Try again" }).toBe(true);
  }
}
