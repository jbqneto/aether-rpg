import Phaser from 'phaser';
import type { InputPort } from '../application/input';
import { Session, type SessionOutputPort } from '../application/session';
import { IndexedDbSaveRepository } from '../adapters/IndexedDbSaveRepository';
import { actors, isFind, maps, names, species, type Area } from '../content/world';
import { newGame, openGoal } from '../domain/progress';
import { directions, facing } from '../domain/combat';
import hero from '../../../public/assets/characters/adventurer/character.json';
import maela from '../../../public/assets/npcs/maela/meta.json';
import tomas from '../../../public/assets/npcs/tomas/meta.json';
import iren from '../../../public/assets/npcs/iren/meta.json';
import sprout from '../../../public/assets/enemies/sprout-sentinel/meta.json';
import hound from '../../../public/assets/enemies/moss-hound/meta.json';
import { paintGround } from './ground';
import { strike, windupFrame } from './strike';
import manifest from '../../../public/assets/manifest.json';

const people = [hero, maela, tomas, iren, sprout, hound];
const base = import.meta.env.BASE_URL + 'assets/';
type Picture = Phaser.GameObjects.Image;
type Prop = {
  file: string;
  width: number;
  height: number;
  pivot: { x: number; y: number };
  scale?: number;
  shadow?: number;
};
const props: Record<string, Prop> = manifest.props;

/** Placas curtas; as demais usam o nome da área de destino. */
const signs: Record<string, string> = {
  'town>herbalist-house': 'Maela',
  'town>forest': '↑ Bosque',
  'forest>town': '↓ Vila',
  'inn>town': '↓ Vila',
  'herbalist-house>town': '↓ Vila',
  'forest>deep-forest': 'Mata Funda →',
  'deep-forest>forest': '← Bosque'
};

