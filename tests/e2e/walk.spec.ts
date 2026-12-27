import { expect, test } from '@playwright/test';
import meta from '../../docs/art/pilot/meta.json' with { type: 'json' };

test('south walk pilot cycles in Phaser and stops at the current pose', async ({ page }) => {
  expect([meta.frameWidth, meta.frameHeight, meta.frameCount]).toEqual([192, 192, 8]);
  expect(meta.pivot).toEqual({ x: 96, y: 156 });
  expect(meta.contactFrameIndices).toEqual([0, 4]);
  expect(meta.handedness.mirrored).toBe(false);
  await page.goto('/docs/art/pilot/');
  const sample = await page.evaluate(async ({ file, frameWidth: w, frameHeight: h, frameCount: n }) => {
    const texture = new Image();
    texture.src = file;
    await texture.decode();
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
    const cells = [];
    for (let i = 0; i < n; i++) {
      ctx.clearRect(0, 0, w, h);
      ctx.drawImage(texture, i * w, 0, w, h, 0, 0, w, h);
      const rgba = ctx.getImageData(0, 0, w, h).data;
      let edge = false,
        sole = -1;
      // South only. At push-off the other boot crosses x=95. Exclude it and the sword.
      const footX = i < 4 ? 86 : 105;
      const left = footX - 7,
        right = footX + 7;
      for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++) {
          if (rgba[(y * w + x) * 4 + 3]! < 151) continue;
          if (x < 4 || x >= w - 4 || y < 4 || y >= h - 4) edge = true;
          if (x >= left && x <= right) sole = y;
        }
      let total = 0,
        pixels = 0;
      for (let y = sole - 2; y <= sole; y++) {
        for (let x = left; x <= right; x++) {
          if (rgba[(y * w + x) * 4 + 3]! >= 151) {
            total += x;
            pixels++;
          }
        }
      }
      cells.push({ edge, sole, center: total / pixels });
    }
    return { size: [texture.width, texture.height], cells };
  }, meta);
  expect(sample.size).toEqual([1536, 192]);
  for (const cell of sample.cells) {
    expect(cell.edge).toBe(false);
    expect(cell.sole).toBeGreaterThan(120);
  }
  for (const start of meta.contactFrameIndices) {
    const support = sample.cells
      .slice(start, start + 4)
      .map(
        ({ sole }, i) =>
          (sole - meta.pivot.y) * meta.recommendedRenderScale +
          (i * meta.stride.worldPxPerCycle) / meta.frameCount
      );
    const lateral = sample.cells
      .slice(start, start + 4)
      .map(({ center }) => center * meta.recommendedRenderScale);
    const spread = (values: number[]) => Math.max(...values) - Math.min(...values);
    console.log('South walk, world drift x/y', spread(lateral), spread(support));
    expect(spread(support)).toBeLessThanOrEqual(1);
    expect(spread(lateral)).toBeLessThanOrEqual(1);
  }
  const phase = page.locator('#phase');
  await expect(phase).toHaveAttribute('data-frame', /^[0-7]$/);
  await page.waitForFunction(() => {
    const node = document.getElementById('phase')!;
    const seen = new Set<number>();
    let wraps = 0;
    let last = -1;
    return new Promise<boolean>((resolve) => {
      const observe = new MutationObserver(() => {
        const frame = Number(node.dataset.frame);
        if (frame < last) wraps++;
        seen.add(frame);
        last = frame;
        if (wraps >= 2 && seen.size === 8) {
          observe.disconnect();
          resolve(true);
        }
      });
      observe.observe(node, { attributes: true });
    });
  });
  await page.getByRole('button', { name: 'Pausar' }).click();
  const paused = Number(await phase.getAttribute('data-frame'));
  await page.waitForTimeout(300);
  await expect(phase).toHaveAttribute('data-frame', String(paused));
  await page.getByRole('button', { name: 'Avançar quadro' }).click();
  await expect(phase).toHaveAttribute('data-frame', String((paused + 1) % 8));
  await page.getByRole('button', { name: 'Retomar' }).click();
  await expect(phase).not.toHaveAttribute('data-frame', String((paused + 1) % 8));
});
