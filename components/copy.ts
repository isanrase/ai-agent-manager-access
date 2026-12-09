export type Lang = "en" | "es" | "pt";

const en = {
  byline: "Free access by Ismael Ramírez",
  headerKicker: "Free access by",
  headerName: "Ismael Ramírez",
  badge: "Free access",
  titleBefore: "Get the",
  titleAfter: "certification —",
  titleEm: "free",
  lead: "Follow @{handle} on X and unlock free access to the CertiProf certification created by Ismael Ramírez.",
  leadShort: "Follow @{handle} on X to unlock free access.",
  usernameLabel: "Your X username",
  placeholder: "@ username",
  submit: "Verify & unlock",
  hint: "We'll check @{user}",
  stepFollow: "Follow",
  stepUsername: "Enter username",
  stepClaim: "Claim",
  terms:
    "One redemption per person. Subject to availability. Promotion may end at any time.",
  privacy: "We never post or DM on your behalf.",
  footer: "AI Agent Manager certification by ",
  creditBefore: "Created by",
  creditAfter: "using an AI agent: Mark, IT Manager (Grok Bot) + Cursor",
  viewCode: "View code",
  verifying: "Verifying…",
  checking: "Checking that @{user} follows @{handle}…",
  rowExists: "Account exists on X",
  rowFollow: "Follow verified",
  rowUnlock: "Free access unlocked",
  notFollowingTitle: "You're not following yet",
  notFollowingBody:
    "Follow @{handle} on X to unlock your free AI Agent Manager certification. It takes a few seconds.",
  followCta: "Follow @{handle}",
  recheck: "I followed, check again",
  followNote:
    "Follows can take a few seconds to show up. We never post or DM on your behalf.",
  returnHint:
    "After you follow, come back to this page or reopen agent.ismaelramirez.com. We'll send you to your free access automatically.",
  checkingFollow: "Checking your follow…",
  sending: "Sending you to your free access in {seconds}s",
  throttled:
    "The follower list was checked a moment ago. Wait a minute and try again.",
  role: "CEO @CertiProf",
  unlockedTitle: "Access unlocked",
  follows: "@{user} follows @{handle}",
  choose: "Choose your exam language",
  claim: "Claim my free certification",
  goNow: "Go now",
  applied: "Free access applied automatically",
  continueNote: "You'll continue on CertiProf to finish claiming access.",
  edit: "Edit username",
  preview: "Preview: @{user} is treated as following.",
  invalid:
    "Enter a valid X username, with or without @, or paste a profile link.",
  notFound:
    "We couldn't find that account on X. Check the username and try again.",
  unavailable: "X is temporarily unavailable. Please try again in a moment.",
  rateLimited: "Too many checks from this network. Wait a minute and try again.",
  tryAgain: "Try again",
  langLabel: "Language",
  examLabel: "Exam language",
};

