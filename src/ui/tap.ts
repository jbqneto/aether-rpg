import type { PointerEvent } from 'react';

/** O navegador só gera `click` para o primeiro dedo. Os demais acionam o botão ao soltar. */
export const secondTap = (run: () => void) => (e: PointerEvent<HTMLButtonElement>) => {
  if (e.pointerType === 'touch' && !e.isPrimary && !e.currentTarget.disabled) run();
};
