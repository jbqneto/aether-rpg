import { expect, it } from 'vitest';
import data from '../../src/game/content/quests.json';
import { isFoe, isPerson, parseQuests, quests, repeatables } from '../../src/game/content/quests';
import { actors, costs, maps, sites, type Area } from '../../src/game/content/world';
import { accept, credit, deliver, newGame, offeredQuest, valid, type Progress } from '../../src/game/domain/progress';
import { envelope, restore } from '../../src/game/application/save';
import { Session } from '../../src/game/application/session';
import { InputBuffer } from '../../src/game/application/input';

const idle = new InputBuffer().read();
const reload = (p: Progress) => restore(JSON.parse(JSON.stringify(envelope(p))))!;
function meet(p: Progress, id: string) {
  const [area, map] = Object.entries(maps).find(([, m]) => m.objects.some((o) => o.name === id))!;
  const npc = map.objects.find((o) => o.name === id)!;
  Object.assign(p, { area: area as Area, x: npc.x, y: npc.y + 40 });
  const s = new Session(p);
  s.tick(0.02, { ...idle, action: true });
  return s;
}
/** Cumpre a missão em curso ou só os `until` primeiros objetivos. */
function fulfil(p: Progress, until?: number) {
  for (const goal of [...quests, ...repeatables].find((q) => q.id === p.quest.id)!.goals.slice(0, until))
    for (const id of goal.sites) {
      p.area = sites.find((s) => s.name === id)!.area;
      credit(p, id);
    }
}
/** Estado com as `n` primeiras missões entregues. */
function after(n: number) {
  const p: Progress = newGame();
  for (const q of quests.slice(0, n)) {
    accept(p);
    fulfil(p);
    meet(p, q.giver);
    deliver(p);
  }
  return p;
}

