# Arte original

O manifesto registra fontes e metadados. A arte foi desenhada por código local determinístico. Os PNGs prontos são servidos pelo Vite. Regerar é opcional e exige Python 3 com Pillow para as figuras humanas e detalhes.

```bash
python3 scripts/assets/generate_enemies.py
python3 scripts/assets/generate_environment.py
python3 scripts/assets/people.py
python3 scripts/assets/decor.py
python3 scripts/assets/maps.py
```

O estudo de frente, costas e perfil está em `scripts/assets/concept.png`. As folhas usam 96 × 96 por quadro com pés em (48,76). O ataque do aventureiro dura 600 ms e resolve uma vez ao entrar no quadro 3 (índice zero). Nos monstros a preparação estica os três quadros anteriores ao contato conforme a espécie. As máscaras de colisão ficam nos mapas e independem da transparência da imagem.
