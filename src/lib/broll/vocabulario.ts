/**
 * O vocabulário visual de um vídeo: a lista fechada de conceitos que o
 * acervo sabe desenhar.
 *
 * ## Por que isto existe
 *
 * A versão anterior montava o termo de busca a partir da frase: a palavra
 * mais longa que não fosse artigo, com o tema do vídeo na frente. Parecia
 * razoável e estava errado, porque o Pixabay NÃO cruza os dois termos.
 * Medido no acervo, em 07/12:
 *
 *     negócios              2.047 resultados
 *     negócios repetitiva   1.990  <- a palavra não contribuiu em nada
 *     negócios escolhe      2.091
 *     negócios banana         123  <- aqui sim, porque banana é um conceito
 *
 * Quando a segunda palavra é algo que o acervo indexa, ela manda no
 * ranking. Quando não é — e "repetitiva", "deixando", "enquanto" não são —
 * ela não contribui, sobra o tema puro, e a cena recebe o enésimo clipe
 * mais popular de "negócios". O que diferencia uma cena da outra passa a
 * ser a posição numa lista de popularidade, não o que está sendo dito.
 *
 * Essa é a aleatoriedade que aparecia na tela. Não era o acervo sendo
 * pobre nem o corte sendo ruim: era a busca perguntando algo que o acervo
 * não entende e aceitando qualquer resposta.
 *
 * ## O conserto
 *
 * Só se busca conceito. Dois caminhos, nessa ordem:
 *
 * 1. A frase tem uma palavra no DICIONARIO -> busca o conceito dela.
 * 2. Não tem -> pega o próximo conceito ainda não usado do vocabulário
 *    que a pessoa escolheu na criação.
 *
 * Não existe terceiro caminho. Palavra solta nunca vira busca, então o
 * pior caso deixou de ser "clipe popular qualquer" e passou a ser "clipe
 * do vocabulário que a pessoa pediu" — que é errado no detalhe, nunca no
 * assunto.
 *
 * ## Como esta lista foi feita
 *
 * Cada conceito aqui foi buscado no site do Pixabay e os dois primeiros
 * resultados foram olhados antes de entrar. O que reprovou ficou de fora,
 * e vale listar porque a reprovação não é adivinhável:
 *
 *     invoice     8 resultados, o primeiro é um pelicano
 *     machine     o primeiro é uma cafeteira
 *     dashboard   o primeiro é o painel de um BMW
 *     warehouse   o primeiro é um templo em Saigon
 *     logistics   o primeiro é uma ponte
 *     storefront  15 resultados, o primeiro é noite de inverno
 *     presentation  o primeiro é fruta e legume
 *
 * São palavras que qualquer um escreveria numa lista de "conceitos de
 * negócio" sem desconfiar. Por isso a lista é fechada e testada, e não
 * gerada na hora: conceito não verificado é a aleatoriedade voltando.
 *
 * ## Sinônimo dentro da mesma lista é desperdício
 *
 * A primeira versão de "Loja" tinha `call center`, `customer service` e
 * `customer`: três maneiras de dizer a mesma coisa, num acervo com 248
 * clipes para o assunto. As buscas devolvem em boa parte os MESMOS
 * clipes, e como nenhum se repete no vídeo, o segundo conceito é
 * empurrado para o fundo da própria lista — onde mora o que não presta.
 * Foi assim que saiu uma moça jogando no celular numa cena sobre
 * ninguém responder o cliente.
 *
 * Tentei escolher os conceitos medindo quantos clipes duas buscas têm em
 * comum, e **não deu**: a mesma medição repetida devolveu números
 * diferentes, porque a ordem do site não é estável e nem é a ordem que a
 * API usa. O que ficou foi o critério simples — dois conceitos da mesma
 * lista têm que ser coisas diferentes de olhar, não sinônimos. `shop` e
 * `supermarket` já é o limite.
 */

/** Chave que viaja do formulário até a busca. */
export type VocabularioId =
  | "escritorio"
  | "tela"
  | "loja"
  | "dinheiro"
  | "rua"
  | "industria";

export type Vocabulario = {
  id: VocabularioId;
  nome: string;
  /** O que a pessoa lê embaixo do nome, na hora de escolher. */
  exemplo: string;
  /**
   * Em ordem de uso. A primeira cena sem palavra no dicionário leva a
   * primeira, a seguinte leva a segunda, e assim por diante — por isso
   * as mais fortes vêm antes.
   */
  conceitos: string[];
};

