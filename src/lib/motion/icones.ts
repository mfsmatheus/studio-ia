/**
 * Ícones de assunto: o que a cena fala, desenhado.
 *
 * Os motivos de `motivos.ts` desenham a FORMA do argumento (uma
 * proporção, uma linha de tempo, um alerta). Isto aqui é a outra metade:
 * o ASSUNTO. "gengiva" vira um dente, "aluguel" vira uma chave,
 * "prejuízo" vira uma curva caindo.
 *
 * Tudo é SVG de traço, então o desenho pode ser feito na tela enquanto a
 * pessoa fala — que é a vantagem de ter um motor de animação em vez de
 * colar uma imagem parada.
 *
 * ---------------------------------------------------------------------
 * Os desenhos vêm do Lucide (https://lucide.dev), exceto `dente`, que é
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

/*
 * Sobre os termos: "entrega" saiu do caminhão. Em português de negócio
 * ela quase nunca é um pacote — entrega-se a declaração, o relatório, a
 * chave do imóvel. Um roteiro que dizia "todo MEI que não entrega a
 * DASN" ganhava um caminhão de mudança. Ficaram os termos que só querem
 * dizer logística: frete, transporte, envio, encomenda, transportadora.
 */
export const ICONES: Icone[] = [
  {
    chave: "smile",
    termos: ["sorriso","sorrir","boca","bucal","labio"],
    desenho:
      "<path class=\"traco\" pathLength=\"100\" d=\"M15 10V9\" /> <path class=\"traco\" pathLength=\"100\" d=\"M16.472 15a6 6 0 0 1-8.943 0\" /> <path class=\"traco\" pathLength=\"100\" d=\"M9 10V9\" /> <circle class=\"traco\" pathLength=\"100\" cx=\"12\" cy=\"12\" r=\"10\" />",
  },
  {
    chave: "heart-pulse",
    termos: ["coracao","cardiac","cardio","infarto"],
    desenho:
      "<path class=\"traco\" pathLength=\"100\" d=\"M2 9.5a5.5 5.5 0 0 1 9.591-3.676.56.56 0 0 0 .818 0A5.49 5.49 0 0 1 22 9.5c0 2.29-1.5 4-3 5.5l-5.492 5.313a2 2 0 0 1-3 .019L5 15c-1.5-1.5-3-3.2-3-5.5\" /> <path class=\"traco\" pathLength=\"100\" d=\"M3.22 13H9.5l.5-1 2 4.5 2-7 1.5 3.5h5.27\" />",
  },
  {
    chave: "brain",
    termos: ["cerebro","mental","memoria","neuro","psicolog","ansiedade","depressao","foco"],
    desenho:
      "<path class=\"traco\" pathLength=\"100\" d=\"M12 18V5\" /> <path class=\"traco\" pathLength=\"100\" d=\"M15 13a4.17 4.17 0 0 1-3-4 4.17 4.17 0 0 1-3 4\" /> <path class=\"traco\" pathLength=\"100\" d=\"M17.707 6.294A3 3 0 1 0 12 5a3 3 0 1 0-5.707 1.294\" /> <path class=\"traco\" pathLength=\"100\" d=\"M17.996 5.125a4 4 0 0 1 2.526 5.77\" /> <path class=\"traco\" pathLength=\"100\" d=\"M18 18a4 4 0 0 0 2-7.465\" /> <path class=\"traco\" pathLength=\"100\" d=\"M19.967 17.482a4 4 0 1 1-7.967.517 4 4 0 1 1-7.967-.517\" /> <path class=\"traco\" pathLength=\"100\" d=\"M6 18a4 4 0 0 1-2-7.465\" /> <path class=\"traco\" pathLength=\"100\" d=\"M6.004 5.125a4 4 0 0 0-2.526 5.77\" />",
  },
  {
    chave: "bone",
    termos: ["osso","ossos","fratura","ortoped","coluna","articulac","joelho"],
    desenho:
      "<path class=\"traco\" pathLength=\"100\" d=\"M17 10c.7-.7 1.69 0 2.5 0a2.5 2.5 0 1 0 0-5 .5.5 0 0 1-.5-.5 2.5 2.5 0 1 0-5 0c0 .81.7 1.8 0 2.5l-7 7c-.7.7-1.69 0-2.5 0a2.5 2.5 0 0 0 0 5c.28 0 .5.22.5.5a2.5 2.5 0 1 0 5 0c0-.81-.7-1.8 0-2.5Z\" />",
  },
  {
    chave: "eye",
    termos: ["olho","olhos","visao","ocular","oftalmo","enxergar","vista"],
    desenho:
      "<path class=\"traco\" pathLength=\"100\" d=\"M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0\" /> <circle class=\"traco\" pathLength=\"100\" cx=\"12\" cy=\"12\" r=\"3\" />",
  },
  {
    chave: "ear",
    termos: ["ouvido","audicao","auditiv","escutar","surdez"],
    desenho:
      "<path class=\"traco\" pathLength=\"100\" d=\"M6 8.5a6.5 6.5 0 1 1 13 0c0 6-6 6-6 10a3.5 3.5 0 1 1-7 0\" /> <path class=\"traco\" pathLength=\"100\" d=\"M15 8.5a2.5 2.5 0 0 0-5 0v1a2 2 0 1 1 0 4\" />",
  },
  {
    chave: "stethoscope",
    termos: ["medico","medica","clinic","diagnostic","exame","especialista","avalia","avaliac","consulta","retorno"],
    desenho:
      "<path class=\"traco\" pathLength=\"100\" d=\"M11 2v2\" /> <path class=\"traco\" pathLength=\"100\" d=\"M5 2v2\" /> <path class=\"traco\" pathLength=\"100\" d=\"M5 3H4a2 2 0 0 0-2 2v4a6 6 0 0 0 12 0V5a2 2 0 0 0-2-2h-1\" /> <path class=\"traco\" pathLength=\"100\" d=\"M8 15a6 6 0 0 0 12 0v-3\" /> <circle class=\"traco\" pathLength=\"100\" cx=\"20\" cy=\"10\" r=\"2\" />",
  },
  {
    chave: "pill",
    termos: ["remedio","medicament","comprimido","antibiotic","dose","tratamento"],
    desenho:
      "<path class=\"traco\" pathLength=\"100\" d=\"m10.5 20.5 10-10a4.95 4.95 0 1 0-7-7l-10 10a4.95 4.95 0 1 0 7 7\" /> <path class=\"traco\" pathLength=\"100\" d=\"m8.5 8.5 7 7\" />",
  },
  {
    chave: "syringe",
    termos: ["vacina","injec","seringa","botox","anestesia","aplicac"],
    desenho:
      "<path class=\"traco\" pathLength=\"100\" d=\"m18 2 4 4\" /> <path class=\"traco\" pathLength=\"100\" d=\"m17 7 3-3\" /> <path class=\"traco\" pathLength=\"100\" d=\"M19 9 8.7 19.3c-1 1-2.5 1-3.4 0l-.6-.6c-1-1-1-2.5 0-3.4L15 5\" /> <path class=\"traco\" pathLength=\"100\" d=\"m9 11 4 4\" /> <path class=\"traco\" pathLength=\"100\" d=\"m5 19-3 3\" /> <path class=\"traco\" pathLength=\"100\" d=\"m14 4 6 6\" />",
  },
  {
    chave: "hospital",
    termos: ["hospital","emergenc","interna","cirurgia","uti"],
    desenho:
      "<path class=\"traco\" pathLength=\"100\" d=\"M12 7v4\" /> <path class=\"traco\" pathLength=\"100\" d=\"M14 21v-3a2 2 0 0 0-4 0v3\" /> <path class=\"traco\" pathLength=\"100\" d=\"M14 9h-4\" /> <path class=\"traco\" pathLength=\"100\" d=\"M18 11h2a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-9a2 2 0 0 1 2-2h2\" /> <path class=\"traco\" pathLength=\"100\" d=\"M18 21V5a2 2 0 0 0-2-2H8a2 2 0 0 0-2 2v16\" />",
  },
  {
    chave: "bandage",
    termos: ["ferida","curativo","machuc","lesao","cicatriz","inflamac"],
    desenho:
      "<path class=\"traco\" pathLength=\"100\" d=\"M10 10.01h.01\" /> <path class=\"traco\" pathLength=\"100\" d=\"M10 14.01h.01\" /> <path class=\"traco\" pathLength=\"100\" d=\"M14 10.01h.01\" /> <path class=\"traco\" pathLength=\"100\" d=\"M14 14.01h.01\" /> <path class=\"traco\" pathLength=\"100\" d=\"M18 6v12\" /> <path class=\"traco\" pathLength=\"100\" d=\"M6 6v12\" /> <rect class=\"traco\" pathLength=\"100\" x=\"2\" y=\"6\" width=\"20\" height=\"12\" rx=\"2\" />",
  },
  {
    chave: "droplet",
    termos: ["sangue","sangrament","agua","hidrat","liquido","suor","saliva"],
    desenho:
      "<path class=\"traco\" pathLength=\"100\" d=\"M12 22a7 7 0 0 0 7-7c0-2-1-3.9-3-5.5s-3.5-4-4-6.5c-.5 2.5-2 4.9-4 6.5S5 13 5 15a7 7 0 0 0 7 7\" />",
  },
  {
    chave: "thermometer",
    termos: ["febre","temperatura","calor"],
    desenho:
      "<path class=\"traco\" pathLength=\"100\" d=\"M14 4v10.54a4 4 0 1 1-4 0V4a2 2 0 0 1 4 0\" />",
  },
  {
    chave: "dumbbell",
    termos: ["treino","trein","treinament","academia","musculac","exercicio","forca","muscul"],
    desenho:
      "<path class=\"traco\" pathLength=\"100\" d=\"M17.596 12.768a2 2 0 1 0 2.829-2.829l-1.768-1.767a2 2 0 0 0 2.828-2.829l-2.828-2.828a2 2 0 0 0-2.829 2.828l-1.767-1.768a2 2 0 1 0-2.829 2.829z\" /> <path class=\"traco\" pathLength=\"100\" d=\"m2.5 21.5 1.4-1.4\" /> <path class=\"traco\" pathLength=\"100\" d=\"m20.1 3.9 1.4-1.4\" /> <path class=\"traco\" pathLength=\"100\" d=\"M5.343 21.485a2 2 0 1 0 2.829-2.828l1.767 1.768a2 2 0 1 0 2.829-2.829l-6.364-6.364a2 2 0 1 0-2.829 2.829l1.768 1.767a2 2 0 0 0-2.828 2.829z\" /> <path class=\"traco\" pathLength=\"100\" d=\"m9.6 14.4 4.8-4.8\" />",
  },
  {
    chave: "footprints",
    termos: ["caminhada","corrida","passo","andar","correr","pisada"],
    desenho:
      "<path class=\"traco\" pathLength=\"100\" d=\"M4 16v-2.38C4 11.5 2.97 10.5 3 8c.03-2.72 1.49-6 4.5-6C9.37 2 10 3.8 10 5.5c0 3.11-2 5.66-2 8.68V16a2 2 0 1 1-4 0\" /> <path class=\"traco\" pathLength=\"100\" d=\"M20 20v-2.38c0-2.12 1.03-3.12 1-5.62-.03-2.72-1.49-6-4.5-6C14.63 6 14 7.8 14 9.5c0 3.11 2 5.66 2 8.68V20a2 2 0 1 0 4 0\" /> <path class=\"traco\" pathLength=\"100\" d=\"M16 17h4\" /> <path class=\"traco\" pathLength=\"100\" d=\"M4 13h4\" />",
  },
  {
    chave: "apple",
    termos: ["aliment","comida","dieta","fruta","nutri","refeicao"],
    desenho:
      "<path class=\"traco\" pathLength=\"100\" d=\"M12 6.528V3a1 1 0 0 1 1-1\" /> <path class=\"traco\" pathLength=\"100\" d=\"M18.237 21A15 15 0 0 0 22 11a6 6 0 0 0-10-4.472A6 6 0 0 0 2 11a15.1 15.1 0 0 0 3.763 10 3 3 0 0 0 3.648.648 5.5 5.5 0 0 1 5.178 0A3 3 0 0 0 18.237 21\" />",
  },
  {
    chave: "salad",
    termos: ["salada","legume","verdura","vegetal","fibra"],
    desenho:
      "<path class=\"traco\" pathLength=\"100\" d=\"M19.496 12a2.5 2.5 0 0 0 .399-2.214A2 2 0 0 0 20.32 6.5 2 2 0 0 0 19 3a2 2 0 0 0-1.5.68 2 2 0 0 0-3.287.424 2.5 2.5 0 0 0-3.189 2.06A3 3 0 0 0 12 12l4-4\" /> <path class=\"traco\" pathLength=\"100\" d=\"M4 12a1 1 0 0 0-.99 1.133A9 9 0 0 0 12 21a9 9 0 0 0 8.99-7.867A1 1 0 0 0 20 12z\" /> <path class=\"traco\" pathLength=\"100\" d=\"M7 21h10\" /> <path class=\"traco\" pathLength=\"100\" d=\"M9.85 6.907A3.5 3.5 0 0 0 5.05 12\" />",
  },
  {
    chave: "bed",
    termos: ["sono","dormir","cama","descanso","insonia","repouso"],
    desenho:
      "<path class=\"traco\" pathLength=\"100\" d=\"M2 4v16\" /> <path class=\"traco\" pathLength=\"100\" d=\"M2 8h18a2 2 0 0 1 2 2v10\" /> <path class=\"traco\" pathLength=\"100\" d=\"M2 17h20\" /> <path class=\"traco\" pathLength=\"100\" d=\"M6 8v9\" />",
  },
  {
    chave: "moon",
    termos: ["noite","madrugada","noturn"],
    desenho:
      "<path class=\"traco\" pathLength=\"100\" d=\"M20.985 12.486a9 9 0 1 1-9.473-9.472c.405-.022.617.46.402.803a6 6 0 0 0 8.268 8.268c.344-.215.825-.004.803.401\" />",
  },
  {
    chave: "sun",
    termos: ["sol","manha","solar","verao"],
    desenho:
      "<circle class=\"traco\" pathLength=\"100\" cx=\"12\" cy=\"12\" r=\"4\" /> <path class=\"traco\" pathLength=\"100\" d=\"M12 2v2\" /> <path class=\"traco\" pathLength=\"100\" d=\"M12 20v2\" /> <path class=\"traco\" pathLength=\"100\" d=\"m4.93 4.93 1.41 1.41\" /> <path class=\"traco\" pathLength=\"100\" d=\"m17.66 17.66 1.41 1.41\" /> <path class=\"traco\" pathLength=\"100\" d=\"M2 12h2\" /> <path class=\"traco\" pathLength=\"100\" d=\"M20 12h2\" /> <path class=\"traco\" pathLength=\"100\" d=\"m6.34 17.66-1.41 1.41\" /> <path class=\"traco\" pathLength=\"100\" d=\"m19.07 4.93-1.41 1.41\" />",
  },
  {
    chave: "baby",
    termos: ["bebe","crianca","filho","infantil","gravid","gestac"],
    desenho:
      "<path class=\"traco\" pathLength=\"100\" d=\"M10 16c.5.3 1.2.5 2 .5s1.5-.2 2-.5\" /> <path class=\"traco\" pathLength=\"100\" d=\"M15 12h.01\" /> <path class=\"traco\" pathLength=\"100\" d=\"M19.38 6.813A9 9 0 0 1 20.8 10.2a2 2 0 0 1 0 3.6 9 9 0 0 1-17.6 0 2 2 0 0 1 0-3.6A9 9 0 0 1 12 3c2 0 3.5 1.1 3.5 2.5s-.9 2.5-2 2.5c-.8 0-1.5-.4-1.5-1\" /> <path class=\"traco\" pathLength=\"100\" d=\"M9 12h.01\" />",
  },
  {
    chave: "person-standing",
    termos: ["postura","corpo","pessoa","paciente","adulto"],
    desenho:
      "<path class=\"traco\" pathLength=\"100\" d=\"M12 8v6\" /> <path class=\"traco\" pathLength=\"100\" d=\"m16 21-.59-1.27A32.6 32.6 0 0 0 12 14a32.6 32.6 0 0 0-3.41 5.73L8 21\" /> <path class=\"traco\" pathLength=\"100\" d=\"M5 6s3.5 2 7 2 7-2 7-2\" /> <circle class=\"traco\" pathLength=\"100\" cx=\"12\" cy=\"4\" r=\"1\" fill=\"currentColor\" />",
  },
  {
    chave: "scale",
    termos: ["peso","balanca","emagre","obesidade","quilo","gordura"],
    desenho:
      "<path class=\"traco\" pathLength=\"100\" d=\"M12 3v18\" /> <path class=\"traco\" pathLength=\"100\" d=\"m19 8 3 8a5 5 0 0 1-6 0zV7\" /> <path class=\"traco\" pathLength=\"100\" d=\"M3 7h1a17 17 0 0 0 8-2 17 17 0 0 0 8 2h1\" /> <path class=\"traco\" pathLength=\"100\" d=\"m5 8 3 8a5 5 0 0 1-6 0zV7\" /> <path class=\"traco\" pathLength=\"100\" d=\"M7 21h10\" />",
  },
  {
    chave: "microscope",
    termos: ["pesquisa","laboratorio","cientific","bacteria","virus","germe"],
    desenho:
      "<path class=\"traco\" pathLength=\"100\" d=\"M6 18h8\" /> <path class=\"traco\" pathLength=\"100\" d=\"M3 22h18\" /> <path class=\"traco\" pathLength=\"100\" d=\"M14 22a7 7 0 1 0 0-14h-1\" /> <path class=\"traco\" pathLength=\"100\" d=\"M9 14h2\" /> <path class=\"traco\" pathLength=\"100\" d=\"M9 12a2 2 0 0 1-2-2V6h6v4a2 2 0 0 1-2 2Z\" /> <path class=\"traco\" pathLength=\"100\" d=\"M12 6V3a1 1 0 0 0-1-1H9a1 1 0 0 0-1 1v3\" />",
  },
  {
    chave: "dna",
    termos: ["genetic","hereditar","dna"],
    desenho:
      "<path class=\"traco\" pathLength=\"100\" d=\"m10 16 1.5 1.5\" /> <path class=\"traco\" pathLength=\"100\" d=\"m14 8-1.5-1.5\" /> <path class=\"traco\" pathLength=\"100\" d=\"M15 2c-1.798 1.998-2.518 3.995-2.807 5.993\" /> <path class=\"traco\" pathLength=\"100\" d=\"m16.5 10.5 1 1\" /> <path class=\"traco\" pathLength=\"100\" d=\"m17 6-2.891-2.891\" /> <path class=\"traco\" pathLength=\"100\" d=\"M2 15c6.667-6 13.333 0 20-6\" /> <path class=\"traco\" pathLength=\"100\" d=\"m20 9 .891.891\" /> <path class=\"traco\" pathLength=\"100\" d=\"M3.109 14.109 4 15\" /> <path class=\"traco\" pathLength=\"100\" d=\"m6.5 12.5 1 1\" /> <path class=\"traco\" pathLength=\"100\" d=\"m7 18 2.891 2.891\" /> <path class=\"traco\" pathLength=\"100\" d=\"M9 22c1.798-1.998 2.518-3.995 2.807-5.993\" />",
  },
  {
    chave: "shield",
    termos: ["protec","prevenc","imunidade","defesa","seguro","garantia"],
    desenho:
      "<path class=\"traco\" pathLength=\"100\" d=\"M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z\" />",
  },
  {
    chave: "house",
    termos: ["casa","imovel","residenc","moradia","apartament","lar"],
    desenho:
      "<path class=\"traco\" pathLength=\"100\" d=\"M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8\" /> <path class=\"traco\" pathLength=\"100\" d=\"M3 10a2 2 0 0 1 .709-1.528l7-6a2 2 0 0 1 2.582 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z\" />",
  },
  {
    chave: "key",
    termos: ["chave","aluguel","alugar","locac","inquilino"],
    desenho:
      "<path class=\"traco\" pathLength=\"100\" d=\"m2 21 9.6-9.6\" /> <path class=\"traco\" pathLength=\"100\" d=\"m7.5 15.5 2.3 2.3a1 1 0 0 1 0 1.4l-2.1 2.1a1 1 0 0 1-1.4 0L4 19\" /> <circle class=\"traco\" pathLength=\"100\" cx=\"15.5\" cy=\"7.5\" r=\"5.5\" />",
  },
  {
    chave: "building",
    termos: ["predio","empresa","escritorio","condominio","comercial"],
    desenho:
      "<path class=\"traco\" pathLength=\"100\" d=\"M12 10h.01\" /> <path class=\"traco\" pathLength=\"100\" d=\"M12 14h.01\" /> <path class=\"traco\" pathLength=\"100\" d=\"M12 6h.01\" /> <path class=\"traco\" pathLength=\"100\" d=\"M16 10h.01\" /> <path class=\"traco\" pathLength=\"100\" d=\"M16 14h.01\" /> <path class=\"traco\" pathLength=\"100\" d=\"M16 6h.01\" /> <path class=\"traco\" pathLength=\"100\" d=\"M8 10h.01\" /> <path class=\"traco\" pathLength=\"100\" d=\"M8 14h.01\" /> <path class=\"traco\" pathLength=\"100\" d=\"M8 6h.01\" /> <path class=\"traco\" pathLength=\"100\" d=\"M9 22v-3a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v3\" /> <rect class=\"traco\" pathLength=\"100\" x=\"4\" y=\"2\" width=\"16\" height=\"20\" rx=\"2\" />",
  },
  {
    chave: "hammer",
    termos: ["obra","reforma","construc","conserto","pedreiro"],
    desenho:
      "<path class=\"traco\" pathLength=\"100\" d=\"m15 12-9.373 9.373a1 1 0 0 1-3.001-3L12 9\" /> <path class=\"traco\" pathLength=\"100\" d=\"m18 15 4-4\" /> <path class=\"traco\" pathLength=\"100\" d=\"m21.5 11.5-1.914-1.914A2 2 0 0 1 19 8.172v-.344a2 2 0 0 0-.586-1.414l-1.657-1.657A6 6 0 0 0 12.516 3H9l1.243 1.243A6 6 0 0 1 12 8.485V10l2 2h1.172a2 2 0 0 1 1.414.586L18.5 14.5\" />",
  },
  {
    chave: "wrench",
    termos: ["manutenc","ajuste","ferrament","tecnic","reparo"],
    desenho:
      "<path class=\"traco\" pathLength=\"100\" d=\"M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.106-3.105c.32-.322.863-.22.983.218a6 6 0 0 1-8.259 7.057l-7.91 7.91a1 1 0 0 1-2.999-3l7.91-7.91a6 6 0 0 1 7.057-8.259c.438.12.54.662.219.984z\" />",
  },
  {
    chave: "ruler",
    termos: ["medida","metro","tamanho","dimensao","area","centimetr"],
    desenho:
      "<path class=\"traco\" pathLength=\"100\" d=\"M21.3 15.3a2.4 2.4 0 0 1 0 3.4l-2.6 2.6a2.4 2.4 0 0 1-3.4 0L2.7 8.7a2.41 2.41 0 0 1 0-3.4l2.6-2.6a2.41 2.41 0 0 1 3.4 0Z\" /> <path class=\"traco\" pathLength=\"100\" d=\"m14.5 12.5 2-2\" /> <path class=\"traco\" pathLength=\"100\" d=\"m11.5 9.5 2-2\" /> <path class=\"traco\" pathLength=\"100\" d=\"m8.5 6.5 2-2\" /> <path class=\"traco\" pathLength=\"100\" d=\"m17.5 15.5 2-2\" />",
  },
  {
    chave: "gavel",
    termos: ["juiz","justica","processo","tribunal","sentenca","audiencia","judicial"],
    desenho:
      "<path class=\"traco\" pathLength=\"100\" d=\"m14 13-8.381 8.38a1 1 0 0 1-3.001-3l8.384-8.381\" /> <path class=\"traco\" pathLength=\"100\" d=\"m16 16 6-6\" /> <path class=\"traco\" pathLength=\"100\" d=\"m21.5 10.5-8-8\" /> <path class=\"traco\" pathLength=\"100\" d=\"m8 8 6-6\" /> <path class=\"traco\" pathLength=\"100\" d=\"m8.5 7.5 8 8\" />",
  },
  {
    chave: "scroll",
    termos: ["lei","legisla","norma","regra","artigo","codigo","estatuto"],
    desenho:
      "<path class=\"traco\" pathLength=\"100\" d=\"M19 17V5a2 2 0 0 0-2-2H4\" /> <path class=\"traco\" pathLength=\"100\" d=\"M8 21h12a2 2 0 0 0 2-2v-1a1 1 0 0 0-1-1H11a1 1 0 0 0-1 1v1a2 2 0 1 1-4 0V5a2 2 0 1 0-4 0v2a1 1 0 0 0 1 1h3\" />",
  },
  {
    chave: "file-text",
    termos: ["contrato","documento","laudo","relatorio","peticao","certidao","clausula","matricula","escritura"],
    desenho:
      "<path class=\"traco\" pathLength=\"100\" d=\"M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z\" /> <path class=\"traco\" pathLength=\"100\" d=\"M14 2v5a1 1 0 0 0 1 1h5\" /> <path class=\"traco\" pathLength=\"100\" d=\"M10 9H8\" /> <path class=\"traco\" pathLength=\"100\" d=\"M16 13H8\" /> <path class=\"traco\" pathLength=\"100\" d=\"M16 17H8\" />",
  },
  {
    chave: "briefcase",
    termos: ["trabalho","emprego","carreira","profiss","negocio","empregador"],
    desenho:
      "<path class=\"traco\" pathLength=\"100\" d=\"M16 20V4a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16\" /> <rect class=\"traco\" pathLength=\"100\" width=\"20\" height=\"14\" x=\"2\" y=\"6\" rx=\"2\" />",
  },
  {
    chave: "banknote",
    termos: ["dinheiro","reais","pagamento","pagar","salario","custo","preco","valor"],
    desenho:
      "<rect class=\"traco\" pathLength=\"100\" width=\"20\" height=\"12\" x=\"2\" y=\"6\" rx=\"2\" /> <circle class=\"traco\" pathLength=\"100\" cx=\"12\" cy=\"12\" r=\"2\" /> <path class=\"traco\" pathLength=\"100\" d=\"M6 12h.01M18 12h.01\" />",
  },
  {
    chave: "coins",
    termos: ["moeda","centavo","troco","renda","comissao","juro","juros"],
    desenho:
      "<path class=\"traco\" pathLength=\"100\" d=\"M13.744 17.736a6 6 0 1 1-7.48-7.48\" /> <path class=\"traco\" pathLength=\"100\" d=\"M15 6h1v4\" /> <path class=\"traco\" pathLength=\"100\" d=\"m6.134 14.768.866-.5 2 3.464\" /> <circle class=\"traco\" pathLength=\"100\" cx=\"16\" cy=\"8\" r=\"6\" />",
  },
  {
    chave: "credit-card",
    termos: ["cartao","credito","debito","parcel","fatura","divida","endivid"],
    desenho:
      "<rect class=\"traco\" pathLength=\"100\" width=\"20\" height=\"14\" x=\"2\" y=\"5\" rx=\"2\" /> <line class=\"traco\" pathLength=\"100\" x1=\"2\" x2=\"22\" y1=\"10\" y2=\"10\" /> <path class=\"traco\" pathLength=\"100\" d=\"M6 14h2\" />",
  },
  {
    chave: "piggy-bank",
    termos: ["poupanca","economia","economizar","reserva","guardar"],
    desenho:
      "<path class=\"traco\" pathLength=\"100\" d=\"M11 17h3v2a1 1 0 0 0 1 1h2a1 1 0 0 0 1-1v-3a3.16 3.16 0 0 0 2-2h1a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1h-1a5 5 0 0 0-2-4V3a4 4 0 0 0-3.2 1.6l-.3.4H11a6 6 0 0 0-6 6v1a5 5 0 0 0 2 4v3a1 1 0 0 0 1 1h2a1 1 0 0 0 1-1z\" /> <path class=\"traco\" pathLength=\"100\" d=\"M16 10h.01\" /> <path class=\"traco\" pathLength=\"100\" d=\"M2 8v1a2 2 0 0 0 2 2h1\" />",
  },
  {
    chave: "wallet",
    termos: ["carteira","bolso","orcamento"],
    desenho:
      "<path class=\"traco\" pathLength=\"100\" d=\"M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1\" /> <path class=\"traco\" pathLength=\"100\" d=\"M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4\" />",
  },
  {
    chave: "trending-up",
    termos: ["crescimento","cresce","aumenta","aumento","subiu","alta","lucro","rendiment"],
    desenho:
      "<path class=\"traco\" pathLength=\"100\" d=\"M16 7h6v6\" /> <path class=\"traco\" pathLength=\"100\" d=\"m22 7-8.5 8.5-5-5L2 17\" />",
  },
  {
    chave: "trending-down",
    termos: ["queda","caiu","perda","prejuizo","baixa","diminui","reduz"],
    desenho:
      "<path class=\"traco\" pathLength=\"100\" d=\"M16 17h6v-6\" /> <path class=\"traco\" pathLength=\"100\" d=\"m22 17-8.5-8.5-5 5L2 7\" />",
  },
  {
    chave: "receipt",
    termos: ["nota fiscal","recibo","imposto","tributo","boleto"],
    desenho:
      "<path class=\"traco\" pathLength=\"100\" d=\"M12 17V7\" /> <path class=\"traco\" pathLength=\"100\" d=\"M16 8h-6a2 2 0 0 0 0 4h4a2 2 0 0 1 0 4H8\" /> <path class=\"traco\" pathLength=\"100\" d=\"M4 3a1 1 0 0 1 1-1 1.3 1.3 0 0 1 .7.2l.933.6a1.3 1.3 0 0 0 1.4 0l.934-.6a1.3 1.3 0 0 1 1.4 0l.933.6a1.3 1.3 0 0 0 1.4 0l.933-.6a1.3 1.3 0 0 1 1.4 0l.934.6a1.3 1.3 0 0 0 1.4 0l.933-.6A1.3 1.3 0 0 1 19 2a1 1 0 0 1 1 1v18a1 1 0 0 1-1 1 1.3 1.3 0 0 1-.7-.2l-.933-.6a1.3 1.3 0 0 0-1.4 0l-.934.6a1.3 1.3 0 0 1-1.4 0l-.933-.6a1.3 1.3 0 0 0-1.4 0l-.933.6a1.3 1.3 0 0 1-1.4 0l-.934-.6a1.3 1.3 0 0 0-1.4 0l-.933.6a1.3 1.3 0 0 1-.7.2 1 1 0 0 1-1-1z\" />",
  },
  {
    chave: "calculator",
    termos: ["calculo","calcular","somar","simulac","planilha"],
    desenho:
      "<rect class=\"traco\" pathLength=\"100\" width=\"16\" height=\"20\" x=\"4\" y=\"2\" rx=\"2\" /> <line class=\"traco\" pathLength=\"100\" x1=\"8\" x2=\"16\" y1=\"6\" y2=\"6\" /> <line class=\"traco\" pathLength=\"100\" x1=\"16\" x2=\"16\" y1=\"14\" y2=\"18\" /> <path class=\"traco\" pathLength=\"100\" d=\"M16 10h.01\" /> <path class=\"traco\" pathLength=\"100\" d=\"M12 10h.01\" /> <path class=\"traco\" pathLength=\"100\" d=\"M8 10h.01\" /> <path class=\"traco\" pathLength=\"100\" d=\"M12 14h.01\" /> <path class=\"traco\" pathLength=\"100\" d=\"M8 14h.01\" /> <path class=\"traco\" pathLength=\"100\" d=\"M12 18h.01\" /> <path class=\"traco\" pathLength=\"100\" d=\"M8 18h.01\" />",
  },
  {
    chave: "dog",
    termos: ["cachorro","cao","caes","pet","filhote"],
    desenho:
      "<path class=\"traco\" pathLength=\"100\" d=\"M11.25 16.25h1.5L12 17z\" /> <path class=\"traco\" pathLength=\"100\" d=\"M16 14v.5\" /> <path class=\"traco\" pathLength=\"100\" d=\"M4.42 11.247A13.2 13.2 0 0 0 4 14.556C4 18.728 7.582 21 12 21s8-2.272 8-6.444a11.7 11.7 0 0 0-.493-3.309\" /> <path class=\"traco\" pathLength=\"100\" d=\"M8 14v.5\" /> <path class=\"traco\" pathLength=\"100\" d=\"M8.5 8.5c-.384 1.05-1.083 2.028-2.344 2.5-1.931.722-3.576-.297-3.656-1-.113-.994 1.177-6.53 4-7 1.923-.321 3.651.845 3.651 2.235A7.5 7.5 0 0 1 14 5.277c0-1.39 1.844-2.598 3.767-2.277 2.823.47 4.113 6.006 4 7-.08.703-1.725 1.722-3.656 1-1.261-.472-1.855-1.45-2.239-2.5\" />",
  },
  {
    chave: "cat",
    termos: ["gato","gatos","felino"],
    desenho:
      "<path class=\"traco\" pathLength=\"100\" d=\"M12 5c.67 0 1.35.09 2 .26 1.78-2 5.03-2.84 6.42-2.26 1.4.58-.42 7-.42 7 .57 1.07 1 2.24 1 3.44C21 17.9 16.97 21 12 21s-9-3-9-7.56c0-1.25.5-2.4 1-3.44 0 0-1.89-6.42-.5-7s4.72.23 6.5 2.23A9 9 0 0 1 12 5\" /> <path class=\"traco\" pathLength=\"100\" d=\"M8 14v.5\" /> <path class=\"traco\" pathLength=\"100\" d=\"M16 14v.5\" /> <path class=\"traco\" pathLength=\"100\" d=\"M11.25 16.25h1.5L12 17z\" />",
  },
  {
    chave: "book-open",
    termos: ["livro","leitura","capitulo","pagina"],
    desenho:
      "<path class=\"traco\" pathLength=\"100\" d=\"M12 5v16\" /> <path class=\"traco\" pathLength=\"100\" d=\"M20.001 19A2 2 0 0 0 22 17V5a2 2 0 0 0-1.999-2L16 3.002A5 5 0 0 0 12 5a5 5 0 0 0-4-2H4a2 2 0 0 0-2 2v12a2 2 0 0 0 1.999 2H8a5 5 0 0 1 4 2 5 5 0 0 1 4-2z\" />",
  },
  {
    chave: "graduation-cap",
    termos: ["curso","formac","faculdade","aula","diploma","aprender","estudo","escola"],
    desenho:
      "<path class=\"traco\" pathLength=\"100\" d=\"M21.42 10.922a1 1 0 0 0-.019-1.838L12.83 5.18a2 2 0 0 0-1.66 0L2.6 9.08a1 1 0 0 0 0 1.832l8.57 3.908a2 2 0 0 0 1.66 0z\" /> <path class=\"traco\" pathLength=\"100\" d=\"M22 10v6\" /> <path class=\"traco\" pathLength=\"100\" d=\"M6 12.5V16a6 3 0 0 0 12 0v-3.5\" />",
  },
  {
    chave: "pencil",
    termos: ["escrever","anota","redac","prova","caderno"],
    desenho:
      "<path class=\"traco\" pathLength=\"100\" d=\"M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z\" /> <path class=\"traco\" pathLength=\"100\" d=\"m15 5 4 4\" />",
  },
  {
    chave: "users",
    termos: ["equipe","time","pessoas","grupo","publico","familia","turma"],
    desenho:
      "<path class=\"traco\" pathLength=\"100\" d=\"M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2\" /> <path class=\"traco\" pathLength=\"100\" d=\"M16 3.128a4 4 0 0 1 0 7.744\" /> <path class=\"traco\" pathLength=\"100\" d=\"M22 21v-2a4 4 0 0 0-3-3.87\" /> <circle class=\"traco\" pathLength=\"100\" cx=\"9\" cy=\"7\" r=\"4\" />",
  },
  {
    chave: "user",
    termos: ["cliente","usuario","perfil","candidato"],
    desenho:
      "<path class=\"traco\" pathLength=\"100\" d=\"M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2\" /> <circle class=\"traco\" pathLength=\"100\" cx=\"12\" cy=\"7\" r=\"4\" />",
  },
  {
    chave: "phone",
    termos: ["telefone","ligac","ligar","contato"],
    desenho:
      "<path class=\"traco\" pathLength=\"100\" d=\"M13.832 16.568a1 1 0 0 0 1.213-.303l.355-.465A2 2 0 0 1 17 15h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2A18 18 0 0 1 2 4a2 2 0 0 1 2-2h3a2 2 0 0 1 2 2v3a2 2 0 0 1-.8 1.6l-.468.351a1 1 0 0 0-.292 1.233 14 14 0 0 0 6.392 6.384\" />",
  },
  {
    chave: "mail",
    termos: ["email","e-mail","caixa de entrada"],
    desenho:
      "<path class=\"traco\" pathLength=\"100\" d=\"m22 7-8.991 5.727a2 2 0 0 1-2.009 0L2 7\" /> <rect class=\"traco\" pathLength=\"100\" x=\"2\" y=\"4\" width=\"20\" height=\"16\" rx=\"2\" />",
  },
  {
    chave: "message-circle",
    termos: ["whatsapp","mensagem","conversa","chat","atendimento","comentario","coment"],
    desenho:
      "<path class=\"traco\" pathLength=\"100\" d=\"M2.992 16.342a2 2 0 0 1 .094 1.167l-1.065 3.29a1 1 0 0 0 1.236 1.168l3.413-.998a2 2 0 0 1 1.099.092 10 10 0 1 0-4.777-4.719\" />",
  },
  {
    chave: "calendar",
    termos: ["agenda","agendar","agende","marcar","marque","marcac","data","semana","compromisso"],
    desenho:
      "<path class=\"traco\" pathLength=\"100\" d=\"M8 2v3\" /> <path class=\"traco\" pathLength=\"100\" d=\"M16 2v3\" /> <rect class=\"traco\" pathLength=\"100\" x=\"3\" y=\"3\" width=\"18\" height=\"18\" rx=\"2\" /> <path class=\"traco\" pathLength=\"100\" d=\"M3 9h18\" />",
  },
  {
    chave: "clock",
    termos: ["hora","horario","minuto","demora","rapido","espera","prazo"],
    desenho:
      "<circle class=\"traco\" pathLength=\"100\" cx=\"12\" cy=\"12\" r=\"10\" /> <path class=\"traco\" pathLength=\"100\" d=\"M12 6v6l4 2\" />",
  },
  {
    chave: "map-pin",
    termos: ["local","endereco","cidade","regiao","bairro","onde"],
    desenho:
      "<path class=\"traco\" pathLength=\"100\" d=\"M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0\" /> <circle class=\"traco\" pathLength=\"100\" cx=\"12\" cy=\"10\" r=\"3\" />",
  },
  {
    chave: "truck",
    termos: ["frete","transporte","envio","encomenda","transportadora"],
    desenho:
      "<path class=\"traco\" pathLength=\"100\" d=\"M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2\" /> <path class=\"traco\" pathLength=\"100\" d=\"M15 18H9\" /> <path class=\"traco\" pathLength=\"100\" d=\"M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.624l-3.48-4.35A1 1 0 0 0 17.52 8H14\" /> <circle class=\"traco\" pathLength=\"100\" cx=\"17\" cy=\"18\" r=\"2\" /> <circle class=\"traco\" pathLength=\"100\" cx=\"7\" cy=\"18\" r=\"2\" />",
  },
  {
    chave: "shopping-cart",
    termos: ["compra","comprar","carrinho","pedido"],
    desenho:
      "<path class=\"traco\" pathLength=\"100\" d=\"m2.05 2.05 1.099-.028a1 1 0 0 1 1.008.815l2.69 14.347A1 1 0 0 0 7.83 18H18\" /> <path class=\"traco\" pathLength=\"100\" d=\"M4.563 5h16.435a1 1 0 0 1 .981 1.204l-1.026 6.226A2 2 0 0 1 18.962 14H6.25\" /> <circle class=\"traco\" pathLength=\"100\" cx=\"18\" cy=\"20\" r=\"2\" /> <circle class=\"traco\" pathLength=\"100\" cx=\"8\" cy=\"20\" r=\"2\" />",
  },
  {
    chave: "store",
    termos: ["loja","comercio","venda","vender","vendedor"],
    desenho:
      "<path class=\"traco\" pathLength=\"100\" d=\"M15 21v-5a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v5\" /> <path class=\"traco\" pathLength=\"100\" d=\"M17.774 10.31a1.12 1.12 0 0 0-1.549 0 2.5 2.5 0 0 1-3.451 0 1.12 1.12 0 0 0-1.548 0 2.5 2.5 0 0 1-3.452 0 1.12 1.12 0 0 0-1.549 0 2.5 2.5 0 0 1-3.77-3.248l2.889-4.184A2 2 0 0 1 7 2h10a2 2 0 0 1 1.653.873l2.895 4.192a2.5 2.5 0 0 1-3.774 3.244\" /> <path class=\"traco\" pathLength=\"100\" d=\"M4 10.95V19a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8.05\" />",
  },
  {
    chave: "lightbulb",
    termos: ["ideia","dica","solucao","sacada","descobr","segredo"],
    desenho:
      "<path class=\"traco\" pathLength=\"100\" d=\"M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5\" /> <path class=\"traco\" pathLength=\"100\" d=\"M9 18h6\" /> <path class=\"traco\" pathLength=\"100\" d=\"M10 22h4\" />",
  },
  {
    chave: "lock",
    termos: ["senha","seguranca","bloque","privacidade","sigilo"],
    desenho:
      "<rect class=\"traco\" pathLength=\"100\" width=\"18\" height=\"11\" x=\"3\" y=\"11\" rx=\"2\" ry=\"2\" /> <path class=\"traco\" pathLength=\"100\" d=\"M7 11V7a5 5 0 0 1 10 0v4\" />",
  },
  {
    chave: "wifi",
    termos: ["internet","conexao","online","rede","sinal de wifi"],
    desenho:
      "<path class=\"traco\" pathLength=\"100\" d=\"M12 20h.01\" /> <path class=\"traco\" pathLength=\"100\" d=\"M2 8.82a15 15 0 0 1 20 0\" /> <path class=\"traco\" pathLength=\"100\" d=\"M5 12.859a10 10 0 0 1 14 0\" /> <path class=\"traco\" pathLength=\"100\" d=\"M8.5 16.429a5 5 0 0 1 7 0\" />",
  },
  {
    chave: "laptop",
    termos: ["computador","notebook","sistema","software","site","plataforma"],
    desenho:
      "<path class=\"traco\" pathLength=\"100\" d=\"M18 5a2 2 0 0 1 2 2v8.526a2 2 0 0 0 .212.897l1.068 2.127a1 1 0 0 1-.9 1.45H3.62a1 1 0 0 1-.9-1.45l1.068-2.127A2 2 0 0 0 4 15.526V7a2 2 0 0 1 2-2z\" /> <path class=\"traco\" pathLength=\"100\" d=\"M20.054 15.987H3.946\" />",
  },
  {
    chave: "smartphone",
    termos: ["celular","aplicativo","app","tela"],
    desenho:
      "<rect class=\"traco\" pathLength=\"100\" x=\"6\" y=\"2\" width=\"12\" height=\"20\" rx=\"2\" ry=\"2\" /> <path class=\"traco\" pathLength=\"100\" d=\"M12 18h.01\" />",
  },
  {
    chave: "camera",
    termos: ["foto","imagem","filmagem","camera"],
    desenho:
      "<path class=\"traco\" pathLength=\"100\" d=\"M13.997 4a2 2 0 0 1 1.76 1.05l.486.9A2 2 0 0 0 18.003 7H20a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2h1.997a2 2 0 0 0 1.759-1.048l.489-.904A2 2 0 0 1 10.004 4z\" /> <circle class=\"traco\" pathLength=\"100\" cx=\"12\" cy=\"13\" r=\"3\" />",
  },
  {
    chave: "scissors",
    termos: ["corte","cortar","cabelo","barba"],
    desenho:
      "<circle class=\"traco\" pathLength=\"100\" cx=\"6\" cy=\"6\" r=\"3\" /> <path class=\"traco\" pathLength=\"100\" d=\"M8.12 8.12 12 12\" /> <path class=\"traco\" pathLength=\"100\" d=\"M20 4 8.12 15.88\" /> <circle class=\"traco\" pathLength=\"100\" cx=\"6\" cy=\"18\" r=\"3\" /> <path class=\"traco\" pathLength=\"100\" d=\"M14.8 14.8 20 20\" />",
  },
  {
    chave: "sparkles",
    termos: ["beleza","estetic","brilho","transformac"],
    desenho:
      "<path class=\"traco\" pathLength=\"100\" d=\"M11.017 2.814a1 1 0 0 1 1.966 0l1.051 5.558a2 2 0 0 0 1.594 1.594l5.558 1.051a1 1 0 0 1 0 1.966l-5.558 1.051a2 2 0 0 0-1.594 1.594l-1.051 5.558a1 1 0 0 1-1.966 0l-1.051-5.558a2 2 0 0 0-1.594-1.594l-5.558-1.051a1 1 0 0 1 0-1.966l5.558-1.051a2 2 0 0 0 1.594-1.594z\" /> <path class=\"traco\" pathLength=\"100\" d=\"M20 2v4\" /> <path class=\"traco\" pathLength=\"100\" d=\"M22 4h-4\" /> <circle class=\"traco\" pathLength=\"100\" cx=\"4\" cy=\"20\" r=\"2\" />",
  },
  {
    chave: "flame",
    termos: ["queima","fogo","incendi","ardor"],
    desenho:
      "<path class=\"traco\" pathLength=\"100\" d=\"M12 3q1 4 4 6.5t3 5.5a1 1 0 0 1-14 0 5 5 0 0 1 1-3 1 1 0 0 0 5 0c0-2-1.5-3-1.5-5q0-2 2.5-4\" />",
  },
  {
    chave: "leaf",
    termos: ["natural","planta","organic","sustenta","folha"],
    desenho:
      "<path class=\"traco\" pathLength=\"100\" d=\"M11 20a10 10 0 0 0 10-10 25.9 25.9 0 0 0-1.04-7.281 1 1 0 0 0-1.755-.325C15.833 5.5 13 5.5 9.8 6.1A7 7 0 0 0 11 20\" /> <path class=\"traco\" pathLength=\"100\" d=\"M2 21a5 5 0 0 1 2.911-4.544C7.613 15.212 8.351 15.24 11 13\" />",
  },
  {
    chave: "car",
    termos: ["carro","veiculo","automovel","dirigir","motorista"],
    desenho:
      "<path class=\"traco\" pathLength=\"100\" d=\"M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2\" /> <circle class=\"traco\" pathLength=\"100\" cx=\"7\" cy=\"17\" r=\"2\" /> <path class=\"traco\" pathLength=\"100\" d=\"M9 17h6\" /> <circle class=\"traco\" pathLength=\"100\" cx=\"17\" cy=\"17\" r=\"2\" />",
  },
  {
    chave: "plane",
    termos: ["viagem","viajar","voo","aviao","embarque"],
    desenho:
      "<path class=\"traco\" pathLength=\"100\" d=\"M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2\" />",
  },
  {
    chave: "bookmark",
    termos: ["salve","salvar","salva","guarde"],
    desenho:
      "<path class=\"traco\" pathLength=\"100\" d=\"M17 3a2 2 0 0 1 2 2v15a1 1 0 0 1-1.496.868l-4.512-2.578a2 2 0 0 0-1.984 0l-4.512 2.578A1 1 0 0 1 5 20V5a2 2 0 0 1 2-2z\" />",
  },
  {
    chave: "link",
    termos: ["link","clique","clicar","acesse","acessar","bio"],
    desenho:
      "<path class=\"traco\" pathLength=\"100\" d=\"m11 6 1.5-1.5a5 5 0 0 1 8.415 3.51A5 5 0 0 1 19.5 11.5L18 13\" /> <path class=\"traco\" pathLength=\"100\" d=\"m13 18-1.5 1.5a5 5 0 0 1-8.415-3.51A5 5 0 0 1 4.5 12.5L6 11\" /> <path class=\"traco\" pathLength=\"100\" d=\"m9 15 6-6\" />",
  },
  {
    chave: "share-2",
    termos: ["compartilh","encaminh","envie para","manda para"],
    desenho:
      "<circle class=\"traco\" pathLength=\"100\" cx=\"18\" cy=\"5\" r=\"3\" /> <circle class=\"traco\" pathLength=\"100\" cx=\"6\" cy=\"12\" r=\"3\" /> <circle class=\"traco\" pathLength=\"100\" cx=\"18\" cy=\"19\" r=\"3\" /> <line class=\"traco\" pathLength=\"100\" x1=\"8.59\" x2=\"15.42\" y1=\"13.51\" y2=\"17.49\" /> <line class=\"traco\" pathLength=\"100\" x1=\"15.41\" x2=\"8.59\" y1=\"6.51\" y2=\"10.49\" />",
  },
  {
    chave: "thumbs-up",
    termos: ["curtida","curtir","curte","like"],
    desenho:
      "<path class=\"traco\" pathLength=\"100\" d=\"M15 5.88 14 10h5.83a2 2 0 0 1 1.92 2.56l-2.33 8A2 2 0 0 1 17.5 22H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h2.76a2 2 0 0 0 1.79-1.11L12 2a3.13 3.13 0 0 1 3 3.88\" /> <path class=\"traco\" pathLength=\"100\" d=\"M7 10v12\" />",
  },
  {
    chave: "bell",
    termos: ["aviso","notificac","lembrete","sino"],
    desenho:
      "<path class=\"traco\" pathLength=\"100\" d=\"M10.268 21a2 2 0 0 0 3.464 0\" /> <path class=\"traco\" pathLength=\"100\" d=\"M3.262 15.326A1 1 0 0 0 4 17h16a1 1 0 0 0 .74-1.673C19.41 13.956 18 12.499 18 8A6 6 0 0 0 6 8c0 4.499-1.411 5.956-2.738 7.326\" />",
  },
  {
    chave: "list-checks",
    termos: ["lista","checklist","itens","requisitos","passos"],
    desenho:
      "<path class=\"traco\" pathLength=\"100\" d=\"M13 5h8\" /> <path class=\"traco\" pathLength=\"100\" d=\"M13 12h8\" /> <path class=\"traco\" pathLength=\"100\" d=\"M13 19h8\" /> <path class=\"traco\" pathLength=\"100\" d=\"m3 17 2 2 4-4\" /> <path class=\"traco\" pathLength=\"100\" d=\"m3 7 2 2 4-4\" />",
  },
  {
    chave: "target",
    termos: ["meta","objetivo","alvo","resultado"],
    desenho:
      "<circle class=\"traco\" pathLength=\"100\" cx=\"12\" cy=\"12\" r=\"10\" /> <circle class=\"traco\" pathLength=\"100\" cx=\"12\" cy=\"12\" r=\"6\" /> <circle class=\"traco\" pathLength=\"100\" cx=\"12\" cy=\"12\" r=\"2\" />",
  },
  {
    chave: "circle-check",
    termos: ["aprovado","correto","funciona","resolve","certo"],
    desenho:
      "<circle class=\"traco\" pathLength=\"100\" cx=\"12\" cy=\"12\" r=\"10\" /> <path class=\"traco\" pathLength=\"100\" d=\"m16 9-5.5 5.5L8 12\" />",
  },
  {
    chave: "circle-x",
    termos: ["errado","negado","recusado","reprovado"],
    desenho:
      "<circle class=\"traco\" pathLength=\"100\" cx=\"12\" cy=\"12\" r=\"10\" /> <path class=\"traco\" pathLength=\"100\" d=\"m15 9-6 6\" /> <path class=\"traco\" pathLength=\"100\" d=\"m9 9 6 6\" />",
  },
  {
    chave: "toothbrush",
    termos: ["escova","escovac","escovar"],
    desenho:
      "<path class=\"traco\" pathLength=\"100\" d=\"M15 11c-2 2-4 2-6 4l-7 7\" /> <path class=\"traco\" pathLength=\"100\" d=\"m22 4-7.414 7.414-2-2A2 2 0 0 1 14 6c0-.512.196-1.024.586-1.414A2 2 0 0 1 16 4a2 2 0 0 1 3.262-1.552l2.152 2.138\" />",
  },
  {
    chave: "cigarette",
    termos: ["cigarro","fumo","fumar","tabaco","fumante"],
    desenho:
      "<path class=\"traco\" pathLength=\"100\" d=\"M17 12H3a1 1 0 0 0-1 1v2a1 1 0 0 0 1 1h14\" /> <path class=\"traco\" pathLength=\"100\" d=\"M18 8c0-2.5-2-2.5-2-5\" /> <path class=\"traco\" pathLength=\"100\" d=\"M21 16a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1\" /> <path class=\"traco\" pathLength=\"100\" d=\"M22 8c0-2.5-2-2.5-2-5\" /> <path class=\"traco\" pathLength=\"100\" d=\"M7 12v4\" />",
  },
  {
    chave: "wine",
    termos: ["alcool","bebida","vinho","cerveja","alcoolic"],
    desenho:
      "<path class=\"traco\" pathLength=\"100\" d=\"M8 22h8\" /> <path class=\"traco\" pathLength=\"100\" d=\"M7 10h10\" /> <path class=\"traco\" pathLength=\"100\" d=\"M12 15v7\" /> <path class=\"traco\" pathLength=\"100\" d=\"M12 15a5 5 0 0 0 5-5c0-2-.5-4-2-8H9c-1.5 4-2 6-2 8a5 5 0 0 0 5 5\" />",
  },
  {
    chave: "coffee",
    termos: ["cafe","cafeina"],
    desenho:
      "<path class=\"traco\" pathLength=\"100\" d=\"M10 2v2\" /> <path class=\"traco\" pathLength=\"100\" d=\"M14 2v2\" /> <path class=\"traco\" pathLength=\"100\" d=\"M16 8a1 1 0 0 1 1 1v8a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V9a1 1 0 0 1 1-1h14a4 4 0 1 1 0 8h-1\" /> <path class=\"traco\" pathLength=\"100\" d=\"M6 2v2\" />",
  },
  {
    chave: "candy",
    termos: ["acucar","doce","bala","glicose"],
    desenho:
      "<path class=\"traco\" pathLength=\"100\" d=\"M10 7v10.9\" /> <path class=\"traco\" pathLength=\"100\" d=\"M14 6.1V17\" /> <path class=\"traco\" pathLength=\"100\" d=\"M16 7V3a1 1 0 0 1 1.707-.707 2.5 2.5 0 0 0 2.152.717 1 1 0 0 1 1.131 1.131 2.5 2.5 0 0 0 .717 2.152A1 1 0 0 1 21 8h-4\" /> <path class=\"traco\" pathLength=\"100\" d=\"M16.536 7.465a5 5 0 0 0-7.072 0l-2 2a5 5 0 0 0 0 7.07 5 5 0 0 0 7.072 0l2-2a5 5 0 0 0 0-7.07\" /> <path class=\"traco\" pathLength=\"100\" d=\"M8 17v4a1 1 0 0 1-1.707.707 2.5 2.5 0 0 0-2.152-.717 1 1 0 0 1-1.131-1.131 2.5 2.5 0 0 0-.717-2.152A1 1 0 0 1 3 16h4\" />",
  },
  {
    chave: "dente",
    termos: ["dente","dentes","dental","dentista","gengiva","carie","esmalte","ortodont","molar"],
    desenho:
      "<path class=\"traco\" pathLength=\"100\" d=\"M12 3.2c-3.3 0-5.6 1.9-5.6 5 0 2.4.8 3.7 1.2 5.8.4 2.1.5 5.8 2.1 5.8 1.3 0 1.2-3.7 2.3-3.7s1 3.7 2.3 3.7c1.6 0 1.7-3.7 2.1-5.8.4-2.1 1.2-3.4 1.2-5.8 0-3.1-2.3-5-5.6-5Z\" />",
  },
];
