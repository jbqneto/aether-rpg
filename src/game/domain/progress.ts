import { costs, maps, names, origin, potion, sites, spawns, free, type NPC } from '../content/world';
import { isFoe, quests, repeatables, type Quest } from '../content/quests';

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
export type Progress = ReturnType<typeof newGame> & {
  /** Tarefas repetíveis: última missão da cadeia já entregue e quantas rodadas foram pagas. */
  rounds?: { after: string; done: number };
};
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
export const currentQuest = (p: Progress) => [...quests, ...repeatables].find((q) => q.id === p.quest.id)!;
/** Quantas missões da cadeia já foram entregues. */
export function delivered(p: Progress) {
  const index = quests.findIndex((q) => q.id === p.quest.id);
  if (index >= 0) return index + (p.quest.status === 'completed' ? 1 : 0);
  return quests.findIndex((q) => q.id === p.rounds?.after) + 1;
}
/** Missões oferecidas agora: a próxima da cadeia ou, no fim dela, as repetíveis. */
export function offers(p: Progress): Quest[] {
  if (p.quest.status !== 'not_started' && p.quest.status !== 'completed') return [];
  const next = quests[delivered(p)];
  return next ? [next] : repeatables;
}
export const offeredQuest = (p: Progress, giver?: NPC) => offers(p).find((q) => !giver || q.giver === giver);
export function accept(p: Progress, giver?: NPC) {
  const next = offeredQuest(p, giver);
  if (!next) return false;
  if (next.repeat) p.rounds = { after: quests[delivered(p) - 1]!.id, done: p.rounds?.done ?? 0 };
  p.quest = { id: next.id, status: 'accepted', picked: [], kills: [] };
  return true;
}
const found = (q: Progress['quest']) => [...q.picked, ...q.kills];
export const goalCount = (p: Progress, goalSites: string[]) =>
  goalSites.filter((id) => found(p.quest).includes(id)).length;
/** Objetivos da etapa atual: um `then` espera todos os que vêm antes dele. */
export function stage(p: Progress) {
  const { goals } = currentQuest(p);
  const next = goals.findIndex(
    (g, i) => g.then && goals.slice(0, i).some((d) => goalCount(p, d.sites) < d.count)
  );
  const open = next < 0 ? goals : goals.slice(0, next);
  return open.slice(Math.max(0, open.map((g) => !!g.then).lastIndexOf(true)));
}
/** Objetivo em aberto que ainda conta este local. */
export function openGoal(p: Progress, id: string) {
  if (p.quest.status !== 'accepted' || found(p.quest).includes(id)) return;
  const goal = stage(p).find((g) => g.sites.includes(id));
  return goal && goalCount(p, goal.sites) < goal.count ? goal : undefined;
}
export function credit(p: Progress, id: string) {
  if (!openGoal(p, id) || sites.find((s) => s.name === id)?.area !== p.area) return;
  (isFoe(id) ? p.quest.kills : p.quest.picked).push(id);
  if (currentQuest(p).goals.every((g) => goalCount(p, g.sites) === g.count))
    p.quest.status = 'ready_to_turn_in';
}
export function deliver(p: Progress) {
  const { giver, reward, repeat } = currentQuest(p);
  if (p.quest.status !== 'ready_to_turn_in' || !maps[p.area].objects.some((o) => o.name === giver))
    return false;
  p.quest.status = 'completed';
  if (repeat) p.rounds!.done++;
  p.coins += reward.coins;
  p.item.count += reward.potions;
  earn(p, reward.xp);
  return true;
}

const integer = (n: number, max = Number.MAX_SAFE_INTEGER) =>
  Number.isSafeInteger(n) && n >= 0 && n <= max;
function validQuest(p: Progress) {
  const q = p.quest;
  const quest = q && currentQuest(p);
  const { rounds } = p;
  if (!quest || !Array.isArray(q.picked) || !Array.isArray(q.kills)) return false;
  const list = found(q);
  if (rounds !== undefined && !(rounds && quests.some((d) => d.id === rounds.after) && integer(rounds.done)))
    return false;
  if (quest.repeat && (!rounds || (q.status === 'completed' && !rounds.done))) return false;
  const { goals } = quest;
  if (
    new Set(list).size !== list.length ||
    !list.every((id) => goals.some((g) => g.sites.includes(id))) ||
    !q.kills.every(isFoe) ||
    q.picked.some(isFoe) ||
    goals.some((g) => goalCount(p, g.sites) > g.count)
  )
    return false;
  const reached = goals.indexOf(stage(p).at(-1)!);
  if (goals.some((g, i) => i > reached && goalCount(p, g.sites))) return false;
  const full = goals.every((g) => goalCount(p, g.sites) === g.count);
  // As recompensas recebidas vêm só das missões já entregues, em ordem.
  const paid = quests.slice(0, delivered(p)).map((d) => d.reward);
  const roundPotions = (rounds?.done ?? 0) * Math.max(0, ...repeatables.map((d) => d.reward.potions));
  return (
    p.coins === paid.reduce((n, r) => n + r.coins, 0) &&
    p.item.count <= paid.reduce((n, r) => n + r.potions, startPotions + roundPotions) &&
    (q.status === 'not_started'
      ? quest === quests[0] && !list.length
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
    !Object.hasOwn(names, p.area) ||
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
