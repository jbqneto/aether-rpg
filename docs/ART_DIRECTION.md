# Direção de arte original

> Para a produção atual, siga a [direção visual v2](art/V2.md). Os detalhes de pixel art, espelhamento e escala abaixo documentam a v1.

## Identidade

RPG de fantasia medieval top-down em pixel art detalhada, com perspectiva 3/4 consistente. Estilo autoral: terreno verde musgo, pedra azul-cinza, madeira envelhecida, tecido âmbar e azul petróleo, pontos de luz quente. Proporções de personagens estilizadas mas legíveis, com cabeça ligeiramente maior sem caricatura extrema. O cenário deve parecer rico e habitado, sem misturar isometria 30° com top-down puro. Textura de pixels nítida, contraste natural e sombras coerentes.

As referências comerciais comunicam gênero, legibilidade e ambição artística; não reproduza imagens, personagens, paletas distintivas, interfaces, layouts, mapas, itens, logos ou música de jogos existentes. As imagens do usuário, se presentes em `references/`, ajudam a entender detalhes gerais. Criar mundo e arte próprios.

## Pipeline de geração

1. Gere/prepare um concept original do aventureiro em 3 vistas (frente, costas, lateral), em proporção final e paleta consistente. A ficha física em `docs/art/PLAYER.md` é o contrato.
2. Fixe o concept; se a ferramenta de imagem disponível aceitar referência, reuse o concept ao gerar as ações, nunca gere cada sprite como personagem independente. Não gastar dinheiro nem usar serviço externo não autorizado.
3. Gere sprites individuais ou folhas organizadas, com fundo alfa verdadeiro, sem texto, sem borda, sem perspectivas inconsistentes. Se folhas geradas não estiverem alinhadas, recorte/registre os frames em células fixas, mantenha a posição do pé e reexporte com transparência.
4. Inspecione cada direção e sequência. Corrija transparência residual, frames duplicados, personagem trocando roupa/arma, tamanho inconsistente, membros faltando, sombras flutuantes e visual borrado. Produza preview/GIF ou frame grid local para revisão. Não use sprites aleatórios baixados.
5. Se o Codex local não tiver gerador de imagem autorizado, implemente assets pixel-art originais por código (ex.: Python/Pillow ou Canvas offline, com camada de silhueta, roupa, cabelo, arma, volumes e paleta, animação por membros/poses) e exporte PNGs determinísticos. Isso é fallback explícito; não entregar apenas círculos e retângulos.
6. Registre origem/licença/método (geração local ou autoral) em `public/assets/manifest.json`. Não afirmar uso de gerador que não está disponível. Salve fonte geradora em `scripts/assets/` se aplicável. Nenhuma geração ocorre em runtime.

## Especificação técnica

- Tiles-base 32×32 px no atlas, retângulos com dimensões múltiplas ou layers para objetos maiores. Use escala inteira (ex. 2x) e nearest neighbor para pixel art final, sem alterar hitboxes pelo tamanho visual.
- Personagens humanoides: célula 96×96 px, corpo típico aprox. 32×48 px no frame, mantendo margem para arma/efeitos. Todos os pivots/foot anchors exatamente em posição comum em cada célula (preferência x=48, y=76).
- Ordem de linhas para animação de oito direções: **S, SW, W, NW, N, NE, E, SE**. Fixe em metadados explícitos; não suponha ordem em runtime. Uma linha por direção, uma coluna por frame.
- Player: idle 4 frames/dir, walk 6/dir, attack 6/dir, defend 4/dir, hurt 2/dir e death 4/dir. Ações diferentes em arquivos separados; loop só para idle/walk/guard. Para P0, mínimo 4 frames/dir de caminhada e pelo menos 3 frames de ataque/defesa; complete o recomendado se couber no tempo.
- NPCs: ideal 4–8 direções para idle/turn e 4–6 walk quando se movem. Mínimo para NPC estático: 4 vistas cardinais e 2–4 idle frames; voltar-se ao player ao dialogar. Não usar portraits como sprites de mundo.
- Monstros: preferir 8 direções, idle/walk/attack/hurt/death. Formas simples podem reutilizar poses espelhadas quando não há assimetria visível; declare o mapeamento. Mínimo 4 direções coerentes e animações reais de andar, antecipar/atacar, morrer.
- Ações cinematográficas podem variar a silhueta, mas não o ponto de ancoragem. Ataque tem keyframe de contato e janela de dano documentada. Defesa visível.
- Colisão do jogador: corpo/feet simplificado, nunca a célula inteira. Renderizar sombra separada ou garantir consistência.
- PNG RGBA. Não misturar transparência quadriculada desenhada, JPEG com fundos opacos ou resolução incompatível com o tileset. Nenhuma marca d'água. 
- Atlas JSON Phaser ou spritesheet regular acompanhado de arquivo de metadados com frameWidth/frameHeight, directions, count, fps, pivot e eventos de animação. Colisão e dano não dependem de cor do pixel.

## Organização

```
public/assets/
  characters/adventurer/{idle,walk,attack,defend,hurt,death}.png
  characters/adventurer/character.json
  npcs/maela/idle.png + meta.json
  npcs/tomas/...
  npcs/iren/...
  npcs/sera/...
  enemies/sprout-sentinel/{idle,walk,attack,hurt,death}.png
  enemies/moss-hound/...
  enemies/<id>/meta.json
  tilesets/{town,forest,interior}.png
  maps/{town,forest,herbalist-house,inn}.json
  items/
  effects/
  ui/
  manifest.json
```

Use nomes de arquivo ASCII e IDs persistentes. Se um atlas próprio usar formato diferente, documentar o manifesto e alterar preload de maneira consistente.
