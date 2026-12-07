# O b-roll com um clipe por cena

`ramo-broll.json` são os nós novos do ramo B-Roll. Ctrl+V na área de
trabalho do fluxo "Studio IA — 2. Gerar Vídeo".

## O que mudou e por quê

O b-roll usava **um clipe só**, com `-stream_loop -1`, para o vídeo
inteiro: vinte segundos do mesmo vídeo de banco dando a volta, zero
cortes. Medido num reel de 22 segundos, o quadro não mudava nenhuma vez.
Isso não é um vídeo, é um fundo — e repetição de clipe curto é
exatamente o que o olho lê como "feito por máquina".

Agora o alinhamento forçado diz em que segundo cada palavra é falada, o
app fatia o roteiro em cenas com o **mesmo divisor do motion**, e cada
cena ganha o seu clipe, buscado pelas palavras daquela cena. Um roteiro
de 22 segundos vira 5 ou 6 cortes, e o corte cai onde a frase respira.

Continua de graça e sem fila: Pixabay e ffmpeg no container, como antes.

## A busca saiu do n8n e foi para o app

Quem fala com o Pixabay agora é `/api/render/merge`. **O servidor precisa
de `PIXABAY_API_KEY` no `.env`** — é a única configuração nova.

O motivo é o divisor de cenas: ele já existe no app, testado, e é o
mesmo que o motion usa. Refazê-lo num Code node seria uma segunda cópia
para manter em sincronia com a primeira.

O `pixabay_api_key` do nó `Config` fica sem uso. Vale apagar de lá — uma
chave a menos no export do workflow.

## As ligações

```
Qual formato? ──(broll)──> Baixar narracao (broll) ──> Alinhar narracao (broll)
                                                               │
                                                      Juntar no servidor
                                                               │
                                                      Avisar o app (pronto)
```

O Ctrl+V traz os dois nós e só a ligação **entre eles**. Tudo que
aponta para nó que já existia no fluxo chega solto — são quatro linhas
à mão, e apagar o `Achou clipe?` tira a última que o `Juntar no
servidor` ainda tinha, então ele fica sem entrada nenhuma até a nº 2.

1. **`Qual formato?` saída `broll`**: hoje vai para o `Buscar cena
   (Pixabay)`. Desfaz e liga no **`Baixar narracao (broll)`**.

2. **`Alinhar narracao (broll)` saída `Success` → `Juntar no servidor`.**

3. **A saída `Error` dos dois nós novos → `Avisar o app (erro)`.** Como
   sempre: sem elas, falha deixa o vídeo preso em "renderizando" com o
   crédito gasto.

4. **Abre o `Juntar no servidor`** e troca o corpo. Era
   `{ video_id, user_id, clip_url, audio_url }`; passa a ser:

   ```
   {{ JSON.stringify({
     video_id: $('Webhook Gerar Video').first().json.body.video_id,
     user_id: $('Webhook Gerar Video').first().json.body.user_id,
     audio_url: $('Preparar').first().json.audio_url,
     tema: ($('Webhook Gerar Video').first().json.body.topic || $('Webhook Gerar Video').first().json.body.title || ''),
     words: $json.words
   }) }}
   ```

   `tema` vai CRU — o assunto que a pessoa digitou — e não o
   `cena_busca`, que o `Preparar` já reduziu pela mesma regra de
   comprimento que se provou ruim. Quem reduz agora é o app, que
   descarta as abstrações de título ("importância", "benefícios") e fica
   com uma palavra só.

   O tema ancora TODA busca, e é esse o conserto. Sem ele, o Pixabay com
   `order=popular` nunca volta vazio: para "escolhe começa" ele devolve
   50 resultados confiantes, e o primeiro b-roll de verdade saiu com
   drone de estrada e vela acesa num roteiro sobre automatizar empresa.
   Com o tema junto, termo ruim falha de verdade e a cena cai no poço do
   tema, que é relevante por construção.

5. **Apague** `Buscar cena (Pixabay)`, `Escolher clipe` e `Achou clipe?`.
   Ficaram sem uso. E o `pixabay_api_key` do `Config` — uma chave a
   menos no export.

## A forma antiga continua aceita

A rota ainda entende `{ video_id, user_id, clip_url, audio_url }` e faz
o loop de um clipe só. É para o n8n não precisar virar a chave no mesmo
minuto do deploy — não é para ficar.

## O que foi testado e o que não foi

**Testado:** a emenda. Quatro clipes de 25, 30, 24 e 60 fps, em 16:9,
9:16 e 4:3, dois deles mais curtos que a cena que tinham de cobrir. Os
cortes caíram exatos em 4,5 / 7,7 / 12,8 segundos, os curtos deram loop
dentro da própria cena, e a saída veio 720×1280 a 30fps com a duração
exata da narração. 16 segundos de vídeo em 3 segundos de encode.

**Não testado:** a qualidade da busca. Não tenho a chave do Pixabay
aqui, então nunca vi que clipe volta para um termo de verdade. É o que o
primeiro b-roll vai mostrar.
