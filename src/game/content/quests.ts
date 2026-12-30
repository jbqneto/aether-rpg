import data from './quests.json';
import { actors, sites, spawns, type NPC } from './world';

export interface Goal {
  label: string;
  /** Locais aceitos: inimigos, objetos do mapa ou personagens. Cada um conta uma vez. */
  sites: string[];
  count: number;
  /** Só abre depois de cumpridos todos os objetivos anteriores. */
  then?: true;
  /** Objeto: aviso ao chegar perto e mensagem ao interagir. Personagem: botão e fala. */
  prompt?: string;
  found?: string;
}
export interface Quest {
  id: string;
  title: string;
  giver: NPC;
  where: string;
  hint: string;
  goals: Goal[];
  offer: string;
  start: string;
  active: string;
  ready: string;
  handIn: string;
  thanks: string;
  /** Fala guardada para depois da entrega. Tarefas repetíveis não têm. */
  after?: string;
  /** Oferecida de novo a cada entrega, depois da cadeia principal. */
  repeat?: true;
  reward: { xp: number; coins: number; potions: number };
}
export const isPerson = (site: string) => Object.hasOwn(actors, site);
export const isFoe = (site: string) => spawns.some((s) => s.name === site);

const texts = ['id', 'title', 'where', 'hint', 'offer', 'start', 'active', 'ready', 'handIn', 'thanks', 'after'] as const;
const text = (v: unknown) => typeof v === 'string' && !!v.trim();
const unique = (list: string[]) => new Set(list).size === list.length;
function validGoal(g: Goal) {
  if (!g || !text(g.label) || !Array.isArray(g.sites) || !g.sites.length || !unique(g.sites)) return false;
  const foes = g.sites.filter(isFoe).length;
  return (
    Number.isInteger(g.count) &&
    g.count >= 1 &&
    g.count <= g.sites.length &&
    g.sites.every((id) => sites.some((s) => s.name === id)) &&
    (g.then === undefined || g.then === true) &&
    (foes === g.sites.length || (!foes && text(g.prompt) && text(g.found)))
  );
}
/** As missões formam uma sequência: cada uma libera a seguinte. As repetíveis vêm no fim e não pagam moedas. */
export function parseQuests(value: unknown): Quest[] {
  const list = value as Quest[];
  const ok =
    Array.isArray(list) &&
    list.length > 0 &&
    !list[0]?.repeat &&
    list.every(
      (q, i) =>
        q &&
        (q.repeat === undefined ? !list[i - 1]?.repeat : q.repeat === true && q.reward?.coins === 0) &&
        texts.every((key) => text(q[key]) || (key === 'after' && q.repeat)) &&
        Object.hasOwn(actors, q.giver) &&
        Array.isArray(q.goals) &&
        q.goals.length > 0 &&
        q.goals.every(validGoal) &&
        !q.goals[0]!.then &&
        !q.goals.some((g) => g.sites.includes(q.giver)) &&
        unique(q.goals.flatMap((g) => g.sites)) &&
        q.reward &&
        [q.reward.xp, q.reward.coins, q.reward.potions].every((n) => Number.isSafeInteger(n) && n >= 0)
    ) &&
    unique(list.map((q) => q.id));
  if (!ok) throw Error('Missões inválidas');
  return list;
}
const all = parseQuests(data);
export const quests = all.filter((q) => !q.repeat);
export const repeatables = all.filter((q) => q.repeat);
