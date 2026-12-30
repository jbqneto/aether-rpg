# Status

## Missões 6 a 10 · 30/12/2026

- Cinco missões depois da quinta, com objetivos novos: levar um item de uma pessoa a outra, colher num mapa e entregar em outro, e seguir pistas em ordem na Mata Funda. Só usam personagens, inimigos e pontos que já existiam. Mapas, colisões e portais iguais.
- Um objetivo pode ser um personagem, e pode esperar os anteriores (`"then": true` em `quests.json`). O HUD mostra só a etapa atual. O save recusa etapas puladas.
- Saves antigos continuam válidos, inclusive os que já faziam tarefas repetíveis: a cadeia nova aparece na próxima conversa, e as repetíveis voltam depois da décima missão.
- Medição em [PACING.md](PACING.md): a cadeia agora vai até o nível 7. A repetição ainda responde por 63% do XP até o nível 10.
- `npm run check` passou (44 testes). O e2e passou nos dois perfis, com um teste novo de entrega a Tomas e a Iren. Na última rodada, a rotação em 873×393 no celular emulado falhou uma vez, à espera da página com a máquina sobrecarregada, e passou nas duas repetições. As cinco missões também foram jogadas inteiras no Chromium, com toque emulado.
- Limites: sem teste em celular físico nem com pessoas. Iren não tem casa no jogo; as entregas a Iren são na praça.

## Preparo, bote e pouso dos inimigos · 30/12/2026

- Preparo: os dois inimigos se encolhem no primeiro quarto do tempo e seguram a pose até o golpe.
- Bote: o salto do cão, que já existia na simulação e acontecia num só quadro, agora é desenhado em 70 ms. Os dois inimigos avançam alguns px além da posição real no golpe (cão 6, sentinela 10) e voltam até o fim da pose de golpe. No pouso, o corpo achata 10% e se recompõe.
- Tudo é só desenho, em `src/game/scenes/strike.ts`: dano, alcance, colisão e tempos em `Combat` não mudaram. O dano continua no primeiro instante do golpe, até 70 ms antes de o desenho do cão chegar.

## Cão-de-musgo de costas em pé · 30/12/2026

- Para o norte, noroeste e nordeste, o cão agora trota de costas, com as quatro patas, e também aparece de costas ao ser ferido e ao cair. A arte nova olha para a esquerda; o script a espelha, e ajusta tamanho e tom aos da vista de lado.
- Limite da arte: falta o bote de costas. O ataque inteiro (preparo e bote) para o norte ainda usa a vista de lado, com o rosto à mostra.
- `npm run check` passou (39 testes) e o e2e completo passou nos dois perfis. O trote foi conferido no jogo nas três direções; ferido e queda, só na folha. Nenhuma regra de jogo mudou.

## Passo do cão-de-musgo · 29/12/2026

- O cão balançava inteiro, com as patas paradas. Agora trota em 8 quadros nas oito direções: as patas em diagonal apoiam juntas, recuam no chão e avançam no ar, e o corpo baixa no contato e sobe na passagem. As patas foram recortadas da pose em pé por `scripts/assets/figures_v2.py`, sem arte nova.
- O quadro do passo segue a distância percorrida (29 px por ciclo, em `meta.json`), e não o tempo. A sombra do cão ficou mais larga, até as patas.
- Deitado, só o dorso respira; patas e focinho ficam parados.
- Limite: para o norte e o sul a passada é mais curta do que o chão percorrido, então ainda há algum deslize; e, para o norte, o cão em pé continua mostrando o rosto.
- `npm run check` passou (39 testes) e o e2e completo passou nos dois perfis. Velocidade, alcance, dano e tempos iguais.

## Teste da missão 1 sem passar do ponto · 29/12/2026

