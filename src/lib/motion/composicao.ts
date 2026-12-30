/**
 * Gera a composição HyperFrames do formato "Animação explicativa".
 *
 * Função pura: entra o roteiro já fatiado em cenas com tempo, sai o HTML
 * de um projeto HyperFrames pronto para `hyperframes render`. Nada de I/O
 * aqui — quem baixa a narração e chama o CLI é a rota /api/render/motion.
 *
 * O arquivo é gerado por vídeo e descartado depois, então não segue a
 * regra de "uma cena por sub-composição", que existe para quem vai editar
 * no Studio: ninguém abre estes arquivos à mão.
 */

import {
  motivoDaCena,
  type MotivoDaCena,
  MOTIVO_ALTURA,
  MOTIVO_CAIXA_ALTURA,
  MOTIVO_CAIXA_LARGURA,
  MOTIVO_LARGURA,
  MOTIVO_TOPO,
  MOTIVO_X,
} from "./motivos";
import { cenarioPorId, type CenarioId } from "./cenarios";
import { linhasDaLousa, type LinhaDaLousa } from "./lousa";
import { comAlfa, facesDoLook, lookPorId, type Cores, type LookId } from "./looks";

/** Uma palavra e o segundo em que ela é falada. */
export type Palavra = { texto: string; inicio: number };

export type Cena = {
  palavras: Palavra[];
  inicio: number;
  fim: number;
};

export type EntradaMotion = {
  cenas: Cena[];
  /** Duração da narração em segundos — define o tamanho do filme. */
  duracao: number;
  /** Nome do MP3 dentro de assets/. */
  audio: string;
  /** Qual paleta usar. Ausente = o padrão (Âmbar). */
  look?: LookId | null;
  /** O que fica desenhado atrás do texto. Ausente = o padrão (Horizonte). */
  cenario?: CenarioId | null;
  /*
   * A linha miúda em maiúsculas acima da frase. É o tema que a pessoa
   * digitou na criação — serve de etiqueta editorial e não custa nada a
   * ela, porque o campo já existia.
   */
  etiqueta?: string | null;
  /*
   * Nome do MP4 do avatar dentro de assets/, quando o formato é o palco.
   *
   * Presente, ele reorganiza o quadro inteiro: o filme deixa de ser
   * tipografia sobre fundo e passa a ser uma pessoa falando com a
   * animação em volta. O áudio passa a sair do vídeo, não de um
   * `<audio>` separado — é a mesma voz, e dois elementos tocando a
   * mesma narração sairiam em eco.
   */
  avatar?: string | null;
};

/*
 * A paleta não mora mais aqui: ela vem do look escolhido (./looks). Esta
 * função passou a ser "pura dado um look" em vez de "pura dado o roteiro".
 */

const LARGURA = 1080;
const ALTURA = 1920;

/*
 * Onde o texto pode ficar. A zona segura do TikTok não é uma faixa só:
 * convertida para 1080×1920, ela tem uma banda larga de y=240 a y=840
 * (x de 120 a 960) e, abaixo disso, uma banda estreita que o trilho de
 * botões corta em x=780. Texto centralizado na altura atravessava a banda
 * estreita e encostava nos botões, então ele mora na banda larga.
 */
const FAIXA_TOPO = 240;
const FAIXA_BASE = 840;
/*
 * A faixa do texto quando a cena não tem figura.
 *
 * Com figura, o texto para em y=840 e o desenho ocupa dali para baixo.
 * Sem figura o texto ficava na mesma faixa de 600px e os dois terços de
 * baixo do quadro ficavam vazios — em vídeo vertical isso é quadro
 * jogado fora.
 *
 * Então a faixa desce até 1140 e o corpo da letra passa a ser CALCULADO
 * para encher essa altura (ver corpoDaFrase). Só baixar a base não
 * resolvia nada: o bloco é centrado na faixa, então uma faixa mais alta
 * só re-centrava o mesmo bloco e continuava com vazio em cima e embaixo.
 *
 * A margem sobe para 240 — a linha vive em x=240..840. Abaixo de y=840
 * o trilho de botões do TikTok reclama a partir de ~x=780, então a ponta
 * da linha mais larga passa 60px por ele. É a mesma tolerância que a
 * caixa do motivo já tem (ela vai até x=960), e por isso o bloco solo
 * leva data-layout-allow-safe-zone: a decisão é consciente, não um
 * descuido que o check deixou passar.
 */
const FAIXA_BASE_SOLO = 1140;

/*
 * A LEGENDA do motion, desde a reforma de 21/12.
 *
 * As tres referencias que ele trouxe tem todas a mesma gramatica: uma
 * caixinha de tres ou quatro palavras embaixo, entre 65% e 73% da
 * altura, com uma palavra na cor de destaque — e o meio do quadro
 * inteiro livre para o desenho. O nosso era o contrario: a frase inteira
 * grande no terco de cima e a figura espremida no que sobrava.
 *
 * 1230..1470 sao 64%..77% de 1920. Fica abaixo do limite de y=1200 que o
 * audit de layout aponta, e isso e DELIBERADO: o audit e conservador e
 * as tres referencias, que sao reels publicados, poem a legenda
 * exatamente ai. Por isso a faixa leva data-layout-allow-safe-zone.
 */
const LEGENDA_TOPO = 1230;
const LEGENDA_ALTURA = 240;
/** Onde os pedacos se revezam. O resto da faixa e da pilula. */
const LEGENDA_CAIXA_ALTURA = 168;
const LEGENDA_MARGEM = 140;
/*
 * A etiqueta saiu de dentro da cena e virou elemento do FILME.
 *
 * Ela e o titulo do video: igual em todas as cenas. Dentro da cena, era
 * redesenhada a cada corte junto com todo o resto — e repintar o quadro
 * inteiro a cada 3,5s e exatamente o que as referencias nunca fazem.
 * Uma vez so, parada, ela vira ancora em vez de corte.
 *
 * 23/12 — ELA SAIU DE 150 E FOI PARAR EM 1150, ENTRE DESENHO E LEGENDA.
 *
 * A 150 o audit a reprovava nas TRES plataformas de uma vez: ela estava
 * debaixo da interface de todo mundo.
 *
 * O briefing mandava usar a faixa 410..1610. MEDI, e os dois numeros
 * estao errados. Sondei texto em varias alturas e li o veredito do
 * audit por plataforma:
 *
 *   y220    reprova nas tres
 *   y250    reprova em Reels e Shorts
 *   y270    reprova so em Shorts
 *   y300    passa em todas
 *   y1150   passa em todas
 *   y1200   reprova em Reels e Shorts
 *   y1250   reprova nas tres
 *
 * Ou seja: a faixa de TEXTO e ~300..1200. O teto do briefing e
 * conservador demais em 110px, e o piso dele, 1610, esta QUATROCENTOS
 * pixels dentro da interface dos apps. Tentei por a etiqueta em 1540
 * antes de medir e ela reprovou nas tres de novo, agora por baixo.
 *
 * 1150 e o ultimo degrau que passa em todas. E o lugar tambem resolve o
 * encaixe: ela fica ENTRE o desenho e a legenda, nao disputa espaco com
 * nenhum dos dois, e o desenho perde so 8% de altura em vez dos 22% que
 * a faixa do briefing custaria.
 *
 * A legenda continua em 1230..1470, fora dessa faixa e de proposito:
 * ver o comentario de LEGENDA_TOPO, que cita tres reels publicados.
 * O audit e conservador; a legenda tem licenca, a etiqueta nao precisa.
 */
const ETIQUETA_TOPO = 310;
/*
 * Quantas palavras cabem numa leva. Nas referencias sao tres ou quatro;
 * cinco e o teto porque a sexta ja empurra para uma terceira linha.
 */
const MAX_PALAVRAS_LEGENDA = 5;
const MARGEM_SOLO = 240;
const MARGEM_LATERAL = 200;

/*
 * As faixas do formato palco, de cima para baixo: figura, frase, pessoa.
 *
 * A pessoa ocupa a metade de baixo porque é ali que o rosto fica acima
 * da legenda do app e abaixo da linha de leitura — nas referências o
 * queixo e o microfone saem pelo rodapé e a cara fica na faixa dos 60%.
 *
 * A frase para em 840 e não desce mais: abaixo disso a direita acaba em
 * x≈780 por causa do trilho de botões do TikTok, e frase centralizada
 * não cabe nessa largura. Em cima de uma pessoa também não se escreve:
 * no palco a frase fica ENTRE a figura e o rosto, que é onde as
 * referências põem.
 *
 * E a figura começa em 330 e não mais em cima: Reels e Shorts recuam a
 * zona segura de cima mais que o TikTok, e o texto dos motivos que
 * escrevem (lista, comparação, etapas) reprovava nos três. Forma pode
 * subir; palavra não.
 *
 * O resultado é apertado de propósito. Entre o teto seguro (250) e o
 * rosto (880) cabem figura, frase e pílula e mais nada — por isso o
 * corpo da letra tem teto de 46 e a etiqueta não existe aqui.
 */
const PALCO_MOTIVO_TOPO = 330;
const PALCO_MOTIVO_ALTURA = 300;
const PALCO_FAIXA_TOPO = 650;
const PALCO_FAIXA_BASE = 840;
/*
 * O cartão do avatar sangra para fora pelos lados e por baixo. É a mesma
 * regra que o rodapé de cenário ensinou: com as quatro bordas à vista, o
 * cartão lê como caixa fechada no meio do quadro em vez de a pessoa
 * estar ali. Só os cantos de cima ficam arredondados.
 */
const PALCO_AVATAR_TOPO = 880;
const PALCO_AVATAR_LADO = -40;
const PALCO_AVATAR_SANGRA_BAIXO = 60;

/*
 * A linha de fecho precisa ficar legível. Se a narração acabar logo depois
 * dela, o filme estica além do áudio e segura o último quadro em silêncio
 * — o tempo de ler a chamada antes do vídeo cortar.
 *
 * Contado a partir do INÍCIO da última palavra, não do fim do áudio: é o
 * que garante a chamada inteira na tela. Caiu de 2,6 para 2,0 porque esse
 * trecho é silêncio puro, e num vertical ele é tempo em que a pessoa
 * decide passar o dedo. Dois segundos leem uma chamada curta, que é o que
 * o roteiro deve ter ali.
 */
const MINIMO_LINHA_FINAL = 2.0;

