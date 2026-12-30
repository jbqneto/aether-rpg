import { it, expect } from 'vitest';
import { newGame, credit, deliver, drink, earn, valid } from '../../src/game/domain/progress';
import { Combat } from '../../src/game/domain/combat';
import { envelope, restore } from '../../src/game/application/save';
import { arrival, costs, distance, free, maps, spawns, species, type Area, type Species } from '../../src/game/content/world';
import { quests } from '../../src/game/content/quests';
import { Session } from '../../src/game/application/session';
import { InputBuffer } from '../../src/game/application/input';

it('maps have usable spawns and reciprocal exits', () => {
  for (const [area, map] of Object.entries(maps)) {
    for (const o of map.objects.filter((o) => o.type === 'portal')) {
      const dest = o.name as keyof typeof maps;
      const { x, y } = arrival(dest, area as Area);
      expect(free(dest, x, y)).toBe(true);
      expect(maps[dest].objects.some((a) => a.type === 'portal' && distance(a, { x, y }) <= 58)).toBe(false);
    }
  }
  for (const s of spawns) expect(free(s.area, s.x, s.y)).toBe(true);
});
it('counts only distinct accepted objectives and delivers once after reload', () => {
  const p = newGame();
  p.area = 'forest';
  credit(p, 'east');
  expect(p.quest.picked).toEqual([]);
  p.quest.status = 'accepted';
  for (const id of ['root-0', 'root-0', 'fang-a', 'root-1', 'east', 'east', 'north', 'west', 'fake'])
    credit(p, id);
  expect(p.quest.kills).toHaveLength(2);
  expect(deliver(p)).toBe(false);
  credit(p, 'root-2');
  expect(deliver(p)).toBe(false);
  p.area = 'herbalist-house';
  p.x = 224;
  p.y = 210;
  expect(deliver(p)).toBe(true);
  const saved = restore(JSON.parse(JSON.stringify(envelope(p))))!;
  expect(deliver(saved)).toBe(false);
  expect([saved.coins, saved.item.count, saved.xp]).toEqual([25, 4, 110]);
});
it('rejects unknown versions and inconsistent data', () => {
  const s = envelope(newGame());
  expect(() => restore({ ...s, schemaVersion: 9 })).toThrow();
  for (const patch of [
    { hp: 101 },
    { x: NaN },
    { level: 11 },
    { area: 'constructor' },
    { quest: null },
    { coins: 25 },
    { item: {} },
    { respawn: { bad: 1 } }
  ])
    expect(valid({ ...s.data, ...patch })).toBe(false);
});
it('caps level, applies multiple levels and limits healing', () => {
  const p = newGame();
  expect(drink(p)).toBe(false);
  p.hp = 80;
  expect(drink(p)).toBe(true);
  expect(p.hp).toBe(100);
  expect(p.item.count).toBe(1);
  expect(costs.reduce((a, b) => a + b)).toBe(7840);
  earn(p, 7839);
  expect(p.level).toBe(9);
  earn(p, 500);
  expect([p.level, p.xp]).toEqual([10, 0]);
  const s = new Session({ ...p, x: 540, y: 405 });
  const input = new InputBuffer();
  input.triggerAction();
  s.tick(0.01, input.read());
  expect(s.dialogue?.text).toContain('profissão');
});
const stop = { x: 0, y: 0 };
function encounter() {
  const p = { ...newGame(), area: 'forest' as const, x: 576, y: 550 };
  const c = new Combat(p);
  const f = c.foes[0]!;
  f.wind = 0.02;
  return { p, c, f };
}
it('guards only the front and runs out of stamina', () => {
  for (const dir of [0, 4]) {
    const { p, c } = encounter();
    c.dir = dir;
    c.tick(0.05, stop, true, true);
    expect(c.swing).toBe(0);
    expect(p.hp).toBe(dir === 0 ? 90 : 98);
    for (let i = 0; i < 70; i++) c.tick(0.05, stop, false, true);
    expect(c.guard).toBe(false);
  }
});
it('hits once per swing, dies and returns safely', () => {
  const { p, c, f } = encounter();
  c.dir = 4;
  for (let i = 0; i < 11; i++) c.tick(0.05, stop, true, false);
  expect(f.hp).toBe(24);
  p.hp = 1;
  f.wind = 0.01;
  c.tick(0.05, stop, false, false);
  expect(p.hp).toBe(0);
  for (let i = 0; i < 16; i++) c.tick(0.05, stop, false, false);
  expect([p.area, p.hp]).toEqual(['town', 100]);
});

it('resolves a hound lunge once and waits through recovery', () => {
  const p = { ...newGame(), area: 'forest' as const, x: 190, y: 557 };
  const c = new Combat(p);
  const hound = c.foes.find((f) => f.site.name === 'fang-a')!;
  c.tick(0.05, stop, false, false);
  expect(hound.wind).toBeGreaterThan(0);
  for (let i = 0; i < 20; i++) c.tick(0.05, stop, false, false);
  expect(p.hp).toBe(83);
  expect(hound.recover).toBeGreaterThan(0);
});

