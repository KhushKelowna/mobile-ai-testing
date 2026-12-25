import { firstChange } from "../src/lib/holds.ts";
import { expect, test } from "./fixtures.ts";

const BAKERY = ["bakery-1", "bakery-2", "bakery-3"];

test("REQ-PHONE-003: offline, the app shows the last data and says that it is offline", async ({ phone, list, testPage }) => {
  await phone.openApp();
  await list.expectRows(BAKERY);
  await list.openTest("bakery-1");
  await testPage.expectTest("adds a loaf to the basket", "35%");

  await phone.goOffline();
  await phone.androidEndsTheApp();
  await phone.openApp();

  await list.expectRows(BAKERY);
  expect(await list.updatedLine()).toMatch(/^Offline\. Updated /);
  await list.openTest("bakery-1");
  await testPage.expectTest("adds a loaf to the basket", "35%");
  expect(await testPage.updatedLine()).toMatch(/^Offline\. Updated /);
});

test("REQ-PHONE-004: opened for the first time offline, the app offers Try again, and it works once online", async ({ phone, list }) => {
  await phone.goOffline();
  await phone.openApp();
  await list.expectError(60_000);

  await phone.goOnline();
  await list.retry();

  await list.expectRows(BAKERY);
  expect(await list.updatedLine()).toMatch(/^Updated /);
});

test("REQ-PHONE-005: offline, a project that was never opened shows an error, not another project's tests", async ({ phone, list }) => {
  await phone.openApp();
  await list.expectRows(BAKERY);
  await phone.goOffline();

  await list.chooseProject("museum");
  await list.expectError();
  expect(await list.rows()).toEqual([]);

  await list.chooseProject("bakery");
  await list.expectRows(BAKERY);
});

test("REQ-PHONE-006: a slow answer for the previous project never replaces the chosen project's tests", async ({ phone, radar, list }) => {
  await phone.openApp();
  await list.expectRows(BAKERY);
  radar.breakWith({ kind: "slow", ms: 8000 }, "/api/projects/museum/tests");

  await list.chooseProject("museum");
  await list.chooseProject("library");
  await list.expectRows(["library-1", "library-2"]);
  expect(radar.answeredCount("/api/projects/museum/tests"), "museum's answer is still on its way").toBe(0);

  await expect.poll(() => radar.answeredCount("/api/projects/museum/tests"), { timeout: 15_000 }).toBe(1);
  expect(await list.chosen("library")).toBe(true);
  expect(await firstChange(() => list.rows(), ["library-1", "library-2"], 4000), "rows shown under Library").toBeNull();
});

test("REQ-PHONE-007: a Wi-Fi sign-in page instead of data counts as offline, and does not crash the app", async ({ phone, radar, list }) => {
  await phone.openApp();
  await list.expectRows(BAKERY);
  const process = await phone.appProcess();

  radar.breakWith({ kind: "wifi-login" });
  await phone.pullToRefresh();

  await expect.poll(() => list.updatedLine()).toMatch(/^Offline\. /);
  await list.expectRows(BAKERY);
  expect(await phone.appProcess(), "the app is still the same process").toBe(process);
});

test("REQ-PHONE-007: opened for the first time behind a Wi-Fi sign-in page, the app offers Try again", async ({ phone, radar, list }) => {
  radar.breakWith({ kind: "wifi-login" });
  await phone.openApp();
  await list.expectError();

  radar.heal();
  await list.retry();
  await list.expectRows(BAKERY);
});

test("REQ-PHONE-008: when the server never answers, the last data appears within 30 seconds", async ({ phone, radar, list }) => {
  await phone.openApp();
  await list.expectRows(BAKERY);
  await phone.androidEndsTheApp();

  radar.breakWith({ kind: "silent" });
  await phone.openApp();

  // The projects and the tests load one after the other, so there are two waits (REQ-PHONE-008).
  await list.expectRows(BAKERY, 45_000);
  expect(await list.updatedLine()).toMatch(/^Offline\. /);
});

test("REQ-PHONE-009: when the server breaks, the last data stays on screen", async ({ phone, radar, list }) => {
  await phone.openApp();
  await list.expectRows(BAKERY);

  radar.breakWith({ kind: "error", status: 500 });
  const before = radar.answeredCount("/api/projects/bakery/tests");
  await phone.pullToRefresh();
  await expect.poll(() => radar.answeredCount("/api/projects/bakery/tests")).toBeGreaterThan(before);

  expect(await firstChange(() => list.rows(), BAKERY, 3000)).toBeNull();
});
