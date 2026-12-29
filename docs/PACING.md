# Ritmo de progressão

A tabela em `src/game/content/world.ts` soma 7.840 XP. As cinco missões de `src/game/content/quests.json` dão 850 XP, mais pelo menos 75 dos combates que elas exigem. Uma volta no Bosque do Orvalho rende 38 XP e uma na Mata Funda, 47 XP: média de 42,5. O reaparecimento exige 45 segundos de simulação e afastamento do ponto. Não há condição de tempo para subir de nível.

Modelo de sensibilidade, sem telemetria humana. Supõe dez minutos por missão e 163 voltas, com arredondamento para cima, para os 6.915 XP restantes. O teste `models the progression range` refaz a conta a partir dos dados.

| Perfil hipotético | Segundos por volta, incluindo deslocamento e pausas | Tempo total aproximado |
| --- | ---: | ---: |
| Iniciante | 105 | 5 h 35 |
| Típico | 72 | 4 h 05 |
| Experiente | 55 | 3 h 19 |

Os tempos por volta e por missão são hipóteses. A estimativa não comprova quatro horas de jogo típico. A repetição de voltas depois da quinta missão é o principal risco de ritmo. Medir com jogadores antes de ajustar XP.

## Medição com jogador automático · 29/12/2026

Jogo real no Chromium em 873×393, com toques, uma sessão por linha, 58 a 59 quadros por segundo. O script conhece todos os caminhos e nunca hesita: os tempos são um **piso**, não o tempo de uma pessoa. As missões 2 a 5 e o treino partiram de saves com nível e tônicos estimados. "Apressado" só ataca; "cauteloso" espera o golpe do inimigo, defende com 0,3 s de reação e revida.

| Trecho | Apressado: tempo, dano, tônicos | Cauteloso: tempo, dano, tônicos |
| --- | --- | --- |
| Missão 1 | 53 s, 40, 0 | 57 s, 10, 0 |
| Missão 2 | 51 s, 78, 1 | 55 s, 51, 1 |
| Missão 3 | 69 s, 118, 2 | 76 s, 27, 0 |
| Missão 4 | 78 s, 142, 2 | 86 s, 68, 1 |
| Missão 5 | 71 s, 176, 3 | 76 s, 95, 2 |
| Treino nas duas matas, 120 s | 71 XP/min, 422, 5 e uma morte | 61,5 XP/min, 112, 3 |

- As cinco missões somam 5 a 6 minutos no piso. Os dez minutos por missão supostos acima estão altos.
- Depois da quinta missão, sem as tarefas abaixo, o herói está no nível 4 e faltam cerca de 6.800 XP: 96 a 111 minutos de treino no ritmo medido, sem objetivo novo. Mais de 90% do caminho até o nível 10 é repetição.
- Sem as tarefas, o treino gasta tônicos e nada os repõe. Resta descansar com Tomas ou perder a luta.

## Tarefas repetíveis · 29/12/2026

Tomas e Iren oferecem uma tarefa cada depois da quinta missão. Cada entrega paga 40 XP e um tônico. Uma rodada de cada por estilo, com o mesmo jogador automático no nível 4:

| Tarefa | Apressado: tempo, XP com combates, tônicos gastos | Cauteloso: tempo, XP com combates, tônicos gastos |
| --- | --- | --- |
| Ronda do sal (Tomas) | 50 s, 68, 1 | 53 s, 68, 0 |
| Vigia dos marcos (Iren) | 66 s, 96, 3 | 70 s, 91, 2 |

- O ritmo fica perto de 80 XP/min, contra 61 a 71 do treino livre. O trecho do nível 4 ao 10 cai para cerca de 85 minutos no piso.
- São umas 80 entregas até o nível 10. As tarefas dão objetivo e tônico, mas continuam sendo repetição.
- A tarefa de Tomas repõe o que gasta. A de Iren gasta mais tônicos do que paga; descansar na pousada compensa.
