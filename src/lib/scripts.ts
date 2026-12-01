/**
 * Estruturas de roteiro universais.
 *
 * Cada estrutura recebe o tema/serviço digitado pelo usuário e devolve um
 * roteiro de ~25s (até 400 caracteres) já pronto para edição. Os textos são
 * deliberadamente genéricos de nicho: servem para saúde, imóveis, advocacia,
 * consultoria, estética — o tema é que dá o contexto.
 */

export const SCRIPT_MAX_LENGTH = 400;

export type ScriptStructureId =
  | "objecao"
  | "dica"
  | "convite"
  | "oferta"
  | "mito";

export type ScriptStructure = {
  id: ScriptStructureId;
  label: string;
  hint: string;
  build: (topic: string) => string;
};

/** Usado quando o campo de tema ainda está vazio. */
const FALLBACK_TOPIC = "o seu serviço";

function topicOr(topic: string): string {
  const clean = topic.trim();
  return clean.length > 0 ? clean : FALLBACK_TOPIC;
}

export const SCRIPT_STRUCTURES: ScriptStructure[] = [
  {
    id: "objecao",
    label: "Quebra de Objeção",
    hint: "Desarma o \"é caro\" / \"não é pra mim\" antes da pessoa pensar nisso.",
    build: (topic) =>
      `"${topicOr(topic)} é caro." Eu escuto isso toda semana. ` +
      `Caro é continuar do jeito que está e pagar duas vezes mais lá na frente. ` +
      `Quando você entende o que está incluído, a conta muda completamente. ` +
      `Me manda uma mensagem que eu te mostro em dois minutos.`,
  },
  {
    id: "dica",
    label: "Dica Rápida de Autoridade",
    hint: "Entrega valor em 20s e posiciona você como quem domina o assunto.",
    build: (topic) =>
      `Uma coisa que quase ninguém faz quando o assunto é ${topicOr(topic)}: ` +
      `resolver a causa antes de atacar o sintoma. ` +
      `Quem inverte essa ordem gasta mais e demora mais para ver resultado. ` +
      `Comece pelo diagnóstico — o resto fica simples. Salva esse vídeo.`,
  },
  {
    id: "convite",
    label: "Convite para Agendamento/Avaliação",
    hint: "Chamada direta para a agenda, com baixo atrito.",
    build: (topic) =>
      `Se você está pensando em ${topicOr(topic)} e não sabe por onde começar, ` +
      `eu abri alguns horários essa semana para uma avaliação sem compromisso. ` +
      `A gente olha o seu caso, você sai sabendo exatamente o que fazer. ` +
      `Clica no link e escolhe o melhor horário.`,
  },
  {
    id: "oferta",
    label: "Oferta ou Condição Especial",
    hint: "Condição com prazo claro, sem parecer anúncio barato.",
    build: (topic) =>
      `Essa semana estou com uma condição especial para ${topicOr(topic)}. ` +
      `São poucas vagas, porque é atendimento acompanhado de perto — ` +
      `não dá para fazer isso em escala. ` +
      `Se for para você, chama agora: quando fechar, fecha de verdade.`,
  },
  {
    id: "mito",
    label: "Mito vs. Verdade",
    hint: "Corrige uma crença errada e vira autoridade no mesmo vídeo.",
    build: (topic) =>
      `Mito: ${topicOr(topic)} só serve para quem já está com o problema instalado. ` +
      `Verdade: quem chega antes gasta menos, sofre menos e resolve mais rápido. ` +
      `A espera é o que encarece. Se tem dúvida se é o seu momento, me pergunta.`,
  },
];

export function getScriptStructure(id: string): ScriptStructure | undefined {
  return SCRIPT_STRUCTURES.find((structure) => structure.id === id);
}

/** Garante que o roteiro gerado nunca estoure o limite do textarea. */
export function buildScript(id: ScriptStructureId, topic: string): string {
  const structure = getScriptStructure(id);
  if (!structure) return "";
  const text = structure.build(topic).replace(/\s+/g, " ").trim();
  return text.length <= SCRIPT_MAX_LENGTH ? text : `${text.slice(0, SCRIPT_MAX_LENGTH - 1)}…`;
}

/** ~2,6 palavras por segundo de narração — suficiente para estimar o corte. */
export function estimateSeconds(script: string): number {
  const words = script.trim().split(/\s+/).filter(Boolean).length;
  return Math.round(words / 2.6);
}
