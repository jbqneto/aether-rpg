# Ficha visual: Aventureiro

> Para a produção atual, siga a [direção visual v2](V2.md). Os detalhes de pixel art, espelhamento e escala abaixo documentam a v1.

ID: `adventurer`. Classe inicial sem profissão, um jovem viajante de fantasia medieval original. Aparência fixa durante o primeiro capítulo, melhorias de equipamento podem mudar stats sem precisar de novas camadas de sprite nesta etapa.

## Descrição física

- Jovem adulto, aparência masculina, cerca de 23–26 anos; estatura mediana, físico atlético porém comum, não musculoso exagerado.
- Pele morena clara de subtom quente; cabelo castanho escuro, curto e ligeiramente ondulado, franja lateral discreta; olhos castanho-avelã. Sem barba significativa, sem cicatriz ou tatuagem.
- Traje funcional: túnica azul-petróleo de tecido grosso, mangas longas dobradas nos punhos; colete curto de couro marrom médio sobre a túnica; calça grafite acinzentada; botas de couro marrom com sola escura; cinto castanho e fivela de latão.
- Lenço curto âmbar queimado no pescoço, visível de costas, sem capa comprida. Pequena bolsa transversal discreta no quadril esquerdo. Antebraços protegidos por braçadeiras simples.
- Arma: espada curta de aço fosco, guarda de latão simples e cabo de couro, sem inscrições ou elementos derivados de jogos conhecidos. Escudo pequeno redondo de madeira escura e contorno de metal leve no braço esquerdo, utilizado na defesa. Evitar acessórios grandes que ocultem a silhueta.
- Silhueta reconhecível pela cor da túnica, lenço âmbar e cabelo. Expressão determinada, curiosa, gentil.

## Paleta de referência

| Elemento | Cor |
|---|---|
| Cabelo | #392C29 |
| Pele base | #BF8965 |
| Túnica | #315D65 |
| Túnica luz | #507D80 |
| Couro | #73503D |
| Lenço | #D39A4D |
| Calça | #41474A |
| Metal | #B9C2BA |
| Contorno/sombra | #263436 |

Não há exigência de correspondência hexadecimal por pixel; use tons de luz/sombra coerentes.

## Folhas de animação

Gerar concept original primeiro; depois reproduzir a mesma identidade nas 8 direções S, SW, W, NW, N, NE, E, SE para cada ação, alinhada ao pivot de pés (48,76) em célula 96×96.

- Idle: 4 frames, respiração sutil, arma em repouso.
- Walk: 6 frames, passos alternados e braços coerentes, mantendo tamanho/cabeça/roupa; movimento sem deslizar.
- Attack: 6 frames, antecipação → golpe curto na direção → retorno. Arma aparece no lado fisicamente correto; contato no frame documentado.
- Defend: 4 frames, erguer o escudo → sustentação → relaxar. Orientação clara da face do escudo; bloquear frontalmente.
- Hurt: 2 frames, reação breve, sem gore.
- Death: 4 frames, recuo e queda discreta; não alterar corpo/pernas de proporção.

Espelhamento leste/oeste exige cuidado com espada e escudo. Preferir desenhar as oito vistas; se usar flip no fallback, a convenção da mão deve continuar correta. O MVP aceita menos frames de acordo com `ART_DIRECTION.md`, nunca só uma pose.

## Prompt-base para geração local

Original top-down 3/4 medieval-fantasy RPG pixel-art character, transparent RGBA background, detailed yet readable silhouette, young adult adventurer described above, muted earthy palette, consistent face and clothing, standard grid aligned at feet, no labels, no border, no UI, no lettering, no floor baked into sprite. Render the specified action and directions in the prescribed row order. No reproduction of recognizable game characters. The final texture must be cuttable into fixed cells.

Manter a fonte da arte gerada e o manifesto de animações. Testar a folha no jogo, principalmente caminhada diagonal, ataque frontal e defesa.