export const VOCABULARIOS: Vocabulario[] = [
  {
    id: "escritorio",
    nome: "Escritório e equipe",
    exemplo: "reunião, time, mesa de trabalho",
    conceitos: [
      "business team",
      "meeting",
      "office",
      "handshake",
      "notebook writing",
      "coworking",
    ],
  },
  {
    id: "tela",
    nome: "Computador e tela",
    exemplo: "teclado, código, celular",
    conceitos: [
      "laptop",
      "typing",
      "smartphone",
      "coding",
      "server room",
      "artificial intelligence",
    ],
  },
  {
    id: "loja",
    nome: "Loja e atendimento",
    exemplo: "balcão, call center, cliente",
    conceitos: [
      "call center",
      "retail store",
      "supermarket",
      "barista",
      "delivery",
      "shop",
    ],
  },
  {
    id: "dinheiro",
    nome: "Dinheiro e números",
    exemplo: "gráfico, moeda, cartão",
    conceitos: [
      "money",
      "growth chart",
      "coins",
      "credit card",
      "calculator",
      "bank",
    ],
  },
  {
    id: "rua",
    nome: "Rua e cidade",
    exemplo: "trânsito, gente andando, entrega",
    conceitos: [
      "city street",
      "people walking",
      "delivery",
      "truck",
      "commute",
      "traffic",
    ],
  },
  {
    id: "industria",
    nome: "Indústria e campo",
    exemplo: "máquina, obra, lavoura",
    conceitos: [
      "industrial robot",
      "construction site",
      "mechanic",
      "farmer",
      "robot arm",
      "welding",
    ],
  },
];

export const VOCABULARIO_PADRAO: VocabularioId = "escritorio";

export function ehVocabulario(valor: unknown): valor is VocabularioId {
  return VOCABULARIOS.some((v) => v.id === valor);
}

export function conceitosDo(id: VocabularioId | null | undefined): string[] {
  const escolhido = VOCABULARIOS.find((v) => v.id === id);
  const padrao = VOCABULARIOS.find((v) => v.id === VOCABULARIO_PADRAO)!;
  return (escolhido ?? padrao).conceitos;
}

/**
 * Palavra do roteiro -> conceito do acervo.
 *
 * Só entra palavra que alguém realmente escreve num roteiro de reel de
 * negócio, e só aponta para conceito que já passou pelo teste acima. A
 * chave é a palavra sem acento e em minúscula; quem normaliza é
 * `conceitoDaFrase`.
 *
 * Verbo conjugado entra na forma que aparece falada ("automatizar",
 * "automatiza", "automatizando") porque não há stemmer aqui, e três
 * linhas a mais custam menos que uma dependência.
 */
