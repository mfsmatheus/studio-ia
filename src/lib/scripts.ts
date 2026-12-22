/**
 * Estruturas de roteiro universais.
 *
 * Cada estrutura recebe o tema/serviço digitado pelo usuário e devolve um
 * roteiro de 35 a 45s já pronto para edição. Os textos são deliberadamente
 * genéricos de nicho: servem para saúde, imóveis, advocacia, consultoria,
 * estética — o tema é que dá o contexto.
 *
 * O ritmo não é chute: um vídeo gerado em 22/12 com 347 caracteres de
 * roteiro deu 23,13s de narração — 15,0 caracteres por segundo, 2,42
 * palavras por segundo. É dessa medida que saem o teto e o alvo de cada
 * estrutura abaixo.
 *
 * As frases são escritas para DISPARAR motivos diferentes: cada estrutura
 * tem uma enumeração (vira lista), um número com unidade de tempo (vira
 * relógio) e uma palavra de crescimento ou de alerta. Um roteiro que só
 * afirma cai todo no mesmo desenho, e foi exatamente esse o defeito que
 * `ee1969f` consertou do outro lado.
 */

/**
 * O teto do roteiro: 750 caracteres, que a 15,0 caracteres por segundo
 * dão os 50s do limite de cima. Era 400 (~27s) e isso era o teto real da
 * duração do vídeo, não uma folga do textarea.
 */
export const SCRIPT_MAX_LENGTH = 750;
/*
 * ATENCAO: este numero esta em DOIS lugares.
 *
 * O limite que recusa de verdade e o de `create_video_job`, no banco
 * (supabase/migrations/0009_roteiro_mais_longo.sql). Mudar so aqui faz o
 * formulario aceitar um roteiro que o banco vai recusar no clique de
 * gerar — foi o que aconteceu em 22/12 entre `ede5933` e a 0009. Mudou
 * aqui, muda la, e roda a migracao no Supabase.
 */

/**
 * A faixa de duração que um reel deve ter.
 *
 * Não é preferência de estilo: é o pedido explícito de quem usa o
 * produto, em 22/12 — "deixa de 30 a 50 segundos de video". O aviso
 * amarelo do formulário mede por aqui, não por um número solto.
 */
export const SCRIPT_SEGUNDOS = { min: 30, max: 50 } as const;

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
      `Caro é continuar do jeito que está e pagar o dobro lá na frente. ` +
      `O que pesa não é o valor em si: é o que vem junto com ele. ` +
      `Você leva o diagnóstico, o acompanhamento e um plano que cabe na sua rotina. ` +
      `Quem começa agora resolve em 3 meses o que o outro arrasta por anos. ` +
      `E quando chega atrasado, a conta sempre vem maior. ` +
      `Olhando o conjunto, a conta muda completamente. ` +
      `Me manda uma mensagem que eu te mostro em dois minutos.`,
  },
  {
    id: "dica",
    label: "Dica Rápida de Autoridade",
    hint: "Entrega valor em 40s e posiciona você como quem domina o assunto.",
    build: (topic) =>
      `Uma coisa que quase ninguém faz quando o assunto é ${topicOr(topic)}: ` +
      `resolver a causa antes de atacar o sintoma. ` +
      `Quem inverte essa ordem gasta mais e demora mais para ver resultado. ` +
      `O caminho é sempre o mesmo: primeiro o diagnóstico, depois o plano, por último a execução. ` +
      `Pular a primeira etapa é o erro mais comum que eu vejo por aqui. ` +
      `Feito na ordem certa, o resultado começa a aparecer em 4 semanas. ` +
      `Na ordem errada, você recomeça do zero duas ou três vezes. ` +
      `Comece pelo diagnóstico — o resto fica simples. Salva esse vídeo.`,
  },
  {
    id: "convite",
    label: "Convite para Agendamento/Avaliação",
    hint: "Chamada direta para a agenda, com baixo atrito.",
    build: (topic) =>
      `Se você está pensando em ${topicOr(topic)} e não sabe por onde começar, ` +
      `eu abri alguns horários essa semana para uma avaliação sem compromisso. ` +
      `A gente senta, olha o seu caso de perto e monta o caminho junto. ` +
      `Você sai sabendo o que fazer, quanto custa e quanto tempo leva. ` +
      `Sem enrolação e sem promessa que ninguém cumpre depois. ` +
      `São 30 minutos que economizam meses de tentativa e erro. ` +
      `A maioria sai dali com a decisão já tomada. ` +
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
      `Quem entra agora leva a avaliação, o plano e o acompanhamento pelo mesmo valor. ` +
      `A condição vale por 7 dias e não se repete esse mês. ` +
      `Depois disso volta para a tabela normal, sem exceção. ` +
      `Se for para você, chama agora: quando fechar, fecha de verdade.`,
  },
  {
    id: "mito",
    label: "Mito vs. Verdade",
    hint: "Corrige uma crença errada e vira autoridade no mesmo vídeo.",
    build: (topic) =>
      `Mito: ${topicOr(topic)} só serve para quem já está com o problema instalado. ` +
      `Verdade: quem chega antes gasta menos, sofre menos e resolve mais rápido. ` +
      `A espera é o que encarece, porque o problema cresce enquanto você decide. ` +
      `Em 6 meses o que era simples de resolver já virou caro. ` +
      `Prevenir custa uma fração do que custa corrigir depois. ` +
      `Ninguém se arrepende de ter chegado cedo demais. ` +
      `Se tem dúvida se é o seu momento, me pergunta.`,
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

/**
 * Quanto tempo esse roteiro vira de vídeo.
 *
 * 2,42 palavras por segundo, medido num vídeo gerado de verdade em
 * 22/12: 56 palavras de roteiro deram 23,13s de narração. O número
 * anterior era 2,6, chutado — errava 7% para menos, o que num roteiro
 * de 50s seria quase quatro segundos de diferença.
 */
const PALAVRAS_POR_SEGUNDO = 2.42;

export function estimateSeconds(script: string): number {
  const words = script.trim().split(/\s+/).filter(Boolean).length;
  return Math.round(words / PALAVRAS_POR_SEGUNDO);
}
