import type { Lang } from "@/components/copy";

export type ErrorKind = "error" | "notFound" | "checkout";

type ErrorText = { kicker: string; title: string; body: string };

const base = {
  en: { home: "Return to start", retry: "Try again" },
  es: { home: "Volver al inicio", retry: "Intentar de nuevo" },
  pt: { home: "Voltar ao início", retry: "Tentar novamente" },
} as const;

export const errorCopy: Record<Lang, Record<ErrorKind, ErrorText>> = {
  en: {
    error: {
      kicker: "Service notice",
      title: "This page could not load",
      body: "A temporary issue interrupted the request.",
    },
    notFound: {
      kicker: "Error 404",
      title: "Page not found",
      body: "The requested address does not exist or has moved.",
    },
    checkout: {
      kicker: "Exam access",
      title: "Checkout temporarily unavailable",
      body: "The secure link could not be opened at this moment.",
    },
  },
  es: {
    error: {
      kicker: "Aviso del servicio",
      title: "No fue posible cargar esta página",
      body: "Un inconveniente temporal interrumpió la solicitud.",
    },
    notFound: {
      kicker: "Error 404",
      title: "Página no encontrada",
      body: "La dirección solicitada no existe o cambió de ubicación.",
    },
    checkout: {
      kicker: "Acceso al examen",
      title: "Pago temporalmente no disponible",
      body: "El enlace seguro no se pudo abrir en este momento.",
    },
  },
  pt: {
    error: {
      kicker: "Aviso do serviço",
      title: "Não foi possível carregar esta página",
      body: "Uma falha temporária interrompeu a solicitação.",
    },
    notFound: {
      kicker: "Erro 404",
      title: "Página não encontrada",
      body: "O endereço solicitado não existe ou mudou de local.",
    },
    checkout: {
      kicker: "Acesso ao exame",
      title: "Pagamento temporariamente indisponível",
      body: "O link seguro não pôde ser aberto neste momento.",
    },
  },
};

export function errorButtons(lang: Lang) {
  return base[lang];
}

export const LANG_STORAGE_KEY = "aigov-lang";

function asLang(value: string | null | undefined): Lang | null {
  if (!value) return null;
  const v = value.toLowerCase();
  if (v.startsWith("en")) return "en";
  if (v.startsWith("es")) return "es";
  if (v.startsWith("pt")) return "pt";
  return null;
}

/** Query string, then the language chosen in the story, then the browser, then English. */
export function pickErrorLang(input: { query?: string | null; stored?: string | null; browser?: readonly string[] }): Lang {
  const fromQuery = asLang(input.query);
  if (fromQuery) return fromQuery;
  const fromStored = asLang(input.stored);
  if (fromStored) return fromStored;
  for (const item of input.browser ?? []) {
    const lang = asLang(item);
    if (lang) return lang;
  }
  return "en";
}
