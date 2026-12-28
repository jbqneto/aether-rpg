type Ground = {
  width: number;
  height: number;
  tiles: number[];
  tilesets: { name: string }[];
};

/** Pinta o chão de um mapa: textura contínua por terreno e caminhos de terra com borda irregular. */
export function paintGround(
  g: CanvasRenderingContext2D,
  map: Ground,
  image: (key: string) => CanvasImageSource,
  plaza?: { x: number; y: number }
) {
  const cols = map.width / 32;
  const name = (i: number) => map.tilesets[map.tiles[i]! - 1]!.name;
  const under = map.tiles.map((_, i) => name(i)).find((n) => n !== 'dirt') ?? 'grass';
  for (const key of new Set([under, ...map.tilesets.map((t) => t.name)])) {
    if (key === 'dirt') continue;
    g.fillStyle = g.createPattern(image(key), 'repeat')!;
    for (let i = 0; i < map.tiles.length; i++)
      if (name(i) === key || (key === under && name(i) === 'dirt'))
        g.fillRect((i % cols) * 32, Math.floor(i / cols) * 32, 32, 32);
  }
  const path = (grow: number) => {
    const area = new Path2D();
    for (let i = 0; i < map.tiles.length; i++) {
      if (name(i) !== 'dirt') continue;
      for (let k = 0; k < 16; k++) {
        const x = (i % cols) * 32 + 4 + (k % 4) * 8,
          y = Math.floor(i / cols) * 32 + 4 + Math.floor(k / 4) * 8;
        // Ondas somadas dão um contorno irregular e sempre igual para o mesmo mapa.
        const wave = Math.sin(x * 0.071 + y * 0.043) + Math.sin(x * 0.17 - y * 0.13 + 2);
        const r = 9.5 + wave * 1.9 + grow;
        area.moveTo(x + r, y);
        area.arc(x, y, r, 0, Math.PI * 2);
      }
    }
    return area;
  };
  g.fillStyle = under === 'forest' ? '#2c5a4a66' : '#4f8a3d66';
  g.fill(path(4));
  g.fillStyle = '#b98a4c';
  g.fill(path(1.5));
  g.save();
  g.clip(path(0));
  g.fillStyle = g.createPattern(image('dirt'), 'repeat')!;
  g.fillRect(0, 0, map.width, map.height);
  g.restore();
  if (plaza) paintPlaza(g, plaza.x, plaza.y);
}

/** Calçada circular de pedras claras no centro da vila. */
function paintPlaza(g: CanvasRenderingContext2D, cx: number, cy: number) {
  const tones = ['#e9d3a0', '#dcc18a', '#f0dcae', '#d3b67f'];
  g.lineJoin = 'round';
  for (let ring = 0; ring < 5; ring++) {
    const inner = 14 + ring * 15,
      count = 7 + ring * 6;
    for (let i = 0; i < count; i++) {
      const gap = 1.6 / inner,
        from = (i / count) * Math.PI * 2 + ring * 0.4 + gap,
        to = ((i + 1) / count) * Math.PI * 2 + ring * 0.4 - gap;
      g.beginPath();
      g.arc(cx, cy, inner + 12.5, from, to);
      g.arc(cx, cy, inner, to, from, true);
      g.closePath();
      g.fillStyle = tones[(i * 7 + ring * 3) % tones.length]!;
      g.fill();
      g.strokeStyle = '#a97f4a99';
      g.lineWidth = 1.2;
      g.stroke();
    }
  }
  g.beginPath();
  g.arc(cx, cy, 11.5, 0, Math.PI * 2);
  g.fillStyle = '#7fb3a6';
  g.fill();
  g.strokeStyle = '#4f7f78';
  g.lineWidth = 2;
  g.stroke();
}
