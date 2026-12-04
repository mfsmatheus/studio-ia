# O ramo do n8n que faz o formato palco

`ramo-palco.json` é um workflow importável. Não é o fluxo inteiro: é o
pedaço que começa **depois** que a narração já foi sintetizada e já está
no Storage, e termina chamando o render do app.

Importe em **Workflows → ... → Import from File**, depois recorte os nós
para dentro do fluxo que já existe.

## Onde ele se encaixa

O app manda para `N8N_WEBHOOK_GENERATE_VIDEO`:

```
{ video_id, user_id, video_type, title, category, topic, script,
  voice_id, base_video_url, callback_url }
```

`video_type` agora pode valer `palco`. O Switch que hoje separa
`clone` / `broll` / `motion` ganha uma saída a mais.

O palco é o ramo do motion **mais** a geração do avatar:

```
TTS ElevenLabs (voice_id) ──> MP3 no Storage ──> audio_url
                                                    │
                        ┌───────────────────────────┴───────────────┐
                        │                                           │
              forced-alignment                              HeyGen /v3/videos
              (words[] com start)                           (audio_url, avatar_id)
                        │                                           │
                        └──────────────> Juntar <───────────────────┘
                                            │
                              POST /api/render/motion
                      { video_id, user_id, audio_url, words, avatar_url }
```

## A regra que não pode ser quebrada

**O avatar tem que sair da MESMA narração que produziu `words`.**

Por isso o nó da HeyGen manda `audio_url` e nunca `script`. Se mandar
`script`, a HeyGen sintetiza voz própria: o vídeo fica com um áudio e a
legenda com os tempos de outro, e a boca anda fora da palavra. A rota
`/api/render/motion` recebe uma URL e confia — não tem como conferir
isso do lado do app.

Os dois campos são mutuamente exclusivos na API da HeyGen.

## Credenciais

Cada nó HTTP está com `genericCredentialType` + `httpHeaderAuth` e **sem
credencial escolhida** — de propósito, para não ter chave neste
arquivo. Escolha no dropdown:

| Nó | Header |
| --- | --- |
| Alinhamento forcado | `xi-api-key` (a mesma do TTS) |
| HeyGen: gerar / HeyGen: status | `X-Api-Key` |
| Chamar o render | `x-webhook-secret` = `N8N_CALLBACK_SECRET` |

## O que falta decidir

- **`avatar_id`.** O `Campos do palco` espera um. De onde ele vem
  depende de como o ramo do clone trata o `base_video_url` hoje: se já
  cria um Photo Avatar reutilizável, é o mesmo id e basta guardá-lo no
  perfil. Se cria um talking photo descartável por vídeo, esse pedaço
  entra antes deste ramo.
- **Falha da HeyGen.** O `Pronto?` só trata `completed`. Um `failed`
  hoje volta para a espera para sempre e o vídeo fica preso em
  "renderizando". Precisa de uma saída que chame `fail_video_job` —
  mesmo tratamento que os outros ramos já dão.
- **Enquadramento.** O cartão do avatar é 1160×980 com `object-fit:
  cover`. Um 9:16 entra cortado em cima e embaixo, e o rosto cai na
  parte de cima do cartão. Se no primeiro render de verdade a cabeça
  sair cortada, o conserto é um `object-position` no `#avatar` — mas é
  ajuste para fazer olhando o quadro, não no escuro.
