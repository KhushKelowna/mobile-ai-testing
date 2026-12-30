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
   * Scrolls down until this part is on screen. The app's test page has one scrolling view inside
   * another, so the search itself can match twice: it only scrolls, and the id finds the part.
   */
  protected async scrollTo(id: string): Promise<void> {
    await this.driver.findElement(
      "-android uiautomator",
      `new UiScrollable(new UiSelector().scrollable(true).className("android.widget.ScrollView")).setMaxSearchSwipes(60).scrollIntoView(new UiSelector().resourceId("${id}"))`,
    );
    await this.byId(id).waitForDisplayed({ timeout: 20_000 });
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
