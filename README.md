# JAGUAR — Energy Drink

Landing page cinematográfica para a **Jaguar**, marca fictícia de energético. Construída como uma experiência de storytelling — força, velocidade e mistério de uma onça-pintada na Amazônia — com HTML5, CSS3 e JavaScript puro, sem frameworks nem bibliotecas.

**[▶ Ver demo ao vivo](#)** — publique via GitHub Pages (veja abaixo) e cole o link aqui.

## Stack

- HTML5 semântico
- CSS3 puro (custom properties, Grid, clamp, scroll-snap, backdrop-filter)
- JavaScript vanilla (sem dependências) — scroll reveal, parallax, partículas em canvas, cursor customizado, tudo escrito à mão

Nenhum bundler, nenhum framework. Basta um servidor estático.

## Estrutura

```
index.html          # marcação de todas as seções
css/style.css        # design system + estilos de cada seção
js/main.js            # toda a interatividade (IIFE modular, sem libs)
midia/                # vídeo, still cinematográfico e artes da lata/logo
```

## Rodando localmente

Como o site usa `fetch`/vídeo/canvas, abrir o `index.html` direto do disco (`file://`) pode ter restrições de CORS no navegador. Sirva a pasta com qualquer servidor estático:

```bash
npx serve .
# ou
python -m http.server 5500
```

Depois acesse `http://localhost:<porta>`.

## Destaques técnicos

- Cutout automático do fundo branco da lata via `<canvas>` (sem precisar de PNG editado manualmente)
- Sistema de scroll-reveal via `IntersectionObserver`, com fallback imediato para `prefers-reduced-motion`
- Seção de sabores com scroll horizontal por arraste (`pointer events`) e progress bar
- Tilt 3D sutil que segue o mouse na seção "Origem", com flutuação contínua e sombra sincronizada
- Header com blur em pseudo-elemento (evita o bug clássico de `backdrop-filter`/`transform` quebrarem o *containing block* de overlays `position: fixed`)

## Aviso

Jaguar é uma marca fictícia criada para fins de portfólio/demonstração. Não representa um produto real.
