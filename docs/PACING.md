# Ritmo de progressão

A tabela em `src/game/content/world.ts` soma 7.840 XP. As dez missões de `src/game/content/quests.json` dão 2.570 XP, mais pelo menos 102 dos combates que elas exigem. Uma volta no Bosque do Orvalho rende 38 XP e uma na Mata Funda, 47 XP: média de 42,5. O reaparecimento exige 45 segundos de simulação e afastamento do ponto. Não há condição de tempo para subir de nível.

Modelo de sensibilidade, sem telemetria humana. Supõe dez minutos por missão e 122 voltas, com arredondamento para cima, para os 5.168 XP restantes. O teste `models the progression range` refaz a conta a partir dos dados.

| Perfil hipotético | Segundos por volta, incluindo deslocamento e pausas | Tempo total aproximado |
| --- | ---: | ---: |
| Iniciante | 105 | 5 h 14 |
| Típico | 72 | 4 h 06 |
| Experiente | 55 | 3 h 32 |

Os tempos por volta e por missão são hipóteses. A estimativa não comprova quatro horas de jogo típico. A repetição de voltas depois da décima missão é o principal risco de ritmo. Medir com jogadores antes de ajustar XP.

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

Tomas e Iren oferecem uma tarefa cada depois da cadeia principal, que na data desta medição tinha cinco missões. Cada entrega paga 40 XP e um tônico. Uma rodada de cada por estilo, com o mesmo jogador automático no nível 4:

| Tarefa | Apressado: tempo, XP com combates, tônicos gastos | Cauteloso: tempo, XP com combates, tônicos gastos |
| --- | --- | --- |
| Ronda do sal (Tomas) | 50 s, 68, 1 | 53 s, 68, 0 |
| Vigia dos marcos (Iren) | 66 s, 96, 3 | 70 s, 91, 2 |

- O ritmo fica perto de 80 XP/min, contra 61 a 71 do treino livre. O trecho do nível 4 ao 10 cai para cerca de 85 minutos no piso.
- São umas 80 entregas até o nível 10. As tarefas dão objetivo e tônico, mas continuam sendo repetição.
- A tarefa de Tomas repõe o que gasta. A de Iren gasta mais tônicos do que paga; descansar na pousada compensa.

## Missões 6 a 10 · 30/12/2026

Mesmo jogador automático, uma sessão por célula, em 873×393 e 59 quadros por segundo. Cada missão partiu de um save com nível, XP e tônicos estimados. Tempo de relógio, com a leitura das falas.

| Missão | XP e tônicos pagos | Apressado: tempo, dano, tônicos gastos | Cauteloso: tempo, dano, tônicos gastos |
| --- | --- | --- | --- |
| 6. Fios na gaveta | 280, 1 | 46 s, 0, 0 | 47 s, 0, 0 |
| 7. Sal na soleira | 300, 1 | 67 s, 34, 0 | 68 s, 51, 0 |
| 8. Ervas para os marcos | 340, 2 | 83 s, 172, 3 | 92 s, 61, 1 |
| 9. O canto que anda | 380, 2 | 74 s, 132, 2 | 81 s, 68, 1 |
| 10. Óleo e pavio | 420, 2 | 101 s, 176, 3 | 109 s, 102, 2 |

- Nenhuma morte. As cinco somam 6 a 7 minutos no piso; a cadeia inteira, 11 a 13.
- A cadeia agora termina no começo do nível 7, com cerca de 2.900 XP dos 7.840. Antes, terminava no nível 4, com cerca de 1.040.
- Do nível 7 ao 10 faltam cerca de 4.900 XP. No ritmo de 80 XP/min medido nas tarefas repetíveis, são perto de 60 minutos no piso, contra 85 antes, ou umas 60 entregas, contra 80.
- A repetição caiu de 87% para 63% do XP até o nível 10. Continua sendo a maior parte do caminho.
- O piso total até o nível 10 caiu de cerca de 90 para cerca de 75 minutos. As quatro horas de jogo típico seguem sendo uma hipótese do modelo, não uma medida.
