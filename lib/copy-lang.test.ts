import { describe, expect, it } from "vitest";

import { copy, documentLang, plain } from "@/components/copy";

describe("story languages", () => {
  it("tags American English, Spanish, and Brazilian Portuguese", () => {
    expect(documentLang(null)).toBe("es");
    expect(documentLang("en")).toBe("en-US");
    expect(documentLang("es")).toBe("es");
    expect(documentLang("pt")).toBe("pt-BR");
  });

  it("keeps the exam buttons and navigation in each language", () => {
    expect(copy.en.storyExamCta).toBe("Start the exam");
    expect(copy.es.storyExamCta).toBe("Comenzar el examen");
    expect(copy.pt.storyExamCta).toBe("Iniciar o exame");
    expect(copy.en.storyNext).toBe("Next");
    expect(copy.es.storyNext).toBe("Siguiente");
    expect(copy.es.storyBack).toBe("Atrás");
    expect(copy.pt.storyNext).toBe("Próximo");
    expect(copy.pt.storyBack).toBe("Voltar");
    expect(plain(copy.en.storyLangTitle)).toBe("Select your language");
    expect(plain(copy.es.storyLangTitle)).toBe("Seleccione su idioma");
    expect(plain(copy.pt.storyLangTitle)).toBe("Selecione seu idioma");
    expect(plain(copy.en.storyAboutTitle)).toBe("AI Governance Professional");
    for (const lang of ["en", "es", "pt"] as const) {
      expect(copy[lang].storyLangKicker).toBe("AI Governance Professional");
      expect(copy[lang].storyInviteBody).toContain("AIGPC");
      expect(copy[lang].badgeAnsi).toContain("ANSI");
      expect(copy[lang].badgeItcc).toContain("IT Certification Council");
    }
    const visible = JSON.stringify(copy);
    expect(visible).not.toMatch(/agent manager/i);
    expect(visible).not.toMatch(/\$\s?\d|usd/i);
    expect(visible).not.toMatch(/free|gratis|grátis/i);
    expect(visible).not.toMatch(/ace it/i);
  });

  it("marks exactly one featured word in each story title", () => {
    for (const lang of ["en", "es", "pt"] as const) {
      for (const key of ["storyLangTitle", "storyAboutTitle", "storyInviteTitle", "storyExamTitle"] as const) {
        expect(copy[lang][key].split(" ").filter((w) => w.startsWith("*")).length).toBe(1);
      }
    }
  });

  it("does not repeat a content word within one screen", () => {
    const screens = [
      ["storyLangKicker", "storyLangTitle"],
      ["storyAboutKicker", "storyAboutTitle", "chipWhat", "storyAbout1", "chipWhy", "storyAbout2", "chipImpact", "storyAbout4", "badgeAnsi"],
      ["storyInviteKicker", "storyInviteTitle", "storyInviteBody", "badgeItcc"],
      ["storyExamKicker", "storyExamTitle", "storyExamBody", "storyExamCta"],
    ] as const;
    const minor = new Set(["a", "an", "and", "the", "of", "in", "with", "for", "to", "is", "it", "your", "it's", "y", "de", "del", "la", "el", "en", "con", "por", "su", "es", "e", "da", "do", "o", "em", "com", "pela", "seu", "sua", "é", "qué", "que", "para", "quién", "quem", "what", "who", "certiprof", "·"]);
    for (const lang of ["en", "es", "pt"] as const) {
      for (const keys of screens) {
        const words = keys
          .flatMap((key) => plain(copy[lang][key]).toLowerCase().split(/[\s.,:]+/))
          .filter((w) => w && !minor.has(w));
        const seen = new Set<string>();
        for (const w of words) {
          expect(seen.has(w), lang + ": " + w).toBe(false);
          seen.add(w);
        }
      }
    }
  });
});