function escapar(texto: string): string {
  return texto
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/** "R$ 4.500", "30%", "2x" — o que vira número grande em vez de palavra. */
function ehNumero(palavra: string): boolean {
  return /\d/.test(palavra);
}

/**
 * Corpo da frase: cai conforme a frase cresce, para não vazar da faixa.
 *
 * Os números são para a banda de 600px de altura por 680 de largura. Com
 * a faixa antiga, do dobro da altura, eles eram maiores — e o texto
 * escorria para baixo da zona segura, em cima dos botões do app.
 */
function corpoDaFrase(
  palavras: Palavra[],
  solo: boolean,
  palco: boolean,
  comPilula: boolean,
): number {
  const caracteres = palavras.reduce((soma, p) => soma + p.texto.length + 1, 0);
  const base =
    caracteres <= 40 ? 84 : caracteres <= 70 ? 68 : caracteres <= 110 ? 56 : 46;

  /*
   * No palco a frase divide o quadro com a figura em cima e a pessoa
   * embaixo, e sobram 190px de faixa em vez de 600. Com o corpo do
   * motion ela estourava para baixo e ia parar atrás do cartão do
   * avatar, levando junto a pílula de chamada.
   *
   * Aqui o corpo é CALCULADO, não um teto fixo: com teto, frase curta
   * ficava do tamanho de frase longa e frase longa estourava mesmo
   * assim. A conta é a mesma do bloco solo (área sobre caracteres, com
   * a penalidade de 1,7 pela quebra em palavra inteira), e o teto de 46
   * só impede que frase de três palavras vire cartaz.
   *
   * A pílula só existe na última cena, então só ela paga os 70px.
   */
  if (palco) {
    const altura = PALCO_FAIXA_BASE - PALCO_FAIXA_TOPO - (comPilula ? 70 : 0);
    const largura = LARGURA - MARGEM_LATERAL * 2;
    return Math.floor(
      Math.max(
        30,
        Math.min(base, 46, Math.sqrt((1.4545 * altura * largura) / (Math.max(caracteres, 1) * 1.7))),
      ),
    );
  }

  if (!solo) return base;

  /*
   * Sem figura, o texto é tudo o que a cena tem, e o corpo deixa de ser
   * um degrau de tabela: é resolvido para ENCHER a faixa.
   *
   * Com largura L, altura H e C caracteres, uma linha leva L/(0.55·F)
   * caracteres e a altura ocupada é 1.25·F por linha. Igualando à faixa
   * e isolando o corpo sai F = raiz(1.4545·H·L/C).
   *
   * Só que a conta mente para cima: a linha quebra em palavra inteira,
   * então "O cartório cobra uma taxa pequena por isso" não ocupa 5.3
   * linhas e sim 7 — a primeira delas com a palavra "O" sozinha. Medido
   * no quadro, o texto estourava a faixa por cima e empurrava a etiqueta
   * para fora. O 1.7 corrige isso, e é empírico mesmo.
   *
   * Dois tetos em cima disso: a maior palavra tem que caber na linha
   * (senão "regularização" vaza para fora do quadro), e 130px de corpo,
   * porque frase de três palavras não precisa virar cartaz.
   */
  const caracteres2 = Math.max(caracteres, 1);
  const largura = LARGURA - MARGEM_SOLO * 2;
  const altura = FAIXA_BASE_SOLO - FAIXA_TOPO;
  const maior = palavras.reduce((max, p) => Math.max(max, p.texto.length), 1);

  return Math.floor(
    Math.min(
      Math.sqrt((1.4545 * altura * largura) / (caracteres2 * 1.7)),
      largura / (maior * 0.56),
      130,
    ),
  );
}

/*
 * A pílula de chamada.
 *
 * A última frase do roteiro quase sempre pede alguma coisa — "salve este
 * vídeo", "comenta aqui", "segue para mais". Falada, a ordem passa em
 * dois segundos; escrita na pílula do quadro que congela, ela fica na
 * tela enquanto a pessoa decide. É o fecho dos dois reels de referência.
 *
 * O rótulo sai do PRÓPRIO roteiro, não de uma lista de chamadas prontas:
 * estampar "LINK NA BIO" num vídeo que não tem link é pôr palavra na
 * boca de quem escreveu. Se a última cena não pede nada, não há pílula.
 */
const ICONE_MARCADOR = '<path d="M7 3h10v18l-5-4-5 4z" />';
const ICONE_BALAO = '<path d="M4 5h16v11H9l-5 4z" />';
const ICONE_AVIAO = '<path d="M22 2 2 9l9 4 4 9z" /><path d="M22 2 11 13" />';
const ICONE_MAIS = '<path d="M12 5v14" /><path d="M5 12h14" />';
const ICONE_CONFERE = '<path d="M4 13l5 5L20 6" />';
const ICONE_SETA = '<path d="M4 12h14" /><path d="M13 6l6 6-6 6" />';

/*
 * `gemeos` são os ícones do motivo que dizem a MESMA coisa que a pílula.
 *
 * Saiu assim em produção: "Salve este vídeo antes da sua próxima
 * proposta" fechava com um marcador dentro da pílula e o mesmo marcador
 * de novo, grande, como motivo logo abaixo. A cena gastava dois elementos
 * para dizer uma coisa só. Quando isso acontece, quem cede é a pílula: o
 * desenho grande é a massa que preenche o quadro, e a pílula continua
 * lendo como botão só com a borda e as maiúsculas.
 */
const CHAMADAS: { teste: RegExp; icone: string; gemeos: string[] }[] = [
  { teste: /^(salv|guard)/, icone: ICONE_MARCADOR, gemeos: ["bookmark"] },
  { teste: /^(coment|responda|responde)/, icone: ICONE_BALAO, gemeos: ["message-circle"] },
  {
    teste: /^(compartilh|envi|mand|encaminh|chama|chame)/,
    icone: ICONE_AVIAO,
    gemeos: ["mail", "message-circle", "link", "phone"],
  },
  { teste: /^(segu|siga|inscrev|ativ)/, icone: ICONE_MAIS, gemeos: ["bell", "users", "user"] },
  {
    teste: /^(marqu|marca|agend|anot|lembr)/,
    icone: ICONE_CONFERE,
    gemeos: ["calendar", "circle-check", "list-checks", "clock"],
  },
  {
    teste: /^(cliqu|clica|link|acess|baix|abra|abre|pede|peça)/,
    icone: ICONE_SETA,
    gemeos: ["link"],
  },
];

/*
 * Onde o rótulo para. Conjunção e "se/quando/caso" começam outra coisa — a
 * segunda ordem da frase, ou a condição dela — e na pílula só cabe uma. O
 * teto de três palavras é o que impede um pedaço de oração de virar
 * chamada: "comenta aqui se quer o modelo" vira COMENTA AQUI, não
 * "COMENTA AQUI SE QUER O".
 */
const EMENDAS =
  /^(e|ou|mas|que|porque|pois|então|se|quando|caso|antes|depois|quem|qual|quais|onde|como|quanto)$/;
/*
 * Nenhum rótulo termina em preposição ou artigo. Sem isto, "manda para
 * quem precisa saber" para em "quem" e estampa MANDA PARA — meia ordem.
 * Aparado, vira MANDA, que é a ordem inteira.
 */
const FUNCIONAIS = /^(para|pra|de|do|da|dos|das|no|na|nos|nas|em|com|ao|aos|à|às|a|o|os|as|por|até)$/;
const PALAVRAS_ROTULO = 3;
const LIMITE_ROTULO = 26;

function chamadaDaCena(
  cena: Cena,
): { rotulo: string; icone: string; gemeos: string[]; quando: number } | null {
  for (let i = 0; i < cena.palavras.length; i++) {
    const nua = cena.palavras[i].texto.toLowerCase().replace(/[^a-záàâãéêíóôõúç]/g, "");
    const familia = CHAMADAS.find((c) => c.teste.test(nua));
    if (!familia) continue;

    const partes: string[] = [];
    for (let j = i; j < cena.palavras.length; j++) {
      const bruta = cena.palavras[j].texto;
      const limpa = bruta.replace(/[.,;:!?]+$/, "");
      if (j > i && EMENDAS.test(limpa.toLowerCase())) break;
      if (partes.length >= PALAVRAS_ROTULO) break;
      if ([...partes, limpa].join(" ").length > LIMITE_ROTULO) break;
      partes.push(limpa);
      if (/[.,;:!?]$/.test(bruta)) break;
    }
    while (partes.length > 1 && FUNCIONAIS.test(partes[partes.length - 1].toLowerCase())) {
      partes.pop();
    }
    if (partes.length === 0) continue;

    return {
      rotulo: partes.join(" ").toUpperCase(),
      icone: familia.icone,
      gemeos: familia.gemeos,
      quando: cena.palavras[i].inicio,
    };
  }
  return null;
}

/*
 * As fagulhas.
 *
 * Posições e tempos saem de um gerador congruente com semente fixa, não
 * de Math.random: o render tem que dar o mesmo filme toda vez que rodar,
 * e número sorteado em tempo de execução faria cada quadro do mesmo
 * instante sair diferente.
 *
 * Cada fagulha faz UMA travessia, sem repeat. É o que torna o efeito
 * seguro quando o runtime busca um quadro qualquer da linha do tempo em
 * vez de tocar do começo.
 */
const FAGULHAS = 22;

function fagulhasDoFilme(duracao: number): { marcacao: string; tweens: string } {
  let semente = 20261203;
  const sorteio = () => {
    semente = (semente * 1664525 + 1013904223) % 4294967296;
    return semente / 4294967296;
  };

  const spans: string[] = [];
  const linhas: string[] = [];

  for (let i = 0; i < FAGULHAS; i += 1) {
    const x = 4 + sorteio() * 92;
    const tamanho = 7 + sorteio() * 9;
    const brilho = 0.55 + sorteio() * 0.35;
    const subida = 5 + sorteio() * 7;
    const quando = sorteio() * duracao - sorteio() * subida;
    const desvio = (sorteio() - 0.5) * 120;

    spans.push(
      `<span id="fg${i}" style="left: ${x.toFixed(2)}%; width: ${tamanho.toFixed(
        1,
      )}px; height: ${tamanho.toFixed(1)}px"></span>`,
    );

    const t = Math.max(0, quando);
    const resto = Math.max(1.5, Math.min(subida, duracao - t));

    linhas.push(
      `  tl.fromTo("#fg${i}", { y: 0, x: 0 }, { y: -${ALTURA + 80}, x: ${desvio.toFixed(
        0,
      )}, duration: ${resto.toFixed(3)}, ease: "none", immediateRender: false }, ${t.toFixed(3)});`,
      `  tl.fromTo("#fg${i}", { opacity: 0 }, { opacity: ${brilho.toFixed(
        2,
      )}, duration: ${(resto * 0.2).toFixed(
        3,
      )}, ease: "none", immediateRender: false }, ${t.toFixed(3)});`,
      `  tl.to("#fg${i}", { opacity: 0, duration: ${(resto * 0.45).toFixed(
        3,
      )}, ease: "none" }, ${(t + resto * 0.55).toFixed(3)});`,
    );
  }

  return { marcacao: spans.join("\n          "), tweens: linhas.join("\n") };
}

/**
 * Quebra a fala da cena em levas do tamanho de uma legenda.
 *
 * Quebra em pontuacao antes de quebrar por contagem: "Mae... Ceia...
 * Churrasco..." tem que virar tres levas, nao uma leva de cinco
 * palavras, porque e assim que a narracao as diz. Leva de uma palavra
 * sozinha no fim volta para a anterior — orfa na tela le como defeito.
 */
function pedacosDaLegenda(palavras: Palavra[]): { de: number; ate: number }[] {
  const pedacos: { de: number; ate: number }[] = [];
  let de = 0;

  for (let i = 0; i < palavras.length; i++) {
    const fecha = /[.,;:!?\u2026]$/.test(palavras[i].texto);
    const cheio = i - de + 1 >= MAX_PALAVRAS_LEGENDA;
    if (fecha || cheio || i === palavras.length - 1) {
      pedacos.push({ de, ate: i + 1 });
      de = i + 1;
    }
  }

  /*
   * Leva de uma palavra sozinha e defeito de tela, em qualquer posicao.
   * "Em vez de contratar mais" / "gente," dava uma leva inteira so com
   * "gente," no meio do quadro. Ela volta para a leva anterior (ou para
   * a seguinte, se for a primeira), mesmo que isso passe de cinco: seis
   * palavras curtas cabem, uma palavra sozinha nao se explica.
   */
  for (let k = pedacos.length - 1; k >= 0; k--) {
    if (pedacos[k].ate - pedacos[k].de > 1) continue;
    if (k > 0) {
      pedacos[k - 1].ate = pedacos[k].ate;
      pedacos.splice(k, 1);
    } else if (pedacos.length > 1) {
      pedacos[1].de = pedacos[0].de;
      pedacos.splice(0, 1);
    }
  }

  return pedacos;
}

/**
 * O corpo de uma leva.
 *
 * Degrau de tabela e nao conta de area: a legenda nao enche faixa
 * nenhuma, ela e uma caixinha de tamanho constante embaixo do desenho.
 * Variar muito o corpo entre levas faria a legenda pular de tamanho a
 * cada tres palavras.
 */
function corpoDaLegenda(palavras: Palavra[]): number {
  const caracteres = palavras.reduce((n, p) => n + p.texto.length + 1, -1);
  return caracteres <= 18 ? 64 : caracteres <= 30 ? 58 : 50;
}

/**
 * Um desenho pode atravessar varias cenas, e e essa a reforma.
 *
 * Nas tres referencias nao ha UM corte em 162 segundos: o mundo fica e
 * as coisas entram nele. Aqui o desenho morava dentro da cena, entao
 * sumia e voltava a cada 3,5s junto com o texto — o quadro inteiro era
 * repintado, que e a definicao de corte.
 *
 * Agora ele tem clipe proprio, com tempo proprio, e dura enquanto durar
 * o assunto. Duas coisas o fazem durar:
 *
 * 1. Cena cujo argumento nenhum motivo sabe desenhar (o antigo "solo")
 *    nao apaga o quadro: ela HERDA o desenho que ja estava la. Antes
 *    ficava um buraco no meio com uma legenda pequena embaixo.
 * 2. Duas cenas seguidas que pedem o mesmo desenho com os mesmos dados
 *    viram UM trecho. Redesenhar o mesmo icone pisca, e piscar le como
 *    defeito.
 */
/*
 * Quanto tempo um mesmo desenho pode ficar no ar sem ser reencenado.
 *
 * 5,2s sai da medicao das referencias: nelas o desenho muda de estado a
 * cada 4 a 6 segundos. Abaixo de 4 a troca come a frase; acima de 6 o
 * quadro volta a parecer parado.
 */
const PERMANENCIA_MAX = 5.2;
/** O quanto o trecho novo entra por cima do velho, para nao piscar. */
const SOBREPOSICAO_DO_TRECHO = 0.5;

/*
 * A saida de um desenho.
 *
 * Enquanto quase toda cena herdava o desenho anterior, a troca era rara
 * e o corte seco nao incomodava. Com cada frase desenhando a sua, um
 * roteiro de 24s troca seis vezes — e a medicao mostrou cinco cortes
 * secos a limiar 0,15, contra tres no video anterior. O trecho agora
 * fica no ar um pouco alem da sua ultima cena, sumindo, e o seguinte ja
 * esta entrando por baixo: cruzamento, nao corte.
 *
 * So opacidade. O `hw-boil` e dono de x/y/rotation do mesmo elemento e
 * reescreve os tres a cada quadro — uma saida que mexesse na posicao
 * seria sobrescrita no quadro seguinte.
 */
const SAIDA_DO_TRECHO = 0.45;

type TrechoDoMotivo = {
  escolha: MotivoDaCena;
  inicio: number;
  fim: number;
  /** Se este trecho sai sumindo (todos menos o ultimo do filme). */
  sai?: boolean;
};

function trechosDoMotivo(cenas: Cena[]): {
  trechos: TrechoDoMotivo[];
  porCena: number[];
} {
  const trechos: TrechoDoMotivo[] = [];
  const porCena: number[] = [];
  const chave = (e: MotivoDaCena) => `${e.motivo.id}|${JSON.stringify(e.dados)}`;

  for (const cena of cenas) {
    const propria = motivoDaCena(cena);
    const atual = trechos[trechos.length - 1];

    /*
     * Dois trechos seguidos nunca saem no mesmo arranjo.
     *
     * A variante sai de um hash da frase, o que e certo — o desenho tem
     * que ser funcao pura da entrada. Mas hash nao sabe o que veio
     * antes, e num par de frases ele repete metade das vezes: no roteiro
     * de estetica as duas cenas sem forma cairam ambas no arranjo 1 do
     * `foco`, uma atras da outra. Aqui, e so aqui, existe o vizinho —
     * entao e aqui que a alternancia e garantida. Continua
     * deterministico: o mesmo roteiro da sempre o mesmo video.
     */
    if (
      atual &&
      atual.escolha.motivo.id === propria.motivo.id &&
      /*
       * So quando as duas cenas JA sao trechos diferentes. Duas cenas
       * que pedem o mesmo desenho com os mesmos dados viram um trecho
       * so, de proposito (redesenhar o mesmo icone pisca) — virar a
       * variante delas quebraria essa juncao em dois piscos.
       */
      chave(atual.escolha) !== chave(propria) &&
      ((atual.escolha.dados.variante ?? 0) % 2) === ((propria.dados.variante ?? 0) % 2)
    ) {
      propria.dados = { ...propria.dados, variante: (propria.dados.variante ?? 0) + 1 };
    }
    /*
     * Toda cena desenha, desde 22/12.
     *
     * Havia aqui um `desenha` que pulava as cenas do motivo `repouso`,
     * que nao desenhava nada. O efeito real daquilo nao era a cena
     * ficar so com texto: era o desenho da cena ANTERIOR ficar parado
     * na tela, porque a cena sem desenho caia na heranca la embaixo.
     * Num video de 23s a mesma lista de tres barras segurou 14 deles
     * por esse caminho. O lugar do repouso hoje e o `foco`.
     */
    const novo = !atual || chave(atual.escolha) !== chave(propria);

    if (novo) {
      trechos.push({ escolha: propria, inicio: cena.inicio, fim: cena.fim });
    } else if (atual && cena.fim - atual.inicio > PERMANENCIA_MAX) {
      /*
       * Teto de permanencia.
       *
       * Antes de 22/12 a heranca esticava o trecho sem limite nenhum, e
       * um video gerado mostrou no que isso da: a mesma lista de tres
       * barras ficou 16 dos 26 segundos na tela. Cena sem gatilho herda
       * o desenho anterior, e cinco cenas seguidas sem gatilho herdavam
       * todas.
       *
       * O trecho agora e REENCENADO: fecha onde estava e abre outro,
       * igual, um pouco antes — a sobreposicao faz os dois desenhos se
       * cruzarem em vez de piscar, e como a face do look alterna por
       * trecho (veja `faces` abaixo), a cor da cena vira junto. Mesmo
       * desenho, outra encenacao.
       */
      trechos.push({
        escolha: atual.escolha,
        inicio: Math.max(atual.inicio + 0.6, cena.inicio - SOBREPOSICAO_DO_TRECHO),
        fim: cena.fim,
      });
    } else if (atual) {
      atual.fim = cena.fim;
    }

    porCena.push(trechos.length - 1);
  }

  /* O ultimo nao sai: ele termina com o filme. */
  for (let i = 0; i < trechos.length - 1; i += 1) {
    trechos[i].fim += SAIDA_DO_TRECHO;
    trechos[i].sai = true;
  }

  return { trechos, porCena };
}

/*
 * A LOUSA
 *
 * Um clipe so, que entra na primeira linha e nao sai mais. As linhas
 * dentro dele nascem uma a uma e ficam — e esse "ficam" e a coisa
 * inteira. O motor trocava de desenho a cada cena e o espectador nunca
 * via a conta montada; aqui ele ve.
 *
 * Por que isto NAO e um motivo a mais: motivo vive dentro de um clipe
 * com data-start e data-duration da sua cena, entao sai quando a cena
 * acaba, por construcao. A lousa precisa durar ate o fim do filme e
 * receber conteudo de VARIAS cenas. Sao coisas diferentes.
 */
const LOUSA_ALTURA_LINHA = 168;
const LOUSA_FOLGA = 24;

/*
 * A lousa e MAIS ESTREITA que a caixa do desenho, e isso foi medido,
 * nao escolhido.
 *
 * Com a largura do desenho (960 a partir de x=60) o audit reprovou em
 * tres frentes: a bolinha do numero na borda ESQUERDA do TikTok, e o
 * texto das linhas 2 e 3 na borda DIREITA do Shorts e do TikTok. Forma
 * o audit perdoa; TEXTO nao, e a lousa e feita de texto.
 *
 * 170/740 e o que passou nas tres plataformas com o corpo ainda
 * legivel. Nao arredondei para 150 ou 200: foi o valor medido.
 */
const LOUSA_X = 170;
const LOUSA_LARGURA = 700;

function parteDestacada(texto: string, destaque: string | null): string {
  if (!destaque) return escapar(texto);
  const corte = texto.indexOf(destaque);
  if (corte < 0) return escapar(texto);
  return (
    escapar(texto.slice(0, corte)) +
    '<em class="lousa-forte">' +
    escapar(destaque) +
    "</em>" +
    escapar(texto.slice(corte + destaque.length))
  );
}

function marcacaoDaLousa(linhas: LinhaDaLousa[], total: number): string {
  const inicio = linhas[0].inicio;
  const corpo = linhas
    .map(
      (l, i) =>
        `          <div class="lousa-linha" id="ll${l.ordem}" style="top:${
          i * (LOUSA_ALTURA_LINHA + LOUSA_FOLGA)
        }px">
            <span class="lousa-ordem">${l.ordem}</span>
            <p class="lousa-texto">${parteDestacada(l.texto, l.destaque)}</p>
          </div>`,
    )
    .join("\n");

  return `      <div
        class="clip"
        id="lousa"
        data-start="${inicio.toFixed(3)}"
        data-duration="${Math.max(0.1, total - inicio).toFixed(3)}"
        data-track-kind="graphics"
      >
        <div id="lousa-caixa">
${corpo}
        </div>
      </div>`;
}

/*
 * A pilha se RECENTRA conforme cresce.
 *
 * Ancorada no topo, a lousa com uma linha so deixava dois tercos do
 * quadro vazios — o defeito que o Matheus ja tinha reclamado antes, com
 * outras palavras ("preenche o quadro"). Ancorada embaixo, as linhas
 * antigas subiriam para fora.
 *
 * Centrada, o bloco ocupa o meio da faixa em QUALQUER contagem, e o
 * acrescimo de cada linha empurra as outras meia altura para cima. Esse
 * empurrao e legivel: diz que a conta esta crescendo.
 */
function deslocamentoDaPilha(quantas: number): number {
  const alturaDaPilha = quantas * LOUSA_ALTURA_LINHA + (quantas - 1) * LOUSA_FOLGA;
  return Math.max(0, (MOTIVO_CAIXA_ALTURA - alturaDaPilha) / 2);
}

function tweensDaLousa(linhas: LinhaDaLousa[]): string {
  /*
   * immediateRender: false em todas, como no resto do arquivo. Sem ele
   * o GSAP aplica o estado inicial na construcao e a linha 3 apareceria
   * no quadro 0 com opacidade 0 — que ate seria o certo aqui, mas o
   * mesmo descuido em y ja custou depuracao neste projeto, entao a
   * regra vale sem excecao.
   */
  const entradas = linhas.map(
    (l) =>
      `  tl.fromTo("#ll${l.ordem}", { opacity: 0, y: 26 }, { opacity: 1, y: 0, duration: 0.42, ease: "back.out(1.4)", immediateRender: false }, ${l.inicio.toFixed(
        3,
      )});`,
  );

  /*
   * O primeiro deslocamento e `set`, nao `fromTo`: na hora em que a
   * lousa abre nao ha de onde animar, e um tween ali faria a unica
   * linha existente deslizar meio quadro sem motivo.
   */
  const recentra = linhas.map((l, i) =>
    i === 0
      ? `  tl.set("#lousa-caixa", { y: ${deslocamentoDaPilha(1).toFixed(1)} }, ${l.inicio.toFixed(3)});`
      : `  tl.to("#lousa-caixa", { y: ${deslocamentoDaPilha(i + 1).toFixed(
          1,
        )}, duration: 0.42, ease: "power2.out" }, ${l.inicio.toFixed(3)});`,
  );

  return [...recentra, ...entradas].join("\n");
}

function marcacaoDoMotivo(trecho: TrechoDoMotivo, indice: number): string {
  return `      <div
        class="clip motivo-clipe"
        data-start="${trecho.inicio.toFixed(3)}"
        data-duration="${(trecho.fim - trecho.inicio).toFixed(3)}"
        data-track-kind="graphics"
      >
        <svg id="m${indice}tela" class="cena-motivo" viewBox="0 0 ${MOTIVO_LARGURA} ${MOTIVO_ALTURA}" fill="none">
          ${trecho.escolha.motivo.marcacao(`m${indice}`, trecho.escolha.dados)}
        </svg>
      </div>`;
}

function tweensDoMotivo(trecho: TrechoDoMotivo, indice: number): string {
  /*
   * O boil vai no SVG do trecho, nao nas pecas dentro dele. Duas razoes:
   * o svg nao tem tween nenhum seu, entao nao briga com entrada alguma
   * (a fonte avisa que o boil toma conta de x/y/rotation do alvo); e,
   * e o seed e o MESMO para todos os trechos, de proposito. Cada trecho
   * registra o seu com um alvo so, entao o indice da peca e sempre 0;
   * com o seed igual, dois trechos do mesmo desenho que se cruzam numa
   * reencenacao caem na MESMA pose, e o cruzamento para de duplicar o
   * texto. Seed por trecho (a primeira versao disto) traz o fantasma de
   * volta. Trechos vizinhos tremem em uniformidade, mas sao desenhos
   * diferentes: ninguem ve.
   *
   * Em elemento HTML (e o <svg> e um) a origem de transform ja e o
   * centro, mas ela vai declarada mesmo assim: neste projeto origem
   * implicita em rotacao ja custou tres depuracoes.
   */
  const boil = `  hwBoil(tl, "#m${indice}tela", { amp: 1.6, rot: 0.4, frameDrop: 3, seed: 7 });`;

  /*
   * A entrada, o outro lado do cruzamento.
   *
   * Sem ela a saida sozinha nao resolvia: medido, 5 cortes a limiar
   * 0,15 na faixa do desenho, com e sem saida. A causa e que as pecas
   * de dentro entram com `immediateRender: false`, entao no instante em
   * que o clipe fica visivel elas ainda estao no estado natural — o
   * desenho inteiro aparece de uma vez no primeiro quadro e so entao
   * comeca a animar. Levando a opacidade para o SVG do trecho, o clipe
   * nasce transparente e sobe por cima do anterior, que desce.
   */
  const entrada = `\n  tl.fromTo("#m${indice}tela", { opacity: 0 }, { opacity: 1, duration: ${SAIDA_DO_TRECHO.toFixed(
    2,
  )}, ease: "power2.out", immediateRender: false }, ${trecho.inicio.toFixed(3)});`;

  const saida = trecho.sai
    ? /* fromTo com immediateRender false, como todo o resto do arquivo:
         um `to` solto so descobre o valor inicial quando renderiza pela
         primeira vez, e sob busca quadro a quadro isso nao e confiavel. */
      `\n  tl.fromTo("#m${indice}tela", { opacity: 1 }, { opacity: 0, duration: ${SAIDA_DO_TRECHO.toFixed(
        2,
      )}, ease: "power2.in", immediateRender: false }, ${(
        trecho.fim - SAIDA_DO_TRECHO
      ).toFixed(3)});`
    : "";

  return `${boil}${entrada}${saida}\n${trecho.escolha.motivo.tweens(
    `m${indice}`,
    trecho.inicio,
    trecho.fim - trecho.inicio,
    trecho.escolha.dados,
  )}`;
}

function marcacaoDaCena(
  cena: Cena,
  indice: number,
  ultima: boolean,
  palco: boolean,
  escolha: MotivoDaCena,
  temFigura: boolean,
): string {
  const { dados } = escolha;

  /*
   * Cena sem figura agora so acontece ANTES do primeiro desenho do
   * filme: dali em diante toda cena ou traz um desenho ou herda o
   * anterior. Ver trechosDoMotivo.
   */
  /*
   * No palco não existe cena solo: quem segura o quadro quando nenhum
   * motivo sabe desenhar a frase é a pessoa falando. A faixa alta do
   * solo desceria a frase até y=1140, em cima da cara dela.
   */
  const solo = !temFigura && !palco;
  const chamada = ultima ? chamadaDaCena(cena) : null;
  const corpo = corpoDaFrase(cena.palavras, solo, palco, chamada !== null);
  // Pílula e motivo dizendo a mesma coisa: a pílula larga o ícone.
  const repeteOMotivo = Boolean(chamada && dados.icone && chamada.gemeos.includes(dados.icone.chave));

  const spans = cena.palavras.map((palavra, i) => {
    const destaque = ehNumero(palavra.texto) ? " palavra--destaque" : "";
    return `<span class="palavra${destaque}" id="c${indice}p${i}">${escapar(palavra.texto)}</span>`;
  });

  /*
   * No motion a fala vira LEVAS de tres a cinco palavras que se revezam
   * na caixinha de baixo; no palco continua sendo a frase inteira na
   * faixa do meio, porque la quem carrega o quadro e a pessoa e a faixa
   * tem 190px de altura.
   */
  const blocoFrase = palco
    ? `<p class="frase">
              ${spans.join("\n            ")}
            </p>`
    : `<div class="legenda-caixa">
              ${pedacosDaLegenda(cena.palavras)
                .map(
                  (pedaco, k) =>
                    `<p class="legenda" id="c${indice}L${k}" style="font-size: ${corpoDaLegenda(
                      cena.palavras.slice(pedaco.de, pedaco.ate),
                    )}px">${spans.slice(pedaco.de, pedaco.ate).join(" ")}</p>`,
                )
                .join("\n              ")}
            </div>`;

  return `      <div
        class="clip cena"
        id="cena${indice}"
        data-start="${cena.inicio.toFixed(3)}"
        data-duration="${(cena.fim - cena.inicio).toFixed(3)}"
        data-track-kind="graphics"
      >
        <div class="cena-interna" id="cena${indice}i">
          ${ultima ? `<div class="estouro" id="estouro${indice}"></div>` : ""}
          <div class="${palco ? "cena-texto" : "legenda-faixa"}"${
            palco ? ` style="font-size: ${corpo}px"` : " data-layout-allow-safe-zone"
          }>
            ${blocoFrase}
            ${
              chamada
                ? `<div class="chamada" id="chamada${indice}">
              ${
                repeteOMotivo
                  ? ""
                  : `<svg viewBox="0 0 24 24" fill="none">${chamada.icone}</svg>`
              }
              <span>${escapar(chamada.rotulo)}</span>
            </div>`
                : ""
            }
          </div>
        </div>
      </div>`;
}

function tweensDaCena(
  cena: Cena,
  indice: number,
  ultima: boolean,
  face: Cores,
  palco: boolean,
): string {
  const linhas: string[] = [];
  const duracao = cena.fim - cena.inicio;
  const inicio = cena.inicio.toFixed(3);

  /*
   * A face da cena. Trocar as três variáveis no `html` repinta tudo de
   * uma vez — texto, etiqueta, pílula, preenchimento dos motivos e a
   * última camada do cenário, que é `var(--fundo)`. É o que faz a troca
   * sair coerente em vez de meia pintada.
   *
   * `fromTo` de valor CONSTANTE cobrindo a cena inteira, não `set`: o
   * set de duração zero não é reaplicado quando a cauda do filme é
   * redesenhada, e o filme inteiro sairia na face da última cena. Com o
   * valor igual nas duas pontas a troca é corte seco, sem mistura.
   * Conferido por snapshot antes de escrever isto: a custom property
   * sobrevive ao seek.
   */
  const cores = `"--fundo": "${face.fundo}", "--texto": "${face.texto}", "--destaque": "${face.destaque}"`;
  linhas.push(
    `  tl.fromTo("html", { ${cores} }, { ${cores}, duration: ${duracao.toFixed(3)}, ease: "none", immediateRender: false }, ${inicio});`,
  );

  /*
   * A primeira cena não entra com fade: o frame 0 é a miniatura do vídeo
   * no feed, e uma miniatura de fundo liso não segura ninguém. Ela já
   * começa no lugar.
   */
  const abertura = indice === 0;

  /*
   * `immediateRender: false` em todo fromTo: um fromTo aplica o estado
   * inicial na construção da timeline, e sem isso a cena fica pintada no
   * quadro desde o primeiro frame do filme.
   */
  if (!abertura) {
    linhas.push(
      `  tl.fromTo("#cena${indice}i", { y: 48, opacity: 0 }, { y: 0, opacity: 1, duration: 0.42, ease: "power3.out", immediateRender: false }, ${inicio});`,
    );
  }
  /*
   * A última cena não sai: o filme acaba nela, e o quadro congelado com a
   * chamada na tela é o que o espectador lê antes de passar o dedo. Sair
   * com fade deixaria o fim no fundo vazio.
   */
  if (ultima) {
    /*
     * O estouro abre junto com a última cena e fica. É o fecho dos vídeos
     * de referência: a luz cresce atrás do desenho e o quadro congela
     * aceso, em vez de parar num ícone sozinho no escuro.
     */
    linhas.push(
      `  tl.fromTo("#estouro${indice}", { opacity: 0, scale: 0.5 }, { opacity: 1, scale: 1, duration: 1.1, ease: "power2.out", immediateRender: false }, ${(
        cena.inicio + 0.1
      ).toFixed(3)});`,
    );

    /*
     * A pílula sobe no segundo em que o verbo é falado, não no começo da
     * cena: a ordem escrita chega junto com a ordem dita.
     */
    const chamada = chamadaDaCena(cena);
    if (chamada) {
      linhas.push(
        `  tl.fromTo("#chamada${indice}", { opacity: 0, y: 22, scale: 0.94 }, { opacity: 1, y: 0, scale: 1, duration: 0.5, ease: "back.out(1.6)", immediateRender: false }, ${Math.max(
          cena.inicio + 0.2,
          chamada.quando,
        ).toFixed(3)});`,
      );
    }
  }

  if (!ultima) {
    linhas.push(
      `  tl.to("#cena${indice}i", { y: -28, opacity: 0, duration: 0.3, ease: "power2.in" }, ${(cena.fim - 0.3).toFixed(3)});`,
    );
  }

  /*
   * Cada palavra entra no segundo em que é falada. É isto que faz o texto
   * acompanhar a voz, em vez de a frase inteira aparecer junto com a cena.
   */
  /*
   * O tempo nunca anda para trás. O alinhamento às vezes devolve uma
   * palavra curta ("cada", "de") com início menor que o da anterior, e
   * como cada palavra acende sozinha isso aparecia como uma palavra
   * apagada no meio de uma frase já acesa — lê como defeito, não como
   * animação.
   */
  let anterior = cena.inicio;
  /*
   * Os tempos saem antes do laço porque a caixa do karaokê precisa saber
   * onde a PRÓXIMA palavra começa: ela acende numa e apaga na outra.
   */
  const quandos = cena.palavras.map((palavra) => {
    const bruto = Math.min(Math.max(palavra.inicio, cena.inicio), cena.fim - 0.12);
    const quando = Math.max(bruto, anterior);
    anterior = quando;
    return quando;
  });

  /*
   * As levas da legenda se revezam na caixinha de baixo: a seguinte
   * acende um pouco antes de a anterior apagar, senao a caixa pisca
   * vazia entre duas e o olho le isso como corte.
   *
   * A primeira leva acende com a cena, nao com a primeira palavra: no
   * frame em que a cena entra a legenda ja tem que estar la.
   */
  if (!palco) {
    const pedacos = pedacosDaLegenda(cena.palavras);

    pedacos.forEach((pedaco, k) => {
      const entra = k === 0 ? cena.inicio : Math.max(cena.inicio, quandos[pedaco.de] - 0.08);
      linhas.push(
        `  tl.fromTo("#c${indice}L${k}", { opacity: 0 }, { opacity: 1, duration: 0.22, ease: "power2.out", immediateRender: false }, ${entra.toFixed(
          3,
        )});`,
      );

      const proximo = pedacos[k + 1];
      if (proximo) {
        const sai = Math.max(entra + 0.25, quandos[proximo.de] - 0.16);
        linhas.push(
          `  tl.to("#c${indice}L${k}", { opacity: 0, duration: 0.14, ease: "power2.in" }, ${sai.toFixed(
            3,
          )});`,
        );
      }
    });
  }

  cena.palavras.forEach((palavra, i) => {
    const quando = quandos[i];

    // As palavras já faladas no frame 0 ficam no lugar, pelo mesmo motivo.
    if (abertura && quando <= 0.08) return;

    /*
     * A espera apagada, antes de a palavra ser dita.
     *
     * Sem ela o efeito saía invertido: `immediateRender: false` segura o
     * estado inicial do fromTo até a hora de ele rodar, então a palavra
     * ficava ACESA desde o começo da cena, piscava para 0,28 no instante
     * exato em que era falada e voltava. O quadro mostrava uma frase
     * inteira branca com uma palavra cinza no meio — parecia defeito de
     * render, e era o oposto do que o efeito queria dizer.
     *
     * `to` de valor constante, não `set`, pelo motivo de sempre: o set de
     * duração zero não é reaplicado quando a cauda do filme é redesenhada.
     * A espera termina onde o fromTo começa, sem sobreposição.
     */
    const espera = quando - cena.inicio;
    if (espera > 0.02) {
      linhas.push(
        `  tl.to("#c${indice}p${i}", { opacity: 0.28, y: 10, duration: ${espera.toFixed(3)} }, ${inicio});`,
      );
    }

    linhas.push(
      `  tl.fromTo("#c${indice}p${i}", { opacity: 0.28, y: 10 }, { opacity: 1, y: 0, duration: 0.22, ease: "power2.out", immediateRender: false }, ${quando.toFixed(3)});`,
    );

    /*
     * A caixa do karaokê: a palavra que está sendo dita AGORA senta num
     * retângulo do destaque, e sai dele quando a próxima começa. Antes a
     * palavra só acendia e ficava acesa — no fim da cena a frase inteira
     * está igual e nada mais se move.
     *
     * Texto na cor do fundo dentro da caixa. Contraste garantido de
     * graça: o piso de 5:1 entre destaque e fundo que o look já promete
     * é o mesmo par, trocado de lado.
     *
     * O `padding` vive no CSS da palavra, sempre, mesmo sem caixa. Posto
     * junto com a cor ele mudaria a largura da palavra no meio da frase
     * e empurraria a linha inteira a cada sílaba.
     */
    const sai = Math.min(quandos[i + 1] ?? cena.fim, cena.fim);
    const repouso = ehNumero(palavra.texto) ? face.destaque : face.texto;
    const vazio = comAlfa(face.destaque, 0);

    /*
     * `steps(1)`, e isso é o conserto de um defeito que eu mesmo fiz. A
     * caixa entrando por fade cruzava um estado ilegível: fundo a meio
     * caminho do âmbar e letra a meio caminho do escuro se encontravam
     * no meio e a palavra sumia — o audit de contraste pegou um "A" em
     * 1,34:1. Luz sobre âmbar não tem contraste em NENHUM ponto do
     * meio do caminho, então não existe fade que salve: o par fundo e
     * cor tem que virar de uma vez.
     *
     * Duração 0,04 em vez de zero porque `set` não é reaplicado quando
     * a cauda do filme é redesenhada. Com `steps(1)` o valor segura e
     * pula no fim: um quadro de atraso, nenhum quadro ruim.
     *
     * E ela apaga ANTES de a próxima acender. Saindo junto, as duas
     * dividiam o quadro e a frase ficava com dois realces.
     */
    const apaga = Math.max(quando + 0.08, sai - 0.04);
    const corte = `duration: 0.04, ease: "steps(1)"`;

    if (sai - quando > 0.12) {
      linhas.push(
        `  tl.fromTo("#c${indice}p${i}", { backgroundColor: "${vazio}", color: "${repouso}" }, { backgroundColor: "${face.destaque}", color: "${face.fundo}", ${corte}, immediateRender: false }, ${quando.toFixed(3)});`,
        `  tl.to("#c${indice}p${i}", { backgroundColor: "${vazio}", color: "${repouso}", ${corte} }, ${apaga.toFixed(3)});`,
      );
    }
  });

  /*
   * Um `set` de duração zero não é reaplicado quando a cauda do filme é
   * redesenhada. O `to` de valor constante segura o estado pelo trecho.
   */
  linhas.push(
    `  tl.to("#cena${indice}", { opacity: 1, duration: ${Math.max(duracao, 0.1).toFixed(3)} }, ${inicio});`,
  );

  return linhas.join("\n");
}

/** Corta um rótulo no limite, sempre numa fronteira de palavra. */
function aparar(texto: string, limite: number): string {
  if (texto.length <= limite) return texto;

  const cortado = texto.slice(0, limite);
  const espaco = cortado.lastIndexOf(" ");

  return (espaco > limite * 0.5 ? cortado.slice(0, espaco) : cortado).replace(/[\s,;:.-]+$/, "");
}

export function gerarComposicao(entrada: EntradaMotion): string {
  const { duracao, audio } = entrada;
  const avatar = entrada.avatar?.trim() || null;
  const palco = avatar !== null;
  const look = lookPorId(entrada.look);
  const cenario = cenarioPorId(entrada.cenario);
  /*
   * Caixa alta e curta. Acima de ~34 caracteres a linha quebra em duas e
   * come a altura reservada para a frase, então o resto é cortado — mas
   * em palavra inteira: cortado no caractere, "Matrícula antes da
   * assinatura" virava "MATRÍCULA ANTES DA ASSINATUR" na tela, que
   * parece erro de programa, não aparo.
   */
  const etiqueta = aparar((entrada.etiqueta ?? "").trim(), 28).toUpperCase();
  /*
   * Ela fica colada na frase, e as duas juntas é que são centralizadas na
   * banda. Presa ao TOPO da banda ela caía fora da zona segura do Reels e
   * do Shorts, que recuam mais o topo que o TikTok — o `check` reclamou de
   * `outside_safe_zone` em todas as cenas.
   */
  const { cores } = look;

  /*
   * O filme dura a narração, salvo quando a linha de fecho não teria tempo
   * de ser lida — aí ele estica, e a sobra é silêncio com o quadro parado.
   *
   * A conta parte da ÚLTIMA PALAVRA, não do começo da cena: as palavras
   * entram quando são faladas, então a frase só fica inteira na tela no
   * fim. Medir pelo começo da cena dá uma folga que não existe.
   */
  const ultimaCena = entrada.cenas[entrada.cenas.length - 1];
  const ultimaPalavra = ultimaCena?.palavras[ultimaCena.palavras.length - 1];
  /*
   * No palco o filme NÃO estica. `duracao` ali é a do vídeo do avatar, e
   * esticar além dela apaga a pessoa antes do fim: o terço de baixo vira
   * preto justo no fecho, que é o pior lugar possível para quadro vazio.
   * Medido num reel de verdade: o avatar acabava em 23,55s e o filme ia
   * até 25,10 — um segundo e meio de buraco embaixo da pílula.
   *
   * O preço é a linha de fecho ganhar menos tempo que MINIMO_LINHA_FINAL.
   * Vale a troca: no palco a pessoa está falando até o último quadro e a
   * pílula já está na tela desde o começo da cena, então a linha não
   * depende do silêncio do fim para ser lida.
   */
  const duracaoFilme =
    ultimaPalavra && !palco
      ? Math.max(duracao, ultimaPalavra.inicio + MINIMO_LINHA_FINAL)
      : duracao;

  const total = duracaoFilme.toFixed(3);

  /*
   * A última cena vai até o fim do filme, exatamente como o fundo. Antes
   * ela parava uma fração antes, por precaução contra o runtime devolver
   * o clipe a t=0 no último instante — precaução errada: o #fundo sempre
   * durou o filme inteiro e desenha o último quadro sem problema. O preço
   * da precaução era meio segundo de tela preta no fim do reel, que é o
   * pior lugar possível para um quadro vazio.
   */
  const cenas = entrada.cenas
    .map((cena, i, todas) => ({
      ...cena,
      fim: i === todas.length - 1 ? duracaoFilme : Math.min(cena.fim, duracaoFilme),
    }))
    .filter((cena) => cena.fim - cena.inicio > 0.2);

  /*
   * A cena alterna entre as faces do look. Alternar, e não sortear: o
   * gerador é determinístico por contrato, e um ciclo de duas já dá a
   * troca a cada 3 ou 4 segundos que o formato não tinha.
   */
  const faces = facesDoLook(look);

  const faisca = fagulhasDoFilme(duracaoFilme);
  const fagulhas = faisca.marcacao;
  const { trechos, porCena } = trechosDoMotivo(cenas);
  /*
   * Os clipes do desenho vem ANTES dos clipes de cena no documento: a
   * legenda e irma deles e tem que ficar por cima. Eles nao se cruzam no
   * quadro (desenho ate y=1180, legenda a partir de 1230), mas a ordem
   * certa e de graca e um motivo que cresca nao passa a cobrir texto.
   */
  /*
   * A lousa so existe com DUAS linhas ou mais. Com uma, nao ha acumulo
   * nenhum para mostrar — e um cartao solto, e o motivo da cena faz
   * isso melhor.
   */
  const linhasLousa = palco ? [] : linhasDaLousa(cenas);
  /*
   * A lousa NAO existe no palco, e isso nao e preferencia: e geometria.
   *
   * Ela ocupa 420–1200, que no palco ja esta vendido — a frase mora em
   * 650–840 e a pessoa comeca em 880. Desenhar a lousa ali a poria por
   * cima do rosto de quem esta falando.
   *
   * Esse trava chegou DEPOIS do commit da lousa, que subiu sem ela: por
   * um dia, roteiro com dois numeros no formato "voce na tela" teria
   * saido com o cartao cobrindo a pessoa. Ninguem gerou nesse intervalo,
   * mas foi sorte, nao cuidado — eu testei a lousa so no formato sem
   * avatar e nao perguntei o que ela fazia no outro.
   *
   * Juntar os dois e desejavel e e justamente o que as referencias
   * fazem (apresentador ao lado do quadro), mas pede remontar o palco:
   * pessoa menor, de lado, e a lousa ocupando o resto. Nao e um if.
   */
  const temLousa = !palco && linhasLousa.length >= 2;
  const inicioDaLousa = temLousa ? linhasLousa[0].inicio : Infinity;

  /*
   * A partir do momento em que a lousa abre, os pictogramas param.
   *
   * Nao e economia: e que os dois ocupam a MESMA faixa (420–1200) e um
   * por cima do outro vira sujeira. A referencia faz igual — o primeiro
   * quadro e o gancho ilustrado, e dali em diante a tela e a lousa.
   */
  const trechosVisiveis = temLousa
    ? trechos.filter((t) => t.inicio < inicioDaLousa)
    : trechos;

  const desenhos = trechosVisiveis.map(marcacaoDoMotivo).join("\n");
  const desenhosTweens = trechosVisiveis.map(tweensDoMotivo).join("\n");
  const lousa = temLousa ? marcacaoDaLousa(linhasLousa, duracaoFilme) : "";
  const lousaTweens = temLousa ? tweensDaLousa(linhasLousa) : "";

  const marcacao = cenas
    .map((cena, i) =>
      marcacaoDaCena(
        cena,
        i,
        i === cenas.length - 1,
        palco,
        porCena[i] >= 0 ? trechos[porCena[i]].escolha : motivoDaCena(cena),
        porCena[i] >= 0,
      ),
    )
    .join("\n");
  /*
   * A face do look troca por DESENHO, nao por cena.
   *
   * Trocar por cena repintava o quadro inteiro a cada 3,5s, e era metade
   * do que fazia o formato parecer cortado. Pior: agora que o desenho
   * atravessa cenas, a cor mudaria por baixo de um desenho que ficou —
   * o olho le isso como corte com o desenho sobrevivendo, que e o pior
   * dos dois mundos. Por trecho, a cor muda quando o assunto muda.
   */
  const tweens = cenas
    .map((cena, i) =>
      tweensDaCena(
        cena,
        i,
        i === cenas.length - 1,
        faces[Math.max(porCena[i], 0) % faces.length],
        palco,
      ),
    )
    .join("\n");

  return `<!doctype html>
