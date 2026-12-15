import { describe, expect, it } from "vitest";

import { errorButtons, errorCopy, pickErrorLang } from "@/components/error-copy";

describe("error screens", () => {
  it("follows the query, then the chosen language, then the browser, then English", () => {
    expect(pickErrorLang({ query: "pt", stored: "es", browser: ["en-US"] })).toBe("pt");
    expect(pickErrorLang({ query: null, stored: "es", browser: ["en-US"] })).toBe("es");
    expect(pickErrorLang({ browser: ["fr-FR", "pt-BR"] })).toBe("pt");
    expect(pickErrorLang({ query: "xx", browser: ["de"] })).toBe("en");
  });

  it("has every message in three languages without price or free wording", () => {
    for (const lang of ["en", "es", "pt"] as const) {
      for (const kind of ["error", "notFound", "checkout"] as const) {
        const item = errorCopy[lang][kind];
        expect(item.title.length).toBeGreaterThan(3);
        expect(item.body.length).toBeGreaterThan(10);
      }
      expect(errorButtons(lang).home.length).toBeGreaterThan(3);
    }
    const all = JSON.stringify({ errorCopy, b: ["en", "es", "pt"].map((l) => errorButtons(l as "en")) });
    expect(all).not.toMatch(/free|gratis|grátis|\$\s?\d|usd|xIsmaelRamirez/i);
  });
});