it('rejects malformed mission data', () => {
  const broken = (change: (q: any) => void, index = 0) => {
    const copy = structuredClone(data) as any[];
    change(copy[index]);
    return () => parseQuests(copy);
  };
  expect(parseQuests(structuredClone(data))).toEqual(data);
  expect(() => parseQuests([])).toThrow();
  expect(() => parseQuests({})).toThrow();
  for (const change of [
    (q: any) => (q.id = 'empty-pantry'),
    (q: any) => (q.giver = 'constructor'),
    (q: any) => (q.offer = ' '),
    (q: any) => (q.goals = []),
    (q: any) => (q.goals[0].sites[0] = 'nowhere'),
    (q: any) => (q.goals[0].sites[0] = 'north'),
    (q: any) => (q.goals[0].sites[0] = 'root-0'),
    (q: any) => (q.goals[0].count = 4),
    (q: any) => (q.goals[0].count = 0),
    (q: any) => delete q.goals[0].prompt,
    (q: any) => (q.goals[0].then = true),
    (q: any) => (q.goals[1].then = 'sim'),
    (q: any) => (q.goals[0] = { ...q.goals[0], sites: ['maela'], count: 1 }),
    (q: any) => (q.reward.xp = -1),
    (q: any) => delete q.reward
  ])
    expect(broken(change)).toThrow('Missões inválidas');
});
it('unlocks each mission only after the previous one is delivered', () => {
  const p = newGame();
  expect(offeredQuest(p)?.id).toBe('first-dew');
  accept(p);
  expect(offeredQuest(p)).toBeUndefined();
  expect(accept(p)).toBe(false);
  fulfil(p);
  expect(p.quest.status).toBe('ready_to_turn_in');
  expect(offeredQuest(p)).toBeUndefined();
  p.area = 'inn';
  expect(deliver(p)).toBe(false);
  p.area = 'herbalist-house';
  expect(deliver(p)).toBe(true);
  expect(offeredQuest(p)?.id).toBe('empty-pantry');
});
it('counts a target only in its own mission and area', () => {
  const p = after(1);
  accept(p);
  p.area = 'forest';
  for (const id of ['root-0', 'east', 'fang-a', 'fang-a']) credit(p, id);
  expect(p.quest).toMatchObject({ status: 'accepted', kills: ['fang-a'], picked: [] });
  p.area = 'town';
  credit(p, 'fang-b');
  expect(p.quest.kills).toEqual(['fang-a']);
});
it('plays every mission through its giver, saving at each step and paying once', () => {
  let p = newGame();
  let coins = 0;
  for (const q of quests) {
    let s = meet(p, q.giver);
    expect(s.project('').hud!.dialogue).toMatchObject({ speaker: actors[q.giver], text: q.offer });
    s.tick(0.02, { ...idle, answer: 'no' });
    expect(p.quest.id === q.id && p.quest.status === 'accepted').toBe(false);
    s = meet(p, q.giver);
    s.tick(0.02, { ...idle, answer: 'yes' });
    expect(p.quest).toMatchObject({ id: q.id, status: 'accepted' });
    p = reload(p);
    expect(meet(p, q.giver).dialogue?.text).toBe(q.active);
    fulfil(p);
    Object.assign(p, { area: 'town', x: 512, y: 402 });
    p = reload(p);
    s = meet(p, q.giver);
    expect(s.dialogue?.confirm).toBe(q.handIn);
    s.tick(0.02, { ...idle, answer: 'yes' });
    expect(s.dialogue?.text).toBe(q.thanks);
    coins += q.reward.coins;
    p = reload(p);
    expect(p.coins).toBe(coins);
    expect(deliver(p)).toBe(false);
  }
  expect(new Session(p).project('').hud!.objective).toBe('Procure Tomas ou Iren');
});
it('still offers rest after a mission talk with Tomas', () => {
  const p = after(1);
  p.hp = 40;
  const s = meet(p, 'tomas');
  s.tick(0.02, { ...idle, answer: 'no' });
  expect(s.dialogue?.confirm).toBe('Descansar');
  s.tick(0.02, { ...idle, answer: 'yes' });
  expect([p.hp, s.dialogue, p.quest.id]).toEqual([100, null, 'first-dew']);
});
it('loads saves made before the new missions and rejects impossible ones', () => {
  const old = after(1);
  expect(old.quest).toEqual({
    id: 'first-dew',
    status: 'completed',
    picked: ['west', 'north', 'east'],
    kills: ['root-0', 'root-1', 'root-2']
  });
  expect(valid(old)).toBe(true);
  const quest = { id: 'empty-pantry', status: 'accepted', picked: [], kills: ['fang-a'] };
  const p = { ...old, quest };
  expect(valid(p)).toBe(true);
  for (const patch of [
    { coins: 0 },
    { coins: 55 },
    { item: { ...old.item, count: 5 } },
    { quest: { ...quest, id: 'unknown' } },
    { quest: { ...quest, status: 'not_started', kills: [] } },
    { quest: { ...quest, status: 'completed' } },
    { quest: { ...quest, kills: ['fang-a', 'fang-b'] } },
    { quest: { ...quest, kills: ['root-0'] } },
    { quest: { ...quest, kills: [], picked: ['fang-a'] } }
  ])
    expect(valid({ ...p, ...patch })).toBe(false);
  expect(isFoe('fang-a') && !isFoe('west')).toBe(true);
});
it('lets the player reach at least five missions and touch every marker and root', () => {
  expect(quests.length).toBeGreaterThanOrEqual(5);
  for (const [n, q] of quests.entries())
    for (const [k, goal] of q.goals.entries())
      for (const id of goal.sites.filter((site) => !isFoe(site) && !isPerson(site))) {
        const p = after(n);
        accept(p);
        fulfil(p, k);
        const before = [...p.quest.picked];
        const site = sites.find((s) => s.name === id)!;
        Object.assign(p, { area: site.area, x: site.x, y: site.y + 20 });
        const s = new Session(p);
        // Alguns locais são guardados: a mão só aparece depois de vencer quem está perto.
        for (const f of s.fight.foes) f.hp = 0;
        expect(s.project('').hud).toMatchObject({ action: 'interact', prompt: goal.prompt, quest: q.title });
        s.tick(0.02, { ...idle, action: true });
        expect([p.quest.picked, s.notice]).toEqual([[...before, id], goal.found]);
      }
});
it('stops counting extra roots and brings back the level ten talk after missions', () => {
  const p = after(3);
  accept(p);
  p.area = 'deep-forest';
  for (const id of ['salt-0', 'salt-1', 'salt-2', 'salt-3']) credit(p, id);
  expect(p.quest.picked).toHaveLength(3);
  const done = after(quests.length);
  done.level = 10;
  done.xp = 0;
  const talk = meet(done, 'iren');
  expect(talk.dialogue?.text).toContain('profissão');
  talk.tick(0.02, { ...idle, answer: 'yes' });
  expect(talk.dialogue?.confirm).toBe('Aceitar missão');
  const busy = after(2);
  busy.level = 10;
  busy.xp = 0;
  const s = meet(busy, 'iren');
  expect(s.dialogue?.confirm).toBe('Aceitar missão');
  s.tick(0.02, { ...idle, answer: 'no' });
  expect(s.dialogue?.text).toContain('profissão');
});

