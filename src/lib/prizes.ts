export type PrizeKind = "ativo" | "campanha";

export type Prize = {
  id: string;
  label: string;
  short: string;
  kind: PrizeKind;
  /** Peso relativo. Só prémios ativos têm peso: os de campanha nunca são atribuídos nesta roleta. */
  weight: number;
  note: string;
};

/**
 * A roleta mostra todos os prémios da campanha, mas só atribui os ativos.
 * Os pesos foram afinados para que 50 Kz e 0,1 USD saiam com pouca frequência.
 */
export const PRIZES: Prize[] = [
  {
    id: "parceria",
    label: "Parceria Free",
    short: "Free",
    kind: "ativo",
    weight: 20,
    note: "Adesão gratuita ao programa de parceiros, com acompanhamento inicial da equipa.",
  },
  {
    id: "k5000",
    label: "5.000 Kz",
    short: "5.000 Kz",
    kind: "campanha",
    weight: 0,
    note: "Saldo de 5.000 Kz para usar como quiser.",
  },
  {
    id: "adx",
    label: "Acesso free na ADXmoney",
    short: "ADX",
    kind: "ativo",
    weight: 18,
    note: "Acesso gratuito à ADXmoney durante o período indicado no comprovativo.",
  },
  {
    id: "k1000",
    label: "1.000 Kz",
    short: "1.000 Kz",
    kind: "campanha",
    weight: 0,
    note: "Saldo de 1.000 Kz, direto na conta.",
  },
  {
    id: "k100",
    label: "100 Kz",
    short: "100 Kz",
    kind: "campanha",
    weight: 0,
    note: "Saldo de 100 Kz para começar.",
  },
  {
    id: "iphone",
    label: "iPhone 11",
    short: "iPhone",
    kind: "campanha",
    weight: 0,
    note: "iPhone 11, o equipamento que toda a gente quer no bolso.",
  },
  {
    id: "k100000",
    label: "100.000 Kz",
    short: "100.000 Kz",
    kind: "campanha",
    weight: 0,
    note: "O valor mais alto da campanha.",
  },
  {
    id: "app",
    label: "App patrocinado",
    short: "App",
    kind: "campanha",
    weight: 0,
    note: "A sua ideia transformada em aplicação, com patrocínio SOLVRA.",
  },
  {
    id: "encontro",
    label: "Um encontro",
    short: "Encontro",
    kind: "campanha",
    weight: 0,
    note: "Um encontro com a equipa, à conversa sobre o seu projeto.",
  },
  {
    id: "viagem",
    label: "Viagem grátis",
    short: "Viagem",
    kind: "campanha",
    weight: 0,
    note: "Uma escapadinha, por conta da casa.",
  },
  {
    id: "nada",
    label: "Nada desta vez",
    short: "Nada",
    kind: "ativo",
    weight: 40,
    note: "Não saiu prémio. Pode voltar amanhã — a roleta é sempre gratuita.",
  },
  {
    id: "k50",
    label: "50 Kz",
    short: "50 Kz",
    kind: "ativo",
    weight: 12,
    note: "Saldo de 50 Kz creditado após confirmação do comprovativo.",
  },
  {
    id: "usd",
    label: "0,1 USD",
    short: "0,1 USD",
    kind: "ativo",
    weight: 6,
    note: "Saldo de 0,1 USD creditado após confirmação do comprovativo.",
  },
  {
    id: "siic",
    label: "Internet ilimitada — 1 semana",
    short: "Net",
    kind: "campanha",
    weight: 0,
    note: "Sete dias de internet ilimitada na SIICONET.",
  },
];

export const ACTIVE_PRIZES = PRIZES.filter((prize) => prize.kind === "ativo");

export type SpinResult = { prize: Prize; code: string };

