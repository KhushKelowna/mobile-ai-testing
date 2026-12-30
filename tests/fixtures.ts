import { test as base } from "@playwright/test";
import { connect, Phone, SERVER_PORT, type Driver } from "../src/phone/phone.ts";
import { ListScreen } from "../src/screens/list-screen.ts";
import { TestScreen } from "../src/screens/test-screen.ts";
import { RadarServer } from "../src/server/radar-server.ts";

interface Fixtures {
  phone: Phone;
  radar: RadarServer;
  list: ListScreen;
  testPage: TestScreen;
}

/**
 * Each test gets a phone with a newly installed app, a healthy network and fresh made-up data
 * (REQ-RUN-001). Every test keeps a screenshot of how it ended (REQ-RUN-004).
 */
export const test = base.extend<Fixtures, { driver: Driver; server: RadarServer }>({
  driver: [
    // eslint-disable-next-line no-empty-pattern -- Playwright fixtures must destructure their first argument.
    async ({}, use) => {
      const driver = await connect();
      await use(driver);
      await driver.deleteSession();
    },
    { scope: "worker", timeout: 300_000 },
  ],
  server: [
    // eslint-disable-next-line no-empty-pattern -- as above.
    async ({}, use) => {
      const server = new RadarServer();
      await server.start(SERVER_PORT);
      await use(server);
      await server.stop();
    },
    { scope: "worker" },
  ],
  radar: async ({ server }, use) => {
    server.reset();
    await use(server);
  },
  phone: async ({ driver, radar }, use, testInfo) => {
    // Uses `radar` so that the data is reset before the app starts.
    void radar;
    const phone = new Phone(driver);
    await phone.reset();
    await use(phone);
    await testInfo.attach("how it ended", { body: Buffer.from(await driver.takeScreenshot(), "base64"), contentType: "image/png" });
    if (testInfo.status !== testInfo.expectedStatus) {
      // The phone's own view first, because a frozen screen makes Appium's page source fail.
      const report = await phone.stateReport();
      console.log(report);
      await testInfo.attach("phone state", { body: report, contentType: "text/plain" });
      const source = await driver.getPageSource().catch((error: unknown) => `No page source: ${String(error)}`);
      await testInfo.attach("screen contents", { body: source, contentType: "text/xml" });
    }
  },
  list: async ({ driver }, use) => {
    await use(new ListScreen(driver));
  },
  testPage: async ({ driver }, use) => {
    await use(new TestScreen(driver));
  },
});

export { expect } from "@playwright/test";
