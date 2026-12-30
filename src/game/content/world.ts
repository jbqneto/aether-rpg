import town from '../../../public/assets/maps/town.json';
import forest from '../../../public/assets/maps/forest.json';
import deep from '../../../public/assets/maps/deep-forest.json';
import inn from '../../../public/assets/maps/inn.json';
import house from '../../../public/assets/maps/herbalist-house.json';
import type { Vector2 } from '../domain/vector';

export const names = {
  town: 'Vila do Cobre',
  forest: 'Bosque do Orvalho',
  'deep-forest': 'Mata Funda',
  inn: 'Pousada',
  'herbalist-house': 'Casa de Maela'
};
export type Area = keyof typeof names;
export const actors = { maela: 'Maela', iren: 'Iren', tomas: 'Tomas' };
export type NPC = keyof typeof actors;
export const species = {
  'sprout-sentinel': { hp: 36, speed: 52, damage: 10, xp: 5, reach: 43, windup: 0.65, recovery: 1.15 },
  'moss-hound': { hp: 58, speed: 86, damage: 17, xp: 9, reach: 74, windup: 0.48, recovery: 1.65 }
};
export type Species = keyof typeof species;
export const costs = [120, 220, 350, 500, 700, 950, 1250, 1650, 2100];
export const potion = { id: 'dew', name: 'Tônico', heal: 45 } as const;
export const origin = { area: 'town' as Area, x: 512, y: 402 };
export function distance(a: Vector2, b: Vector2) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

/** Objetos de missão: ervas visíveis ou pontos junto a algo já desenhado no mapa. */
export const isFind = (type: string) => type === 'herb' || type === 'clue';
function map(data: typeof town) {
  const layer = (key: string) => data.layers.find((l) => l.name === key)?.objects ?? [];
  const objects = layer('objects');
  const tiles = data.layers[0]?.data;
  if (
    !tiles ||
    tiles.length !== data.width * data.height ||
    tiles.some((id) => !data.tilesets[id - 1]) ||
    objects.some(
      (o) =>
        !Number.isFinite(o.x + o.y) ||
        !(
          isFind(o.type) ||
          ((o.type === 'portal' || o.type === 'arrival') && Object.hasOwn(names, o.name)) ||
          (o.type === 'npc' && Object.hasOwn(actors, o.name)) ||
          Object.hasOwn(species, o.type)
        )
    )
  )
    throw Error('Mapa inválido');
  return {
    width: data.width * 32,
    height: data.height * 32,
    tiles,
    tilesets: data.tilesets,
    props: layer('props'),
    walls: layer('collision'),
    objects
  };
}
export const maps = {
  town: map(town),
  forest: map(forest),
  'deep-forest': map(deep),
  inn: map(inn),
  'herbalist-house': map(house)
};
/** Inimigos, personagens e objetos de missão de todos os mapas; o nome é o ID usado em missões e saves. */
export const sites = Object.entries(maps).flatMap(([area, m]) =>
  m.objects
    .filter((o) => isFind(o.type) || o.type === 'npc' || Object.hasOwn(species, o.type))
    .map((o) => ({ ...o, area: area as Area }))
);
if (new Set(sites.map((s) => s.name)).size !== sites.length) throw Error('Locais repetidos');
export const spawns = sites.filter((s) => Object.hasOwn(species, s.type));
/** Onde o herói aparece ao vir de `from`. Sem ponto próprio, a chegada é na vertical do portal. */
export function arrival(area: Area, from: Area) {
  const { objects } = maps[area];
  const portal = objects.find((o) => o.type === 'portal' && o.name === from)!;
  const { x, y } = objects.find((o) => o.type === 'arrival' && o.name === from) ?? {
    x: portal.x,
    y: portal.y + (area === 'town' ? 72 : -72)
  };
  return { x, y, dir: { x: x - portal.x, y: y - portal.y } };
}
export function free(area: Area, x: number, y: number) {
  const m = maps[area];
  const inset = area === 'inn' || area === 'herbalist-house' ? 25 : 42;
  return (
    x >= inset &&
    x <= m.width - inset &&
    y >= inset &&
    y <= m.height - inset &&
    !m.walls.some(
      (w) => x > w.x - 11 && x < w.x + w.width + 11 && y > w.y - 6 && y < w.y + w.height + 6
    ) &&
    !m.objects.some((o) => o.type === 'npc' && distance(o, { x, y }) < 24)
  );
}
