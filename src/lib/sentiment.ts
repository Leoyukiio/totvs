import type { Sentiment } from "@prisma/client";

/**
 * Camada de análise de sentimento.
 *
 * HOJE: implementação mock baseada em regras/palavras-chave (pt-BR), suficiente
 * para demonstrar a interface e o fluxo de dados.
 *
 * FUTURO: substituir `analyzeSentiment` por uma chamada a um modelo de IA
 * (ex.: Claude / API própria). O restante do app consome apenas o resultado
 * tipado abaixo, então a troca não impacta a UI nem o banco.
 */

export interface SentimentResult {
  sentiment: Sentiment;
  /** -1 (muito negativo) .. 1 (muito positivo) */
  score: number;
  /** termos que influenciaram a decisão — útil para explicar a análise na UI */
  signals: string[];
}

const POSITIVE_TERMS: Record<string, number> = {
  obrigado: 0.6,
  obrigada: 0.6,
  excelente: 0.9,
  ótimo: 0.8,
  otimo: 0.8,
  perfeito: 0.9,
  maravilha: 0.9,
  adorei: 0.9,
  gostei: 0.7,
  ajudou: 0.6,
  resolvido: 0.7,
  resolveu: 0.7,
  parabéns: 0.8,
  parabens: 0.8,
  fechado: 0.7,
  "fechar negócio": 0.9,
  interessado: 0.6,
  quero: 0.5,
  "vamos fechar": 0.9,
  bom: 0.4,
  boa: 0.4,
  legal: 0.5,
  show: 0.6,
  top: 0.6,
  rápido: 0.5,
  rapido: 0.5,
  agradeço: 0.6,
  agradeco: 0.6,
  satisfeito: 0.8,
  recomendo: 0.8,
};

const NEGATIVE_TERMS: Record<string, number> = {
  péssimo: -0.9,
  pessimo: -0.9,
  ruim: -0.7,
  horrível: -0.9,
  horrivel: -0.9,
  demora: -0.6,
  demorou: -0.6,
  demorando: -0.7,
  cancelar: -0.8,
  cancelamento: -0.8,
  reclamação: -0.7,
  reclamacao: -0.7,
  problema: -0.6,
  erro: -0.6,
  falha: -0.6,
  insatisfeito: -0.9,
  decepcionado: -0.8,
  decepção: -0.8,
  absurdo: -0.9,
  caro: -0.5,
  "não funciona": -0.8,
  "nao funciona": -0.8,
  frustrado: -0.8,
  irritado: -0.8,
  urgente: -0.4,
  "sem resposta": -0.7,
  esperando: -0.4,
  péssima: -0.9,
  pessima: -0.9,
  descaso: -0.9,
  raiva: -0.8,
};

const INTENSIFIERS = ["muito", "super", "extremamente", "bastante", "demais"];

function normalize(text: string): string {
  return text.toLowerCase();
}

/**
 * Analisa o sentimento de um texto. Ponto único de integração para IA futura.
 */
export function analyzeSentiment(text: string): SentimentResult {
  const normalized = normalize(text);
  let score = 0;
  const signals: string[] = [];

  const scan = (dict: Record<string, number>) => {
    for (const [term, weight] of Object.entries(dict)) {
      if (normalized.includes(term)) {
        // intensificador próximo aumenta o peso em 30%
        const hasIntensifier = INTENSIFIERS.some((i) =>
          normalized.includes(`${i} ${term}`)
        );
        score += weight * (hasIntensifier ? 1.3 : 1);
        signals.push(term);
      }
    }
  };

  scan(POSITIVE_TERMS);
  scan(NEGATIVE_TERMS);

  // presença de "!" reforça a intensidade na direção já detectada
  const exclamations = (text.match(/!/g) || []).length;
  if (exclamations > 0 && score !== 0) {
    score += Math.sign(score) * Math.min(exclamations, 3) * 0.05;
  }

  // limita entre -1 e 1
  score = Math.max(-1, Math.min(1, Number(score.toFixed(2))));

  let sentiment: Sentiment = "NEUTRAL";
  if (score >= 0.25) sentiment = "POSITIVE";
  else if (score <= -0.25) sentiment = "NEGATIVE";

  return { sentiment, score, signals };
}

/**
 * Agrega o sentimento de uma conversa a partir das mensagens do cliente (inbound),
 * dando mais peso às mensagens mais recentes.
 */
export function aggregateSentiment(
  messageScores: { score: number; direction: "INBOUND" | "OUTBOUND" }[]
): { sentiment: Sentiment; score: number } {
  const inbound = messageScores.filter((m) => m.direction === "INBOUND");
  if (inbound.length === 0) return { sentiment: "NEUTRAL", score: 0 };

  let weightedSum = 0;
  let weightTotal = 0;
  inbound.forEach((m, index) => {
    const weight = index + 1; // mensagens mais recentes pesam mais
    weightedSum += m.score * weight;
    weightTotal += weight;
  });

  const score = Number((weightedSum / weightTotal).toFixed(2));
  let sentiment: Sentiment = "NEUTRAL";
  if (score >= 0.2) sentiment = "POSITIVE";
  else if (score <= -0.2) sentiment = "NEGATIVE";

  return { sentiment, score };
}

/**
 * Sugestões de resposta rápidas baseadas no sentimento (mock).
 * FUTURO: gerar com IA a partir do contexto completo da conversa.
 */
export function suggestReplies(sentiment: Sentiment): string[] {
  switch (sentiment) {
    case "NEGATIVE":
      return [
        "Sinto muito pelo transtorno! Vou priorizar seu atendimento agora mesmo.",
        "Entendo sua frustração. Deixe-me verificar isso imediatamente para você.",
        "Peço desculpas pela demora. Posso te ligar em 5 minutos para resolvermos?",
      ];
    case "POSITIVE":
      return [
        "Que ótimo saber disso! Posso te enviar uma proposta agora?",
        "Fico feliz que tenha gostado! Vamos avançar com o próximo passo?",
        "Perfeito! Já preparo tudo para fecharmos hoje.",
      ];
    default:
      return [
        "Olá! Como posso te ajudar hoje?",
        "Claro! Pode me dar mais detalhes para eu te ajudar melhor?",
        "Entendi. Vou verificar e já te retorno.",
      ];
  }
}
