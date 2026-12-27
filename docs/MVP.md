# MVP — Capítulo 1: a primeira jornada

## Objetivo

Entregar uma sessão de RPG de ação 2D original, com combate em tempo real, evolução do personagem, exploração e narrativa descoberta dentro do jogo. O jogador começa como **Aventureiro**, sem profissão. Esta etapa é um **vertical slice**, não um jogo inteiro.

A qualidade de Zelda, a curiosidade narrativa de Chrono Trigger/Cross e a progressão de Ragnarok Online são inspirações de alto nível; não recriar nenhum desses títulos, suas imagens ou seus mundos.

## Fluxo jogável obrigatório

1. Iniciar em uma pequena cidade, com personagem Aventureiro nível 1.
2. Explorar ruas e aprender movimento, ação/interação e defesa.
3. Conversar com pelo menos três NPCs, cada um com identidade e texto próprio.
4. Entrar e sair de pelo menos duas casas (interiores separados e navegáveis, não apenas uma sobreposição de menu).
5. Falar com a responsável pelos suprimentos, aceitar a primeira missão e acompanhar seu objetivo.
6. Atravessar o portão e chegar à floresta local.
7. Encontrar e combater monstros com ataques, defesa e feedback de acerto. Receber experiência por derrota; recuperar vida por descanso ou consumível.
8. Cumprir a primeira missão, retornar à cidade, falar com a NPC e receber a recompensa uma única vez.
9. Salvar e recarregar e continuar com estado consistente.
10. O total de progresso rumo ao nível 10 deve demandar aproximadamente **quatro horas ou mais** em uma sessão de jogo normal; nível 10 é o teto deste capítulo, sem escolha de profissão.

## Mapa e conteúdo

| Área | Mínimo |
|---|---|
| Cidade | Praça, ruas e portão da floresta; 3–4 NPCs conversáveis; 2 casas acessíveis; área segura. |
| Casa 1 | Casa da herbalista/suprimentos; objetos decorativos e saída de volta à mesma porta. |
| Casa 2 | Pousada; diálogo e recuperação de vida, entrada e saída funcionais. |
| Floresta | Pequena área conectada à cidade, pathing, obstáculos, duas espécies de monstros diferentes, pontos de spawn e um objetivo de missão. |

Todos os nomes e locais são provisórios e originais. A floresta deve parecer parte do mesmo mundo da cidade, não uma arena isolada.

## Personagem, combate e defesa

- Aventureiro, nível 1 inicial, vida, XP e nível visíveis; HP e XP não podem ficar fora dos limites.
- Ataque físico próximo (espada de treino/campo), direção coerente com o sprite, alcance e tempo de recarga. Exibir impacto e janela clara de recuperação. Não aplicar dano várias vezes pela mesma animação.
- Defesa por botão/tecla própria: bloquear enquanto pressionado, reduzir dano recebido de frente; limite por stamina ou custo e cooldown definidos e testados. Não permitir simultaneamente ataque e bloqueio efetivos. Se preferir uma implementação de esquiva, preserve o comando independente de defesa e documente a opção.
- Inimigos: patrulha simples, percepção, aproximação, ataque com antecipação, recuperação, retorno ao território; nunca usar dano por frame.
- Morte: retorno a um ponto seguro da cidade com recuperação de HP, sem apagar missão ou recompensas adquiridas. Evitar duplicação de estado e exploração de respawn.
- Controles sugeridos: desktop WASD/setas, E interagir, Espaço atacar, Shift defender; celular joystick e três botões equivalentes. Botões de ataque/defesa aceitam ação simultânea com movimento, mas respeitam regras de combate. Os comandos da versão scaffold são provisórios: adequá-los.

## Primeira missão (implementação sugerida, não é uma revelação narrativa)

Quest giver: Maela, herbalista/suprimentos, ID `maela`.

- Estado: not_started → accepted → ready_to_turn_in → completed.
- Objetivo: recuperar 3 ervas específicas na floresta e derrotar 3 sentinelas-brotos (ou conjunto equivalente se o playtest exigir). O HUD mostra os contadores.
- A missão ensina a procurar caminho, atacar, defender e retornar. Primeira conclusão alvo: 10–20 minutos para um jogador novo, **sem exigir nível 10**.
- A coleta/derrota contabilizada deve ser posterior à aceitação, com IDs estáveis e regras contra duplicação. Retorno à NPC entrega a recompensa uma vez, mesmo com reload ou interação repetida.
- Recompensa sugerida: XP, uma pequena quantidade de moedas e item/consumível útil. Ajustar números no balanceamento. A história maior deve ser escrita pelo Codex; plantar um mistério original na conversa/recompensa sem revelar sua solução no handoff.

