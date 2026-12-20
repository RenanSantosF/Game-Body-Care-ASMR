# Anúncios do Gross to Glow (Google Ads)

| Arquivo | Uso |
|---|---|
| `dist/anuncio_jogavel_google_ads.zip` | Anúncio **jogável (HTML5)**: enviar em Campanha de app → Recursos → HTML5 |
| `video/anuncio_9x16.mp4` | Vídeo vertical 16,5 s (Shorts, Stories). Subir no YouTube e colar o link na campanha |
| `video/anuncio_1x1.mp4` | Mesmo vídeo em quadrado |
| `video/anuncio_16x9.mp4` | Mesmo vídeo em horizontal |

Mini jogo: espremer o furúnculo (segurar) → limpar com algodão (esfregar) → curativo (tocar) → tela final com antes/depois e botão **JOGAR GRÁTIS** (usa `ExitApi.exit()`, que abre a loja configurada na campanha).

## Regerar
```
node build.js          # src/game.html -> dist/index.html + zip
node gravar_video.js   # grava os vídeos (playwright + ffmpeg)
```
Testar no navegador: abrir `dist/index.html` (ou `dist/index.html?demo=1` com o roteiro do vídeo).