export const copy = {
  en,
  es: {
    ...en,
    byline: "Acceso gratis de Ismael Ramírez",
    headerKicker: "Acceso gratis de",
    headerName: "Ismael Ramírez",
    badge: "Acceso gratis",
    titleBefore: "Consigue la",
    titleAfter: "certificación —",
    titleEm: "gratis",
    lead: "Sigue a @{handle} en X y desbloquea el acceso gratis a la certificación de CertiProf creada por Ismael Ramírez.",
    leadShort: "Sigue a @{handle} en X y desbloquea el acceso gratis.",
    usernameLabel: "Tu usuario de X",
    placeholder: "@ usuario",
    submit: "Verificar y desbloquear",
    hint: "Comprobaremos @{user}",
    stepFollow: "Seguir",
    stepUsername: "Usuario",
    stepClaim: "Reclamar",
    terms:
      "Un canje por persona. Sujeto a disponibilidad. La promoción puede terminar en cualquier momento.",
    privacy: "Nunca publicamos ni enviamos mensajes en tu nombre.",
    footer: "Certificación AI Agent Manager de ",
    creditBefore: "Creado por",
    creditAfter: "con un agente de IA: Mark, IT Manager (Grok Bot) + Cursor",
    viewCode: "Ver código",
    verifying: "Verificando…",
    checking: "Comprobando que @{user} sigue a @{handle}…",
    rowExists: "La cuenta existe en X",
    rowFollow: "Seguimiento verificado",
    rowUnlock: "Acceso gratis desbloqueado",
    notFollowingTitle: "Aún no lo sigues",
    notFollowingBody:
      "Sigue a @{handle} en X para desbloquear tu certificación AI Agent Manager gratis. Toma unos segundos.",
    followCta: "Seguir a @{handle}",
    recheck: "Ya seguí, comprobar de nuevo",
    followNote:
      "Los seguimientos pueden tardar unos segundos en aparecer. Nunca publicamos ni enviamos mensajes en tu nombre.",
    returnHint:
      "Después de seguir, vuelve a esta página o abre de nuevo agent.ismaelramirez.com. Te llevaremos a tu acceso gratis automáticamente.",
    checkingFollow: "Comprobando tu seguimiento…",
    sending: "Te llevamos a tu acceso gratis en {seconds} s",
    throttled:
      "Acabamos de comprobar la lista de seguidores. Espera un minuto e inténtalo de nuevo.",
    role: "CEO @CertiProf",
    unlockedTitle: "Acceso desbloqueado",
    follows: "@{user} sigue a @{handle}",
    choose: "Elige el idioma del examen",
    claim: "Reclamar mi certificación gratis",
    goNow: "Ir ahora",
    applied: "El acceso gratis se aplica automáticamente",
    continueNote: "Continuarás en CertiProf para terminar de reclamar el acceso.",
    edit: "Cambiar usuario",
    preview: "Vista previa: @{user} cuenta como seguidor.",
    invalid:
      "Escribe un usuario de X válido, con o sin @, o pega el enlace del perfil.",
    notFound:
      "No encontramos esa cuenta en X. Revisa el usuario e inténtalo de nuevo.",
    unavailable:
      "X no está disponible en este momento. Inténtalo de nuevo en unos segundos.",
    rateLimited:
      "Demasiadas comprobaciones desde esta red. Espera un minuto e inténtalo de nuevo.",
    tryAgain: "Intentar de nuevo",
    langLabel: "Idioma",
    examLabel: "Idioma del examen",
  },
  pt: {
    ...en,
    byline: "Acesso gratuito de Ismael Ramírez",
    headerKicker: "Acesso gratuito de",
    headerName: "Ismael Ramírez",
    badge: "Acesso gratuito",
    titleBefore: "Obtenha a",
    titleAfter: "certificação —",
    titleEm: "grátis",
    lead: "Siga @{handle} no X e desbloqueie o acesso gratuito à certificação CertiProf criada por Ismael Ramírez.",
    leadShort: "Siga @{handle} no X e desbloqueie o acesso gratuito.",
    usernameLabel: "Seu usuário no X",
    placeholder: "@ usuário",
    submit: "Verificar e desbloquear",
    hint: "Vamos verificar @{user}",
    stepFollow: "Seguir",
    stepUsername: "Usuário",
    stepClaim: "Resgatar",
    terms:
      "Um resgate por pessoa. Sujeito à disponibilidade. A promoção pode terminar a qualquer momento.",
    privacy: "Nunca publicamos nem enviamos mensagens em seu nome.",
    footer: "Certificação AI Agent Manager da ",
    creditBefore: "Criado por",
    creditAfter: "com um agente de IA: Mark, IT Manager (Grok Bot) + Cursor",
    viewCode: "Ver código",
    verifying: "Verificando…",
    checking: "Verificando se @{user} segue @{handle}…",
    rowExists: "A conta existe no X",
    rowFollow: "Seguidor verificado",
    rowUnlock: "Acesso gratuito desbloqueado",
    notFollowingTitle: "Você ainda não está seguindo",
    notFollowingBody:
      "Siga @{handle} no X para desbloquear sua certificação AI Agent Manager gratuita. Leva alguns segundos.",
    followCta: "Seguir @{handle}",
    recheck: "Já segui, verificar de novo",
    followNote:
      "Seguir pode levar alguns segundos para aparecer. Nunca publicamos nem enviamos mensagens em seu nome.",
    returnHint:
      "Depois de seguir, volte a esta página ou abra de novo agent.ismaelramirez.com. Vamos te levar ao acesso gratuito automaticamente.",
    checkingFollow: "Verificando se você seguiu…",
    sending: "Levando você ao acesso gratuito em {seconds} s",
    throttled:
      "A lista de seguidores foi conferida agora há pouco. Espere um minuto e tente de novo.",
    unlockedTitle: "Acesso desbloqueado",
    follows: "@{user} segue @{handle}",
    choose: "Escolha o idioma do exame",
    claim: "Resgatar minha certificação gratuita",
    goNow: "Ir agora",
    applied: "O acesso gratuito é aplicado automaticamente",
    continueNote: "Você continua na CertiProf para concluir o resgate do acesso.",
    edit: "Alterar usuário",
    preview: "Prévia: @{user} é tratado como seguidor.",
    invalid:
      "Informe um usuário válido do X, com ou sem @, ou cole o link do perfil.",
    notFound:
      "Não encontramos essa conta no X. Confira o usuário e tente de novo.",
    unavailable:
      "O X está temporariamente indisponível. Tente de novo em instantes.",
    rateLimited:
      "Muitas verificações desta rede. Espere um minuto e tente de novo.",
    tryAgain: "Tentar de novo",
    langLabel: "Idioma",
    examLabel: "Idioma do exame",
  },
} as const;

export type CopyKey = keyof typeof en;

export function text(
  lang: Lang,
  key: CopyKey,
  vars?: Record<string, string>,
): string {
  let value: string = copy[lang][key];
  if (!vars) return value;
  for (const [name, replacement] of Object.entries(vars)) {
    value = value.replaceAll(`{${name}}`, replacement);
  }
  return value;
}