<html lang="pt-BR">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=${LARGURA}, height=${ALTURA}" />
    <script src="assets/gsap.min.js"></script>
    <style>
      /*
       * As tres primeiras variaveis trocam a cada cena: a face do look e
       * reescrita inline no elemento da cena. As de baixo valem para o
       * filme inteiro.
       *
       * Todo campo novo do look cai, quando ausente, no que o video ja
       * fazia antes dele existir. Alerta e sucesso viram o proprio
       * destaque, e o cartao vira a mesma pilula translucida que o CSS
       * daqui ja desenhava. Assim os cinco looks antigos saem HOJE
       * exatamente como saiam ontem, sem precisarem ser tocados.
       */
      :root {
        --fundo: ${cores.fundo};
        --texto: ${cores.texto};
        --destaque: ${cores.destaque};
        --font-display: ${look.fonte?.familia ?? "system-ui, sans-serif"};
        --alerta: ${look.semantica?.alerta ?? "var(--destaque)"};
        --sucesso: ${look.semantica?.sucesso ?? "var(--destaque)"};
        --cartao: ${look.semantica?.cartao ?? comAlfa(cores.destaque, 0.12)};
        --borda: ${look.semantica?.borda ?? "var(--destaque)"};
        --moldura-borda: ${look.moldura?.borda ?? 2}px;
        --moldura-raio: ${look.moldura?.raio ?? 18}px;
        --moldura-sombra: ${look.moldura?.sombra ?? "none"};
        /*
         * A SOMBRA DURA, na forma que o SVG entende.
         *
         * A variavel --moldura-sombra nasceu como valor de box-shadow, e isso
         * nao serve para o desenho: o motivo e SVG, e SVG nao tem
         * box-shadow. O equivalente e filter: drop-shadow(), que por
         * sorte le os argumentos na mesma ordem — deslocamento x,
         * deslocamento y, borrao, cor — entao o valor do look passa
         * inteiro, sem traducao.
         *
         * O que NAO passa e o "none": drop-shadow(none) e invalido e
         * derruba o filtro todo. Por isso existe esta variavel separada,
         * com um nada que e sintaticamente valido.
         */
        --sombra-dura: ${
          look.moldura?.sombra && look.moldura.sombra !== "none"
            ? look.moldura.sombra
            : "0 0 0 transparent"
        };
        /*
         * O halo das FIGURAS.
         *
         * SEM CRASE NESTE COMENTARIO: ele mora dentro de um template
         * literal, e crase aqui FECHA a string. Ja aconteceu duas vezes.
         *
         * O campo brilho do look ja se dizia multiplicador dos halos e
         * ja valia para o cenario (cenarios.ts), mas o boneco nunca o
         * consultou: o drop-shadow dele era cravado. Papel, que pede
         * 0.8, vinha com halo cheio ha meses; o Caderno so tornou isso
         * visivel, porque halo briga com traco duro.
         */
        --halo: ${look.brilho};
      }
      * { margin: 0; padding: 0; box-sizing: border-box; }
      html, body {
        width: ${LARGURA}px;
        height: ${ALTURA}px;
        overflow: hidden;
        background: var(--fundo);
      }
      #root {
        position: relative;
        width: 100%;
        height: 100%;
        background: var(--fundo);
        font-family: var(--font-display);
      }
