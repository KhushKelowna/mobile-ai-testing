import { describe, expect, it } from "vitest";
import { allNodes, parsePageSource, silentControls, spokenName } from "./page-source.ts";

const xml = `<?xml version='1.0' encoding='UTF-8' standalone='yes' ?>
<hierarchy index="0" class="hierarchy">
  <android.widget.FrameLayout package="app" clickable="false" text="">
    <android.widget.Button package="app" clickable="true" resource-id="retry" text="" content-desc="">
      <android.widget.TextView package="app" clickable="false" text="Fish &amp; chips &#9989;" />
    </android.widget.Button>
    <android.view.ViewGroup package="app" clickable="true" resource-id="mystery" text="" content-desc=""/>
    <android.view.ViewGroup package="other" clickable="true" resource-id="not-ours" text="" content-desc=""/>
  </android.widget.FrameLayout>
</hierarchy>`;

describe("page source", () => {
  it("REQ-PHONE-011: keeps the nesting and decodes text", () => {
    const button = allNodes(parsePageSource(xml)).find((n) => n.attributes["resource-id"] === "retry");
    expect(button && spokenName(button)).toBe("Fish & chips ✅");
  });

  it("REQ-PHONE-011: reports only this app's controls that have no name", () => {
    expect(silentControls(parsePageSource(xml), "app")).toEqual(["mystery"]);
  });

  it("REQ-PHONE-011: rejects a page source that was cut off", () => {
    expect(() => parsePageSource("<a><b/>")).toThrow(/ends before/);
    expect(() => parsePageSource("</a>")).toThrow(/never opened/);
  });
});
