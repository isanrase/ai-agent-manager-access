export type Lang = "en" | "es" | "pt";

/**
 * Story copy. In titles, a word that starts with "*" is the featured (large, solid cyan) word.
 * Rule: no content word repeats within one screen.
 */
const en = {
  creditBefore: "Created by",
  creditAfter: "using an AI agent: Mark, IT Manager (Grok Bot) + Cursor",
  viewCode: "View code",
  langEnglish: "English",
  langSpanish: "Español",
  langPortuguese: "Português",
  storyLangKicker: "AI Governance Professional",
  storyLangTitle: "Select your *language",
  storyAboutKicker: "The certification",
  storyAboutTitle: "AI *Governance Professional",
  chipWhat: "What it is",
  storyAbout1: "Credential issued by CertiProf International with an executive focus.",
  chipWhy: "What it covers",
  storyAbout2: "Ethics, risk, accountability and strategic alignment.",
  chipImpact: "Who it's for",
  storyAbout4: "Leaders in management and compliance.",
  storyInviteKicker: "Exclusive access",
  storyInviteTitle: "Earn your *credential",
  storyInviteBody: "This special invitation includes the exam and the official prep material for the AI Governance Professional Certification (AIGPC™).",
  storyExamKicker: "AI Governance Professional Certification (AIGPC™)",
  storyExamTitle: "Get access to this *certification",
  storyExamBody: "Online delivery, with a verifiable digital badge.",
  storyExamCta: "Get access to the exam",
  storyNext: "Next",
  storyBack: "Back",
  storyProgress: "Story progress",
  trustLabel: "ANSI Member · IT Certification Council Member",
  trustAnsiAlt: "ANSI Member",
  trustItccAlt: "IT Certification Council (ITCC) Member",
  badgeAnsi: "CertiProf · ANSI Member",
  badgeItcc: "CertiProf · IT Certification Council Member",
};

export const copy = {
  en,
  es: {
    ...en,
    creditBefore: "Creado por",
    creditAfter: "con un agente de IA: Mark, IT Manager (Grok Bot) + Cursor",
    viewCode: "Ver código",
    storyLangTitle: "Seleccione su *idioma",
    storyAboutKicker: "La certificación",
    chipWhat: "Qué es",
    storyAbout1: "Credencial emitida por CertiProf International con enfoque ejecutivo.",
    chipWhy: "Qué abarca",
    storyAbout2: "Ética, riesgo, rendición de cuentas y alineación estratégica.",
    chipImpact: "Para quién es",
    storyAbout4: "Líderes en gestión y cumplimiento normativo.",
    storyInviteKicker: "Acceso exclusivo",
    storyInviteTitle: "Obtenga su *credencial",
    storyInviteBody: "Esta invitación especial incluye el examen y el material oficial de preparación para la AI Governance Professional Certification (AIGPC™).",
    storyExamTitle: "Obtén acceso a esta *certificación",
    storyExamBody: "Modalidad virtual, con insignia digital verificable.",
    storyExamCta: "Acceder al examen",
    storyNext: "Siguiente",
    storyBack: "Atrás",
    storyProgress: "Progreso de la historia",
    trustLabel: "Miembro de ANSI · Miembro del IT Certification Council",
    trustAnsiAlt: "Miembro de ANSI",
    trustItccAlt: "Miembro del IT Certification Council (ITCC)",
    badgeAnsi: "CertiProf · Miembro de ANSI",
    badgeItcc: "CertiProf · Miembro del IT Certification Council",
  },
  pt: {
    ...en,
    creditBefore: "Criado por",
    creditAfter: "com um agente de IA: Mark, IT Manager (Grok Bot) + Cursor",
    viewCode: "Ver código",
    storyLangTitle: "Selecione seu *idioma",
    storyAboutKicker: "A certificação",
    chipWhat: "O que é",
    storyAbout1: "Credencial emitida pela CertiProf International com foco executivo.",
    chipWhy: "O que abrange",
    storyAbout2: "Ética, risco, responsabilização e alinhamento estratégico.",
    chipImpact: "Para quem é",
    storyAbout4: "Líderes em gestão e compliance.",
    storyInviteKicker: "Acesso exclusivo",
    storyInviteTitle: "Conquiste sua *credencial",
    storyInviteBody: "Este convite especial inclui o exame e o material oficial de preparação para a AI Governance Professional Certification (AIGPC™).",
    storyExamTitle: "Obtenha acesso a esta *certificação",
    storyExamBody: "Realização a distância, com selo digital verificável.",
    storyExamCta: "Acessar o exame",
    storyNext: "Próximo",
    storyBack: "Voltar",
    storyProgress: "Progresso da história",
    trustLabel: "Membro da ANSI · Membro do IT Certification Council",
    trustAnsiAlt: "Membro da ANSI",
    trustItccAlt: "Membro do IT Certification Council (ITCC)",
    badgeAnsi: "CertiProf · Membro da ANSI",
    badgeItcc: "CertiProf · Membro do IT Certification Council",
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
    value = value.split("{" + name + "}").join(replacement);
  }
  return value;
}

/** A title without its featured-word markers, for accessible names. */
export function plain(value: string): string {
  return value.replace(/\*/g, "");
}