## Progressão e limite

- Nível máximo deste capítulo: **10**.
- Não existe profissão selecionável nem classe superior nesta versão. Ao nível 10, o mestre da cidade tem um diálogo especial indicando que o personagem está pronto para escolher uma profissão quando o caminho for disponibilizado.
- O objetivo de quatro horas é de pacing, não uma trava artificial: não use tempo de relógio, espera obrigatória, XP intencionalmente desperdiçado ou um timer de 4h como condição.
- XP provém de missões e monstros. Incluir curvas configuráveis e, após primeira missão, pequenas tarefas repetíveis, exploração ou encontros variados de baixa complexidade para elevar a duração sem depender de dezenas de missões distintas.
- Exemplo inicial de curva (XP adicional para o próximo nível, ajustável após telemetria local/playtest):

| De → para | XP |
|---|---:|
| 1 → 2 | 120 |
| 2 → 3 | 220 |
| 3 → 4 | 350 |
| 4 → 5 | 500 |
| 5 → 6 | 700 |
| 6 → 7 | 950 |
| 7 → 8 | 1250 |
| 8 → 9 | 1650 |
| 9 → 10 | 2100 |
| Total necessário | 7840 |

Para cerca de 4h, a taxa combinada média (missões + derrotas + demais recompensas) deve ficar perto de 1.960 XP/h para um jogador típico. Modele também cenários de iniciante e experiente; ajuste recompensas, tempo de combate, sequência e variedade para evitar progressão muito acelerada. Um agente sozinho provavelmente não fará playtest humano de quatro horas; até isso ocorrer, declare a duração **estimada**, não comprovada. Não inventar telemetria. Se usar um teste acelerado ou fixture para validar nível 10, mantenha-o apenas em teste, nunca como truque na versão de produção.

## Itens e evolução futura

- Mínimo do MVP: estado de item, recompensa do primeiro objetivo e pelo menos um consumível de cura que funciona.
- Desejável, após o loop obrigatório: equipamento inicial, inventário simples, equipar/desequipar uma arma e efeito real sobre dano.
- Refinamento de equipamentos ainda não é obrigatório no overnight MVP. Preparar modelo para futura progressão +N com regras data-driven de custo, requisito, efeito e limite; não implementar chance de falha/monetização. Profissões e especializações serão detalhadas depois.
- O arco narrativo deve surpreender, com alguma emoção ou mistério, sem copiar histórias. Criar uma microcena inicial e gancho no final do capítulo; sem revelar spoilers no relatório.

## Aceite obrigatório (P0/P1)

- [ ] `npm ci`, `npm run dev`, `npm run check` funcionam.
- [ ] Cena de abertura apresenta mapa real com arte original.
- [ ] Desktop: movimento em oito direções, ataque, defesa e interação.
- [ ] Mobile horizontal: mesmas funções, joystick e ações; portrait bloqueado; sem inputs presos.
- [ ] Pelo menos três NPCs têm diálogos; interação por proximidade.
- [ ] Duas casas acessíveis, interiores verdadeiros e retorno correto.
- [ ] Cidade e floresta têm transição, colisões e ponto de reaparecimento válido.
- [ ] A primeira missão é aceita, traçada, cumprida e entregue; recompensa não duplicada.
- [ ] Pelo menos duas espécies de monstros com IA simples e ataques/defesa funcionais; HP, dano e morte tratados.
- [ ] Aventureiro tem folhas de animação e orientação coerentes; NPCs e monstros têm sprites originais e animações relevantes.
- [ ] Nível 1–10, curva de XP configurável, progresso/cap testados; conversa de nível 10, sem profissão desbloqueável.
- [ ] Pacing estimado documentado, com método e limitações.
- [ ] Save local e reload persistem posição/área, HP, XP, nível, inventário e estado de missão, sem duplicação.
- [ ] Builds, testes de domínio, smoke tests de navegador e manual visual review; falhas registradas.

### Não fazer nesta versão

Multiplayer, contas, crafting completo, árvore de profissões, subclasses, comércio complexo, gacha, economia online, novos continentes, editor interno, aplicativo nativo, som/música, monetização, backend/servidor, PvP, sistema de diálogos com IA em runtime.
