import { actors, arrival, costs, distance, isFind, maps, names, type NPC, type Area } from '../content/world';
import { canAttack, Combat, facing } from '../domain/combat';
import { holdPortal, portalSeconds } from '../domain/portal';
import {
  accept,
  credit,
  currentQuest,
  deliver,
  delivered,
  drink,
  goalCount,
  offeredQuest,
  offers,
  openGoal,
  stage,
  type Progress
} from '../domain/progress';
import { isPerson, quests } from '../content/quests';
import type { GameInput } from './input';

interface Dialogue {
  speaker: string;
  text: string;
  confirm: string;
  cancel?: boolean;
}
/** Função do botão principal; 'none' indica ataque desativado. */
export type Action = 'attack' | 'interact' | 'none';
export interface SessionProjection {
  x: number;
  y: number;
  started: boolean;
  hud?: {
    area: Area;
    hp: number;
    level: number;
    xp: number;
    next: number;
    stamina: number;
    guard: boolean;
    coins: number;
    potions: number;
    /** Título da missão em curso ou oferecida. */
    quest: string;
    objective: string;
    prompt: string;
    action: Action;
    notice: string;
    dialogue: Dialogue | null;
    warning: string;
  };
}
export interface SessionOutputPort {
  publish(session: SessionProjection): void;
}