- O percurso soltava o comando tarde quando a máquina estava carregada, e o herói travava na quina da pousada ou encostado em Iren. Agora ele desacelera antes do alvo (meia força no joystick, guarda no teclado), cruza a vila pela rua de baixo e fala com Iren de um pouco mais longe. Nenhuma verificação saiu.
- Prova com 150 ms de atraso forçado ao soltar, só no trecho da vila: a versão antiga falhou 2 de 2 no celular; a nova passou 2 de 2 no celular e 4 de 4 no desktop.
- `npm run check` passou (39 testes) e o e2e completo passou nos dois perfis.

## Frente e costas do cão-de-musgo · 29/12/2026

- Deitado, o cão usa a vista de frente para o sul e a de costas para o norte, noroeste e nordeste. As costas aparecem quando ele volta ao posto vindo do sul. A queda usa a frente, como as poses de pé que vêm antes dela.
- Limite da arte: as vistas novas são só do cão deitado. Andando, preparando e saltando para o norte, ele continua mostrando o rosto.
- `npm run check` passou (39 testes). O e2e passou nos dois perfis, menos o percurso da missão 1 no celular, que falhou uma vez com as quatro partes rodando juntas e passou nas duas repetições só desse percurso.
- Causa da falha: o teste solta o joystick com atraso, o herói passa de y=350 na vila e trava na quina da pousada, antes de encontrar inimigos. É a mesma falha registrada na integração anterior do cão. O teste não foi alterado.

## Frente e costas da sentinela-broto · 29/12/2026

- Ao andar ou atacar para o norte, noroeste e nordeste, a sentinela aparece de costas; para o sul, usa a vista de frente no repouso e no passo. Conferido no jogo com o herói nos três lados do norte.
- Limite da arte: de costas só existe o repouso. O preparo é a figura encolhida e o golpe é a figura esticada para a frente, sem o soco. Alcance, dano e tempos iguais.
- `npm run check` passou (39 testes) e o e2e completo passou nos dois perfis.

## Cão-de-musgo na arte v2 · 29/12/2026

- Repouso deitado, preparo e bote da folha do Flow, em células de 160 px, com passo, dano e queda gerados das mesmas poses. O contato continua no quadro 3; alcance, dano e tempos iguais.
- O cão agora fica deitado no próprio posto e levanta quando o herói entra no raio de perseguição, que não mudou. Antes ele rondava 24 px para cada lado. Depois do bote, recupera-se de pé.
- Limite da arte: uma só vista, com espelho para o lado oeste, como a sentinela. Com isso, moradores e inimigos deixam de usar pixel art.
- `npm run check` passou (39 testes) e o e2e passou nos dois perfis. O percurso da missão 1 no celular falhou uma vez, com capturas rodando junto (o herói passou do ponto na vila e parou na quina da pousada), e passou nas duas repetições sem essa carga.

## Sentinela-broto na arte v2 · 29/12/2026

- Repouso, preparo e golpe da folha do Flow viram repouso, passo, ataque, dano e queda, em células de 160 px. O contato continua no quadro 3 e o momento do dano não mudou.
- Na ronda, os inimigos paravam a cada dois ou três quadros, o que faria a figura nova tremer. Agora andam sem interrupção, com teste unitário.
- Limite da arte: há uma só vista. O lado oeste usa o espelho, e de costas a sentinela continua mostrando o rosto.
- `npm run check` passou (39 testes) e o e2e completo passou nos dois perfis (24 aprovados, 6 ignorados por perfil).

## Maela na arte v2 · 29/12/2026

- Maela em oito direções, cortada da folha do Flow por `scripts/assets/figures_v2.py`, em células de 160 px com respiração de quatro quadros. Conversa, missões, colisões e portais iguais.
- Limite da arte: o cesto não aparece nas vistas de perfil (oeste e leste).
- `npm run check` passou (38 testes) e o e2e completo passou nos dois perfis (24 aprovados, 6 ignorados por perfil).

## Tarefas repetíveis de Tomas e Iren · 29/12/2026

