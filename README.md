# FitUpTogether

App web, feita primeiro para telemóvel, para registar comida, água, treino, passos e peso, e manter a sequência com amigos. Projeto académico do ISLA Gaia.

Ao vivo: https://fituptogether.github.io/app/
Demonstração sem conta: https://fituptogether.github.io/app/?demo=1

## Como se entra

1. Apresentação e conta (Google ou email).
2. Plano e pagamento **simulado**. Aceita qualquer número com formato de cartão. Os dados do cartão não saem do ecrã nem são guardados. `4000 0000 0000 0002` mostra um cartão recusado.
3. A conta fica ativa assim que o pagamento é validado. Fica guardado em `activations/{uid}`.
4. Perguntas e metas. Quem já pagou entra direto na app.

## Ficheiros

| Ficheiro | O que faz |
|---|---|
| `src/main.js` | Decide que ecrã abre |
| `src/flow.js` | Apresentação, conta, pagamento e perguntas |
| `src/app.js` | Hoje, Grupos, Amigos, Atividade e Perfil |
| `src/calc.js` | Metas, sequências, insígnias e desafios |
| `src/journal.js` | Guarda os registos poupando a base de dados |
| `src/medals.js` | Desenho das insígnias |
| `src/coach.js` | Frases de motivação |
| `src/share.js` | Cartões para partilhar |
| `src/camera.js` | Códigos de barras, QR e fotografia do prato |
| `src/foods.js` | Alimentos portugueses e pesquisa no Open Food Facts |
| `src/firebase.js` | Ligação ao Firebase |
| `src/demo.js` | Dados de faz de conta para a demonstração |
| `firestore.rules` | Quem pode ler e escrever, e limite de pedidos |

## Correr no computador

    npm install
    npm run dev
    npm test

Cada alteração no ramo `main` é publicada sozinha no GitHub Pages.

## Firebase

As regras de `firestore.rules` têm de ser publicadas em Firestore Database, Regras.
Os registos ficam num documento por mês e são gravados em conjunto, no máximo a cada 5 segundos.
Cada @ é único: fica reservado em `usernames`. Pode ser trocado uma vez por semana, e as regras recusam antes disso.
Limites: 1 mensagem por segundo e 1 pagamento a cada 10 segundos por pessoa. No ecrã de pagamento há ainda 5 tentativas a cada 10 minutos.

## Fotografia do prato

Ao publicar, `scripts/vecs.mjs` prepara a lista de alimentos. O reconhecimento corre no telemóvel de cada pessoa e a foto não é enviada.

## Créditos

Insígnias e mascote próprias. Ícones Fluent Emoji (Microsoft, MIT) e Phosphor (MIT). Letra Nunito (OFL). Produtos do Open Food Facts (ODbL). Modelo de imagem MobileCLIP, da Apple.
