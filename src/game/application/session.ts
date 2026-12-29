import { actors, costs, distance, maps, names, type NPC, type Area } from '../content/world';
import { canAttack, Combat } from '../domain/combat';
import { holdPortal, portalSeconds } from '../domain/portal';
import { credit, deliver, drink, type Progress } from '../domain/progress';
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
    return maps[p.area].objects.find(
      (o) =>
        distance(p, o) <= 58 &&
        (o.type === 'npc' ||
          o.type === 'portal' ||
          (o.type === 'herb' && p.quest.status === 'accepted' && !p.quest.picked.includes(o.name)))
    );
  }
  private talk(id: NPC): Dialogue {
    const p = this.p;
    const speaker = actors[id];
    const info = (text: string) => ({ speaker, text, confirm: 'Continuar' });
    if (id === 'iren')
      return info(
        p.level === 10
          ? 'Você já pode escolher uma profissão quando o caminho se abrir no próximo capítulo. Ouviu o sino? A torre está vazia há trinta anos.'
          : 'Olhe para o inimigo e defenda quando ele se preparar. Solte a guarda para recuperar o fôlego. Golpeie logo depois do ataque dele.'
      );
    if (id === 'tomas')
      return {
        speaker,
        text: 'Deixei uma cama perto da janela. Quer descansar e recuperar toda a vida?',
        confirm: 'Descansar',
        cancel: true
      };
    switch (p.quest.status) {
      case 'not_started':
        return {
          speaker,
          text: 'As folhas amanheceram cobertas de sal. Preciso de três ervas de orvalho do bosque. Derrote também três sentinelas-brotos de clareiras diferentes. Você vai?',
          confirm: 'Aceitar missão',
          cancel: true
        };
      case 'accepted':
        return info(
          'Passe pelo portão ao norte da praça. Procure as flores brilhantes nas três pontas da trilha. Cada sentinela conta uma vez.'
        );
      case 'ready_to_turn_in':
        return {
          speaker,
          text: 'Você trouxe as três! Espere… de onde veio esse som?',
          confirm: 'Entregar ervas',
          cancel: true
        };
      case 'completed':
        return info('Guarde o que ouviu. Quando chegar ao nível dez, procure Iren na praça.');
    }
  }
  private interact() {
    const o = this.near();
    if (!o || o.type === 'portal') return;
    const p = this.p;
    if (o.type === 'npc') {
      this.fight.guard = false;
      this.fight.moving = false;
      this.dialogue = this.talk(o.name as NPC);
    } else {
      credit(p, o.name);
      this.message('Erva de orvalho  +1', 1.5);
    }
  }
  private travel(dest: Area) {
    const p = this.p;
    const back = maps[dest].objects.find((a) => a.type === 'portal' && a.name === p.area)!;
    Object.assign(p, { area: dest, x: back.x, y: back.y + (dest === 'town' ? 72 : -72) });
    this.fight.dir = dest === 'town' ? 0 : 4;
    this.fight.guard = false;
    this.portalHold = 0;
    this.message(names[dest], 1.6);
  }
  tick(dt: number, input: GameInput) {
    if (input.paused) return;
    const p = this.p;
    if (this.dialogue) {
      if (!input.answer) return;
      const id = this.near()?.name;
      const accepted = input.answer === 'yes' && this.dialogue.cancel;
      this.dialogue = null;
      if (!accepted) return;
      if (id === 'maela') {
        if (p.quest.status === 'not_started') {
          p.quest.status = 'accepted';
          this.message('Missão aceita · Saia ao sul e siga para o norte da praça.');
        } else if (deliver(p))
          this.dialogue = {
            speaker: 'Maela',
            text: 'As folhas cantam a canção que minha irmã inventou quando menina. Ela nunca voltou do bosque. Quem ensinou isso às árvores?',
            confirm: 'Recebido · 110 XP · 25 moedas · 2 tônicos'
          };
      } else if (id === 'tomas') {
        p.hp = 100;
        this.message('Vida restaurada');
      }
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
    const q = p.quest;
    const o = this.near();
    const prompt = !o
      ? ''
      : o.type === 'portal'
        ? names[o.name as Area]
        : o.type === 'npc'
          ? 'Falar com ' + actors[o.name as NPC]
          : 'Colher erva';
    const objective =
      q.status === 'not_started'
        ? 'Procure Maela · casa à esquerda'
        : q.status === 'accepted'
          ? 'Ervas ' +
            q.picked.length +
            '/3 · Brotos ' +
            q.kills.length +
            '/3' +
            (p.area === 'town' ? ' · Bosque ↑' : '')
          : q.status === 'ready_to_turn_in'
            ? 'Volte a Maela'
            : p.level === 10
              ? 'Fale com Iren na praça'
              : 'Treine no bosque · Nível 10';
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