- Uma tarefa por personagem, oferecida de novo a cada entrega depois da quinta missão. Paga 40 XP e um tônico, sem moedas. Dados em `quests.json` com `"repeat": true`.
- Saves antigos continuam válidos. O campo opcional `rounds` conta as rodadas pagas. Mapas, colisões e portais iguais.
- No nível 10, Iren fala da profissão antes de oferecer a tarefa.
- `npm run check` passou (38 testes). O e2e passou nos dois perfis; o percurso da missão 1 no desktop falhou uma vez com a máquina sobrecarregada e passou nas duas repetições seguintes, sem mudança no código.
- As duas tarefas foram jogadas até a entrega no Chromium em 873×393. Medidas em [PACING.md](PACING.md).

## Interiores, Tomas e Iren na arte v2 · 29/12/2026

- Tomas e Iren em oito direções. A folha traz uma pose por direção; `scripts/assets/props_v2.py` gera a respiração de quatro quadros.
- Bancada e caldeirão na casa de Maela, cama na pousada e piso de madeira nos dois interiores. Colisões e portais iguais.
- `npm run check` passou (32 testes) e o e2e completo passou nos dois perfis (24 aprovados, 6 ignorados por perfil).
- Ainda em pixel art: Maela, os dois inimigos, mesa e tapete da pousada, plantas e parede dos interiores. A pedra entregue não tem uso no mapa.

## Correções da partida em 873×393 · 29/12/2026

- Cinco missões e o treino jogados no Chromium com toque real, em dois estilos. Medidas e ressalvas em [PACING.md](PACING.md).
- Com o polegar no direcional, tônico e interação não respondiam: o navegador só gera `click` para o primeiro dedo. Corrigido com teste e2e.
- Com inimigo vivo a até 90 px, objetos de missão não tomam o lugar da espada no botão único.
- Inimigos contornam obstáculos ao perseguir. Em 503 combinações de posição e inimigo nas duas matas, os que nunca atacavam caíram de 13 para 2.
- `npm run check` passou (32 testes) e o e2e completo passou nos dois perfis (24 aprovados, 6 ignorados por perfil).
- Falta: celular físico, avaliação por pessoas e uma decisão sobre o ritmo depois da quinta missão.

## Cinco missões e a Mata Funda · 29/12/2026

- Cinco missões em sequência, em `src/game/content/quests.json`, com validação na carga. Cada uma libera a seguinte e paga uma vez. Saves anteriores continuam válidos, sem migração.
- Nova zona, a Mata Funda, a leste do Bosque do Orvalho: colisão própria, portal de ida e volta, quatro brotos e três cães. Os portais antigos não mudaram. No bosque saíram quatro árvores para abrir o caminho e nenhuma colisão foi acrescentada.
- O HUD mostra o título da missão. Tomas continua oferecendo descanso depois da conversa de missão, e Iren mantém a conversa do nível 10.
- `npm run check` passou (30 testes e build). E2e completo: 23 aprovados e 5 ignorados por perfil, com `missions.spec.ts` novo.
- Limites: o e2e joga a primeira missão inteira; as outras são jogadas do início ao fim só no teste unitário, por diálogo e com recarga de save. Dificuldade e duração não foram avaliadas por jogadores. A Mata Funda usa a mesma arte do bosque, com tom mais frio.

## Marco da clareira no bosque · 29/12/2026

- O marco de pedras empilhadas substitui a rocha em (831, 327), no cruzamento de combate, e usa a colisão que ela já tinha. Colisões, portais, inimigos e ervas comparados com o commit anterior, sem diferença.
- `npm run check` (20 testes e build) e e2e completo passaram: 15 aprovados e 5 ignorados por perfil.

## HUD e retratos · 29/12/2026

- Objetivo em destaque com o nome da área embaixo, moedas só com ícone e número, tônico em botão redondo com contador junto dos botões de ação, tela cheia em ícone. Os nomes acessíveis foram mantidos.
- Diálogo com retrato maior saindo da moldura, botões alinhados ao texto e teclas E e Esc indicadas no desktop.
- Os quatro retratos (herói, Maela, Tomas e Iren) já existiam. Iren foi reenquadrado sem a borda magenta, e o resto de recorte no retrato de Maela foi apagado. O ícone do tônico é um SVG original em `public/assets/ui/tonic.svg`.
- `npm run check` (20 testes e build) e e2e completo passaram: 15 aprovados e 5 ignorados por perfil. Capturas conferidas em 873×393, 740×320 e 1280×720. Sem teste em celular físico.

