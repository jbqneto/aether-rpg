# Plano de execução autônoma — janela aproximada de 23:00 a 06:00

A janela representa 7 horas disponíveis do proprietário, não uma garantia de execução contínua. O agente deve trabalhar por prioridades e tempo restante. Não agendar nem prometer terminar às 06:00: limite de modelo, política de execução, falha de ferramentas, disponibilidade de máquina e geração visual podem interromper a execução. Não solicite interação desnecessária enquanto o usuário estiver ausente; se bloqueado, faça trabalho seguro independente, registre a limitação e preserve um build jogável.

## Checkpoints

| Janela indicativa | Objetivo | Entrega verificável |
|---|---|---|
| 23:00–23:25 | Inspeção, testes iniciais, plano e arte-base | Instalação, check do scaffold, referências acessíveis, concept principal e formato de sprite decidido. |
| 23:25–00:45 | Mundo e movimentação | Cidade + floresta + duas casas; colisão/portais; personagem animado em 8 direções. |
| 00:45–01:40 | Interações e missões | NPCs animados conforme critérios, diálogos, quest aceita/objetivos/entrega com dados. |
| 01:40–03:00 | Combate e sprites de inimigos | Dois monstros, IA simples, dano, ataque, defesa, HP, morte/respawn, primeira missão fechando end-to-end. |
| 03:00–04:00 | Progressão e save | XP, níveis 1–10, diálogo nível 10, recompensas idempotentes, inventário mínimo, IndexedDB. |
| 04:00–05:00 | Arte, mobile e UX | Refinar tiles/sprites, verificar animação, feedback, controles touch e safe area; eliminar placeholders críticos. |
| 05:00–06:00 | QA e estabilização | Corrigir bugs, executar checks e E2E, revisar screenshots e primeira quest, atualizar README/STATUS, preservar versão final. |

O agente pode intercalar geração de sprites e código. Não deposite toda a criação de arte para a última hora: começar concept e primeiras folhas cedo, manter pipeline explícito.

## P0: vertical slice completo

Partir do scaffold funcionando. Converter input em comandos separados. Mapas e colisões, transições, NPCs e diálogos, missão em dois mapas, sprites mínimos animados, dois monstros, ataque e defesa, conclusão/recompensa, salvar e carregar. Loop de jogo funcionando de ponta a ponta primeiro. Verificar desktop e touch.

## P1: qualidade e progressão

Completar sprites 8 direções player, animações/telegraph, arte consistente; nível 10 e diálogo, estimativa de pacing, controles e estabilidade, inventário mínimo de cura, revisão visual e testes. Se tempo for curto, cortar decoração e quantidade de NPCs **acima de 3**, não eliminar duas casas ou primeiro loop.
 
## P2: somente após gates P0/P1

Quarto NPC se ainda faltar, mais variedade, pequenas quests, equipamento inicial com efeito, mais animações, melhor iluminação e ambience visual, minimapa, polimento. Não iniciar árvore de classes, crafting, refino profundo ou funcionalidades online. Não comprometer estabilidade.

## Rotina de execução

1. `npm ci && npm run check`; instale Chromium via Playwright se permitido.
2. Leia cada requisito, divida em tarefas e mantém a lista no STATUS.
3. Em cada checkpoint: rodar unit/build, observar screenshot e comportamento, corrigir, atualizar STATUS, commit local se Git inicializado.
4. Para E2E de mundo, use fixtures determinísticas ou helpers disponíveis só em teste. Teste manual/automatizado o fluxo real pela interface; níveis altos via fixture apenas para teste.
5. Parar novos recursos na última hora estimada ou antes se a execução tiver limite. QA de entrega é prioridade. Se alguma geração visual falhar, use fallback autoral e deixe claro.
6. Handoff: comandos de instalação/execução, requisitos realmente atingidos, tempo estimado de level, QA feita, bugs/limites, próximos passos mínimos. Sem revelar a história.
