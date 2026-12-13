export type Lang = "en" | "es" | "pt";

const en = {
  creditBefore: "Created by",
  creditAfter: "using an AI agent: Mark, IT Manager (Grok Bot) + Cursor",
  viewCode: "View code",
  langEnglish: "English",
  langSpanish: "Español",
  langPortuguese: "Português",
  storyAboutKicker: "The certification",
  storyAboutTitle: "AI Agent Manager",
  storyAbout1: "For professionals who manage AI agents at work.",
  storyAbout2: "Agents are changing how work gets done.",
  storyAbout4: "This is the skill that matters now.",
  chipWhat: "What it is",
  chipWhy: "Why it matters",
  chipImpact: "Impact now",
  storyInviteKicker: "A free invitation",
  storyInviteTitle: "Study. Then take the exam free.",
  storyLangTitle: "Choose your language",
  storyInviteBody: "Self-study, then take the AI Agent Manager exam.",
  storyExamKicker: "Your exam",
  storyExamTitle: "Your exam is open",
  storyExamBody: "Continue on CertiProf and begin.",
  storyExamCta: "Go to the exam",
  storyNext: "Next",
  storyBack: "Back",
  storyProgress: "Story progress",
};

export const copy = {
  en,
  es: {
    ...en,
    creditBefore: "Creado por",
    creditAfter: "con un agente de IA: Mark, IT Manager (Grok Bot) + Cursor",
    viewCode: "Ver código",
    storyAboutKicker: "La certificación",
    storyAbout1: "Para profesionales que gestionan agentes de IA en el trabajo.",
    storyAbout2: "Los agentes están cambiando cómo se trabaja.",
    storyAbout4: "Es la habilidad que importa ahora.",
    chipWhat: "Qué es",
    chipWhy: "Por qué importa",
    chipImpact: "Impacto ahora",
    storyInviteKicker: "Una invitación gratis",
    storyInviteTitle: "Estudia. Luego el examen, gratis.",
    storyLangTitle: "Elige tu idioma",
    storyInviteBody: "Estudia por tu cuenta y haz el examen AI Agent Manager.",
    storyExamKicker: "Tu examen",
    storyExamTitle: "Tu examen está abierto",
    storyExamBody: "Continúa en CertiProf y empieza.",
    storyExamCta: "Ir al examen",
    storyNext: "Siguiente",
    storyBack: "Atrás",
    storyProgress: "Progreso de la historia",
  },
  pt: {
    ...en,
    creditBefore: "Criado por",
    creditAfter: "com um agente de IA: Mark, IT Manager (Grok Bot) + Cursor",
    viewCode: "Ver código",
    storyAboutKicker: "A certificação",
    storyAbout1: "Para profissionais que gerenciam agentes de IA no trabalho.",
    storyAbout2: "Os agentes estão mudando a forma como o trabalho é feito.",
    storyAbout4: "É a habilidade que importa agora.",
    chipWhat: "O que é",
    chipWhy: "Por que importa",
    chipImpact: "Impacto agora",
    storyInviteKicker: "Um convite grátis",
    storyInviteTitle: "Estude. Depois, o exame grátis.",
    storyLangTitle: "Escolha seu idioma",
    storyInviteBody: "Estude por conta própria e faça o exame AI Agent Manager.",
    storyExamKicker: "Seu exame",
    storyExamTitle: "Seu exame está aberto",
    storyExamBody: "Continue na CertiProf e comece.",
    storyExamCta: "Ir para o exame",
    storyNext: "Próximo",
    storyBack: "Voltar",
    storyProgress: "Progresso da história",
  },
} as const;

export type CopyKey = keyof typeof en;

/** BCP 47 tag for the story. Before a choice, the picker is in Spanish. */
export function documentLang(lang: Lang | null): "en-US" | "es" | "pt-BR" {
  if (lang === "en") return "en-US";
  if (lang === "pt") return "pt-BR";
  return "es";
}

export function text(lang: Lang, key: CopyKey, vars?: Record<string, string>): string {
  let value: string = copy[lang][key];
  if (!vars) return value;
  for (const [name, replacement] of Object.entries(vars)) {
    value = value.replaceAll(`{${name}}`, replacement);
  }
  return value;
}