## Rochas, tronco, samambaias e móveis v2 · 29/12/2026

- Bosque com rochas pequenas e médias, tronco caído e 16 samambaias (sem colisão). Casa de Maela com duas estantes e tapetes. Pousada com balcão e dois barris.
- Só o desenho dos props mudou. Os retângulos de colisão, objetos e tiles dos quatro mapas foram comparados com o commit anterior e são iguais.
- `scripts/assets/props_v2.py` importa a arte e remove restos de magenta das bordas. O pivô do tronco foi recentrado, porque o do manifesto original estava 24 px fora do desenho.
- `npm run check` (20 testes e build) e e2e completo passaram: 15 aprovados e 5 ignorados por perfil. Sem teste em celular físico.
- Mesas, cama, parede, piso, plantas dos interiores e o tapete da pousada continuam em pixel art, à espera de arte.

## Golpe do herói nas oito direções · 29/12/2026

- `hero_v3.py` retira o braço direito pintado durante o golpe e desenha um só braço articulado, do ombro à espada, com posição e ângulo por quadro em `SWING`. Antes sobrava um terceiro braço e a lâmina aparecia solta.
- O script falha se algum quadro ficar a menos de 2 px da borda da célula de 160 px.
- `npm run check` passou (20 testes e build). E2e completo: 15 aprovados e 5 ignorados por perfil. Capturas das oito direções conferidas pelo orquestrador.
- Limite: a bainha não muda durante o golpe, e em algumas poses ainda se vê um cabo nela.

## Botão contextual e espera no portal · 29/12/2026

- `hud.action`: `interact` perto de NPC ou erva da missão; `attack` no bosque; `none` (ataque desativado) no resto da vila e nas casas. Portais não têm botão: só a espera troca de mapa, e o aviso mostra apenas o nome do destino. O domínio também recusa o golpe fora do bosque (`canAttack`), inclusive pelo teclado.
- `Session.portalProgress` (0 a 1) sobe com o herói parado no raio já existente do portal (58 px), zera ao mover, atacar ou sair, e troca de mapa em 1,2 s (`src/game/domain/portal.ts`). Substitui a regra de 0,5 s andando. Destinos e pontos de chegada não mudaram.
- `npm run check` passou (20 testes e build). E2e completo no desktop e no celular emulado: 15 aprovados e 5 ignorados por perfil. `quest.spec.ts` espera a troca nos portais, com todas as verificações mantidas. Sem teste em celular físico.

## Herói v3 em oito direções · 28/12/2026

- `python3 scripts/assets/hero_v3.py` gera repouso, caminhada (8 quadros), ataque, defesa, dano e morte a partir da folha de poses aprovada em `scripts/assets/sources/`. Tronco pintado, com pernas, braço da espada e escudo articulados por script. Espada embainhada e escudo nas costas fora de combate.
- Solução local adotada porque a cota de geração de imagens acabou. Limitações: os braços não balançam na caminhada, a bainha e o escudo das costas continuam desenhados durante ataque e defesa, e a passada não foi calibrada contra deslizamento a 166 px/s.
- NPCs e inimigos continuam em pixel art.

## Correções de celular na UI · 28/12/2026

- Um só botão principal alterna entre espada e mão, com aparência apagada quando a ação é `none`. A barra de progresso do portal é desenhada sob o herói. O menu de imagem do Android foi bloqueado no toque longo.
- O estado que faltava em `session.ts` entrou na seção acima.
- `npm run check` passou (16 testes e build). E2e completo com 15 aprovados e 5 ignorados por perfil. O teste novo confere o cancelamento do menu no Chromium emulado. Falta confirmar em um Android físico.

## Integração visual v2, etapas 1 a 4 · 28/12/2026