const chain = quests.length;
const last = quests[chain - 1]!.id;
const giverOf = (id: string) => repeatables.find((q) => q.giver === id)!;
/** Aceita, cumpre e entrega uma tarefa repetível. */
function round(p: Progress, giver: 'tomas' | 'iren') {
  expect(accept(p, giver)).toBe(true);
  fulfil(p);
  meet(p, giver);
  expect(deliver(p)).toBe(true);
}
it('accepts only repeatable tasks placed after the chain and paid without coins', () => {
  expect(repeatables.map((q) => q.giver)).toEqual(['tomas', 'iren']);
  for (const q of repeatables) expect(q.reward).toMatchObject({ coins: 0, potions: 1 });
  const edit = (change: (list: any[]) => void) => {
    const list = structuredClone(data) as any[];
    change(list);
    return () => parseQuests(list);
  };
  expect(edit((l) => (l[chain].reward.coins = 5))).toThrow('Missões inválidas');
  expect(edit((l) => (l[chain].repeat = 'sim'))).toThrow('Missões inválidas');
  expect(edit((l) => l.unshift(l.pop()))).toThrow('Missões inválidas');
  expect(edit((l) => l.splice(0, chain))).toThrow('Missões inválidas');
  expect(edit((l) => delete l[0].after)).toThrow('Missões inválidas');
});
it('offers repeatable tasks only after the whole chain, one at a time', () => {
  for (let n = 0; n < chain; n++) expect(offeredQuest(after(n))).toBe(quests[n]);
  const early = after(chain - 1);
  expect(accept(early, 'tomas')).toBe(false);
  const p = after(chain);
  expect([offeredQuest(p, 'tomas'), offeredQuest(p, 'iren'), offeredQuest(p, 'maela')]).toEqual([
    giverOf('tomas'),
    giverOf('iren'),
    undefined
  ]);
  expect(accept(p, 'iren')).toBe(true);
  expect(accept(p, 'tomas')).toBe(false);
  expect(offeredQuest(p)).toBeUndefined();
});
it('pays XP and a tonic once per round and starts each round from zero', () => {
  let p = after(chain);
  const { coins } = p;
  for (const giver of ['tomas', 'tomas', 'iren'] as const) {
    const count = p.item.count;
    const total = (q: Progress) => costs.slice(0, q.level - 1).reduce((a, b) => a + b, 0) + q.xp;
    const xp = total(p);
    round(p, giver);
    expect([p.item.count - count, total(p) - xp, p.coins]).toEqual([1, giverOf(giver).reward.xp, coins]);
    expect(deliver(p)).toBe(false);
    p = reload(p);
  }
  expect(p.rounds).toEqual({ after: last, done: 3 });
  accept(p, 'tomas');
  expect(p.quest).toMatchObject({ status: 'accepted', picked: [], kills: [] });
  expect(valid(reload(p))).toBe(true);
});
it('plays a repeatable task through the dialogues and lets the other neighbour talk', () => {
  const p = after(chain);
  for (const giver of ['tomas', 'iren'] as const) {
    const q = giverOf(giver);
    let s = meet(p, giver);
    expect(s.dialogue?.text).toBe(q.offer);
    s.tick(0.02, { ...idle, answer: 'yes' });
    expect(s.project('').hud!.quest).toBe(q.title);
    expect(meet(p, 'maela').dialogue?.text).toBe(quests.filter((c) => c.giver === 'maela').pop()!.after);
    fulfil(p);
    s = meet(p, giver);
    s.tick(0.02, { ...idle, answer: 'yes' });
    expect(s.dialogue).toMatchObject({ text: q.thanks, confirm: 'Recebido · ' + q.reward.xp + ' XP · 1 tônico' });
  }
  expect(new Session(p).project('').hud!.objective).toBe('Procure Tomas ou Iren');
  Object.assign(p, { level: 10, xp: 0 });
  expect(new Session(p).project('').hud!.objective).toBe('Fale com Iren na praça');
});
it('keeps old saves valid and rejects forged rounds', () => {
  const old = after(chain);
  expect('rounds' in old).toBe(false);
  expect(valid(old)).toBe(true);
  const p = after(chain);
  round(p, 'tomas');
  expect(valid(p)).toBe(true);
  for (const patch of [
    { rounds: undefined },
    { rounds: { after: last, done: 0 } },
    { rounds: { after: last, done: -1 } },
    { rounds: { after: last, done: 1.5 } },
    { rounds: { after: 'unknown', done: 1 } },
    { rounds: null },
    { coins: p.coins + 1 },
    { item: { ...p.item, count: p.item.count + 1 } },
    { quest: { ...p.quest, status: 'not_started', kills: [], picked: [] } }
  ])
    expect(valid({ ...p, ...patch })).toBe(false);
});
it('carries an item to each neighbour in order, by talking to them', () => {
  let p = after(quests.findIndex((q) => q.id === 'drawer-thread'));
  accept(p);
  const objective = () => new Session(p).project('').hud!.objective;
  const goals = quests.find((q) => q.id === 'drawer-thread')!.goals;
  expect(objective()).toBe('Mostrar o fio a Tomas 0/1');
  // Iren ainda não faz parte da etapa: só conversa, e nada conta.
  let s = meet(p, 'iren');
  expect(s.dialogue?.text).not.toBe(goals[1]!.found);
  s.tick(0.02, { ...idle, answer: 'yes' });
  expect(p.quest.picked).toEqual([]);
  for (const [n, id] of ['tomas', 'iren'].entries()) {
    s = meet(p, id);
    expect(s.dialogue).toEqual({ speaker: actors[id as 'tomas'], text: goals[n]!.found, confirm: goals[n]!.prompt });
    expect(p.quest.picked).toHaveLength(n);
    s.tick(0.02, { ...idle, answer: 'yes' });
    expect(p.quest.picked).toHaveLength(n + 1);
    p = reload(p);
  }
  expect(p.quest.status).toBe('ready_to_turn_in');
});
it('follows clues one place at a time and rejects saves that skip a step', () => {
  const p = after(quests.findIndex((q) => q.id === 'wandering-song'));
  accept(p);
  p.area = 'deep-forest';
  const steps = ['old-well', 'stone-north', 'stone-east', 'salt-1'];
  for (const [n, id] of steps.entries()) {
    for (const later of steps.slice(n + 1)) credit(p, later);
    expect(p.quest.picked).toEqual(steps.slice(0, n));
    credit(p, id);
  }
  expect(p.quest.status).toBe('ready_to_turn_in');
  const quest = { ...p.quest, status: 'accepted' };
  expect(valid({ ...p, quest: { ...quest, picked: ['old-well', 'stone-north'] } })).toBe(true);
  expect(valid({ ...p, quest: { ...quest, picked: ['stone-north'] } })).toBe(false);
  expect(valid({ ...p, quest: { ...quest, picked: ['old-well', 'salt-1'] } })).toBe(false);
});
it('opens the new missions to saves that ended the chain at the well', () => {
  const p = after(5);
  expect(p.quest.id).toBe('old-well');
  const next = quests[5]!;
  expect(offeredQuest(reload(p))).toBe(next);
  p.rounds = { after: 'old-well', done: 2 };
  p.item.count += 2;
  p.quest = { id: giverOf('tomas').id, status: 'accepted', picked: [], kills: [] };
  const old = reload(p);
  fulfil(old);
  meet(old, 'tomas');
  expect(deliver(old)).toBe(true);
  expect(offeredQuest(reload(old))).toBe(next);
});
it('keeps the chain first when a mission is added after the player started rounds', () => {
  const p = after(chain - 1);
  // Como um save feito quando a cadeia ainda terminava uma missão antes.
  p.rounds = { after: quests[chain - 2]!.id, done: 1 };
  p.quest = { id: giverOf('tomas').id, status: 'accepted', picked: [], kills: [] };
  fulfil(p);
  p.quest.status = 'completed';
  expect(valid(p)).toBe(true);
  expect(offeredQuest(p)).toBe(quests[chain - 1]);
  expect(accept(p, 'iren')).toBe(true);
  expect(valid(p)).toBe(true);
});
