import { expect, test } from '@playwright/test';

test('launches the village', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByTestId('game-host').locator('canvas')).toBeVisible();
  await expect(page.getByTestId('coordinates')).not.toHaveText('Carregando…');
});

test('desktop accepts keyboard movement', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop');
  await page.goto('/');
  const coordinates = page.getByTestId('coordinates');
  await expect(coordinates).not.toHaveText('Carregando…');
  const before = await coordinates.textContent();
  await page.keyboard.down('KeyD');
  try {
    await expect(coordinates).not.toHaveText(before ?? '');
  } finally {
    await page.keyboard.up('KeyD');
  }
});

test('mobile landscape exposes touch controls and blocks portrait', async ({
  page,
  context
}, testInfo) => {
  test.skip(testInfo.project.name !== 'mobile');
  await page.goto('/');
  await expect(page.getByTestId('mobile-controls')).toBeVisible();
  const joystick = page.getByTestId('joystick');
  const box = await joystick.boundingBox();
  if (!box) throw new Error('Joystick not visible');
  const session = await context.newCDPSession(page);
  const coordinates = page.getByTestId('coordinates');
  await expect(coordinates).not.toHaveText('Carregando…');
  const before = await coordinates.textContent();
  const point = { x: Math.round(box.x + box.width * 0.83), y: Math.round(box.y + box.height / 2) };
  await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [point] });
  try {
    await expect(coordinates).not.toHaveText(before ?? '');
  } finally {
    await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await session.detach();
  }
  await page.setViewportSize({ width: 393, height: 873 });
  await expect(page.getByTestId('orientation-overlay')).toBeVisible();
  await expect(page.getByTestId('mobile-controls')).toHaveCount(0);
  await page.setViewportSize({ width: 873, height: 393 });
  await expect(page.getByTestId('mobile-controls')).toBeVisible();
});

test('keeps an incompatible save intact while allowing a temporary session', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop');
  await page.goto('/');
  await expect(page.locator('header')).toBeVisible();
  const slot = async (seed: boolean) =>
    page.evaluate(async (write) => {
      const db = await new Promise<IDBDatabase>((resolve, reject) => {
        const request = indexedDB.open('aether', 1);
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });
      const tx = db.transaction('slots', 'readwrite');
      const slots = tx.objectStore('slots');
      if (write) slots.put({ schemaVersion: 99 }, 'main');
      const saved = slots.get('main');
      await new Promise<void>((resolve, reject) => {
        tx.oncomplete = () => resolve();
        tx.onabort = () => reject(tx.error);
      });
      db.close();
      return saved.result;
    }, seed);
  await page.waitForTimeout(800);
  await slot(true);
  await page.reload();
  await expect(page.getByRole('alert')).toContainText('sessão temporária');
  await page.keyboard.down('KeyD');
  await expect(page.getByTestId('coordinates')).not.toHaveText('512, 402');
  await page.keyboard.up('KeyD');
  await page.waitForTimeout(800);
  expect(await slot(false)).toEqual({ schemaVersion: 99 });
});