- Árvores, casa de Maela, pousada frontal, poço e cercas v2, com `scale` e `shadow` por peça no manifesto. Objetos altos ficam translúcidos ao cobrir o herói. Personagens antigos mantêm filtragem de pixel art até serem substituídos.
- `src/game/scenes/ground.ts` pinta o chão uma vez por mapa, com caminhos de borda irregular e calçada circular na praça.
- HUD com retrato, barras numeradas, ícones de ação e retratos de Maela, Tomas e Iren nos diálogos.
- Canteiro, lanternas e barris estão no manifesto e aguardam posição nos mapas.
- Cada etapa passou em `npm run check` (16 testes e build) e no e2e completo (14 aprovados, 4 ignorados por perfil), em cópia isolada do commit mais os arquivos da etapa. Capturas inspecionadas em 1280×720, 873×393 e 740×320. Sem teste em celular físico.

## Intenção ao atravessar portais · 28/12/2026

- A troca automática de mapa agora exige 0,5 s andando em direção à porta, em todos os portais. Passar de lado não conta. O botão Interagir continua imediato. Corrige a entrada involuntária na pousada introduzida em 7bf84fa.
- `npm run check` passou (16 testes e build). E2E completo passou no desktop e no celular emulado, em dois comandos paralelos: `npx playwright test quest` (2 aprovados) e `npx playwright test smoke touch walk` (12 aprovados, 4 ignorados por perfil). `quest.spec.ts` não foi alterado.
- O tempo de 0,5 s não foi avaliado por jogadores nem em celular físico.

## Tilesets v2 no chão · 28/12/2026

- Grama, terra e bosque de `../aether-art-t1c/v2` (256×256, gerados por IA no Antigravity) substituem os de 32×32. `WorldScene` escolhe o quadro de 32 px pela posição no mundo. Mapas, coordenadas e colisões não mudaram. Os três geradores antigos saíram de `generate_environment.py` para não sobrescrever a arte nova.
- Capturas em [vila 1280×720](screenshots/tiles-town.png) e [bosque 873×393](screenshots/tiles-forest.png), sem erros no console.
- `npm run check` passou (15 testes e build). `npm run test:e2e` teve 12 aprovados, 4 ignorados e 2 falhas em `quest.spec.ts:86` (desktop e celular). A mesma falha ocorre em 7bf84fa, sem esta mudança. Corrigida na etapa seguinte, acima.
- Limitações: as bordas entre terra e grama são retas, sem peças de transição. Árvores, casas e flores continuam no estilo anterior. Os JSON do Tiled ainda declaram tiles de 32×32, então o editor mostra só o primeiro quadro.

## Rotação e área visível · 27/12/2026

- Reproduzido em produção no Chromium emulado. Ao girar de retrato para paisagem, o canvas permanecia em 393×873 dentro de 873×393. A página agora sincroniza o Phaser RESIZE com visualViewport na abertura, na rotação e nas mudanças de tamanho. A câmera cobre a tela também nos interiores. Mantidos viewport-fit=cover e os recuos de segurança do HUD e dos controles.
- `npm run check` passou com TypeScript, 15 testes e build. Persiste o aviso de tamanho do pacote do Vite. `npm run test:e2e` passou com 14 testes e 4 ignorados por perfil. Conferidos canvas, limites e sobreposição em desktop e celular emulado após rotação, com movimento e ataque simultâneos no perfil móvel nas duas resoluções.
- Capturas do Chromium em [873×393](screenshots/landscape-873.png) e [1280×720](screenshots/landscape-1280.png), idênticas no build local com `vite preview`. Conferidos também 873×302 e mudança simulada de visualViewport de 393 para 305 px e de volta sem alterar a janela.
- Próxima verificação após publicação pelo orquestrador é girar um Android físico com a barra do Chrome aberta e recolhida. O jogo ocupa a área disponível e não força a ocultação da barra.

## Primeira missão jogável · 27/12/2026

