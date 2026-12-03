/**
 * Gera src/lib/motion/icones.ts a partir do lucide-static.
 *
 * Roda uma vez; o resultado é commitado. O app não depende do pacote em
 * tempo de execução — os desenhos viram texto dentro do TypeScript.
 */

import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const ICONES_DIR = join(
  process.cwd(),
  "lucide",
  "node_modules",
  "lucide-static",
  "icons",
);

/** Assunto (radicais em pt-BR, sem acento) -> nome do ícone no Lucide. */
const MAPA = [
  ["smile", ["sorriso", "sorrir", "boca", "bucal", "labio"]],
  ["heart-pulse", ["coracao", "cardiac", "cardio", "infarto"]],
  ["brain", ["cerebro", "mental", "memoria", "neuro", "psicolog", "ansiedade", "depressao", "foco"]],
  ["bone", ["osso", "ossos", "fratura", "ortoped", "coluna", "articulac", "joelho"]],
  ["eye", ["olho", "olhos", "visao", "ocular", "oftalmo", "enxergar", "vista"]],
  ["ear", ["ouvido", "audicao", "auditiv", "escutar", "surdez"]],
  ["stethoscope", ["medico", "medica", "clinic", "diagnostic", "exame", "especialista", "avalia", "avaliac", "consulta", "retorno"]],
  ["pill", ["remedio", "medicament", "comprimido", "antibiotic", "dose", "tratamento"]],
  ["syringe", ["vacina", "injec", "seringa", "botox", "anestesia", "aplicac"]],
  ["hospital", ["hospital", "emergenc", "interna", "cirurgia", "uti"]],
  ["bandage", ["ferida", "curativo", "machuc", "lesao", "cicatriz", "inflamac"]],
  ["droplet", ["sangue", "sangrament", "agua", "hidrat", "liquido", "suor", "saliva"]],
  ["thermometer", ["febre", "temperatura", "calor"]],
  ["dumbbell", ["treino", "trein", "treinament", "academia", "musculac", "exercicio", "forca", "muscul"]],
  ["footprints", ["caminhada", "corrida", "passo", "andar", "correr", "pisada"]],
  ["apple", ["aliment", "comida", "dieta", "fruta", "nutri", "refeicao"]],
  ["salad", ["salada", "legume", "verdura", "vegetal", "fibra"]],
  ["bed", ["sono", "dormir", "cama", "descanso", "insonia", "repouso"]],
  ["moon", ["noite", "madrugada", "noturn"]],
  ["sun", ["sol", "manha", "solar", "verao"]],
  ["baby", ["bebe", "crianca", "filho", "infantil", "gravid", "gestac"]],
  ["person-standing", ["postura", "corpo", "pessoa", "paciente", "adulto"]],
  ["scale", ["peso", "balanca", "emagre", "obesidade", "quilo", "gordura"]],
  ["microscope", ["pesquisa", "laboratorio", "cientific", "bacteria", "virus", "germe"]],
  ["dna", ["genetic", "hereditar", "dna"]],
  ["shield", ["protec", "prevenc", "imunidade", "defesa", "seguro", "garantia"]],
  ["house", ["casa", "imovel", "residenc", "moradia", "apartament", "lar"]],
  ["key", ["chave", "aluguel", "alugar", "locac", "inquilino"]],
  ["building", ["predio", "empresa", "escritorio", "condominio", "comercial"]],
  ["hammer", ["obra", "reforma", "construc", "conserto", "pedreiro"]],
  ["wrench", ["manutenc", "ajuste", "ferrament", "tecnic", "reparo"]],
  ["ruler", ["medida", "metro", "tamanho", "dimensao", "area", "centimetr"]],
  ["gavel", ["juiz", "justica", "processo", "tribunal", "sentenca", "audiencia", "judicial"]],
  ["scroll", ["lei", "legisla", "norma", "regra", "artigo", "codigo", "estatuto"]],
  ["file-text", ["contrato", "documento", "laudo", "relatorio", "peticao", "certidao", "clausula"]],
  ["briefcase", ["trabalho", "emprego", "carreira", "profiss", "negocio", "empregador"]],
  ["banknote", ["dinheiro", "reais", "pagamento", "pagar", "salario", "custo", "preco", "valor"]],
  ["coins", ["moeda", "centavo", "troco", "renda", "comissao", "juro", "juros"]],
  ["credit-card", ["cartao", "credito", "debito", "parcel", "fatura", "divida", "endivid"]],
  ["piggy-bank", ["poupanca", "economia", "economizar", "reserva", "guardar"]],
  ["wallet", ["carteira", "bolso", "orcamento"]],
  ["trending-up", ["crescimento", "cresce", "aumenta", "aumento", "subiu", "alta", "lucro", "rendiment"]],
  ["trending-down", ["queda", "caiu", "perda", "prejuizo", "baixa", "diminui", "reduz"]],
  /*
   * Sem "conta": a palavra é ambígua demais em pt-BR — conta bancária,
   * conta de luz, "faça a conta", "conta comigo". Num roteiro que
   * terminava em "salve esse vídeo e faça a conta" ela ganhava de
   * "salve" e o fim do reel virava um boleto.
   */
  ["receipt", ["nota fiscal", "recibo", "imposto", "tributo", "boleto"]],
  ["calculator", ["calculo", "calcular", "somar", "simulac", "planilha"]],
  ["dog", ["cachorro", "cao", "caes", "pet", "filhote"]],
  ["cat", ["gato", "gatos", "felino"]],
  ["book-open", ["livro", "leitura", "capitulo", "pagina"]],
  ["graduation-cap", ["curso", "formac", "faculdade", "aula", "diploma", "aprender", "estudo", "escola"]],
  ["pencil", ["escrever", "anota", "redac", "prova", "caderno"]],
  ["users", ["equipe", "time", "pessoas", "grupo", "publico", "familia", "turma"]],
  ["user", ["cliente", "usuario", "perfil", "candidato"]],
  ["phone", ["telefone", "ligac", "ligar", "contato"]],
  ["mail", ["email", "e-mail", "caixa de entrada"]],
  ["message-circle", ["whatsapp", "mensagem", "conversa", "chat", "atendimento", "comentario", "coment"]],
  ["calendar", ["agenda", "agendar", "agende", "marcar", "marque", "marcac", "data", "semana", "compromisso"]],
  ["clock", ["hora", "horario", "minuto", "demora", "rapido", "espera", "prazo"]],
  ["map-pin", ["local", "endereco", "cidade", "regiao", "bairro", "onde"]],
  ["truck", ["frete", "transporte", "envio", "encomenda", "transportadora"]],
  ["shopping-cart", ["compra", "comprar", "carrinho", "pedido"]],
  ["store", ["loja", "comercio", "venda", "vender", "vendedor"]],
  ["lightbulb", ["ideia", "dica", "solucao", "sacada", "descobr", "segredo"]],
  ["lock", ["senha", "seguranca", "bloque", "privacidade", "sigilo"]],
  ["wifi", ["internet", "conexao", "online", "rede", "sinal de wifi"]],
  ["laptop", ["computador", "notebook", "sistema", "software", "site", "plataforma"]],
  ["smartphone", ["celular", "aplicativo", "app", "tela"]],
  ["camera", ["foto", "imagem", "filmagem", "camera"]],
  ["scissors", ["corte", "cortar", "cabelo", "barba"]],
  ["sparkles", ["beleza", "estetic", "brilho", "transformac"]],
  ["flame", ["queima", "fogo", "incendi", "ardor"]],
  ["leaf", ["natural", "planta", "organic", "sustenta", "folha"]],
  ["car", ["carro", "veiculo", "automovel", "dirigir", "motorista"]],
  ["plane", ["viagem", "viajar", "voo", "aviao", "embarque"]],

  /*
   * Fim de reel. Quase todo roteiro termina numa chamada para ação, e
   * era justamente a última cena que ficava sem figura nenhuma.
   */
  ["bookmark", ["salve", "salvar", "salva", "guarde"]],
  ["link", ["link", "clique", "clicar", "acesse", "acessar", "bio"]],
  ["share-2", ["compartilh", "encaminh", "envie para", "manda para"]],
  ["thumbs-up", ["curtida", "curtir", "curte", "like"]],
  ["bell", ["aviso", "notificac", "lembrete", "sino"]],
  ["list-checks", ["lista", "checklist", "itens", "requisitos", "passos"]],
  ["target", ["meta", "objetivo", "alvo", "resultado"]],
  ["circle-check", ["aprovado", "correto", "funciona", "resolve", "certo"]],
  ["circle-x", ["errado", "negado", "recusado", "reprovado"]],

  /* Hábitos: o que a pessoa faz ou consome, que aparece muito em saúde. */
  ["toothbrush", ["escova", "escovac", "escovar"]],
  ["cigarette", ["cigarro", "fumo", "fumar", "tabaco", "fumante"]],
  ["wine", ["alcool", "bebida", "vinho", "cerveja", "alcoolic"]],
  ["coffee", ["cafe", "cafeina"]],
  ["candy", ["acucar", "doce", "bala", "glicose"]],
];