it('does not respawn a defeated enemy on reload or advance during a pause', () => {
  const p = newGame();
  p.respawn['root-0'] = 12;
  const session = new Session(restore(envelope(p))!);
  const input = new InputBuffer();
  input.setEnabled(false);
  session.tick(0.05, input.read());
  expect(session.fight.foes[0]?.hp).toBe(0);
  expect(p.respawn['root-0']).toBe(12);
  input.setEnabled(true);
  for (let i = 0; i < 241; i++) session.tick(0.05, input.read());
  expect(session.fight.foes[0]?.hp).toBe(36);
});

it('models the progression range without a time gate', () => {
  // Hipóteses de docs/PACING.md: 10 min por missão e uma volta por mata, no tempo de cada perfil.
  const missions = quests.reduce((total, q) => total + q.reward.xp, 0);
  const perLap = spawns.reduce((total, s) => total + species[s.type as Species].xp, 0) / 2;
  // Só os combates que os objetivos exigem.
  const fights = quests
    .flatMap((q) => q.goals)
    .reduce((total, g) => total + g.count * (species[spawns.find((s) => s.name === g.sites[0])?.type as Species]?.xp ?? 0), 0);
  const laps = Math.ceil((costs.reduce((a, b) => a + b) - missions - fights) / perLap);
  const hours = [105, 72, 55].map((seconds) => (600 * quests.length + seconds * laps) / 3600);
  expect([missions, fights, perLap, laps]).toEqual([2570, 102, 42.5, 122]);
  expect(hours[1]).toBeGreaterThanOrEqual(4);
  expect(hours[2]).toBeLessThan(4);
});

it('stops at a live enemy and can strike immediately after releasing guard', () => {
  const { p, c, f } = encounter();
  for (let i = 0; i < 5; i++) c.tick(0.05, { x: 0, y: -1 }, false, true);
  expect(p.y - f.y).toBeGreaterThanOrEqual(28);
  c.tick(0.05, stop, true, false);
  expect(c.swing).toBeGreaterThan(0);
  expect(c.guard).toBe(false);
});

const at = (area: Area, x: number, y: number) => new Session({ ...newGame(), area, x, y });
const idle = new InputBuffer().read();
const run = (s: Session, seconds: number, input = {}) => {
  for (let i = 0; i < Math.round(seconds * 50); i++) s.tick(0.02, { ...idle, ...input });
  return s.p.area;
};
it('fills the portal progress while standing still and switches after 1.2 seconds', () => {
  for (const [area, x, y, dest] of [
    ['town', 800, 380, 'inn'],
    ['town', 512, 135, 'forest'],
    ['inn', 224, 250, 'town'],
    ['forest', 576, 700, 'town'],
    ['forest', 1070, 384, 'deep-forest'],
    ['deep-forest', 80, 384, 'forest']
  ] as const) {
    const s = at(area, x, y);
    expect(s.portalProgress).toBe(0);
    expect(run(s, 0.6)).toBe(area);
    expect(s.portalProgress).toBeCloseTo(0.5);
    expect(run(s, 0.5)).toBe(area);
    expect(run(s, 0.2)).toBe(dest);
    expect(s.portalProgress).toBe(0);
    expect(run(s, 3)).toBe(dest);
  }
});
it('resets the portal progress on movement, attack or leaving', () => {
  const s = at('town', 800, 380);
  run(s, 1);
  run(s, 0.02, { move: { x: 0, y: -1 } });
  expect(s.portalProgress).toBe(0);
  expect(run(s, 0.6, { move: { x: 0, y: -1 } })).toBe('town');
  expect(run(s, 1)).toBe('town');
  s.p.x = 700;
  run(s, 0.02);
  expect(s.portalProgress).toBe(0);
  const f = at('forest', 576, 700);
  run(f, 1);
  run(f, 0.02, { attack: true });
  expect(f.portalProgress).toBe(0);
});
it('offers interaction near objects, attack in the forest and nothing elsewhere in town', () => {
  const action = (...place: Parameters<typeof at>) => at(...place).project('').hud!.action;
  expect(action('town', 512, 402)).toBe('none');
  expect(action('town', 541, 402)).toBe('interact');
  expect(action('inn', 330, 230)).toBe('none');
  expect(action('forest', 576, 600)).toBe('attack');
  const s = at('forest', 576, 160);
  expect(s.project('').hud!.action).toBe('attack');
  s.p.quest.status = 'accepted';
  expect(s.project('').hud!.action).toBe('interact');
});
it('keeps the sword at hand while a foe is close to a mission object', () => {
  const s = at('forest', 576, 160);
  s.p.quest.status = 'accepted';
  const foe = s.fight.foes.find((f) => f.site.area === 'forest')!;
  Object.assign(foe, { x: 576, y: 200 });
  expect(s.project('').hud).toMatchObject({ action: 'attack', prompt: '' });
  run(s, 0.02, { action: true });
  expect(s.p.quest.picked).toEqual([]);
  foe.hp = 0;
  expect(s.project('').hud!.action).toBe('interact');
});
it('ignores the interact command on portals and offers no hand there', () => {
  const town = at('town', 800, 380);
  expect(town.project('').hud).toMatchObject({ action: 'none', prompt: 'Pousada' });
  expect(at('forest', 576, 700).project('').hud!.action).toBe('attack');
  expect(run(town, 1, { action: true })).toBe('town');
  expect(town.portalProgress).toBeGreaterThan(0.8);
  expect(run(town, 0.3)).toBe('inn');
});
it('swings the sword only outside town', () => {
  for (const [area, x, y, swings] of [
    ['town', 512, 402, false],
    ['inn', 330, 230, false],
    ['forest', 576, 600, true]
  ] as const) {
    const s = at(area, x, y);
    run(s, 0.02, { attack: true });
    expect(s.fight.swing > 0).toBe(swings);
  }
});

