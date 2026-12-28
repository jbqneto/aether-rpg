import Phaser from 'phaser';
import type { InputPort } from './application/input';
import type { SessionOutputPort } from './application/session';
import { WorldScene } from './scenes/WorldScene';

export function createGame(
  parent: HTMLElement,
  input: InputPort,
  output: SessionOutputPort
): Phaser.Game {
  return new Phaser.Game({
    type: Phaser.CANVAS,
    parent,
    backgroundColor: '#172720',
    scale: { mode: Phaser.Scale.RESIZE, expandParent: false, width: '100%', height: '100%' },
    render: { antialias: true, roundPixels: true },
    scene: [new WorldScene(input, output)]
  });
}
