# Fichas visuais: NPCs da cidade

> Para a produção atual, siga a [direção visual v2](V2.md). Os detalhes de pixel art, espelhamento e escala abaixo documentam a v1.

NPCs estáticos precisam pelo menos idle animado cardinal e orientação ao falar; NPCs móveis precisam walk coerente. Mesma escala, luz, estilo e foot anchor do aventureiro. Não colocar nome, balão ou itens de UI no arquivo PNG. Diálogos são conteúdo separado, originais, sem revelar o mistério final.

## Maela — herbalista e responsável por suprimentos
- ID: `maela`. Quest giver principal. Vive/trabalha na casa de ervas.
- Mulher de aproximadamente 39 anos, pele oliva média, olhos castanhos, cabelo preto preso em trança baixa, algumas mechas grisalhas.
- Vestido prático verde-musgo sobre camisa creme, avental areia com bolsos, tecido vinho discreto nos punhos. Pequena bolsa de ervas no cinto, botas baixas.
- Silhueta reconhecível pela trança, avental e roupa verde; postura atenta e mãos frequentemente ocupadas.
- Idle: respiração e ajuste sutil de bolsa. Não carregar planta enorme. Dialoga, aceita/entrega primeira missão, vende/fornece recurso apenas se a mecânica existir.

## Tomas — hospedeiro
- ID: `tomas`. Interior da pousada.
- Homem de aproximadamente 47 anos, pele clara quente, rosto redondo, cabelo castanho curto e barba curta.
- Camisa marfim, colete couro avermelhado, avental escuro, calças marrom-acinzentadas, sapatos robustos; pequeno pano preso ao cinto.
- Braços relaxados, postura acolhedora; sem exagero de tamanho. Idle com discreto ajuste do avental.
- Diálogo orienta descanso/recuperação (somente se implementado).

## Iren — mestre veterano
- ID: `iren`. Praça ou área de treino.
- Homem de aproximadamente 58 anos, pele morena média, cabelo prateado curto, barba rala, rosto maduro, postura ereta.
- Manto curto azul-cinza sobre túnica de treino escura, calça escura, braçadeiras gastas, broche simples de cobre. Sem armas gigantes, sem copiar um mentor conhecido.
- Silhueta: ombros bem definidos e manto curto. Idle: inclina a cabeça/respira, gesto ao falar.
- Ensina ataque e defesa e, ao nível 10, comunica elegibilidade para profissão futura. Não apresenta menu de escolha de profissão.

## Sera — guarda do portão
- ID: `sera`. Posicionada próxima à passagem cidade–floresta.
- Mulher de aproximadamente 29 anos, pele negra de subtom quente, cabelo escuro curto em tranças recolhidas, expressão tranquila e alerta.
- Gambesão cinza-azulado, proteção leve de couro, faixa terracota, botas de viagem e lança simples mantida próxima ao corpo.
- Silhueta longa da lança e postura de guarda, sem impedir leitura do portal.
- Idle: postura em guarda, mudança sutil de peso. Pode virar-se para o jogador e avisar sobre a floresta.

## Entregáveis

`public/assets/npcs/<id>/idle.png` + `meta.json`; `walk.png` se o NPC patrulhar. As duas casas devem manter identidade visual independente das personagens. Priorize Maela, Tomas e Iren, depois Sera (objetivo de quatro NPCs, mínimo três).
