# Cenários, casas e interface

> Para a produção atual, siga a [direção visual v2](V2.md). Os detalhes de pixel art, espelhamento e escala abaixo documentam a v1.

## Vila — primeiro mapa

Pequena cidade medieval original com cerca de madeira e pedra, caminho de terra, praça central com fonte/poço, gramado, árvores variadas, alojamentos de telhados de telhas azul-cinza e vigas envelhecidas. Clareira para mestre veterano, acesso claro ao portão florestal. 
Escala proposta de 45×32 tiles de 32px, ajustável durante implementação. Familiaridade visual e navegação mais importantes que tamanho. Criar pequenos pontos memoráveis: canteiro de ervas do lado da herbalista, placa simples da pousada sem texto gerado, lanternas discretas. Não usar mapa copiado de outro jogo.

- Casa de Maela: porta e portal real, interior 12×10 tiles aproximados, mesa de trabalho, frascos/ervas, prateleiras e janela. Espaço livre navegável.
- Pousada de Tomas: porta real, interior 14×10 tiles aproximados, balcão, mesas, cadeiras e área para descanso. Saída clara.
- As portas, mesas, paredes, água e árvores devem seguir colisões e depth sorting; não atravessar objetos sólidos.
- A posição de destino de transições deve ser ao lado/sobre tile livre, evitando loop de portal imediato.

## Floresta adjacente

Bosque pequeno com caminho de terra ramificado, copas verde-musgo e sombras frias, rochas cinza azuladas, vegetação variada, clareira de combate e 3 pontos de ervas visíveis da missão. 
Escala proposta 50×38 tiles, ajustável. Criar marcos e pequenas áreas abertas para leitura de telegraph. Não encher cada tile de decoração ou inimigo. Áreas de spawn com segurança na entrada; teto de inimigos ativos configurável. Passagem óbvia de volta à cidade.

## UI do jogo

HUD não deve competir com o cenário; paleta carvão-esverdeado, metal/bronze discreto, âmbar para XP, barras HP e stamina bem contrastadas. Componentes de texto legíveis, fontes locais/sistema e sem texto embutido em imagens. 
Desktop: HUD no canto superior, ações/indicadores discretos e minimapa opcional (não obrigatório).
Mobile: safe areas, HUD mais compacto e controles grandes; joystick à esquerda, atacar/interagir/defender à direita, sem cobrir NPCs da área central. 44×44 CSS px no mínimo para alvo touch.
Diálogos com nome de NPC e caixa curta, botões aceitar/concluir/fechar. Interação contextual por proximidade. Quest tracker enxuto, menu de itens mínimo.

## Geração

Gerar assets como peças separadas (tilesets, objetos, atlas de interiores, ícones). Não use uma imagem de cenário inteiro como mapa final com colisão improvisada. Imagens de referência podem servir como concept; layout e arte são originais. Revisar todos os tiles/prop em composição real e escala final (incluindo alinhamento de porta, perspectiva e sombras).
