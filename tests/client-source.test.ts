import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const variantCart = /\/cart\/\d{8,}/;

function hasUnexpectedDiscount(source: string): boolean {
  const key = ["disc", "ount="].join("");
  let from = 0;
  while (from < source.length) {
    const at = source.indexOf(key, from);
    if (at < 0) return false;
    const value = source.slice(at + key.length).split(/[\s&"'`]/)[0] ?? "";
    if (value !== "CODE") return true;
    from = at + key.length;
  }
  return false;
}

function filesIn(directory: string): string[] {
  const found: string[] = [];
  for (const entry of readdirSync(directory)) {
    if (entry === "node_modules" || entry === ".next" || entry === ".git") continue;
    const full = path.join(directory, entry);
    if (statSync(full).isDirectory()) found.push(...filesIn(full));
    else if (/\.(tsx?|mjs|md|css|svg|yml|yaml|json|example)$/.test(entry)) found.push(full);
  }
  return found;
}

describe("public source", () => {
  it("does not contain a real checkout link or variant id", () => {
    const offenders: string[] = [];
    for (const file of filesIn(process.cwd())) {
      const source = readFileSync(file, "utf8");
      if (variantCart.test(source) || hasUnexpectedDiscount(source)) {
        offenders.push(path.relative(process.cwd(), file));
      }
    }
    expect(offenders).toEqual([]);
  });
});
