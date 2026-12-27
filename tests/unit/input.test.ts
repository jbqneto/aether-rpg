import { describe, expect, it } from 'vitest';
import { InputBuffer, directionsToVector } from '../../src/game/application/input';
import { clampDirection } from '../../src/game/domain/vector';

describe('movement', () => {
  it('normalizes diagonal movement', () => {
    const move = directionsToVector(new Set(['up', 'right']));
    expect(Math.hypot(move.x, move.y)).toBeCloseTo(1);
    expect(move.y).toBeLessThan(0);
  });
  it('preserves analog magnitude', () => {
    expect(clampDirection({ x: 0.25, y: 0 })).toEqual({ x: 0.25, y: 0 });
  });
  it('cancels opposite directions', () => {
    expect(directionsToVector(new Set(['up', 'down']))).toEqual({ x: 0, y: 0 });
  });
});

describe('input buffer', () => {
  it('consumes an action only once', () => {
    const input = new InputBuffer();
    input.triggerAction();
    expect(input.read().action).toBe(true);
    expect(input.read().action).toBe(false);
  });
  it('clears and blocks input when disabled', () => {
    const input = new InputBuffer();
    input.setMovement({ x: 1, y: 0 });
    input.triggerAction();
    input.setEnabled(false);
    input.setMovement({ x: 1, y: 0 });
    input.triggerAction();
    expect(input.read()).toEqual({
      move: { x: 0, y: 0 },
      action: false,
      attack: false,
      defend: false,
      heal: false,
      paused: true,
      answer: null
    });
    input.setEnabled(true);
    input.setMovement({ x: 1, y: 0 });
    expect(input.read().move.x).toBe(1);
  });
});
