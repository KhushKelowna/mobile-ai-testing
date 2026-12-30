/** One element of the screen, from UiAutomator2's page source. */
export interface ScreenNode {
  attributes: Record<string, string>;
  children: ScreenNode[];
}

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" };

function decode(text: string): string {
  return text.replace(/&(#x?[0-9a-f]+|\w+);/gi, (whole, name: string) => {
    if (name.startsWith("#")) return String.fromCodePoint(name[1]?.toLowerCase() === "x" ? parseInt(name.slice(2), 16) : Number(name.slice(1)));
    return ENTITIES[name] ?? whole;
  });
}

/** Parses the page source. It is machine-written XML with only elements and attributes. */
export function parsePageSource(xml: string): ScreenNode {
  const root: ScreenNode = { attributes: {}, children: [] };
  const open = [root];
  for (const match of xml.matchAll(/<(\/?)([\w.$-]+)((?:\s+[\w:.-]+="[^"]*")*)\s*(\/?)>/g)) {
    const [, closing, , attributeText = "", selfClosing] = match;
    if (closing) {
      open.pop();
      if (open.length === 0) throw new Error("The page source closes an element that it never opened");
      continue;
    }
    const attributes: Record<string, string> = {};
    for (const [, name = "", value = ""] of attributeText.matchAll(/([\w:.-]+)="([^"]*)"/g)) attributes[name] = decode(value);
    const node = { attributes, children: [] };
    open.at(-1)?.children.push(node);
    if (!selfClosing) open.push(node);
  }
  if (open.length !== 1) throw new Error("The page source ends before every element is closed");
  return root;
}

export function allNodes(node: ScreenNode): ScreenNode[] {
  return [node, ...node.children.flatMap(allNodes)];
}

/** What TalkBack would read: the element's own description or text, else its children's. */
export function spokenName(node: ScreenNode): string {
  const own = node.attributes["content-desc"] || node.attributes.text;
  return (own || node.children.map(spokenName).filter(Boolean).join(" ")).trim();
}

/** Buttons and links of the app whose spoken name has no words, such as none at all or "✓" (REQ-PHONE-011). */
export function silentControls(source: ScreenNode, appPackage: string): string[] {
  return allNodes(source)
    .filter((n) => n.attributes.clickable === "true" && n.attributes.package === appPackage && !/[\p{L}\p{N}]/u.test(spokenName(n)))
    .map((n) => n.attributes["resource-id"] || n.attributes.bounds || "unknown");
}

export function partsWithId(source: ScreenNode, idPrefix: string): ScreenNode[] {
  return allNodes(source).filter((n) => n.attributes["resource-id"]?.startsWith(idPrefix));
}

/**
 * Whether a part reaches the left or right edge of the screen (REQ-PHONE-015). Android cuts bounds
 * off at the edge, so a part that touches it may continue outside.
 */
export function touchesEdge(node: ScreenNode, screenWidth: number): boolean {
  const bounds = /^\[(-?\d+),-?\d+\]\[(-?\d+),-?\d+\]$/.exec(node.attributes.bounds ?? "");
  if (!bounds) throw new Error(`No bounds on ${node.attributes["resource-id"] ?? "an element"}`);
  return Number(bounds[1]) <= 0 || Number(bounds[2]) >= screenWidth;
}
