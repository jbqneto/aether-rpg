import { expect, it } from 'vitest';
import { strike, windupFrame } from '../../src/game/scenes/strike';

it('recolhe rápido e segura o preparo até o golpe', () => {
  expect(windupFrame(0)).toBe(0);
  expect([0.25, 0.6, 1].map(windupFrame)).toEqual([2, 2, 2]);
});
it('avança só no golpe, volta à posição real e desfaz o achatamento', () => {
  expect(strike(0)).toEqual({ glide: 0, push: 0, squash: 0 });
  expect(strike(0.1)).toEqual({ glide: 1, push: 1, squash: 0 });
  expect(strike(0.25).push).toBe(0);
  expect(strike(0.27).squash).toBeCloseTo(0.1);
  expect(strike(0.5).glide).toBe(1);
  expect(strike(0.5).push).toBe(0);
  expect(strike(0.5).squash).toBeCloseTo(0);
});