it('keeps every exit, foe and mission object reachable on foot', () => {
  for (const [name, map] of Object.entries(maps)) {
    const area = name as Area;
    const first = map.objects.find((o) => o.type === 'portal')!;
    const start = arrival(area, first.name as Area);
    const seen = new Set<string>();
    const queue = [[start.x, start.y] as const];
    for (const [x, y] of queue)
      for (const [dx, dy] of [[8, 0], [-8, 0], [0, 8], [0, -8]] as const) {
        const key = x + dx + ',' + (y + dy);
        if (seen.has(key) || !free(area, x + dx, y + dy)) continue;
        seen.add(key);
        queue.push([x + dx, y + dy]);
      }
    for (const o of map.objects)
      expect([o.name, queue.some(([x, y]) => distance(o, { x, y }) <= 40)]).toEqual([o.name, true]);
  }
});
it('fights only the foes of the current forest and arrives there in safety', () => {
  const { x, y } = arrival('deep-forest', 'forest');
  const s = at('deep-forest', x, y);
  run(s, 8);
  expect(s.p.hp).toBe(100);
  expect(s.fight.foes.some((f) => f.wind || f.recover)).toBe(false);
  // Mesmas coordenadas de um inimigo do bosque: aqui ele não existe.
  const ghost = spawns.find((f) => f.name === 'fang-a')!;
  s.p.x = ghost.x;
  s.p.y = ghost.y + 30;
  run(s, 2);
  expect(s.p.hp).toBe(100);
  const p = at('deep-forest', 616, 395);
  p.fight.dir = 4;
  for (let i = 0; i < 6; i++) run(p, 0.7, { attack: true, defend: false });
  expect(p.p.respawn).toHaveProperty('moss-0');
  expect(p.p.xp).toBe(5);
});
it('walks foes around an obstacle instead of leaving them stuck behind it', () => {
  for (const [area, name, hero, foe] of [
    ['forest', 'root-2', [833.4, 334.3], [833.4, 290.5]],
    ['deep-forest', 'moss-1', [465.7, 192.8], [533.7, 192.8]]
  ] as const) {
    const p = newGame();
    Object.assign(p, { area, x: hero[0], y: hero[1] });
    const c = new Combat(p);
    const f = c.foes.find((f) => f.site.name === name)!;
    Object.assign(f, { x: foe[0], y: foe[1] });
    let attacked = false;
    for (let i = 0; i < 200; i++) {
      c.tick(0.02, { x: 0, y: 0 }, false, false);
      attacked ||= f.wind > 0;
      expect(free(area, f.x, f.y)).toBe(true);
    }
    expect([name, attacked]).toEqual([name, true]);
  }
});

it('keeps sentinels pacing without stutter and hounds lying still until the hero is near', () => {
  const p = newGame();
  Object.assign(p, { area: 'forest', x: 576, y: 700 });
  const c = new Combat(p);
  const pick = (name: string) => c.foes.find((f) => f.site.name === name)!;
  const sprout = pick('root-1'),
    hound = pick('fang-a');
  c.tick(1 / 60, stop, false, false);
  let switches = 0;
  for (let i = 0; i < 300; i++) {
    const before = sprout.moving;
    c.tick(1 / 60, stop, false, false);
    if (sprout.moving !== before) switches++;
    expect([hound.moving, hound.x, hound.y]).toEqual([false, hound.site.x, hound.site.y]);
  }
  // Só para um instante em cada ponta da ronda, no máximo duas em cinco segundos.
  expect(switches).toBeLessThanOrEqual(4);
  Object.assign(p, { x: hound.x + 120, y: hound.y });
  c.tick(1 / 60, stop, false, false);
  expect(hound.moving).toBe(true);
});
