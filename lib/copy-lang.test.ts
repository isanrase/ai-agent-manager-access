import { describe, expect, it } from "vitest";

import { copy, documentLang } from "@/components/copy";

describe("story languages", () => {
  it("tags American English, Spanish, and Brazilian Portuguese", () => {
    expect(documentLang(null)).toBe("es");
    expect(documentLang("en")).toBe("en-US");
    expect(documentLang("es")).toBe("es");
    expect(documentLang("pt")).toBe("pt-BR");
  });

  it("keeps the exam buttons and navigation in each language", () => {
    expect(copy.en.storyExamCta).toBe("Go to the exam");
    expect(copy.en.storyNext).toBe("Next");
    expect(copy.en.storyInviteBody).toContain("take the");
    expect(copy.es.storyExamCta).toBe("Ir al examen");
    expect(copy.es.storyNext).toBe("Siguiente");
    expect(copy.es.storyBack).toBe("Atrás");
    expect(copy.pt.storyExamCta).toBe("Ir para o exame");
    expect(copy.pt.storyNext).toBe("Próximo");
    expect(copy.pt.storyBack).toBe("Voltar");
    expect(copy.en.storyLangTitle).toBe("Select language");
    expect(copy.es.storyLangTitle).toBe("Selecciona idioma");
    expect(copy.pt.storyLangTitle).toBe("Selecione o idioma");
    const visible = JSON.stringify(copy);
    expect(visible).not.toMatch(/free|gratis|grátis/i);
  });
});
