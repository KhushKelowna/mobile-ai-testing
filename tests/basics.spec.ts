import { makeTest } from "../src/data/world.ts";
import { expect, test } from "./fixtures.ts";

test("REQ-PHONE-001: lists the chosen project's tests in the server's order, and opens one", async ({ phone, list, testPage }) => {
  await phone.openApp();
  await list.expectRows(["bakery-1", "bakery-2", "bakery-3"]);

  await list.chooseProject("library");
  await list.expectRows(["library-1", "library-2"]);

  await list.openTest("library-1");
  await testPage.expectTest("renews a book twice", "25%");
});

test("REQ-PHONE-002: pulling the list down brings new data", async ({ phone, radar, list }) => {
  await phone.openApp();
  await list.expectRows(["bakery-1", "bakery-2", "bakery-3"]);

  radar.world.tests.bakery = [makeTest("bakery-9", "slices the bread", 0.5)];
  await phone.pullToRefresh();

  await list.expectRows(["bakery-9"]);
});

test("REQ-PHONE-010: the last of 120 tests can be reached and opened", async ({ phone, radar, list, testPage }) => {
  radar.world.tests.bakery = Array.from({ length: 120 }, (_, i) => makeTest(`bakery-${i + 1}`, `bakes batch ${i + 1}`, 0.5));
  await phone.openApp();
  await expect.poll(() => list.rows(), { timeout: 60_000 }).toContain("bakery-1");

  await list.scrollToRow("bakery-120");
  await list.openTest("bakery-120");

  await testPage.expectTest("bakes batch 120", "50%");
});