${
  look.grade
    ? `
      /*
       * A grade do Caderno. Vai no ::before do #root e nao no background
       * do proprio #root porque o fundo dele e trocado pela face da cena
       * — se a grade morasse ali, a troca de face a apagaria.
       *
       * pointer-events e z-index nao entram: nada aqui recebe clique, e a
       * ordem de pintura ja vem do ::before vir antes dos filhos.
       */
      #root::before {
        content: "";
        position: absolute;
        inset: 0;
        background-image:
          repeating-linear-gradient(
            to right,
            ${look.grade.cor} 0 ${look.grade.espessura}px,
            transparent ${look.grade.espessura}px ${look.grade.passo}px
          ),
          repeating-linear-gradient(
            to bottom,
            ${look.grade.cor} 0 ${look.grade.espessura}px,
            transparent ${look.grade.espessura}px ${look.grade.passo}px
          );
      }`
    : ""
}

      /*
       * O fundo ocupa o quadro inteiro. Vertical com as pontas vazias fica
       * com cara de vídeo cortado, mesmo que a UI do app cubra.
       */
      /*
       * Os três elementos do fundo. O QUE eles desenham vem do cenário
       * (./cenarios); as cores, do look. Ficavam escritos aqui, e por isso
       * todo vídeo tinha a mesma cena: luz de cima, textura e o arco do
       * rodapé, sempre nas mesmas posições.
       *
       * Os três existem em todos os cenários, mesmo onde um deles quase
       * não aparece: a timeline move #grade e #base devagar, e é esse
       * movimento que impede o check de reprovar o filme por quadro
       * parado.
       */
      #fundo {
        position: absolute;
        inset: 0;
        background:${cenario.fundo(look)};
      }
      #base {
        position: absolute;
        ${cenario.base(look)}
      }
      /*
       * A CUPULA: o arco do rodape espelhado no topo.
       *
       * O problema que ela resolve: depois que a etiqueta desceu de 150
       * para 310, o quadro ficou com as DUAS pontas vazias. Medindo, a
       * faixa onde texto pode viver e 300..1200 — 47% da altura. Os
       * outros 53% nao sao negociaveis para palavra, mas o audit nem
       * olha para FORMA, e forma e o que faltava ali.
       *
       * Por que espelhar em vez de desenhar algo novo: o arco JA e o
       * elemento da casa, ja sai da cor do look e do alfa do cenario, e
       * cada um dos nove cenarios define a geometria dele de um jeito
       * diferente (o bottom vai de -60 a -1040). Uma cupula propria
       * precisaria de nove definicoes novas e de nove decisoes de gosto.
       *
       * O truque e o inverso: a CAIXA e que vira de cabeca para baixo,
       * nao o arco. Assim o bottom de cada cenario, qualquer que seja,
       * ja cai no topo sem precisar ser reescrito.
       */
      /*
       * AS BORDAS: massa nas duas pontas do quadro.
       *
       * A cupula sozinha nao resolveu. Uma linha fina nao preenche area
       * vazia — o que preenche e MASSA e contraste, e o arco e um traco
       * de 3px. O snapshot deixou claro.
       *
       * Primeira tentativa: a segunda face do look. NAO FUNCIONOU, e a
       * razao vale guardar. A variante foi desenhada para ser quase
       * identica a primeira, de proposito, para a troca de face entre
       * cenas nao piscar. No Caderno ela e #ECF1F7 contra #F8FAFC — a
       * olho nu, a mesma cor. Uma cor feita para NAO contrastar nunca ia
       * servir de contraste.
       *
       * O que funciona e a propria cor de TEXTO em alfa baixo. Ela e, por
       * definicao, o oposto do fundo em cada look: escurece a ponta no
       * tema claro e clareia no escuro, sem precisar de um valor por
       * look nem de conferir contraste de novo — e so um veu, o texto
       * que cai nela nao muda de cor.
       *
       * As duas faixas sao gradiente e nao barra: barra viraria
       * letterbox, que e justamente a cara de video cortado que a regra
       * de preencher o quadro existe para evitar.
       */
      #bordas {
        position: absolute;
        inset: 0;
        background:
          linear-gradient(
            to bottom,
            ${comAlfa(cores.texto, 0.1)} 0,
            ${comAlfa(cores.texto, 0.055)} 170px,
            transparent 360px
          ),
          linear-gradient(
            to top,
            ${comAlfa(cores.texto, 0.11)} 0,
            ${comAlfa(cores.texto, 0.06)} 250px,
            transparent 500px
          );
      }
      #cupula-caixa {
        position: absolute;
        inset: 0;
        transform: scaleY(-1);
      }
      #cupula {
        position: absolute;
        ${cenario.base(look)}
        /* Mais apagada que o rodape: em cima ela emoldura, nao sustenta. */
        opacity: 0.5;
      }
      #grade {
        position: absolute;
        inset: -10%;
        ${cenario.grade(look)}
      }

      .cena, .cena-interna {
        position: absolute;
        inset: 0;
      }
      /*
       * 28px é o chão de leitura do check (2,6% do lado curto). Em 26 a
       * etiqueta passava, mas com aviso: num celular ela some.
       */
      /*
       * O espacamento caiu de 0.26em para 0.18em e o nowrap saiu.
       *
       * O audit reprovava a etiqueta no "YouTube Shorts (right edge)":
       * o Shorts tem a faixa util mais estreita dos tres, e a etiqueta
       * ocupava a largura toda do quadro. Com nowrap mais overflow
       * hidden, um titulo longo ja era CORTADO em silencio — o desenho
       * antigo so funcionava para titulo curto.
       *
       * Agora ela quebra em duas linhas dentro da caixa segura em vez de
       * sumir pela direita.
       */
      .etiqueta {
        margin-bottom: 26px;
        color: var(--destaque);
        font-size: 28px;
        font-weight: 700;
        letter-spacing: 0.18em;
        line-height: 1.35;
        text-transform: uppercase;
      }
      .cena-texto {
        position: absolute;
        left: 0;
        right: 0;
        top: ${FAIXA_TOPO}px;
        height: ${FAIXA_BASE - FAIXA_TOPO}px;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        padding: 0 ${MARGEM_LATERAL}px;
        text-align: center;
      }
      .cena-texto--solo {
        height: ${FAIXA_BASE_SOLO - FAIXA_TOPO}px;
        padding: 0 ${MARGEM_SOLO}px;
      }

      /*
       * O desenho tem clipe proprio, fora da cena, e por isso precisa do
       * seu proprio quadro cheio para se posicionar dentro.
       */
      .motivo-clipe {
        position: absolute;
        inset: 0;
      }

      /*
       * A legenda do motion: caixinha embaixo, tres a cinco palavras, as
       * levas se revezando no mesmo lugar. E por isso que cada leva e
       * absoluta dentro da caixa: empilhadas no fluxo, cada uma
       * empurraria a seguinte e a caixa saltaria de altura.
       */
      .legenda-faixa {
        position: absolute;
        left: 0;
        right: 0;
        top: ${LEGENDA_TOPO}px;
        height: ${LEGENDA_ALTURA}px;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: flex-start;
        padding: 0 ${LEGENDA_MARGEM}px;
        text-align: center;
      }
      .legenda-caixa {
        position: relative;
        width: 100%;
        height: ${LEGENDA_CAIXA_ALTURA}px;
      }
      .legenda {
        position: absolute;
        left: 0;
        right: 0;
        top: 0;
        height: 100%;
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: center;
        gap: 0 14px;
        line-height: 1.22;
        font-weight: 700;
        opacity: 0;
      }

      /*
       * A etiqueta do filme fica parada no alto, uma so para o video
       * inteiro. Ver ETIQUETA_TOPO.
       */
      .etiqueta-filme {
        position: absolute;
        /* A caixa segura do Shorts, que e a mais apertada das tres. */
        left: 240px;
        right: 240px;
        top: ${ETIQUETA_TOPO}px;
        text-align: center;
      }

      /*
       * O motivo é recuado à esquerda de propósito: abaixo de y=840 o
       * trilho de botões do TikTok come o quadro a partir de x=780.
       * Centralizar jogaria metade da figura debaixo dos botões.
       */
      /*
       * O viewBox continua 660×420 e a caixa é maior: é isso que amplia o
       * desenho sem tocar em motivo nenhum. Se os dois crescessem juntos,
       * a figura só ganharia margem.
       */
      /*
       * A LOUSA
       *
       * Ocupa a mesma caixa do desenho (420–1200), porque e o lugar que
       * o audit de zona segura aprova nas tres plataformas e porque os
       * dois nunca aparecem juntos.
       *
       * Aqui e onde --moldura-borda e --moldura-raio finalmente sao
       * LIDAS. Elas existiam no tipo Look desde a Fase 1.1 e nenhum
       * desenho as consumia: ficaram tres semanas como promessa. A
       * linha da lousa e o primeiro elemento com cara de cartao no
       * motor, e cartao e exatamente o que essas duas descrevem.
       */
      #lousa-caixa {
        position: absolute;
        left: ${LOUSA_X}px;
        top: ${MOTIVO_TOPO}px;
        width: ${LOUSA_LARGURA}px;
        height: ${MOTIVO_CAIXA_ALTURA}px;
      }

      .lousa-linha {
        position: absolute;
        left: 0;
        right: 0;
        height: ${LOUSA_ALTURA_LINHA}px;
        display: flex;
        align-items: center;
        gap: 24px;
        padding: 0 28px;
        box-sizing: border-box;
        background: ${comAlfa(cores.texto, 0.07)};
        border: var(--moldura-borda) solid ${comAlfa(cores.texto, 0.22)};
        border-radius: var(--moldura-raio);
        box-shadow: var(--moldura-sombra);
        /*
         * opacity 0 no CSS, nao no tween. O tween entra com
         * immediateRender: false, entao antes da sua hora quem manda e
         * a folha de estilo — e sem isto as quatro linhas apareceriam
         * todas no quadro zero.
         */
        opacity: 0;
      }

      .lousa-ordem {
        flex: 0 0 auto;
        width: 62px;
        height: 62px;
        border-radius: 50%;
        background: var(--destaque);
        color: var(--fundo);
        font-size: 36px;
        font-weight: 800;
        display: flex;
        align-items: center;
        justify-content: center;
        /*
         * tabular-nums para o 1 nao ficar mais estreito que o 4 e a
         * bolinha nao parecer torta de uma linha para a outra.
         */
        font-variant-numeric: tabular-nums;
      }

      .lousa-texto {
        margin: 0;
        font-size: 42px;
        font-weight: 700;
        line-height: 1.2;
        /*
         * Teto de largura, nao de caracteres. O audit mede a CAIXA do
         * elemento, nao o desenho da letra: sem isto o <p> estica ate o
         * fim da linha e reprova na borda direita do TikTok mesmo com o
         * texto terminando antes. Com teto ele quebra em duas linhas, e
         * duas linhas cabem nos 150px de altura.
         */
        max-width: 462px;
        color: var(--texto);
        letter-spacing: -0.01em;
      }

      .lousa-forte {
        font-style: normal;
        color: var(--destaque);
      }

      .cena-motivo {
        position: absolute;
        left: ${MOTIVO_X}px;
        top: ${MOTIVO_TOPO}px;
        width: ${MOTIVO_CAIXA_LARGURA}px;
        height: ${MOTIVO_CAIXA_ALTURA}px;
        overflow: visible;
        /*
         * O filtro fica no svg inteiro, nao em cada forma dentro dele.
         * E UM filtro por quadro em vez de uma duzia, e a sombra sai
         * coerente: o desenho todo cai do mesmo lado, como se fosse uma
         * peca so recortada e colada. Por forma, cada pedaco projetaria
         * a propria sombra sobre o vizinho.
         *
         * Nos looks sem moldura declarada a variavel vale
         * 0 0 0 transparent, que e um filtro que nao faz nada.
         */
        filter: drop-shadow(var(--sombra-dura));
      }
      /*
       * As fagulhas sobem o filme inteiro, cada uma no seu tempo. Não há
       * repeat: cada uma faz uma travessia só, de baixo para cima, o que
       * é seguro quando o runtime busca um quadro qualquer da linha do
       * tempo em vez de tocar do início.
       */
      #fagulhas {
        position: absolute;
        inset: 0;
        overflow: hidden;
      }
      #fagulhas span {
        position: absolute;
        bottom: -40px;
        border-radius: 50%;
        background: var(--destaque);
        /*
         * Dois halos, não um. Ponto sólido de 6px num quadro de 1080 lê
         * como poeira na lente; o que faz virar brasa é a luz em volta,
         * e um halo só, fraco, some no fundo escuro.
         */
        box-shadow:
          0 0 10px ${comAlfa(cores.destaque, 0.9)},
          0 0 26px ${comAlfa(cores.destaque, 0.45)};
        opacity: 0;
      }
      /*
       * O estouro da última cena. Fica atrás do desenho e é um div, não um
       * elemento SVG: scale com origem percentual em SVG desloca a
       * figura, e em HTML não — aqui a origem é o centro da caixa.
       */
      .estouro {
        position: absolute;
        left: 50%;
        top: ${MOTIVO_TOPO + MOTIVO_CAIXA_ALTURA / 2}px;
        width: 1100px;
        height: 1100px;
        margin: -550px 0 0 -550px;
        border-radius: 50%;
        opacity: 0;
        background: radial-gradient(
          50% 50% at 50% 50%,
          ${comAlfa(cores.destaque, 0.3)},
          ${comAlfa(cores.destaque, 0.08)} 42%,
          transparent 70%
        );
      }
      /*
       * A pílula de chamada. Fica na coluna da faixa de texto, abaixo da
       * frase, e não solta no quadro: posicionada à mão ela encostaria no
       * desenho numa frase longa, e a zona segura do Reels é mais apertada
       * em cima do que a do TikTok.
       */
      .chamada {
        margin-top: 34px;
        display: flex;
        align-items: center;
        gap: 16px;
        padding: 16px 34px;
        border-radius: 999px;
        border: 2px solid var(--destaque);
        background: ${comAlfa(cores.destaque, 0.12)};
        color: var(--destaque);
        font-size: 34px;
        font-weight: 700;
        letter-spacing: 0.08em;
        white-space: nowrap;
        opacity: 0;
      }
      .chamada svg {
        width: 34px;
        height: 34px;
        stroke: var(--destaque);
        stroke-width: 2.2;
        stroke-linecap: round;
        stroke-linejoin: round;
      }
      .frase {
        color: var(--texto);
        font-weight: 700;
        line-height: 1.18;
        letter-spacing: -0.02em;
      }
      /*
       * O padding fica aqui e é permanente: a caixa do karaokê só pinta
       * um fundo que já tinha o espaço reservado. Se ele entrasse junto
       * com a cor, cada palavra dita empurraria a linha de lado.
       */
      .palavra {
        display: inline-block;
        margin: 0 0.16em 0 0;
        padding: 0 0.1em;
        border-radius: 0.1em;
      }
      .palavra--destaque { color: var(--destaque); }

      ${
        palco
          ? `
      /*
       * O palco remonta o quadro: figura em cima, frase no meio, pessoa
       * embaixo. São sobrescritas e não um segundo gerador porque tudo
       * o que importa — motivos, karaokê, faces, fagulhas — é o mesmo;
       * só mudam três retângulos de lugar.
       */
      .cena-texto {
        top: ${PALCO_FAIXA_TOPO}px;
        height: ${PALCO_FAIXA_BASE - PALCO_FAIXA_TOPO}px;
        padding: 0 ${MARGEM_LATERAL}px;
      }
      .cena-motivo {
        top: ${PALCO_MOTIVO_TOPO}px;
        height: ${PALCO_MOTIVO_ALTURA}px;
      }
      /*
       * \`width\` e \`height\` são EXPLÍCITOS, e isso não é estilo: \`video\`
       * é elemento substituído, e em elemento substituído \`width: auto\`
       * com \`left\` e \`right\` definidos NÃO estica — o width resolve
       * para a largura intrínseca do arquivo e o \`right\` é ignorado.
       * O vídeo entrava no tamanho nativo (720 de largura), encostado à
       * esquerda, com o cenário aparecendo na faixa que sobrava.
       *
       * Não apareceu em teste porque o avatar de mentira era 1080x1920:
       * do tamanho exato do quadro, preenchia por coincidência. Avatar
       * de teste nunca deve ter o tamanho do quadro.
       *
       * \`cover\`: o vídeo base vem 9:16 e este recorte é mais largo que
       * alto, então \`contain\` deixaria tarja dos dois lados. Cortar em
       * cima e embaixo tira teto e tronco, não rosto.
       */
      #avatar {
        position: absolute;
        left: ${PALCO_AVATAR_LADO}px;
        top: ${PALCO_AVATAR_TOPO}px;
        width: ${LARGURA - PALCO_AVATAR_LADO * 2}px;
        height: ${ALTURA - PALCO_AVATAR_TOPO + PALCO_AVATAR_SANGRA_BAIXO}px;
        object-fit: cover;
        border-radius: 56px 56px 0 0;
        overflow: hidden;
      }`
          : ""
      }
    </style>
  </head>
  <body>
    <div
      id="root"
      data-composition-id="motion"
      data-start="0"
      data-duration="${total}"
      data-width="${LARGURA}"
      data-height="${ALTURA}"
      data-fps="30"
    >
      <div class="clip" id="fundo" data-start="0" data-duration="${total}" data-track-kind="graphics">
        <div id="grade"></div>
        <!-- O arco sangra para fora do quadro de propósito: é o que faz a
             curva ler como curva e não como uma faixa colada na borda. -->
        <div id="base" data-layout-allow-overflow></div>
        <div id="cupula-caixa" data-layout-allow-overflow><div id="cupula"></div></div>
        <div id="bordas"></div>
        <div id="fagulhas">${fagulhas}</div>
        ${
          etiqueta && !palco
            ? `<div class="etiqueta-filme"><p class="etiqueta">${escapar(etiqueta)}</p></div>`
            : ""
        }
      </div>