- Aventureiro, três NPCs, vila, duas casas navegáveis e bosque. Ataque direcional, defesa frontal com vigor, duas espécies, tônicos, descanso, morte e retorno à praça. Missão com contadores, entrega única, progresso salvo no IndexedDB e teto no nível 10.
- Foram usados scripts locais de pixel art com fontes editáveis. Verificação com Pillow das 19 folhas RGBA, 656 células preenchidas, variação em todas as linhas. Revisadas sequências de movimento e combate por capturas do Playwright e a composição em [1280×720](screenshots/desktop.png) e [873×393](screenshots/mobile.png).
- O primeiro teste offline mostrou sobreposição durante o bote. Ajustada a distância, acrescentados indicador da guarda e teste do contra-ataque. Com `npm run preview -- --host 127.0.0.1` e Playwright, desativei a rede depois da carga, atravessei o portão, bloqueei o cão (100 → 98 de vida) e venci o encontro (+9 XP). [Captura da guarda](screenshots/guard.png).
- `npm run check` passou (TypeScript, 15 testes e build). Vite avisou sobre o pacote de 1,74 MB, aproximadamente 416 kB gzip.
- `npm run test:e2e` passou novamente após os ajustes (8 aprovados, 4 fora de perfil). Chromium 1260, dois workers. Inclui missão por teclado e toque, recarga sem duplicação, save incompatível preservado, movimento com defesa, cancelamento e rotação.
- Sem Git neste diretório. Próxima etapa é medir em celular físico e fazer playtest humano. A [estimativa de progressão](PACING.md) não comprova quatro horas até o nível 10. A rota automatizada leva menos de um minuto, sem representar o tempo de um jogador novo. Pouca variedade depois da missão. A validação visual foi por amostragem de capturas, sem revisão manual de todas as combinações de poses.

## Histórico do scaffold v0.1.0

- Implementado: Vite + React/TypeScript, Phaser, cena geométrica de teste, câmera, movimento normalizado, botão de ação de teste, desktop/mobile input strategies, joystick virtual, orientação portrait bloqueada, estado UI separado, testes de input e smoke tests.
- Documentado: MVP, regras de progressão e escopo, arquitetura, identidade visual e folhas de animação, roteiro de execução autônoma.
- Pendente: todos os mapas de produção, arte completa, NPCs, missões, combate/defesa, níveis, inventário, save IndexedDB e narrativa. O layout atual é apenas um smoke test.
- Referências do usuário indisponíveis durante a geração inicial. Copiar referências visuais autorizadas para `references/`, se disponíveis; caso contrário seguir a direção original já documentada.
- Pacing de quatro horas é um alvo, não validado por playtest humano.
- O nome Aether RPG é provisório.
- Próximo: validar scaffold, criar primeiro mapa de produção e sprite do aventureiro.

Registrar aqui os resultados de cada checkpoint, comandos executados e limitações concretas. Não marcar itens como completos antes de verificá-los.

### Validação do scaffold (27/12/2026)

- `npm run check`: TypeScript, 5 testes unitários e build de produção passaram.
- `npm run test:e2e -- --workers=2`: 4 testes aprovados, 2 ignorados intencionalmente por perfil (desktop/mobile); movimento por teclado, touch e orientação retrato/horizontal verificados em Chromium emulado. O download do Chromium específico da versão atual do Playwright falhou neste ambiente; testes executados com binário alternativo de Chromium 140 por `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH`. Ainda não houve teste em telefone físico.
- `npm audit`: zero vulnerabilidades reportadas no lockfile nesta execução; revalidar quando alterar dependências.
- O build emite aviso de chunk JS grande (~1,68 MB bruto, ~404 kB gzip) devido ao motor e dependências. Não bloqueia o scaffold, mas medir carregamento mobile após adicionar assets.

### Retomada do MVP
- Sem repositório Git ou referências gráficas. Arte de monstros, pisos e objetos isolada em ../aether-art-t1c. Humanos e integração no diretório principal.
- `npm ci && npm run check` passou (5 testes, aviso de chunk grande). `npm run test:e2e` falhou por falta do Chromium 1260. `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH=$HOME/.cache/ms-playwright/chromium_headless_shell-1248/chrome-headless-shell-linux64/chrome-headless-shell npm run test:e2e -- --workers=2` passou (4 aprovados, 2 fora de perfil). Instalação da versão 1260 iniciada.
- Plano: mapas e domínio da missão/combate, persistência, integração Phaser e HUD, revisão visual e E2E.