export class Session {
  readonly fight: Combat;
  dialogue: Dialogue | null = null;
  notice = '';
  until = 0;
  private portalHold = 0;
  private yes?: () => void;
  private after?: () => void;
  constructor(readonly p: Progress) {
    this.fight = new Combat(p);
  }
  /** De 0 a 1, lido pela cena a cada quadro. */
  get portalProgress() {
    return this.portalHold / portalSeconds;
  }
  message(text: string, seconds = 3) {
    this.notice = text;
    this.until = this.fight.elapsed + seconds;
  }
  private near() {
    const p = this.p;
    // Com inimigo perto, o botão único precisa continuar sendo a espada.
    const danger = this.fight.foes.some((f) => f.site.area === p.area && f.hp > 0 && distance(p, f) <= 90);
    return maps[p.area].objects.find(
      (o) =>
        distance(p, o) <= 58 &&
        (o.type === 'npc' ||
          o.type === 'portal' ||
          (isFind(o.type) && !danger && !!openGoal(p, o.name)))
    );
  }
  /** `yes` roda ao aceitar; `after`, depois da resposta, se nada novo abriu. */
  private ask(dialogue: Dialogue, yes?: () => void, after?: () => void) {
    this.dialogue = dialogue;
    this.yes = yes;
    this.after = after;
  }
  private answer(yes: boolean) {
    const { yes: accepted, after } = this;
    this.dialogue = null;
    this.yes = this.after = undefined;
    if (yes) accepted?.();
    if (!this.dialogue) after?.();
  }
  private chat(id: NPC, after?: () => void) {
    const p = this.p;
    const speaker = actors[id];
    if (id === 'tomas')
      return this.ask(
        {
          speaker,
          text: 'Deixei uma cama perto da janela. Quer descansar e recuperar toda a vida?',
          confirm: 'Descansar',
          cancel: true
        },
        () => {
          p.hp = 100;
          this.message('Vida restaurada');
        }
      );
    const memory = quests.slice(0, delivered(p)).filter((q) => q.giver === id).pop()?.after;
    const text =
      id === 'iren' && p.level === 10
        ? 'Você já pode escolher uma profissão quando o caminho se abrir no próximo capítulo. Ouviu o sino? A torre está vazia há trinta anos.'
        : (memory ??
          'Olhe para o inimigo e defenda quando ele se preparar. Solte a guarda para recuperar o fôlego. Golpeie logo depois do ataque dele.');
    this.ask({ speaker, text, confirm: 'Continuar' }, undefined, after);
  }
  private talk(id: NPC) {
    const p = this.p;
    const speaker = actors[id];
    // A missão vem primeiro, mas não pode esconder o descanso nem a conversa do nível 10.
    const after = () => {
      if (id === 'tomas' ? p.hp < 100 : id === 'iren' && p.level === 10) this.chat(id);
    };
    const offer = offeredQuest(p, id);
    if (offer) {
      const propose = (then?: () => void) =>
        this.ask(
          { speaker, text: offer.offer, confirm: 'Aceitar missão', cancel: true },
          () => {
            accept(p, id);
            this.message('Missão aceita · ' + offer.start);
          },
          then
        );
      // Uma tarefa repetível não atrasa a conversa que o jogador veio buscar no nível 10.
      return offer.repeat && id === 'iren' && p.level === 10 ? this.chat(id, propose) : propose(after);
    }
    const visit = openGoal(p, id);
    if (visit)
      return this.ask({ speaker, text: visit.found!, confirm: visit.prompt! }, () => credit(p, id), after);
    const quest = currentQuest(p);
    if (quest.giver !== id || p.quest.status === 'not_started' || p.quest.status === 'completed') return this.chat(id);
    if (p.quest.status === 'accepted')
      return this.ask({ speaker, text: quest.active, confirm: 'Continuar' }, undefined, after);
    const { xp, coins, potions } = quest.reward;
    this.ask(
      { speaker, text: quest.ready, confirm: quest.handIn, cancel: true },
      () => {
        if (!deliver(p)) return;
        const reward = [
          'Recebido',
          xp + ' XP',
          coins && coins + ' moedas',
          potions && potions + (potions > 1 ? ' tônicos' : ' tônico')
        ];
        this.ask({ speaker, text: quest.thanks, confirm: reward.filter(Boolean).join(' · ') }, undefined, after);
      },
      after
    );
  }
  private interact() {
    const o = this.near();
    if (!o || o.type === 'portal') return;
    const p = this.p;
    if (o.type === 'npc') {
      this.fight.guard = false;
      this.fight.moving = false;
      this.talk(o.name as NPC);
    } else {
      const goal = openGoal(p, o.name)!;
      credit(p, o.name);
      this.message(goal.found!, 1.5);
    }
  }
  private travel(dest: Area) {
    const p = this.p;
    const { x, y, dir } = arrival(dest, p.area);
    Object.assign(p, { area: dest, x, y });
    this.fight.dir = facing(dir);
    this.fight.guard = false;
    this.portalHold = 0;
    this.message(names[dest], 1.6);
  }
  tick(dt: number, input: GameInput) {
    if (input.paused) return;
    const p = this.p;
    if (this.dialogue) {
      if (!input.answer) return;
      this.answer(input.answer === 'yes');
      return;
    }
    if (input.heal && drink(p)) this.message('Você usou um tônico.', 1.4);
    const before = p.level;
    const dead = this.fight.dead;
    this.fight.tick(dt, input.move, input.attack, input.defend);
    const { moving, swing } = this.fight;
    const o = this.near();
    const waiting = o?.type === 'portal' && !moving && !swing && !this.fight.dead;
    this.portalHold = holdPortal(this.portalHold, dt, waiting);
    if (o && this.portalHold >= portalSeconds) this.travel(o.name as Area);
    if (dead && !this.fight.dead) this.message('De volta à praça · Vida restaurada');
    if (p.level > before) this.message('Nível ' + p.level + ' · Vida restaurada');
    if (input.action && !dead && !this.fight.dead && !this.fight.swing) this.interact();
  }
  project(warning: string): SessionProjection {
    const { p, fight } = this;
    const open = offers(p);
    const offer = open.find((q) => !q.repeat);
    const quest = currentQuest(p);
    const o = this.near();
    const prompt = !o
      ? ''
      : o.type === 'portal'
        ? names[o.name as Area]
        : o.type === 'npc'
          ? 'Falar com ' + actors[o.name as NPC]
          : openGoal(p, o.name)!.prompt!;
    const objective = offer
      ? 'Procure ' + actors[offer.giver] + ' · ' + offer.where
      : p.quest.status === 'accepted'
        ? stage(p)
            .map((g) => g.label + ' ' + goalCount(p, g.sites) + '/' + g.count)
            .concat(p.area === 'town' && !stage(p).some((g) => g.sites.some(isPerson)) ? quest.hint : [])
            .join(' · ')
        : p.quest.status === 'ready_to_turn_in'
          ? 'Volte a ' + actors[quest.giver]
          : p.level === 10
            ? 'Fale com Iren na praça'
            : 'Procure ' + open.map((q) => actors[q.giver]).join(' ou ');
    return {
      x: Math.round(p.x),
      y: Math.round(p.y),
      started: true,
      hud: {
        area: p.area,
        hp: p.hp,
        level: p.level,
        xp: p.xp,
        next: costs[p.level - 1] ?? 0,
        stamina: Math.ceil(fight.stamina),
        guard: fight.guard,
        coins: p.coins,
        potions: p.item.count,
        quest: offer?.title ?? (p.quest.status === 'completed' ? '' : quest.title),
        objective,
        prompt,
        action: o && o.type !== 'portal' ? 'interact' : canAttack(p.area) ? 'attack' : 'none',
        notice: fight.elapsed < this.until ? this.notice : '',
        dialogue: this.dialogue,
        warning
      }
    };
  }
}
