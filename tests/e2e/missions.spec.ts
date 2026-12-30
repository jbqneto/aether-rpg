import { expect, test, type Page } from '@playwright/test';

const first = {
  id: 'first-dew',
  status: 'completed',
  picked: ['west', 'north', 'east'],
  kills: ['root-0', 'root-1', 'root-2']
};
const stones = { id: 'warm-stones', status: 'accepted', picked: [] as string[], kills: [] };

/** Começa no ponto que interessa: grava um save válido antes de abrir o jogo. */
async function start(page: Page, area: string, x: number, y: number, quest: object, coins: number, hp = 100) {
  await page.goto('/assets/manifest.json');
  const data = { area, x, y, hp, level: 1, xp: 0, coins, quest, respawn: {},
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
test('shows the thread to Tomas and then to Iren', async ({ page }, info) => {
  const thread = { id: 'drawer-thread', status: 'accepted', picked: [], kills: [] };
  await start(page, 'inn', 224, 180, thread, 190);
  const tracker = page.locator('.tracker');
  await expect(tracker).toContainText('Mostrar o fio a Tomas 0/1');
  await interact(page, info.project.name);
  await page.getByRole('dialog', { name: 'Tomas' }).getByRole('button', { name: 'Guardar o fio' }).click();
  await expect(tracker).toContainText('Mostrar o fio a Iren 0/1');
  await start(page, 'town', 576, 445, { ...thread, picked: ['tomas'] }, 190);
  await interact(page, info.project.name);
  await page.getByRole('dialog', { name: 'Iren' }).getByRole('button', { name: 'Guardar o fio' }).click();
  await expect(tracker).toContainText('Volte a Maela');
});
test('takes the tonic and interacts with the thumb still on the stick', async ({ page, context }, info) => {
  test.skip(info.project.name !== 'mobile');
  await start(page, 'deep-forest', 1030, 640, stones, 55, 50);
  const cdp = await context.newCDPSession(page);
  const spot = async (id: number, selector: string) => {
    const box = (await page.locator(selector).boundingBox())!;
    return { id, x: box.x + box.width / 2, y: box.y + box.height / 2 };
  };
  const send = (type: 'touchStart' | 'touchEnd', ...touchPoints: object[]) =>
    cdp.send('Input.dispatchTouchEvent', { type, touchPoints: touchPoints as { x: number; y: number }[] });
  const thumb = await spot(1, '.joystick');
  await send('touchStart', thumb);
  for (const [selector, result] of [
    ['.tonic', '95/100'],
    ['.action-button.primary', 'Marcos 1/3']
  ] as const) {
    const finger = await spot(2, selector);
    await send('touchStart', thumb, finger);
    await send('touchEnd', finger);
    await expect(page.locator('header')).toContainText(result);
  }
  await send('touchEnd');
});
