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


## Configurações dos noivos
Acesse **/configdosnoivos** com a senha dos noivos. O `wrangler.jsonc` guarda só o hash SHA-256 dela (`vars.ADMIN_PASSWORD_HASH`); para trocar, gere o hash com `echo -n NOVASENHA | sha256sum`. Se preferir, crie um segredo `ADMIN_PASSWORD` no Cloudflare (Settings → Variables and Secrets), que tem prioridade. Lá dá para:
- editar o **local da festa** (nome, endereço e link do mapa) — o convite passa a mostrar esses dados;
- colar o **link da lista de presentes** — sem link, o botão “Presentes” fica escondido no convite;
- cadastrar **convidados**: cada um ganha um link próprio (`/?c=...`) com o nome no envelope e a confirmação já preenchida;
- ver as **confirmações de presença** e baixar a lista em CSV.

Os dados ficam no Cloudflare KV (binding `DATA`, criado automaticamente no deploy) e a API está em `src/worker.js`.

## Créditos
Efeito de página virando: [StPageFlip](https://github.com/Nodlik/StPageFlip) (licença MIT), incluído em `js/page-flip.browser.js`, com ajustes locais: a opção `flipThreshold` define quanto é preciso arrastar para a página virar (padrão da biblioteca: metade da página), e ao puxar pela lateral (fora dos cantos) a dobra fica reta, como numa página de livro.
