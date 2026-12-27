import Phaser from 'phaser';
import meta from './meta.json';

const { frameWidth, frameHeight, frameCount, pivot, recommendedRenderScale: scale, stride } = meta;
const step = stride.worldPxPerCycle / frameCount;
const phase = document.querySelector('#phase');
const pause = document.querySelector('#pause');
let distance = 0,
  running = true;

function play(active) {
  running = active;
  pause.textContent = running ? 'Pausar' : 'Retomar';
}
pause.onclick = () => play(!running);
document.querySelector('#next').onclick = () => {
  play(false);
  distance = (Math.floor(distance / step) + 1) * step;
};

class Walk extends Phaser.Scene {
  preload() {
    this.load.image('path', '/assets/tilesets/dirt.png');
    this.load.image('grass', '/assets/tilesets/grass.png');
    this.load.image('well', '/assets/props/well.png');
    this.load.spritesheet('walk', './' + meta.file, { frameWidth, frameHeight });
  }
  create() {
    const { width, height } = this.scale;
    const zoom = height >= 620 ? 2 : 1;
    const x = width / 2,
      y = height / 2 + 32 * zoom;
    this.ground = this.add.tileSprite(x, height / 2, width, height, 'grass').setTileScale(zoom);
    this.path = this.add.tileSprite(x, height / 2, 144 * zoom, height, 'path').setTileScale(zoom);
    this.well = this.add.image(x - 112 * zoom, y, 'well').setScale(zoom);
    this.add.ellipse(x, y - 2 * zoom, 34 * zoom, 10 * zoom, 0x211c14, 0.37);
    this.hero = this.add
      .image(x, y, 'walk', 0)
      .setOrigin(pivot.x / frameWidth, pivot.y / frameHeight)
      .setScale(scale * zoom);
    this.zoom = zoom;
    this.base = y;
  }
  update(_, dt) {
    if (running) distance += (stride.worldSpeedPxPerSec * Math.min(dt, 50)) / 1000;
    const index = Math.floor(distance / step) % frameCount;
    this.path.tilePositionY = this.ground.tilePositionY = distance;
    this.well.y = this.base + (160 - ((distance + 160) % 320)) * this.zoom;
    if (this.index !== index) {
      this.index = index;
      this.hero.setFrame(index);
      phase.textContent =
        'Quadro ' + index + ' / 7 · ' + this.zoom + '× · ' + stride.worldSpeedPxPerSec + ' px/s';
      phase.dataset.frame = index;
    }
  }
}

new Phaser.Game({
  type: Phaser.CANVAS,
  width: innerWidth,
  height: innerHeight,
  render: { pixelArt: false, antialias: true },
  scene: Walk,
  audio: { noAudio: true }
});