/*
 * Desenhado aqui, não vem do Lucide: a biblioteca não tem dente, e
 * odontologia é um dos nichos mais prováveis deste app.
 */
const PROPRIOS = {
  dente: {
    termos: ["dente", "dentes", "dental", "dentista", "gengiva", "carie", "esmalte", "ortodont", "molar"],
    desenho:
      '<path class="traco" pathLength="100" d="M12 3.2c-3.3 0-5.6 1.9-5.6 5 0 2.4.8 3.7 1.2 5.8.4 2.1.5 5.8 2.1 5.8 1.3 0 1.2-3.7 2.3-3.7s1 3.7 2.3 3.7c1.6 0 1.7-3.7 2.1-5.8.4-2.1 1.2-3.4 1.2-5.8 0-3.1-2.3-5-5.6-5Z" />',
  },
};

const ELEMENTOS = /<(path|circle|line|rect|polyline|polygon|ellipse)\b/g;

function desenhoDe(nome) {
  const bruto = readFileSync(join(ICONES_DIR, `${nome}.svg`), "utf8");
  const dentro = bruto
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/[\s\S]*?<svg[^>]*>/, "")
    .replace(/<\/svg>[\s\S]*/, "")
    .replace(/\s+/g, " ")
    .trim();

  if (!dentro) throw new Error(`ícone vazio: ${nome}`);

  // class e pathLength em cada traço: é o que permite animar o desenho
  // sendo feito, com a mesma duração para traços de comprimentos diferentes.
  return dentro.replace(ELEMENTOS, '<$1 class="traco" pathLength="100"');
}

