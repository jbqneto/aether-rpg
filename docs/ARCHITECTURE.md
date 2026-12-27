# Arquitetura técnica

## Decisões

- Phaser 3 com renderização 2D. Um jogo top-down não precisa da complexidade de Three.js ou SSR.
- React/Vite para HUD, inventário, diálogos, menu e adaptação ao dispositivo.
- Single-player: motor executa localmente; nenhuma API remota nesta etapa.
- TypeScript estrito; arquitetura modular, sem microserviços ou generalização prematura.
- Dados de conteúdo dirigidos por definições serializáveis e IDs estáveis. O nome exibido pode mudar sem quebrar saves.

## Fronteiras

```
Keyboard / Touch UI
        │
        ▼
InputStrategy → InputPort / player commands
        │
        ▼
Application (use cases, session coordination)
        │
        ▼
Domain (entities, rules, quest state, progression)
        │
        ├────────► SessionOutputPort → Zustand UI projection → React
        │
        ├────────► World / Phaser adapter (physics, sprites, animation, maps)
        │
        └────────► SaveRepository → IndexedDB adapter
```

Regra importante: o domínio não importa Phaser/React/Zustand/browser. A engine roda simulação espacial/renderização e chama regras; a fonte de verdade de HP, XP, quests e itens fica no estado de sessão de aplicação/domínio, não na UI. O HUD recebe projeções de baixa frequência e envia comandos, não altera os valores diretamente.

## Evolução recomendada

- `game/domain/` — `character`, `combat`, `progression`, `quests`, `inventory`, `items`; criar módulos de acordo com regras de fato necessárias.
- `game/application/` — portas, comandos, sessão de jogo, casos de uso: talk/accept, attack/defend, collect, turn in, save/load, transition.
- `game/adapters/` — DesktopInputStrategy, MobileInputStrategy, IndexedDbSaveRepository, adapters para maps/content.
- `game/scenes/` — boot/load, town, forest, interior, eventualmente cenas reutilizáveis. Shared systems only as needed.
- `game/content/` — definições versionadas de NPC, inimigo, quest, XP e item. Use IDs imutáveis. Arquivos JSON/Tiled; validar schema antes do preload.
- `app/` e `ui/` — composição do app, modos desktop/mobile, HUD e interação acessível.

Não crie uma classe abstrata por entidade só por criar. Use interfaces pequenas e funções puras. A estrutura atual é mínima, e o `SandboxScene` será substituído por cenas reais.

## Entrada e dispositivo

O scaffold inclui `InputPort`, `InputBuffer` e implementações desktop/mobile selecionadas pela capacidade de ponteiro principal (coarse), não por user agent. Resolução, densidade e safe area podem guiar a renderização; adicione escolha manual de perfil de controles se necessário para tablets/híbridos. 
No MVP, expandir snapshot para ações separadas (interact, attack, defend, release), sem duplicar regras. O buffer deve separar ações de pulso de estados contínuos. A cena não pode conhecer teclas ou HTML.
Na horizontal: manter joystick no canto esquerdo e ações no canto direito. Desktop: atalhos, HUD sem botões gigantes. Em retrato e quando diálogos bloqueantes estiverem abertos, pausar simulação e limpar inputs; no scaffold atual apenas o input fica bloqueado.

## Dados e persistência

MVP: IndexedDB, banco local com um armazenamento de saves, atrás de `SaveRepository` (load/save/delete). Não amarrar domínio a IndexedDB; fake in-memory para testes. Não delegar o jogo a Zustand persist.

Save envelope recomendado:

```ts
interface SaveEnvelope<T> {
  schemaVersion: number;
  contentVersion: string;
  slotId: string;
  savedAt: string;
  data: T;
}
```

Snapshot deve incluir ID de mapa e posição segura, estado do aventureiro, nível/XP, HP, inventário, quest, objetivos e recompensas entregues. IDs de inimigos/itens coletados persistentes conforme necessário. Não serializar objetos Phaser.
Valide saves, trate falta de storage (aviso e continuidade da sessão) e crie mecanismo explícito de migração. Save automático no aceite/entrega de missão e transições; save manual opcional.

## Dados de progressão

Tabela de XP em arquivo de conteúdo e função pura para ganho de XP, subida múltipla se aplicável e cap. Sem escolher profissão; `ProfessionEligibility` pode ser simplesmente um predicado de nível 10, sem classe abstrata. Para futura expansão, uma classe/profissão será um ID de conteúdo + requisitos + efeitos, não uma hierarquia fixa de subclasses de TypeScript.

Itens: definição imutável (tipo, stats, imagem, raridade) e instância de inventário (ID único, templateId, aprimoramento). Acúmulo e uso validados no domínio. Nenhum aprimoramento muda definição compartilhada.

Missões: definição (pré-requisitos, objetivos, recompensa) e progresso (status e contadores). Recompensas idempotentes. Quest turn-in como uma única mutação consistente; teste reload/repetição.

## Mapas

Tiled JSON com tilesets/atlases próprios, camadas rotuladas `ground`, `detail`, `collision`, `props`, `above`, `objects`. Object layers para spawn, saída/entrada, NPC e triggers. Portais contêm IDs/posições de destino. Cidades, interiores e floresta são mapas distintos, não a mesma cena rearranjada. Y-sort baseado nos pés; parte superior de árvores e telhados pode renderizar acima do player.

Documentar em asset manifest resolução, pivot, licença e origem. Mapas carregados com paths relativos ao `import.meta.env.BASE_URL`, inclusive em deploy estático em subpath.

## Testes e performance

- Unit: input, progressão, dano/defesa, cooldown, quest, inventário e recuperação save inválido.
- E2E: desktop/mobile, movimento real, transições, primeira quest do início ao fim e reload.
- Manual: inspecionar frames e cenário em 1280×720 / 873×393; screenshot comparável. Validar hitboxes e camadas visuais.
- Evitar centenas de sprites ou efeitos por tick. Negociar resolução, atlases e quantidade de inimigos; sem atualizar UI DOM a 60fps. Trabalhar com 60 FPS de objetivo, sem prometer hardware não testado.
