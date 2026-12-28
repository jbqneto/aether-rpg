import { it, expect } from 'vitest';
import { newGame, credit, deliver, drink, earn, valid } from '../../src/game/domain/progress';
import { Combat } from '../../src/game/domain/combat';
import { envelope, restore } from '../../src/game/application/save';
import { costs, free, maps, spawns, species, type Area, type Species } from '../../src/game/content/world';
import { Session } from '../../src/game/application/session';
import { InputBuffer } from '../../src/game/application/input';

it('maps have usable spawns and reciprocal exits', () => {
  for (const [area, map] of Object.entries(maps)) {
    for (const o of map.objects.filter((o) => o.type === 'portal')) {
      const dest = o.name as keyof typeof maps;
      const back = maps[dest].objects.find((a) => a.name === area)!;
      expect(free(dest, back.x, back.y + (dest === 'town' ? 72 : -72))).toBe(true);
    }
  }
  for (const s of spawns) expect(free('forest', s.x, s.y)).toBe(true);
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
  const xpPerCircuit = spawns.reduce((total, s) => total + species[s.type as Species].xp, 0);
  const circuits = Math.ceil((costs.reduce((a, b) => a + b) - 125) / xpPerCircuit);
  expect(circuits).toBe(204);
  const hours = [105, 72, 55].map((seconds) => (600 + seconds * circuits) / 3600);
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

it('switches maps only after walking toward a portal for half a second', () => {
  const walk = (area: Area, x: number, y: number, move: { x: number; y: number }, seconds: number) => {
    const s = new Session({ ...newGame(), area, x, y });
    const input = { ...new InputBuffer().read(), move };
    for (let i = 0; i < Math.round(seconds * 50); i++) s.tick(0.02, input);
    return s.p.area;
  };
  const up = { x: 0, y: -1 },
    down = { x: 0, y: 1 };
  expect(walk('town', 740, 350, { x: 1, y: 0 }, 0.7)).toBe('town');
  expect(walk('town', 800, 350, { x: 0, y: 0 }, 2)).toBe('town');
  expect(walk('town', 800, 380, up, 0.4)).toBe('town');
  expect(walk('town', 800, 380, up, 0.6)).toBe('inn');
  expect(walk('inn', 224, 250, down, 0.6)).toBe('town');
  expect(walk('town', 512, 135, up, 0.6)).toBe('forest');
  expect(walk('forest', 576, 700, down, 0.4)).toBe('forest');
  expect(walk('forest', 576, 700, down, 0.6)).toBe('town');
});
