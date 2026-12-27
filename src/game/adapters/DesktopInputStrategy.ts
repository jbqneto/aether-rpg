import { directionsToVector } from '../application/input';
import type { Direction, InputBuffer, InputStrategy } from '../application/input';

const KEYS: Partial<Record<string, Direction>> = {
  KeyW: 'up',
  ArrowUp: 'up',
  KeyS: 'down',
  ArrowDown: 'down',
  KeyA: 'left',
  ArrowLeft: 'left',
  KeyD: 'right',
  ArrowRight: 'right'
};
const isAction = (code: string) => ['Space', 'KeyE', 'ShiftLeft', 'ShiftRight', 'KeyH'].includes(code);

export class DesktopInputStrategy implements InputStrategy {
  private readonly pressed = new Set<string>();

  constructor(private readonly input: InputBuffer) {}

  activate(): void {
    window.addEventListener('keydown', this.onDown);
    window.addEventListener('keyup', this.onUp);
    window.addEventListener('blur', this.onBlur);
    document.addEventListener('visibilitychange', this.onBlur);
  }

  deactivate(): void {
    window.removeEventListener('keydown', this.onDown);
    window.removeEventListener('keyup', this.onUp);
    window.removeEventListener('blur', this.onBlur);
    document.removeEventListener('visibilitychange', this.onBlur);
    this.onBlur();
  }

  private update(): void {
    this.input.defend(this.pressed.has('ShiftLeft') || this.pressed.has('ShiftRight'));
    const directions = new Set<Direction>();
    for (const key of this.pressed) {
      const direction = KEYS[key];
      if (direction) directions.add(direction);
    }
    this.input.setMovement(directionsToVector(directions));
  }

  private onDown = (event: KeyboardEvent): void => {
    const target = event.target;
    if (
      target instanceof HTMLElement &&
      (target.isContentEditable || target.closest('input, textarea, select, button'))
    )
      return;
    if (!KEYS[event.code] && !isAction(event.code)) return;
    event.preventDefault();
    if (event.repeat) return;
    if (KEYS[event.code] || event.code.startsWith('Shift')) {
      this.pressed.add(event.code);
      this.update();
    } else if (event.code === 'Space') this.input.attack();
    else if (event.code === 'KeyH') this.input.drink();
    else this.input.triggerAction();
  };

  private onUp = (event: KeyboardEvent): void => {
    if (!this.pressed.has(event.code)) return;
    this.pressed.delete(event.code);
    this.update();
  };

  private onBlur = (): void => {
    this.pressed.clear();
    this.input.reset();
  };
}