const DICIONARIO: Record<string, string> = {
  // atendimento
  atendimento: "call center",
  atender: "call center",
  atende: "call center",
  suporte: "call center",
  ligacao: "call center",
  ligacoes: "call center",
  cliente: "customer",
  clientes: "customer",
  consumidor: "customer",

  // venda e loja
  venda: "shop",
  vendas: "shop",
  vender: "shop",
  vende: "shop",
  loja: "shop",
  lojas: "shop",
  produto: "shop",
  produtos: "shop",
  mercado: "supermarket",
  supermercado: "supermarket",
  estoque: "supermarket",
  balcao: "barista",
  restaurante: "barista",
  padaria: "barista",
  cafe: "barista",

  // dinheiro
  dinheiro: "money",
  lucro: "money",
  lucros: "money",
  faturamento: "money",
  faturar: "money",
  receita: "money",
  caixa: "money",
  cobranca: "money",
  cobrancas: "money",
  cobrar: "money",
  pagamento: "credit card",
  pagar: "credit card",
  cartao: "credit card",
  banco: "bank",
  moeda: "coins",
  moedas: "coins",
  preco: "calculator",
  precos: "calculator",
  custo: "calculator",
  custos: "calculator",
  imposto: "calculator",
  impostos: "calculator",
  calculo: "calculator",
  orcamento: "calculator",
  investimento: "financial chart",
  investir: "financial chart",
  margem: "financial chart",

  // números e crescimento
  crescer: "growth chart",
  crescimento: "growth chart",
  cresce: "growth chart",
  escalar: "growth chart",
  dobrar: "growth chart",
  numero: "growth chart",
  numeros: "growth chart",
  grafico: "growth chart",
  meta: "growth chart",
  metas: "growth chart",
  resultado: "growth chart",
  resultados: "growth chart",
  relatorio: "growth chart",
  planilha: "growth chart",

  // tecnologia
  computador: "laptop",
  notebook: "laptop",
  sistema: "laptop",
  sistemas: "laptop",
  software: "laptop",
  aplicativo: "smartphone",
  celular: "smartphone",
  whatsapp: "smartphone",
  mensagem: "smartphone",
  mensagens: "smartphone",
  digitar: "typing",
  digita: "typing",
  planilhar: "typing",
  codigo: "coding",
  programar: "coding",
  desenvolvedor: "coding",
  site: "coding",
  servidor: "server room",
  nuvem: "server room",
  dados: "server room",

  // ia e automação
  ia: "artificial intelligence",
  inteligencia: "artificial intelligence",
  artificial: "artificial intelligence",
  algoritmo: "artificial intelligence",
  robo: "robot arm",
  robos: "robot arm",
  automatizar: "automation",
  automatiza: "automation",
  automatizando: "automation",
  automatizado: "automation",
  automacao: "automation",
  automatico: "automation",

  // equipe e escritório
  equipe: "business team",
  time: "business team",
  funcionario: "business team",
  funcionarios: "business team",
  colaborador: "business team",
  socio: "handshake",
  parceria: "handshake",
  parceiro: "handshake",
  reuniao: "meeting",
  reunioes: "meeting",
  escritorio: "office",
  empresa: "office",
  empresas: "office",
  negocio: "office",
  negocios: "office",
  anotar: "notebook writing",
  planejar: "notebook writing",
  planejamento: "notebook writing",
  contrato: "signing contract",
  contratos: "signing contract",
  proposta: "signing contract",
  propostas: "signing contract",
  assinar: "signing contract",

  // rua, entrega, obra, campo
  cidade: "city street",
  rua: "city street",
  transito: "traffic",
  entrega: "delivery",
  entregar: "delivery",
  frete: "delivery",
  obra: "construction site",
  construcao: "construction site",
  oficina: "mechanic",
  mecanico: "mechanic",
  carro: "mechanic",
  fazenda: "farmer",
  agro: "farmer",
  lavoura: "farmer",
  produtor: "farmer",
  fabrica: "industrial robot",
  producao: "industrial robot",
  industria: "industrial robot",
  solda: "welding",

  /*
   * Flexões que faltaram na primeira escrita e só apareceram simulando
   * um roteiro novo: "resposta automática" não mapeava porque só havia
   * "automatico". Sem stemmer, plural e feminino são linha a linha —
   * barato, e cada um que falta é uma cena caindo no vocabulário sem
   * precisar.
   */
  automatica: "automation",
  automaticas: "automation",
  automaticos: "automation",
  graficos: "growth chart",
  relatorios: "growth chart",
  planilhas: "growth chart",
  computadores: "laptop",
  celulares: "smartphone",
  aplicativos: "smartphone",
  cartoes: "credit card",
  bancos: "bank",
  escritorios: "office",
  entregas: "delivery",
  obras: "construction site",
  fabricas: "industrial robot",
  investimentos: "financial chart",
  orcamentos: "calculator",
  calculos: "calculator",
  socios: "handshake",
  parceiros: "handshake",
  parcerias: "handshake",
  equipes: "business team",
  times: "business team",
  colaboradores: "business team",
  consumidores: "customer",
  ruas: "city street",
  cidades: "city street",
  carros: "mechanic",
  oficinas: "mechanic",
  fazendas: "farmer",
  produtores: "farmer",
  dado: "server room",
};

/** Minúscula e sem acento, para a chave do dicionário bater. */
function simplificar(palavra: string): string {
  return palavra
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]/g, "");
}

/**
 * O conceito que a frase pede, ou `null` se ela não falar de nada que o
 * acervo saiba desenhar.
 *
 * Devolver `null` é o ponto: antes toda frase virava uma busca, inclusive
 * "enquanto o concorrente responde em horas". Agora essa frase não tem
 * conceito, admite isso, e quem decide o que aparece é o vocabulário.
 */
export function conceitoDaFrase(texto: string): string | null {
  for (const bruta of texto.split(/\s+/)) {
    const conceito = DICIONARIO[simplificar(bruta)];
    if (conceito) return conceito;
  }
  return null;
}
