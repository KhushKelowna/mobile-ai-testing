import { expect, it } from "vitest";
import { firstChange } from "./holds.ts";

const clock = () => {
  let t = 0;
  return () => (t += 10);
};

it("REQ-PHONE-006: returns the late wrong value", async () => {
  const values = [["a"], ["a"], ["b"]];
  expect(await firstChange(() => Promise.resolve(values.shift() ?? ["a"]), ["a"], 100, clock())).toEqual(["b"]);
});

it("REQ-PHONE-006: returns null when nothing changed", async () => {
  expect(await firstChange(() => Promise.resolve(["a"]), ["a"], 100, clock())).toBeNull();
});
