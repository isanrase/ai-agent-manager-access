import { describe, expect, it } from "vitest";

import { safeCheckoutMap, safeCheckoutUrl } from "@/lib/safe-checkout";

describe("safeCheckoutUrl", () => {
  it("allows an https cart link on the checkout host", () => {
    const url = "https://certiprof.com/cart/example";
    expect(safeCheckoutUrl(url)).toBe(url);
  });

  it("rejects other hosts, schemes, and paths", () => {
    expect(safeCheckoutUrl("http://certiprof.com/cart/example")).toBeNull();
    expect(safeCheckoutUrl("https://evil.test/cart/example")).toBeNull();
    expect(safeCheckoutUrl("https://certiprof.com/checkout")).toBeNull();
    expect(safeCheckoutUrl("javascript:alert(1)")).toBeNull();
    expect(safeCheckoutMap({ en: "https://certiprof.com/" })).toBeNull();
  });
});
