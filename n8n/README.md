# O ramo do n8n que faz o formato palco

`ramo-palco.json` são os **nós novos** do workflow "Studio IA — 2. Gerar
Vídeo". Não é um workflow inteiro: abra o fluxo, dê Ctrl+V com o
conteúdo do arquivo na área de trabalho do n8n e os cinco nós aparecem
já ligados entre si. Faltam duas ligações à mão, abaixo.

## A descoberta que simplificou tudo

O clone **não usa HeyGen**. Usa `fal-ai/sync-lipsync` com o
`base_video_url` do onboarding e a narração — e o MP4 que sai dali já é
a pessoa falando o roteiro. *Isso é o avatar.*

Então o palco não precisa de API nova, nem de `avatar_id`, nem de nó de
upload. É o ramo do clone até o vídeo sair, mais o alinhamento do
motion, e o MP4 do fal.ai entra em `avatar_url`.

```
Qual formato? ──(palco)──> Enviar ao fal.ai ──> [o laço de espera que já existe]
                                                          │
                                                   Veio video?
                                                          │ (true)
                                                     E palco?
                                          (false) ────┴──── (true)
                                  Avisar o app (pronto)   Baixar narracao (palco)
                                                                   │
                                                          Alinhar narracao (palco)
                                                                   │
                                                           Renderizar palco
                                              POST /api/render/motion com avatar_url
```

## As seis ligações à mão

O Ctrl+V traz os cinco nós e só as ligações **entre eles**. Tudo que
aponta para nó que já existia no fluxo fica solto, porque esses nós não
faziam parte do que foi copiado.

1. **No nó `Qual formato?`**, adicione uma quarta regra: `video_type`
   igual a `palco`, output renomeado para `palco`. Ligue essa saída na
   entrada do **`Enviar ao fal.ai`** — o mesmo nó que o clone usa. Todo
   o laço de espera, o timeout de 60 voltas e o `Veio video?` passam a
   servir aos dois.

2. **`Veio video?` saída *true* → `E palco?`**, desfazendo antes a
   ligação que ia direto para o `Avisar o app (pronto)`.

3. **`E palco?` saída *false* → `Avisar o app (pronto)`.** É o clone
   seguindo como sempre seguiu.

4, 5 e 6. **A saída `Error` de cada um dos três nós novos →
`Avisar o app (erro)`.** Sem elas, falha no alinhamento ou na chamada
do render deixa o vídeo preso em "renderizando" com o crédito gasto.

Nenhum nó existente muda de parâmetro. Só o Switch ganha uma regra.

## O que não pode mudar

O alinhamento roda sobre a **mesma** narração (`Preparar.audio_url`) que
foi para o lipsync. Se um dia os dois lerem áudios diferentes, a legenda
anda fora da boca e não há conserto do lado do app: a rota
`/api/render/motion` recebe URLs e confia.

Por isso o `Baixar narracao (palco)` lê `$('Preparar').first().json.audio_url`
e não refaz a síntese.

## Falha

Os três nós novos saem com `onError: continueErrorOutput` e a saída de
erro vai para o `Avisar o app (erro)`, igual a todos os outros. O
`Renderizar palco` termina sem avisar nada na saída de sucesso — como o
`Renderizar animacao` — porque a rota responde 202 e quem marca o vídeo
como pronto é o app.

A armadilha do fal.ai (job que falha volta `COMPLETED` sem `video.url`)
já está coberta: o palco entra depois do `Veio video?`.

## O que ainda não foi visto com mídia de verdade

- **Duração.** O filme passa a ter a duração do MP4 do fal.ai, não a da
  narração. Com `sync_mode: 'loop'` elas batem, mas é a primeira vez que
  esse número manda no render.
- **Enquadramento.** O cartão do avatar é 1160×980 com `object-fit:
  cover`. O vídeo base do onboarding é gravado no celular, então deve
  ser 9:16 e entra cortado em cima e embaixo — pela conta o rosto cai na
  parte de cima do cartão. Se sair cortado, o conserto é um
  `object-position` no `#avatar`, feito olhando o quadro.
- **Custo.** O palco paga o mesmo lipsync do clone (~US$ 0,20) mais o
  render no servidor. Cobra 5 créditos; o clone cobra 4.

## Segredos

O `Config` do fluxo guarda as cinco chaves em texto puro no próprio nó,
então **o export do workflow carrega todas elas**. Se precisar mandar o
fluxo para alguém, esvazie o `Config` antes — ou troque os seis valores
por credenciais do n8n, que o export não leva.
