export const portalSeconds = 1.2;

/** Tempo parado sobre um portal: acumula enquanto o herói espera e zera em qualquer outro caso. */
export function holdPortal(held: number, dt: number, waiting: boolean) {
  return waiting ? Math.min(portalSeconds, held + dt) : 0;
}
