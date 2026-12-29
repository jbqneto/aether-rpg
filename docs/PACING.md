# Ritmo de progressão

A tabela em `src/game/content/world.ts` soma 7.840 XP. As cinco missões de `src/game/content/quests.json` dão 850 XP, mais pelo menos 75 dos combates que elas exigem. Uma volta no Bosque do Orvalho rende 38 XP e uma na Mata Funda, 47 XP: média de 42,5. O reaparecimento exige 45 segundos de simulação e afastamento do ponto. Não há condição de tempo para subir de nível.

Modelo de sensibilidade, sem telemetria humana. Supõe dez minutos por missão e 163 voltas, com arredondamento para cima, para os 6.915 XP restantes. O teste `models the progression range` refaz a conta a partir dos dados.

| Perfil hipotético | Segundos por volta, incluindo deslocamento e pausas | Tempo total aproximado |
| --- | ---: | ---: |
| Iniciante | 105 | 5 h 35 |
| Típico | 72 | 4 h 05 |
| Experiente | 55 | 3 h 19 |

Os tempos por volta e por missão são hipóteses. A estimativa não comprova quatro horas de jogo típico. A repetição de voltas depois da quinta missão é o principal risco de ritmo. Medir com jogadores antes de ajustar XP.