${desenhos}

${lousa}

${marcacao}


      <!--
        O áudio é um elemento com tempo como qualquer outro: sem data-start
        o runtime não assume a reprodução, e o preview e o render divergem.
        A duração é a da narração, não a do filme — o filme pode ser maior.

        No palco quem toca é o VÍDEO do avatar, com data-has-audio: é a
        mesma narração, e os dois elementos juntos sairiam em eco. Por
        isso um ou outro, nunca os dois.
      -->
      ${
        palco
          ? `<video
        id="avatar"
        src="assets/${escapar(avatar as string)}"
        data-start="0"
        data-duration="${duracao.toFixed(3)}"
        data-has-audio="true"
        data-track-kind="video"
        playsinline
      ></video>`
          : `<audio
        id="narracao"
        src="assets/${escapar(audio)}"
        data-start="0"
        data-duration="${duracao.toFixed(3)}"
      ></audio>`
      }
    </div>
    <script>
      const tl = gsap.timeline({ paused: true });

      /*
       * hw-boil — copiado do registry do HyperFrames
       * (compositions/components/hw-boil.html, via hyperframes add hw-boil).
       *
       * NADA de crase neste comentario: ele mora dentro de um template
       * literal, e crase aqui FECHA a string. Ja aconteceu antes.
       *
       * O tremido de desenho a mao: a cada 3 quadros a peca ganha outra
       * pose, tirada de um hash semeado do tempo da timeline. Nao e
       * aleatorio e nao e laco infinito — e funcao PURA do tempo, entao
       * tem estado definido em cada instante, que e o que o render exige.
       *
       * Isto substituiu um sustento() meu, de batidas agendadas. A troca
       * foi medida: num render de teste a barra parada dava 0,000 de
       * energia de movimento e a mesma barra com boil dava 3,704, com
       * amplitude 5. Aqui vai 1,6, o preset "calm" da fonte.
       *
       * De quebra consertou um fantasma. O sustento() contava a partir
       * do INICIO DO TRECHO, entao quando dois trechos se cruzavam as
       * duas copias do mesmo desenho ficavam fora de fase e o texto saia
       * duplicado. O boil le o tempo ABSOLUTO da timeline: as duas
       * copias caem na mesma pose.
       */
      window.hwOnUpdate = function (linha, fn) {
        if (!linha.__hwRenders) {
          linha.__hwRenders = [];
          linha.eventCallback("onUpdate", function () {
            for (var i = 0; i < linha.__hwRenders.length; i += 1) linha.__hwRenders[i]();
          });
        }
        linha.__hwRenders.push(fn);
        fn();
      };

      window.hwHash = function (n, seed) {
        var x = Math.sin(n * 127.1 + (seed || 1) * 311.7) * 43758.5453;
        return (x - Math.floor(x)) * 2 - 1;
      };

      window.hwBoil = function (linha, alvo, opcoes) {
        opcoes = opcoes || {};
        var amp = opcoes.amp !== undefined ? opcoes.amp : 1.6;
        var rot = opcoes.rot !== undefined ? opcoes.rot : 0.5;
        var fps = opcoes.fps || 30;
        var drop = opcoes.frameDrop || 3;
        var seed = opcoes.seed || 1;
        var els = gsap.utils.toArray(alvo);
        window.hwOnUpdate(linha, function () {
          var passo = Math.floor((linha.time() * fps) / drop);
          for (var i = 0; i < els.length; i += 1) {
            gsap.set(els[i], {
              x: window.hwHash(passo * 3 + i * 97, seed) * amp,
              y: window.hwHash(passo * 3 + 1 + i * 97, seed) * amp,
              rotation: window.hwHash(passo * 3 + 2 + i * 97, seed) * rot,
              transformOrigin: "50% 50%",
            });
          }
        });
      };

      /*
       * O fundo respira devagar: sem isso o quadro é uma imagem parada
       * atrás do texto, e o check reclama de filme sem movimento.
       */
      tl.fromTo("#grade", { xPercent: 0, yPercent: 0 }, { xPercent: -3, yPercent: -4, duration: ${total}, ease: "none", immediateRender: false }, 0);
      tl.fromTo("#base", { y: 34 }, { y: -34, duration: ${total}, ease: "none", immediateRender: false }, 0);
      tl.fromTo("#cupula", { y: -34 }, { y: 34, duration: ${total}, ease: "none", immediateRender: false }, 0);

${faisca.tweens}

${desenhosTweens}
${lousaTweens}

${tweens}

      window.__timelines = window.__timelines || {};
      window.__timelines["motion"] = tl;
      tl.seek(0);
    </script>
  </body>
</html>
`;
}
