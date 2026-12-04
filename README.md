# Icaro-e-Renata
Convite de casamento ÍCARO E RENATTA

## Como editar
Convite no formato **livro**: envelope com selo dourado → páginas que viram (Save the Date, dados do casamento, menu interativo com localização, agenda, presentes, dress code, manual do convidado e confirmação via WhatsApp) → "Esperamos por você".

O layout se adapta sozinho: no **celular** mostra uma página por vez em tela cheia; no **computador** (tela larga, ≥ 900 px) vira um livro aberto com duas páginas lado a lado.

Abra `index.html` e altere o bloco `CONFIG` no início do `<script>`. As ilustrações são aquarelas na pasta `img/` (definidas em `CONFIG.imagens`); se uma ficar vazia, o código desenha uma ilustração no lugar.

Dica: personalize o envelope por convidado com `?para=Família%20Silva` no fim do link.

## Como publicar
O repositório está ligado ao Cloudflare Workers: cada merge na `main` publica o site (configuração em `wrangler.jsonc`; arquivos que não vão para o site ficam listados em `.assetsignore`).

Alternativa: GitHub Pages (Settings → Pages → branch `main`, pasta raiz).

## Créditos
Efeito de página virando: [StPageFlip](https://github.com/Nodlik/StPageFlip) (licença MIT), incluído em `js/page-flip.browser.js`, com um ajuste local: a opção `flipThreshold` define quanto é preciso arrastar para a página virar (padrão da biblioteca: metade da página).