const entradas = [];

for (const [nome, termos] of MAPA) {
  entradas.push({ chave: nome, termos, desenho: desenhoDe(nome) });
}
for (const [chave, { termos, desenho }] of Object.entries(PROPRIOS)) {
  entradas.push({ chave, termos, desenho });
}

const corpo = entradas
  .map(
    (e) =>
      `  {\n    chave: ${JSON.stringify(e.chave)},\n    termos: ${JSON.stringify(
        e.termos,
      )},\n    desenho:\n      ${JSON.stringify(e.desenho)},\n  },`,
  )
  .join("\n");

const arquivo = `/**
 * Ícones de assunto: o que a cena fala, desenhado.
 *
 * Os motivos de \`motivos.ts\` desenham a FORMA do argumento (uma
 * proporção, uma linha de tempo, um alerta). Isto aqui é a outra metade:
 * o ASSUNTO. "gengiva" vira um dente, "aluguel" vira uma chave,
 * "prejuízo" vira uma curva caindo.
 *
 * Tudo é SVG de traço, então o desenho pode ser feito na tela enquanto a
 * pessoa fala — que é a vantagem de ter um motor de animação em vez de
 * colar uma imagem parada.
 *
 * ---------------------------------------------------------------------
 * Os desenhos vêm do Lucide (https://lucide.dev), exceto \`dente\`, que é
 * desenhado aqui porque a biblioteca não tem um.
 *
 * ISC License
 * Copyright (c) 2026 Lucide Icons and Contributors
 *
 * Permission to use, copy, modify, and/or distribute this software for any
 * purpose with or without fee is hereby granted, provided that the above
 * copyright notice and this permission notice appear in all copies.
 *
 * THE SOFTWARE IS PROVIDED "AS IS" AND THE AUTHOR DISCLAIMS ALL WARRANTIES
 * WITH REGARD TO THIS SOFTWARE INCLUDING ALL IMPLIED WARRANTIES OF
 * MERCHANTABILITY AND FITNESS. IN NO EVENT SHALL THE AUTHOR BE LIABLE FOR
 * ANY SPECIAL, DIRECT, INDIRECT, OR CONSEQUENTIAL DAMAGES OR ANY DAMAGES
 * WHATSOEVER RESULTING FROM LOSS OF USE, DATA OR PROFITS, WHETHER IN AN
 * ACTION OF CONTRACT, NEGLIGENCE OR OTHER TORTIOUS ACTION, ARISING OUT OF
 * OR IN CONNECTION WITH THE USE OR PERFORMANCE OF THIS SOFTWARE.
 *
 * Parte dos ícones do Lucide deriva do Feather, sob licença MIT,
 * Copyright (c) 2013-present Cole Bemis.
 * ---------------------------------------------------------------------
 *
 * Gerado por scripts/gerar-icones.mjs — não editar à mão.
 */

export type Icone = {
  /** Nome do ícone, para log e depuração. */
  chave: string;
  /** Radicais em pt-BR, minúsculos e sem acento. */
  termos: string[];
  /** Conteúdo do SVG, em viewBox 0 0 24 24, só traço. */
  desenho: string;
};

export const ICONES: Icone[] = [
${corpo}
];
`;

writeFileSync(process.argv[2], arquivo, "utf8");
console.log(`${entradas.length} ícones em ${process.argv[2]}`);
