import { distance, free, origin, spawns, species, type Area, type Species } from '../content/world';
import { credit, earn, type Progress } from './progress';
import type { Vector2 } from './vector';

export const directions = ['S', 'SW', 'W', 'NW', 'N', 'NE', 'E', 'SE'] as const;
export function facing(v: Vector2) {
  return (Math.round((Math.atan2(-v.x, v.y) * 4) / Math.PI) + 8) % 8;
}
function front(from: Vector2, dir: number, to: Vector2) {
  const angle = (dir * Math.PI) / 4;
  return (
    (to.y - from.y) * Math.cos(angle) - (to.x - from.x) * Math.sin(angle) >= distance(from, to) * 0.38
  );
}
function move(p: { x: number; y: number }, area: Area, v: Vector2, step: number) {
  const x = p.x + v.x * step,
    y = p.y + v.y * step;
  if (free(area, x, p.y)) p.x = x;
  if (free(area, p.x, y)) p.y = y;
}
function spawn(site: (typeof spawns)[number]) {
  const kind = site.type as Species;
  return {
    site,
    kind,
    x: site.x,
    y: site.y,
    hp: species[kind].hp,
    dir: 0,
    moving: false,
    wind: 0,
    recover: 0,
    hurt: 0,
    death: 0,
    /** Segundos contornando um obstáculo; o sinal é o lado. */
    skirt: 0
  };
}
/** A vila e as casas são áreas seguras: a espada só sai da bainha nas matas. */
export const canAttack = (area: Area) => area === 'forest' || area === 'deep-forest';
export type Enemy = ReturnType<typeof spawn>;
export class Combat {
  foes = spawns.map(spawn);
  dir = 0;
  stamina = 100;
  exhausted = false;
  guard = false;
  moving = false;
  swing = 0;
  hurt = 0;
  dead = 0;
  elapsed = 0;
  constructor(readonly p: Progress) {
    for (const f of this.foes) if (p.respawn[f.site.name]) f.hp = 0;
  }
  tick(dt: number, v: Vector2, attack: boolean, defend: boolean) {
    const p = this.p;
    this.elapsed += dt;
    if (this.dead > 0) {
      this.dead = Math.max(0, this.dead - dt);
      if (!this.dead) {
        Object.assign(p, origin, { hp: 100 });
        this.stamina = 100;
        this.foes = new Combat(p).foes;
      }
      return;
    }
    this.hurt = Math.max(0, this.hurt - dt);
    this.moving = !!(v.x || v.y);
    if (this.moving && !this.swing) this.dir = facing(v);
    if (attack && canAttack(p.area) && !this.swing && !defend) this.swing = 0.6;
    this.guard = defend && !this.swing && !this.exhausted;
    this.stamina = Math.min(100, Math.max(0, this.stamina + dt * (this.guard ? -30 : 20)));
    if (!this.stamina) {
      this.exhausted = true;
      this.guard = false;
    }
    if (this.stamina >= 35) this.exhausted = false;
    const step = dt * (this.guard || this.swing ? 70 : 166);
    const next = { x: p.x + v.x * step, y: p.y + v.y * step };
    const crowded =
      this.foes.some((f) => f.site.area === p.area && f.hp > 0 && distance(next, f) < Math.min(28, distance(p, f)));
    if (!crowded) move(p, p.area, v, step);
    const contact = this.swing > 0.3 && this.swing - dt <= 0.3;
    this.swing = Math.max(0, this.swing - dt);
    for (const f of this.foes) {
      const id = f.site.name;
      if (!f.hp) {
        f.death = Math.max(0, f.death - dt);
        const left = (p.respawn[id] ?? 0) - dt;
        if (left > 0) p.respawn[id] = left;
        else if (p.area !== f.site.area || distance(p, f.site) > 100) {
          delete p.respawn[id];
          Object.assign(f, spawn(f.site));
        }
        continue;
      }
      if (p.area !== f.site.area) continue;
      const stats = species[f.kind];
      f.hurt = Math.max(0, f.hurt - dt);
      f.recover = Math.max(0, f.recover - dt);
      f.moving = false;
      const range = distance(p, f);
      if (contact && range <= 62 && front(p, this.dir, f)) {
        f.hp = Math.max(0, f.hp - 12 - Math.floor((p.level - 1) / 2));
        f.hurt = 0.16;
        if (!f.hp) {
          f.death = 0.48;
          p.respawn[id] = 45;
          credit(p, id);
          earn(p, stats.xp);
          continue;
        }
      }
      if (f.wind > 0) {
        f.wind = Math.max(0, f.wind - dt);
        if (!f.wind) {
          f.recover = stats.recovery;
          if (f.kind === 'moss-hound') {
            const a = (f.dir * Math.PI) / 4;
            for (let i = 0; i < 5 && distance(f, p) > 33; i++)
              move(f, p.area, { x: -Math.sin(a), y: Math.cos(a) }, 7);
          }
          if (distance(f, p) <= 46 && front(f, f.dir, p)) {
            const blocked = this.guard && front(p, this.dir, f);
            p.hp = Math.max(0, p.hp - (blocked ? 2 : stats.damage));
            if (!blocked) this.hurt = 0.18;
            if (!p.hp) {
              this.dead = 0.72;
              this.swing = 0;
              this.guard = false;
              return;
            }
          }
        }
        continue;
      }
      if (f.recover) continue;
      const chase = range < 156 && distance(f.site, p) < 203;
      // O cão deita no próprio posto; a sentinela ronda o dela.
      const sway = f.kind === 'moss-hound' ? 0 : 24 * Math.sin(this.elapsed * 0.85);
      const target = chase ? p : { x: f.site.x + sway, y: f.site.y };
      const d = distance(f, target);
      if (d < 0.01) continue;
      const dir = { x: (target.x - f.x) / d, y: (target.y - f.y) / d };
      f.dir = facing(dir);
      if (chase && range <= stats.reach - 6) {
        f.wind = stats.windup;
        continue;
      }
      const step = Math.min(d, dt * (chase ? stats.speed : 26));
      const side = Math.sign(f.skirt);
      const from = { x: f.x, y: f.y };
      move(f, p.area, side ? { x: -dir.y * side, y: dir.x * side } : dir, step);
      f.skirt = side * Math.max(0, Math.abs(f.skirt) - dt);
      if (distance(from, f) < step * 0.3) f.skirt = side > 0 ? -1 : 1;
      f.moving = true;
    }
  }
}
