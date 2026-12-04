# Café Aroma

Site da cafeteria **Café Aroma**, com hero 3D em Three.js — café sendo despejado numa xícara em tempo real.

A paleta e a tipografia saíram do logo: espresso `#200c07`, creme `#feeac1`, âmbar `#fe750a`, com Anton no display e Instrument Sans no corpo.

## Rodando localmente

```bash
npm install
npm run dev
```

Abre http://localhost:4321

## Build

```bash
npm run build     # gera dist/
npm run preview   # serve o dist localmente
```

Deploy na Vercel: build command `npm run build`, output directory `dist`, framework Astro. Tudo já declarado em `vercel.json`.

## Estrutura

```
src/
├── components/
│   ├── About.astro      # A casa — processo em 3 passos e citação
│   ├── Contact.astro    # Onde estamos — horários, contato, encomendas
│   ├── Footer.astro
│   ├── Header.astro
│   ├── Hero.astro       # Canvas 3D + headline
│   └── Menu.astro       # Cardápio editorial em 3 grupos
├── layouts/
│   └── Base.astro       # Shell HTML, SEO, preloads, entrance orchestration
├── lib/
│   └── scene.ts         # Cena Three.js: xícara, café, respingos, vapor
├── pages/
│   └── index.astro
├── scripts/
│   └── three-scene.ts   # Bootstrap com detecção de WebGL e fallback
└── styles/
    ├── tokens.css       # Paleta, tipografia, espaçamento, motion
    └── base.css         # Reset, tipografia, componentes, utilitários
```

## A cena 3D

Construída à mão em `src/lib/scene.ts` — sem modelos ou texturas externos.

| Elemento | Técnica |
|----------|---------|
| Xícara | `LatheGeometry` com perfil de 20 pontos (parede externa, lábio, parede interna) |
| Pires | `LatheGeometry` com perfil próprio |
| Alça | `TorusGeometry` em arco de 1.42π |
| Café no fundo | `CircleGeometry` com `MeshPhysicalMaterial` e clearcoat |
| Crema | `RingGeometry` semi-transparente |
| Ondulação | `RingGeometry` que expande a cada impacto |
| Jato | `CylinderGeometry` afunilado com material transmissivo |
| Respingos | `Points` com gravidade e quique na superfície |
| Vapor | 32 sprites com `CanvasTexture` de gradiente radial |
| Grãos | `Points` espalhados no pires |

Interação: o cursor gira a cena, a animação pausa quando a aba fica em background, e o `prefers-reduced-motion` desliga tudo. Sem WebGL, aparece um fallback com o logo.

## Acessibilidade

Skip link, landmarks semânticos, `aria-labelledby` nas seções, foco visível customizado na cor da marca, contraste alto no texto do corpo e fallback para WebGL ausente.

## Licença

MIT
