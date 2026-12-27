# Fichas visuais: monstros da floresta

> Para a produção atual, siga a [direção visual v2](V2.md). Os detalhes de pixel art, espelhamento e escala abaixo documentam a v1.

As criaturas são originais e têm silhuetas e comportamento legíveis. Usar mesmos ângulos e pixel density dos personagens. Não reproduzir inimigos reconhecíveis de títulos existentes. Cada espécie tem pasta própria e metadados versionados. Sem gore.

## 1. Sentinela-broto — sprout-sentinel
- Pequeno espírito vegetal guardião da clareira. Aproximadamente 60% da altura do aventureiro.
- Corpo arredondado de casca escura, dois pequenos pés de raiz, braços curtos de galho, quatro folhas assimétricas na cabeça, dois olhos âmbar suaves em cavidades na madeira. Musgo nas costas. Não é uma planta em vaso nem uma bolha.
- Paleta: casca #79533D, musgo #6C8149, folha luz #A0B66A, sombra #344C36, olhos #E3BC69.
- Idle: folhas balançam e corpo respira. Walk: raízes alternam em passos curtos. Attack: inclina o torso, ergue braço-galho e golpeia de forma legível. Hurt: recuo. Death: folhas se soltam e criatura se curva/desvanece em partículas vegetais.
- Comportamento sugerido: lento, aproximação direta e golpe curto telegráfico; alvo da primeira missão. Baixo risco, bom para ensinar bloquear.

## 2. Cão-de-musgo — moss-hound
- Quadrúpede de tamanho parecido com um cão médio, entidade de floresta com placas terrosas, não um animal real ferido.
- Corpo alongado de cinza-pedra com pelagem vegetal curta verde desaturado no dorso, orelhas triangulares de pedra arredondada, cauda curta de ramos, olhos turquesa claros. Pernas robustas e focinho curto.
- Paleta: pedra #68776F, musgo #5D7654, sombras #374C45, luz fria #A0B2A0, olhos #9CD2C5.
- Idle: cabeça baixa e respiração. Walk: quatro patas alternadas. Attack: agacha e avança em bote curto. Hurt: recuo. Death: dissolve-se em folhas e brilho suave.
- Comportamento sugerido: mais rápido, precisa de antecipação clara, ataque em trajetória curta, recuperação mais longa. Deve exigir melhor posicionamento/defesa.

## 3. Vespa-de-resina — resin-wasp (opcional)
- Criatura voadora pequena, abdômen âmbar translúcido com segmentos escuros, cabeça verde-oliva, quatro asas finas claras com bordas em cobre, ferrão curto sem exagero.
- Idle/walk substituídos por hover e deslocamento; ataque em investida telegráfica, após recuo. Sombra acompanha abaixo; não ignorar obstáculos relevantes.
- Adicionar apenas quando os dois inimigos iniciais, primeira missão e testes estiverem completos.

## Entregáveis técnicos

Para cada espécie obrigatória:

```
public/assets/enemies/<id>/
  idle.png
  walk.png
  attack.png
  hurt.png
  death.png
  meta.json
```

Frames recomendados: idle 4, walk 6, attack 6, hurt 2, death 4 por direção. Preferir 8 direções; MVP aceita 4 coerentes e mapeamento explícito para diagonais se o tempo for crítico. Usar células 96×96 para consistência (ou dimensões específicas registradas); pivots nos pés/centro de sombra. Mantenha telegraph antes do impacto; dano somente na janela definida no domínio, não por frame renderizado.
