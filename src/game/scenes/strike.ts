/** Só desenho: a posição, o alcance e os tempos do golpe continuam em Combat. Tempos em segundos. */
const clamp = (v: number) => Math.min(1, Math.max(0, v));

/** Quadro do preparo (0 a 2): recolhe no primeiro quarto e segura a pose até o golpe. */
export const windupFrame = (progress: number) => Math.min(2, progress * 8);

/** `glide`: quanto do salto já foi percorrido; `push`: avanço além da posição real; `squash`: achatamento do pouso. */
export function strike(sinceImpact: number) {
  const out = clamp(sinceImpact / 0.07);
  const back = clamp((sinceImpact - 0.12) / 0.13);
  const glide = 1 - (1 - out) ** 2;
  return {
    glide,
    push: glide * (1 - back * back * (3 - 2 * back)),
    squash: 0.1 * Math.sin(Math.PI * clamp((sinceImpact - 0.17) / 0.2))
  };
}
