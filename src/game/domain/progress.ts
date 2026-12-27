import { costs, herbs, origin, potion, spawns, free } from '../content/world';

export function newGame() {
  return {
    ...origin,
    hp: 100,
    level: 1,
    xp: 0,
    coins: 0,
    item: { id: 'bag-1', templateId: potion.id, count: 2 },
    quest: {
      id: 'first-dew',
      status: 'not_started' as 'not_started' | 'accepted' | 'ready_to_turn_in' | 'completed',
      picked: [] as string[],
      kills: [] as string[]
    },
    respawn: {} as Record<string, number>
  };
}
export type Progress = ReturnType<typeof newGame>;
export function earn(p: Progress, xp: number) {
  if (!Number.isSafeInteger(xp) || xp <= 0) return;
  p.xp += xp;
  while (p.level < 10 && p.xp >= costs[p.level - 1]!) {
    p.xp -= costs[p.level - 1]!;
    p.level++;
    p.hp = 100;
  }
  if (p.level === 10) p.xp = 0;
}
export function drink(p: Progress) {
  if (p.hp <= 0 || p.hp >= 100 || !p.item.count) return false;
  p.item.count--;
  p.hp = Math.min(100, p.hp + potion.heal);
  return true;
}
export function credit(p: Progress, id: string) {
  const q = p.quest;
  if (q.status !== 'accepted' || p.area !== 'forest') return;
  const list = herbs.some((h) => h.name === id)
    ? q.picked
    : spawns.some((s) => s.name === id && s.type === 'sprout-sentinel')
      ? q.kills
      : null;
  if (!list || list.includes(id) || list.length >= 3) return;
  list.push(id);
  if (q.picked.length === 3 && q.kills.length === 3) q.status = 'ready_to_turn_in';
}
export function deliver(p: Progress) {
  if (p.area !== 'herbalist-house' || p.quest.status !== 'ready_to_turn_in') return false;
  p.quest.status = 'completed';
  p.coins += 25;
  p.item.count += 2;
  earn(p, 110);
  return true;
}

const integer = (n: number, max = Number.MAX_SAFE_INTEGER) =>
  Number.isSafeInteger(n) && n >= 0 && n <= max;
function validList(list: string[], sites: { name: string }[]) {
  return (
    Array.isArray(list) &&
    list.length <= 3 &&
    new Set(list).size === list.length &&
    list.every((id) => sites.some((o) => o.name === id))
  );
}
export function valid(data: unknown): data is Progress {
  const p = data as Progress;
  if (
    !p ||
    typeof p.area !== 'string' ||
    !['town', 'forest', 'inn', 'herbalist-house'].includes(p.area) ||
    !Number.isFinite(p.x) ||
    !Number.isFinite(p.y) ||
    !free(p.area, p.x, p.y) ||
    !integer(p.hp, 100) ||
    !p.hp ||
    !integer(p.level, 10) ||
    !p.level ||
    !integer(p.xp, (costs[p.level - 1] ?? 1) - 1) ||
    p.item?.templateId !== potion.id ||
    p.item.id !== 'bag-1' ||
    !integer(p.item.count, 4) ||
    !p.respawn ||
    typeof p.respawn !== 'object' ||
    Array.isArray(p.respawn) ||
    !Object.entries(p.respawn).every(
      ([id, n]) => spawns.some((s) => s.name === id) && Number.isFinite(n) && n >= 0 && n <= 45
    )
  )
    return false;
  const q = p.quest;
  if (
    q?.id !== 'first-dew' ||
    !validList(q.picked, herbs) ||
    !validList(
      q.kills,
      spawns.filter((s) => s.type === 'sprout-sentinel')
    )
  )
    return false;
  const total = q.kills.length + q.picked.length;
  return (
    p.coins === (q.status === 'completed' ? 25 : 0) &&
    (q.status === 'not_started'
      ? total === 0
      : q.status === 'accepted'
        ? total < 6
        : (q.status === 'completed' || q.status === 'ready_to_turn_in') && total === 6)
  );
}
