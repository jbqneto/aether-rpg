# Aether RPG

**Nome de trabalho, não definitivo.** Base técnica de um RPG de ação 2D original, single-player, para navegador em desktop e celular na horizontal.

O primeiro capítulo inclui uma vila, duas casas e um bosque. Comece pela casa de Maela, à esquerda da praça. Pare em frente à porta e espere a barra encher para entrar. O portão do bosque fica ao norte, e a trilha de volta fica ao sul.

## Começar

Requisitos: Node.js 22.12+ e npm.

```bash
npm ci
npm run dev
```

Acesse `http://localhost:5173`. Para testar em um celular conectado à mesma rede Wi-Fi, acesse `http://IP_DA_MAQUINA:5173`; permita a porta no firewall somente para a rede local, se necessário. Não exponha o servidor de desenvolvimento na internet.

## Como jogar

| Ação | Desktop | Celular na horizontal |
| --- | --- | --- |
| Mover e mirar | WASD ou setas | Joystick esquerdo |
| Falar ou colher | E | Interagir |
| Confirmar ou cancelar conversa | E ou Esc | Botões da conversa |
| Golpear | Espaço | Atacar |
| Defender de frente | Segure Shift | Segure Defender |
| Usar tônico | H ou clique | Tônico |

Vire-se para a ameaça. O círculo âmbar antecipa o golpe inimigo. Solte a guarda para recuperar o vigor. Na pousada, fale com Tomas para descansar. Se cair, você volta à praça e mantém seus objetivos.

O jogo salva automaticamente no IndexedDB deste navegador, na mesma origem. Há um único espaço de jogo. Use uma aba por vez. Transições, objetivos, alterações de vida e recompensas disparam gravação. A posição é atualizada a cada 650 ms de jogo. Dados incompatíveis ou falha de armazenamento abrem uma sessão temporária com aviso, preservando o registro anterior. A versão 1 só aceita conteúdo `dew-1`. Novas versões exigem migração explícita em `restore`. Limpar os dados do site apaga o progresso.

O limite é o nível 10. Consulte [a estimativa de ritmo](docs/PACING.md). O jogo funciona sem conexão depois de carregar os recursos da sessão. Reabrir a página requer acesso ao servidor estático.

## Comandos

```bash
npm run typecheck
npm run test
npm run build
npm run preview
npx playwright install chromium
npm run test:e2e
npm run check
```

Se o download padrão do Chromium pelo Playwright for impedido no seu ambiente, uma instalação compatível existente pode ser indicada explicitamente:

```bash
PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH=/caminho/para/chromium npm run test:e2e
```

Para executar apenas na máquina local: `npm run dev:local`. Consulte `docs/STATUS.md` para detalhes da validação e limites.

## Documentação para o Codex

| Arquivo | Finalidade |
|---|---|
| `AGENTS.md` | Regras obrigatórias de desenvolvimento |
| `docs/MVP.md` | Escopo, regras do primeiro capítulo e critérios de aceite |
| `docs/ARCHITECTURE.md` | Separação de domínio, aplicação, engine, UI e persistência |
| `docs/ART_DIRECTION.md` | Direção visual, especificações e validação de sprites |
| `docs/art/V2.md` | Direção visual aprovada, especificações e piloto sul no Phaser |
| `docs/art/PLAYER.md` | Aparência e folhas de animação do aventureiro |
| `docs/art/NPCS.md` | Aparência dos NPCs da cidade |
| `docs/art/MONSTERS.md` | Aparência e animações dos inimigos da floresta |
| `docs/art/ENVIRONMENT.md` | Cidade, floresta, casas e objetos |
| `docs/OVERNIGHT_PLAN.md` | Estratégia de implementação, checkpoints e prioridades |
| `docs/CODEX_PROMPT.md` | Prompt inicial para execução local autônoma |
| `docs/STATUS.md` | Registro honesto do estado atual |

A arte original foi gerada localmente. Veja [fontes e reprodução](public/assets/README.md).

## Stack

- Phaser 3: mundo 2D, cenas, renderização, colisões, câmera e animações.
- TypeScript estrito e Vite: código e build.
- React: interface e menus; Zustand: projeções de estado para HUD.
- Tiled (JSON): mapas ortogonais gerados localmente; não precisa do editor instalado para rodar.
- IndexedDB: persistência do progresso local, atrás de uma porta de domínio.
- Vitest e Playwright: testes de regras e comportamento no navegador.

Por enquanto, nada de Next.js, backend, banco remoto, multiplayer, autenticação ou infraestrutura de produção.

## Estrutura

```text
src/
  app/                 # composição React, dispositivo, projeção do HUD
  game/
    domain/            # regras e modelos TypeScript puros
    application/       # portas, comandos, casos de uso
    adapters/          # entrada e IndexedDB
    scenes/            # integração Phaser, renderização e câmera
    content/           # dados de mapas, NPCs, missões, itens, monstros
    game.ts            # criação e configuração do Phaser
  ui/                  # componentes e estilos de interface
public/assets/         # arte original e metadados organizados por entidade
references/             # referências fornecidas pelo desenvolvedor, não arte final
docs/                   # escopo, arquitetura, guias de arte e execução
tests/
  unit/
  e2e/
```

Não use assets de jogos comerciais. Não inclua arquivos gerados com licenças desconhecidas.

## Capturas do build

[Vila no desktop](docs/screenshots/desktop.png) · [Vila no celular horizontal](docs/screenshots/mobile.png) · [Defesa no bosque](docs/screenshots/guard.png)
