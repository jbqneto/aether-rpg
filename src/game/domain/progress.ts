import { costs, maps, origin, potion, sites, spawns, free } from '../content/world';
import { isFoe, quests, type Quest } from '../content/quests';

const startPotions = 2;
export function newGame() {
  return {
    ...origin,
    hp: 100,
    level: 1,
    xp: 0,
    coins: 0,
    item: { id: 'bag-1', templateId: potion.id, count: startPotions },
    quest: {
      id: quests[0]!.id,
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
export const currentQuest = (p: Progress) => quests.find((q) => q.id === p.quest.id)!;
/** Missão que alguém tem a oferecer agora; concluir uma libera a seguinte. */
export function offeredQuest(p: Progress): Quest | undefined {
  if (p.quest.status === 'not_started') return currentQuest(p);
  if (p.quest.status === 'completed') return quests[quests.indexOf(currentQuest(p)) + 1];
}
export function accept(p: Progress) {
  const next = offeredQuest(p);
  if (!next) return false;
  p.quest = { id: next.id, status: 'accepted', picked: [], kills: [] };
  return true;
}
const found = (q: Progress['quest']) => [...q.picked, ...q.kills];
export const goalCount = (p: Progress, goalSites: string[]) =>
  goalSites.filter((id) => found(p.quest).includes(id)).length;
/** Objetivo em aberto que ainda conta este local. */
export function openGoal(p: Progress, id: string) {
  if (p.quest.status !== 'accepted' || found(p.quest).includes(id)) return;
  const goal = currentQuest(p).goals.find((g) => g.sites.includes(id));
  return goal && goalCount(p, goal.sites) < goal.count ? goal : undefined;
}
export function credit(p: Progress, id: string) {
  if (!openGoal(p, id) || sites.find((s) => s.name === id)?.area !== p.area) return;
  (isFoe(id) ? p.quest.kills : p.quest.picked).push(id);
  if (currentQuest(p).goals.every((g) => goalCount(p, g.sites) === g.count))
    p.quest.status = 'ready_to_turn_in';
}
export function deliver(p: Progress) {
  const { giver, reward } = currentQuest(p);
  if (p.quest.status !== 'ready_to_turn_in' || !maps[p.area].objects.some((o) => o.name === giver))
    return false;
  p.quest.status = 'completed';
  p.coins += reward.coins;
  p.item.count += reward.potions;
  earn(p, reward.xp);
  return true;
}

const integer = (n: number, max = Number.MAX_SAFE_INTEGER) =>
  Number.isSafeInteger(n) && n >= 0 && n <= max;
function validQuest(p: Progress) {
  const q = p.quest;
  const index = quests.findIndex((d) => d.id === q?.id);
  if (index < 0 || !Array.isArray(q.picked) || !Array.isArray(q.kills)) return false;
  const list = found(q);
  const { goals } = quests[index]!;
  if (
    new Set(list).size !== list.length ||
    !list.every((id) => goals.some((g) => g.sites.includes(id))) ||
    !q.kills.every(isFoe) ||
    q.picked.some(isFoe) ||
    goals.some((g) => goalCount(p, g.sites) > g.count)
  )
    return false;
  const full = goals.every((g) => goalCount(p, g.sites) === g.count);
  // As recompensas recebidas vêm só das missões já entregues, em ordem.
  const paid = quests.slice(0, index + (q.status === 'completed' ? 1 : 0)).map((d) => d.reward);
  return (
    p.coins === paid.reduce((n, r) => n + r.coins, 0) &&
    p.item.count <= paid.reduce((n, r) => n + r.potions, startPotions) &&
    (q.status === 'not_started'
      ? index === 0 && !list.length
      : q.status === 'accepted'
        ? !full
        : (q.status === 'completed' || q.status === 'ready_to_turn_in') && full)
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
    !integer(p.item.count) ||
    !p.respawn ||
    typeof p.respawn !== 'object' ||
    Array.isArray(p.respawn) ||
    !Object.entries(p.respawn).every(
      ([id, n]) => spawns.some((s) => s.name === id) && Number.isFinite(n) && n >= 0 && n <= 45
    )
  )
    return false;
  return validQuest(p);
}
