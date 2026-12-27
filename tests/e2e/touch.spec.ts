import { expect, test } from '@playwright/test';

test('move and guard together, cancel and rotate without stuck input', async ({
  page,
  context
}, info) => {
  test.skip(info.project.name !== 'mobile');
  await page.goto('/');
  const xy = page.getByTestId('coordinates');
  await expect(page.locator('header')).toBeVisible({ timeout: 15000 });
  const session = await context.newCDPSession(page);
  const joy = (await page.getByTestId('joystick').boundingBox())!;
  const shield = (await page.getByRole('button', { name: 'Defender' }).boundingBox())!;
  const stick = { id: 1, x: joy.x + joy.width * 0.2, y: joy.y + joy.height / 2 };
  const guard = { id: 2, x: shield.x + 30, y: shield.y + 30 };
  const start = () =>
    session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [stick, guard] });
  const before = await xy.textContent();
  await start();
  await expect(page.locator('header')).toContainText('Guarda');
  await expect(xy).not.toHaveText(before!);
  await session.send('Input.dispatchTouchEvent', { type: 'touchCancel', touchPoints: [] });
  await expect(page.locator('header')).toContainText('Vigor');
  const stopped = await xy.textContent();
  await page.waitForTimeout(300);
  await expect(xy).toHaveText(stopped!);
  await start();
  await expect(page.locator('header')).toContainText('Guarda');
  await page.setViewportSize({ width: 393, height: 873 });
  await expect(page.getByTestId('orientation-overlay')).toBeVisible();
  await session.send('Input.dispatchTouchEvent', { type: 'touchCancel', touchPoints: [] });
  await page.setViewportSize({ width: 873, height: 393 });
  await expect(page.locator('header')).toContainText('Vigor');
  await session.detach();
});
