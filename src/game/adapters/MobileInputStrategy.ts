import type { InputBuffer, InputStrategy } from '../application/input';
import type { Vector2 } from '../domain/vector';

export class MobileInputStrategy implements InputStrategy {
  private active = false;
  constructor(private readonly input: InputBuffer) {}

  activate(): void {
    this.active = true;
    window.addEventListener('blur', this.stop);
    document.addEventListener('visibilitychange', this.stop);
  }

  deactivate(): void {
    this.active = false;
    window.removeEventListener('blur', this.stop);
    document.removeEventListener('visibilitychange', this.stop);
    this.input.reset();
  }

  move(direction: Vector2): void {
    if (this.active) this.input.setMovement(direction);
  }

  attack() {
    if (this.active) this.input.attack();
  }
  defend(value: boolean) {
    if (this.active) this.input.defend(value);
  }
  action(): void {
    if (this.active) this.input.triggerAction();
  }

  stop = (): void => {
    this.input.reset();
  };
}
