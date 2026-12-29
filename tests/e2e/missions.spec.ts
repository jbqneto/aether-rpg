import { expect, test, type Page } from '@playwright/test';

const first = {
  id: 'first-dew',
  status: 'completed',
  picked: ['west', 'north', 'east'],
  kills: ['root-0', 'root-1', 'root-2']
};
const stones = { id: 'warm-stones', status: 'accepted', picked: [] as string[], kills: [] };

/** Começa no ponto que interessa: grava um save válido antes de abrir o jogo. */
async function start(page: Page, area: string, x: number, y: number, quest: object, coins: number) {
  await page.goto('/assets/manifest.json');
  const data = { area, x, y, hp: 100, level: 1, xp: 0, coins, quest, respawn: {},
    item: { id: 'bag-1', templateId: 'dew', count: 2 } };
  await page.evaluate(
    (save) =>
      new Promise<void>((done, fail) => {
        const r = indexedDB.open('aether', 1);
        r.onupgradeneeded = () => r.result.createObjectStore('slots');
        r.onerror = () => fail(r.error);
        r.onsuccess = () => {
          const tx = r.result.transaction('slots', 'readwrite');
          tx.objectStore('slots').put(save, 'main');
          tx.oncomplete = () => {
            r.result.close();
            done();
          };
        };
      }),
    { schemaVersion: 1, contentVersion: 'dew-1', slotId: 'main', savedAt: '', data }
  );
  await page.goto('/');
  await expect(page.locator('header')).toBeVisible({ timeout: 15000 });
}
const interact = (page: Page, project: string) =>
  project === 'mobile' ? page.getByRole('button', { name: 'Interagir' }).tap() : page.keyboard.press('e');

test('accepts the second mission from Tomas and keeps it after reload', async ({ page }, info) => {
  await start(page, 'inn', 224, 180, first, 25);
  const tracker = page.locator('.tracker');
  await expect(tracker).toContainText('Procure Tomas');
  await interact(page, info.project.name);
  await page.getByRole('dialog', { name: 'Tomas' }).getByRole('button', { name: 'Aceitar missão' }).click();
  await expect(tracker).toContainText('Cães de musgo 0/2');
  await page.waitForTimeout(800);
  await page.reload();
  await expect(tracker).toContainText('Despensa vazia', { timeout: 15000 });
  await expect(tracker).toContainText('Cães de musgo 0/2');
});
for (const [from, x, to, name, arrival] of [
  ['forest', 1070, 'deep-forest', 'Mata Funda', '136, 384'],
  ['deep-forest', 80, 'forest', 'Bosque do Orvalho', '1016, 384']
] as const)
  test(`crosses from ${from} to ${to}`, async ({ page }) => {
    await start(page, from, x, 384, stones, 55);
    await expect(page.locator('.tracker strong')).toHaveText(name, { timeout: 10000 });
    await expect(page.getByTestId('coordinates')).toHaveText(arrival);
  });
test('examines a marker in the deep forest', async ({ page }, info) => {
  await start(page, 'deep-forest', 1030, 640, stones, 55);
  await expect(page.getByRole('status')).toContainText('Examinar marco');
  await interact(page, info.project.name);
  await expect(page.locator('.tracker')).toContainText('Marcos 1/3');
});
