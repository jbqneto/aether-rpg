import { clampDirection } from '../domain/vector';
import type { Vector2 } from '../domain/vector';

export interface GameInput {
  readonly move: Vector2;
  readonly action: boolean;
  attack: boolean;
  defend: boolean;
  heal: boolean;
  paused: boolean;
  answer: 'yes' | 'no' | null;
}

export interface InputPort {
  read(): GameInput;
}

export type Direction = 'up' | 'down' | 'left' | 'right';

/** The scene consumes input without knowing whether it came from keys or touch. */
export class InputBuffer implements InputPort {
  private movement: Vector2 = { x: 0, y: 0 };
  private pendingAction = false;
  private enabled = true;
  private guard = false;
  private swing = false;
  private heal = false;
  private answer: GameInput['answer'] = null;

  defend(value: boolean) {
    this.guard = this.enabled && value;
  }
  attack() {
    this.swing = this.enabled;
  }
  drink() {
    this.heal = this.enabled;
  }
  reply(value: 'yes' | 'no') {
    if (this.enabled) this.answer = value;
  }

  setMovement(value: Vector2): void {
    if (this.enabled) this.movement = clampDirection(value);
  }

  triggerAction(): void {
    if (this.enabled) this.pendingAction = true;
  }

  setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    if (!enabled) this.reset();
  }

  reset(): void {
    this.guard = false;
    this.movement = { x: 0, y: 0 };
    this.pendingAction = this.swing = this.heal = false;
    this.answer = null;
  }

  read(): GameInput {
    const snapshot = {
      move: this.movement,
      action: this.pendingAction,
      attack: this.swing,
      defend: this.guard,
      heal: this.heal,
      paused: !this.enabled,
      answer: this.answer
    };
    this.pendingAction = this.swing = this.heal = false;
    this.answer = null;
    return snapshot;
  }
}

export function directionsToVector(directions: ReadonlySet<Direction>): Vector2 {
  return clampDirection({
    x: Number(directions.has('right')) - Number(directions.has('left')),
    y: Number(directions.has('down')) - Number(directions.has('up'))
  });
}

export interface InputStrategy {
  activate(): void;
  deactivate(): void;
}