export class WorldScene extends Phaser.Scene {
  private session?: Session;
  private area?: Area;
  private player!: Picture;
  private npc?: Picture;
  private enemies: Picture[] = [];
  private walked: number[] = [];
  private launch: { x: number; y: number }[] = [];
  private tall: Picture[] = [];
  private plants = new Map<string, Picture>();
  private shadows!: Phaser.GameObjects.Graphics;
  private effects!: Phaser.GameObjects.Graphics;
  private saves = new IndexedDbSaveRepository();
  private warning = '';
  private published = 0;
  private saved = '';
  private lastSave = 0;
  constructor(
    private readonly inputPort: InputPort,
    private readonly output: SessionOutputPort
  ) {
    super('World');
  }
  preload() {
    for (const sheet of people) {
      const folder =
        sheet === hero ? 'characters' : Object.hasOwn(actors, sheet.id) ? 'npcs' : 'enemies';
      if (sheet.directions.join() !== directions.join()) throw Error('Direções incompatíveis');
      for (const [key, action] of Object.entries(sheet.actions)) {
        this.load.spritesheet(sheet.id + key, base + folder + '/' + sheet.id + '/' + action.file, {
          frameWidth: sheet.frameWidth,
          frameHeight: sheet.frameHeight
        });
      }
    }
    for (const [key, item] of Object.entries(manifest.tilesets))
      this.load.image(key, base + item.file);
    for (const [key, item] of Object.entries(props)) this.load.image(key, base + item.file);
  }
  create() {
    this.saves.load().then(
      (p) => this.startSession(p),
      () => {
        this.warning = 'Save indisponível · sessão temporária';
        this.startSession();
      }
    );
  }
  private startSession(data?: ReturnType<typeof newGame>) {
    if (!this.sys.isActive()) return;
    this.session = new Session(data ?? newGame());
    if (!data)
      this.session.message('O sino tocou sob a terra. Maela espera por você na casa à esquerda.', 6);
    this.drawMap();
    this.scale.on('resize', this.resize, this);
    this.events.once('shutdown', () => this.scale.off('resize', this.resize, this));
    this.output.publish(this.session.project(this.warning));
  }
  private resize() {
    const { width, height } = this.scale;
    const m = maps[this.area!];
    const zoom = Math.max(width / m.width, height / m.height, height >= 620 ? 2 : 1);
    const cam = this.cameras.main;
    cam.setSize(width, height).setZoom(zoom).setBounds(0, 0, m.width, m.height);
    cam.startFollow(this.player, true);
  }
  private figure(x: number, y: number, id: string) {
    const sheet = people.find((s) => s.id === id)!;
    const { frameWidth, frameHeight, pivot, scale } = sheet;
    return this.add
      .image(x, y, id + 'idle')
      .setOrigin(pivot.x / frameWidth, pivot.y / frameHeight)
      .setScale(scale)
      .setDepth(y);
  }
  private prop(type: string, x: number, y: number) {
    const { width, height, pivot, scale = 1 } = props[type]!;
    return this.add
      .image(x, y, type)
      .setOrigin(pivot.x / width, pivot.y / height)
      .setScale(scale)
      .setDepth(y - 5);
  }
  private drawMap() {
    const { p, fight } = this.session!;
    this.children.removeAll(true);
    this.plants.clear();
    this.launch = [];
    this.npc = undefined;
    this.area = p.area;
    const m = maps[p.area];
    const inside = m.width < 500;
    const image = (key: string) => this.textures.get(key).getSourceImage() as HTMLImageElement;
    if (this.textures.exists('ground')) this.textures.remove('ground');
    const ground = this.textures.createCanvas('ground', m.width, m.height)!;
    const g = ground.context;
    paintGround(g, m, image, p.area === 'town' ? { x: 512, y: 385 } : undefined);
    if (p.area === 'deep-forest') {
      g.fillStyle = '#0f2b4a33';
      g.fillRect(0, 0, m.width, m.height);
    }
    for (const [i, tile] of m.tiles.entries())
      if ((tile === 1 || tile === 4) && (i * 73) % 137 < 10)
        g.drawImage(image('flowers'), (i * 32) % m.width, Math.floor((i * 32) / m.width) * 32);
    if (inside) {
      g.drawImage(image('wall'), 0, 0);
      if (p.area === 'inn')
        for (const y of [175, 288]) g.drawImage(image('rug'), 168, y);
    } else if (p.area === 'town') {
      for (let x = 0; x < m.width; x += 64) {
        if (x < 448 || x >= 576) this.prop('fence', x + 32, 94);
        this.prop('fence', x + 32, 665);
      }
    }
    this.tall = [];
    g.fillStyle = inside ? '#2a180f47' : '#17352f47';
    for (const o of m.props) {
      const type = o.type === 'tree' && p.area !== 'town' ? 'tree-forest' : o.type;
      const { shadow } = props[type]!;
      if (shadow) {
        g.beginPath();
        g.ellipse(o.x, o.y - 3, shadow * 0.58, Math.min(shadow * 0.2, 17), 0, 0, Math.PI * 2);
        g.fill();
      }
      const sprite = this.prop(type, o.x, o.y);
      if (sprite.displayHeight > 100) this.tall.push(sprite);
    }
    ground.refresh();
    this.add.image(0, 0, 'ground').setOrigin(0);
    if (p.area === 'herbalist-house')
      for (const y of [232, 316]) this.prop('rug-maela', 224, y).setDepth(0);
    for (const o of m.objects) {
      if (o.type === 'npc') this.npc = this.figure(o.x, o.y, o.name);
      if (isFind(o.type))
        this.plants.set(
          o.name,
          this.add.image(o.x, o.y, 'herb').setName(o.type).setOrigin(0.5, 1).setDepth(o.y)
        );
      if (o.type === 'portal') {
        // Nas saídas laterais, a placa sobe para não ficar sob os botões do celular.
        const side = m.objects.some((a) => a.type === 'arrival' && a.name === o.name);
        const title = signs[p.area + '>' + o.name] ?? names[o.name as Area];
        const sign = this.add
          .text(o.x, o.y + (side ? -44 : o.name === 'town' ? -16 : 12), title, {
            fontFamily: 'Georgia, serif',
            fontStyle: 'bold',
            fontSize: '24px',
            color: '#ffe19c'
          })
          .setScale(0.5)
          .setOrigin(0.5)
          .setDepth(3);
        const w = sign.displayWidth + 18;
        this.add
          .graphics()
          .setDepth(2)
          .fillStyle(0x0d2533, 0.94)
          .fillRoundedRect(o.x - w / 2, sign.y - 11, w, 22, 9)
          .lineStyle(1.5, 0xd9b36a)
          .strokeRoundedRect(o.x - w / 2, sign.y - 11, w, 22, 9);
      }
    }
    this.player = this.figure(p.x, p.y, hero.id);
    this.enemies = fight.foes
      .filter((f) => f.site.area === p.area)
      .map((f) => this.figure(f.x, f.y, f.kind));
    this.shadows = this.add.graphics().setDepth(1);
    this.effects = this.add.graphics().setDepth(1600);
    this.resize();
  }
  private pose(sprite: Picture, id: string, dir: number, action: string, frame: number) {
    // O cão tem quatro apoios: a sombra precisa alcançar as patas.
    if (id === hound.id) this.shadows.fillEllipse(sprite.x, sprite.y - 3, 50, 15);
    else this.shadows.fillEllipse(sprite.x, sprite.y - 2, 30, 10);
    const key = id + action;
    const count = (this.textures.get(key).frameTotal - 1) / directions.length;
    const index = dir * count + (Math.floor(frame) % count);
    if (sprite.texture.key !== key || sprite.frame.name !== String(index)) sprite.setTexture(key, index);
    if (sprite.depth !== sprite.y) sprite.setDepth(sprite.y);
  }
  private renderWorld() {
    const { p, fight: c, dialogue } = this.session!;
    const g = this.effects.clear(),
      t = c.elapsed;
    const player = this.player.setPosition(p.x, p.y);
    for (const o of this.tall) {
      const hidden =
        p.y < o.depth &&
        p.y > o.y - o.displayHeight * o.originY + 12 &&
        Math.abs(p.x - o.x) < o.displayWidth * 0.42;
      const alpha = hidden ? 0.45 : 1;
      if (o.alpha !== alpha) o.setAlpha(alpha);
    }
    this.shadows.clear().fillStyle(0x151d1a, 0.36);
    const action = c.dead
      ? 'death'
      : c.swing
        ? 'attack'
        : c.hurt
          ? 'hurt'
          : c.guard
            ? 'defend'
            : c.moving
              ? 'walk'
              : 'idle';
    const frame = c.dead
      ? ((0.72 - c.dead) * 4) / 0.72
      : c.swing
        ? (0.6 - c.swing) * 10
        : c.hurt
          ? (0.18 - c.hurt) * 11
          : t * (c.guard ? 6 : c.moving ? 14 : 4);
    this.pose(player, hero.id, c.dir, action, Math.max(0, frame));
    player.setAlpha(c.hurt ? 0.6 : 1);
    const portal = this.session!.portalProgress;
    if (portal > 0) {
      g.fillStyle(0x0d2533, 0.95).fillRoundedRect(p.x - 24, p.y + 7, 48, 9, 4.5);
      g.lineStyle(1.5, 0xd9b36a).strokeRoundedRect(p.x - 24, p.y + 7, 48, 9, 4.5);
      const w = 44 * portal;
      g.fillStyle(0x6fe0d2).fillRoundedRect(p.x - 22, p.y + 9, w, 5, Math.min(2.5, w / 2));
    }
    if (c.guard) {
      const a = Math.PI / 2 + (c.dir * Math.PI) / 4;
      g.lineStyle(3, 0x9fe5dc, 0.9)
        .beginPath()
        .arc(p.x, p.y - 17, 25, a - 0.95, a + 0.95)
        .strokePath();
    }
    if (c.swing > 0.18 && c.swing <= 0.31) {
      const a = Math.PI / 2 + (c.dir * Math.PI) / 4;
      g.lineStyle(3, 0xffe6a1, 0.84)
        .beginPath()
        .arc(p.x, p.y - 15, 44, a - 1, a + 1)
        .strokePath();
    }
    if (this.npc) {
      const n = this.npc;
      this.pose(
        n,
        n.texture.key.slice(0, -4),
        dialogue ? facing({ x: p.x - n.x, y: p.y - n.y }) : 0,
        'idle',
        t * 4
      );
    }
    this.plants.forEach((s, id) => {
      const open = !!openGoal(p, id);
      s.visible = open && s.name === 'herb';
      if (open)
        g.lineStyle(2, 0xffdf71, 0.85).strokeCircle(s.x, s.y - 10, 15 + 2 * Math.sin(5 * t));
    });
    const foes = c.foes.filter((f) => f.site.area === p.area);
    this.enemies.forEach((s, i) => {
      const f = foes[i]!,
        stats = species[f.kind];
      // As patas do cão seguem o chão percorrido; por tempo, elas escorregariam.
      if (f.moving) this.walked[i] = (this.walked[i] ?? 0) + Math.hypot(f.x - s.x, f.y - s.y);
      if (f.wind) this.launch[i] = { x: f.x, y: f.y };
      const since = stats.recovery - f.recover;
      const hit = strike(f.hp && f.recover ? since : Infinity);
      const from = this.launch[i] ?? f;
      const angle = (f.dir * Math.PI) / 4;
      const { scale } = f.kind === hound.id ? hound : sprout;
      const push = hit.push * (f.kind === 'moss-hound' ? 6 : 10);
      // O salto real acontece num só passo da simulação; o desenho o percorre em 70 ms.
      s.setPosition(
        f.x + (from.x - f.x) * (1 - hit.glide) - Math.sin(angle) * push,
        f.y + (from.y - f.y) * (1 - hit.glide) + Math.cos(angle) * push
      )
        .setScale(scale * (1 + hit.squash / 2), scale * (1 - hit.squash))
        .setVisible(!!(f.hp || f.death));
      if (!s.visible) return;
      const impact = f.recover > stats.recovery - 0.25;
      const act = f.death
        ? 'death'
        : f.wind || impact
          ? 'attack'
          : f.hurt
            ? 'hurt'
            : f.moving || f.recover
              ? 'walk'
              : 'idle';
      const phase = f.death
        ? ((0.48 - f.death) * 4) / 0.48
        : f.wind
          ? windupFrame(1 - f.wind / stats.windup)
          : impact
            ? 3 + (stats.recovery - f.recover) * 12
            : f.hurt
              ? (0.16 - f.hurt) * 12
              : f.recover
                ? 0
                : f.moving && f.kind === 'moss-hound'
                  ? ((this.walked[i] ?? 0) / hound.stride) * hound.actions.walk.frameCount
                  : t * (f.moving ? 11 : 6);
      this.pose(s, f.kind, f.dir, act, Math.max(0, phase));
      s.setAlpha(f.hurt ? 0.65 : 1);
      if (f.wind)
        g.lineStyle(2, 0xffae56).strokeCircle(f.x, f.y - 4, stats.reach * (1 - f.wind / stats.windup));
      if (f.hp && (f.hp < stats.hp || f.wind)) {
        g.fillStyle(0x251821).fillRect(s.x - 16, s.y - 57, 32, 5);
        g.fillStyle(0xf17e59).fillRect(s.x - 15, s.y - 56, (30 * f.hp) / stats.hp, 3);
      }
    });
  }
  override update(time: number, delta: number) {
    const session = this.session;
    if (!session) return;
    const input = this.inputPort.read();
    if (input.paused) return;
    const { p } = session;
    if (session.dialogue && !input.answer) return;
    const oldDialogue = session.dialogue;
    const hp = p.hp,
      xp = p.xp;
    session.tick(Math.min(delta, 50) / 1000, input);
    const changed = p.area !== this.area;
    if (changed) this.drawMap();
    this.renderWorld();
    const urgent =
      changed ||
      oldDialogue !== session.dialogue ||
      hp !== p.hp ||
      xp !== p.xp ||
      input.action ||
      input.heal;
    if (urgent || time - this.published >= 75) {
      this.published = time;
      this.output.publish(session.project(this.warning));
    }
    if (!this.warning && p.hp && (urgent || time - this.lastSave >= 650)) {
      this.lastSave = time;
      const json = JSON.stringify(p);
      if (this.saved !== json) {
        this.saved = json;
        this.saves.save(p).catch(() => {
          this.warning = 'Falha ao salvar · sessão temporária';
        });
      }
    }
  }
}
