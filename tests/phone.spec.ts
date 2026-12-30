import { FAILURE_MESSAGE } from "../src/data/world.ts";
import { expect, test } from "./fixtures.ts";

test("REQ-PHONE-012: the chosen project survives Android ending the app", async ({ phone, list }) => {
  await phone.openApp();
  await list.expectRows(["bakery-1", "bakery-2", "bakery-3"]);
  await list.chooseProject("museum");
  await list.expectRows(["museum-1", "museum-2"]);

  await phone.androidEndsTheApp();
  await phone.openApp();

  await list.expectRows(["museum-1", "museum-2"]);
  expect(await list.chosen("museum")).toBe(true);
});

test("REQ-PHONE-013: the phone's back button returns from a test to the same project's list", async ({ phone, list, testPage }) => {
  await phone.openApp();
  await list.expectRows(["bakery-1", "bakery-2", "bakery-3"]);
  await list.chooseProject("library");
  await list.expectRows(["library-1", "library-2"]);
  await list.openTest("library-2");
  await testPage.expectTest("searches by author", "10%");

  await phone.pressBack();

  await list.expectRows(["library-1", "library-2"]);
  expect(await list.chosen("library")).toBe(true);
  expect(await phone.isInFront()).toBe(true);
});

test("REQ-PHONE-014: a link opens its test when the app is closed", async ({ phone, testPage }) => {
  await phone.openLink("flakyradar://tests/museum-1");
  await testPage.expectTest("books a guided tour", "45%");
});

test("REQ-PHONE-015: with the largest text, a test's name, score and results stay on the screen", async ({ phone, list, testPage }) => {
  await phone.setTextSize(2);
  await phone.openApp();
  await expect.poll(() => list.rows(), { timeout: 60_000 }).toContain("bakery-1");
  await list.openTest("bakery-1");
  await testPage.expectTest("adds a loaf to the basket", "35%");
  expect(await testPage.cutOff("test-")).toEqual([]);
  await testPage.scrollToResults();
  expect(await testPage.cutOff("result-passed")).toEqual([]);
  await testPage.scrollToRunLink();
});

test("REQ-PHONE-016: after a text size change while a test is open, the app still works", async ({ phone, list, testPage }) => {
  await phone.openApp();
  await list.expectRows(["bakery-1", "bakery-2", "bakery-3"]);
  await list.openTest("bakery-2");
  await testPage.expectTest("shows opening hours", "5%");
  const process = await phone.appProcess();

  await phone.setTextSize(1.3);

  // Android restarts the screen, and the app then starts at its list again (see the requirement).
  await list.expectRows(["bakery-1", "bakery-2", "bakery-3"]);
  expect(await phone.appProcess(), "the app is still the same process").toBe(process);
  await list.openTest("bakery-2");
  await testPage.expectTest("shows opening hours", "5%");
});

test("REQ-PHONE-011: a screen reader has something to say for every button and link", async ({ phone, radar, list, testPage }) => {
  await phone.openApp();
  await list.expectRows(["bakery-1", "bakery-2", "bakery-3"]);
  expect(await phone.silentControls(), "list").toEqual([]);

  await list.openTest("bakery-1");
  await testPage.expectTest("adds a loaf to the basket", "35%");
  await testPage.scrollToRunLink();
  expect(await phone.driver.getPageSource()).toContain(FAILURE_MESSAGE);
  expect(await phone.silentControls(), "test page").toEqual([]);

  radar.breakWith({ kind: "error", status: 500 });
  await phone.pressBack();
  await list.chooseProject("museum");
  await list.expectError();
  expect(await phone.silentControls(), "error page").toEqual([]);
});
