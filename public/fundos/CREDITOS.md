# Texturas de fundo

Origem, licença e tratamento das imagens usadas pelos cenários fotográficos
(`src/lib/motion/cenarios.ts`).

Todas vieram do Wikimedia Commons em licença que permite uso comercial **sem
exigir crédito**. Este arquivo existe mesmo assim: licença é coisa que a gente
quer poder provar depois, não lembrar de cabeça.

| arquivo | origem | licença | tratamento |
| --- | --- | --- | --- |
| `concreto.webp` | Commons, *Grey speckled moderately cracked grubby grungy seamless concrete building wall texture.jpg* | CC0 | cinza, contraste 1.8, 700×700, webp |
| `ardosia.webp` | Commons, *Beige wavy slate seamless stone surface texture.jpg* | CC0 | cinza, contraste 1.9, 700×700, webp |
| `papel.webp` | Commons, *Crumpled olive green paper.jpg* | Domínio público | cinza, recorte 540×960, webp |

O tratamento não é estética: convertidas para cinza, elas obedecem à cor do
look em vez de brigar com ela, e o arquivo fica pequeno o bastante para não
pesar na imagem do container (190 KB as três juntas).

Concreto e ardósia são *seamless* e entram lado a lado; o papel é um recorte
único, esticado para cobrir o quadro.

O contraste é empurrado na hora de gravar porque as duas pedras entram em
mistura `overlay`: cinza médio não muda nada em overlay, então textura de
pouca variação some. A primeira versão do concreto era lisa demais e saía
como um retângulo cinza — foi trocada pela variante rachada do mesmo acervo.
