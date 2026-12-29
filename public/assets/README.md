# Arte original

O manifesto registra fontes e metadados. A arte foi desenhada por código local determinístico. Os PNGs prontos são servidos pelo Vite. Regerar é opcional e exige Python 3 com Pillow para as figuras humanas e detalhes.

```bash
python3 scripts/assets/generate_enemies.py
python3 scripts/assets/generate_environment.py
python3 scripts/assets/people.py
python3 scripts/assets/decor.py
python3 scripts/assets/maps.py
python3 scripts/assets/props_v2.py <pasta v2/assets>
python3 scripts/assets/figures_v2.py <pasta v2/flow>
```

Os dois últimos comandos importam a arte v2 e precisam rodar depois dos outros, que também geram os moradores, a sentinela, a cama e o piso de madeira na versão antiga.

O estudo de frente, costas e perfil está em `scripts/assets/concept.png`. As folhas do cão usam 96 × 96 por quadro com pés em (48,76); as do herói, de Maela e da sentinela, 160 × 160 por quadro com pés em (80,138); as de Tomas e Iren, 112 × 144 com pés em (56,136). O ataque do aventureiro dura 600 ms e resolve uma vez ao entrar no quadro 3 (índice zero). Nos monstros a preparação estica os três quadros anteriores ao contato conforme a espécie. As máscaras de colisão ficam nos mapas e independem da transparência da imagem.