### Regras e dados
- `python3 scripts/assets/maps.py` gerou os quatro mapas Tiled. Implementados comandos, domínio de combate, objetivos, diálogos, progressão e repositório IndexedDB. `npx playwright install chromium` concluiu (1260).
- `npm run check` passou (11 testes). O navegador ainda usa a cena inicial. Próximo passo é integrar o domínio à cena e testar persistência real.

### Integração visual
- Arte original determinística local em Python (Pillow para humanos e complementos, stdlib para o lote t1c). Inspecionadas folhas, objetos e abertura em 1280×720 e 873×393. Integrados Phaser, HUD e controles.
- `npm run check` passou (11 testes, aviso de chunk grande). `npm run test:e2e -- --workers=2` com Chromium 1260 passou (4 aprovados, 2 fora de perfil). Falta verificar a missão completa, cancelamento e recarga real.

### Percurso da missão
- Primeiro percurso desktop encontrou pressão simultânea do cão e do broto na trilha oeste. A morte devolveu o aventureiro à praça com os objetivos preservados. Reposicionados os encontros. `npm run test:e2e -- quest --project=desktop --output=/tmp/q2test` e `npm run test:e2e -- quest --project=mobile --output=/tmp/qmob` passaram individualmente com as duas casas, três diálogos, coleta, combate, entrega, reload e repetição.
- `npm run check` passou (14 testes). Corrigidas colisões de paredes e portão. `npm run preview -- --host 127.0.0.1` com rede desativada no Chromium após carregar revelou sobreposição no bote do cão. Próximo passo é corrigir a distância, verificar defesa e repetir testes.

### Estudo visual v2 · caminhada sul

- Inspecionadas as três fichas oficiais do arquivo v2 e a arte anterior. Contrato e avaliação em [docs/art/V2.md](art/V2.md). Escopo isolado em `docs/art/pilot`, sem substituir a arte do jogo.
- Primeira versão de t1c em Phaser Canvas. `npm run typecheck` e `npm run test:e2e -- walk.spec` passaram nos dois perfis após corrigir o import de JSON. A revisão quadro a quadro revelou deriva de 6 px de mundo no apoio. Solicitei revisão do ciclo antes de ampliar o lote.
- A segunda revisão apresentou salto lateral. A terceira, montada por t1c com poses das duas anteriores, passou no teste de apoio por quadro. Máximos de 0,42 px horizontal e 1 px vertical em unidades do mundo. `npm run check` passou (15 testes e build, aviso de tamanho mantido). `npm run test:e2e -- walk.spec` passou nos dois perfis do Chromium. [Capturas no Phaser](art/pilot/phaser.png).
- Próxima tarefa de arte é suavizar a transição da espada e dos joelhos nos quadros 2 e 6 antes da expansão. A velocidade do ensaio é de 18 px/s. Não validada na velocidade de produção ou em hardware móvel físico. Sem alteração de gameplay.
- **r4 no piloto sul**. t1c substituiu as duas passagens. Comparação RGBA confirmou alterações exclusivamente em 2 e 6. Conferidas as oito poses no Phaser em 1× e 2×. A espada e o escudo mantêm as mãos anatômicas. Deriva vertical máxima de 1 px e horizontal de 0,42 px no mundo. `npm run check` passou (15 testes e build, aviso de chunk grande). `npm run test:e2e -- walk.spec` passou em desktop e celular emulado (2/2). O piloto continua separado do jogo. Próximo passo técnico é validar as demais vistas com o mesmo critério e calibrar a corrida para a velocidade real.
- Sincronizada a exportação final r4 após a limpeza do alfa pelo t1c. PNG idêntico ao entregue, capturas renovadas e os dois testes do piloto passaram novamente com as mesmas medidas.
