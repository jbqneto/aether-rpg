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

for (const [width, height] of [[873, 393], [1280, 720]] as const) {
  test(`fills landscape after rotation at ${width}×${height}`, async ({ page, context }, info) => {
    await page.setViewportSize({ width: height, height: width });
    await page.goto('/');
    const canvas = page.locator('canvas');
    await expect(canvas).toHaveAttribute('width', String(height));
    await page.setViewportSize({ width, height });
    await expect(page.locator('header')).toBeVisible();
    await expect(canvas).toHaveAttribute('width', String(width));
    await expect(canvas).toHaveAttribute('height', String(height));
    expect(await canvas.boundingBox()).toEqual({ x: 0, y: 0, width, height });

    const boxes = await page.locator('.stats, .tracker, .joystick, .action-button, .prompt')
      .evaluateAll(nodes => nodes.map(node => node.getBoundingClientRect().toJSON()));
    for (const [i, box] of boxes.entries()) {
      expect(box.left >= 0 && box.top >= 0 && box.right <= width && box.bottom <= height).toBe(true);
      for (const other of boxes.slice(0, i)) {
        expect(box.right <= other.left || box.left >= other.right ||
          box.bottom <= other.top || box.top >= other.bottom).toBe(true);
      }
    }
    if (info.project.name !== 'mobile') return;

    // Observe the sword sweep drawn by WorldScene without exposing game state.
    await page.evaluate(() => {
      const arc = CanvasRenderingContext2D.prototype.arc;
      CanvasRenderingContext2D.prototype.arc = function (...args) {
        if (args[2] === 44) this.canvas.dataset.sweep = 'true';
        arc.apply(this, args);
      };
    });
    const session = await context.newCDPSession(page);
    const joy = (await page.getByTestId('joystick').boundingBox())!;
    const sword = page.getByRole('button', { name: 'Atacar' });
    const xy = page.getByTestId('coordinates');
    // The town is a safe area: walk to the forest gate and wait there for the automatic switch.
    await expect(sword).toBeDisabled();
    await session.send('Input.dispatchTouchEvent', {
      type: 'touchStart',
      touchPoints: [{ id: 1, x: joy.x + joy.width / 2, y: joy.y + 12 }]
    });
    await page.waitForFunction(
      () => Number(document.querySelector('[data-testid=coordinates]')!.textContent!.split(',')[1]) < 125
    );
    await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await expect(page.locator('.tracker strong')).toHaveText('Bosque do Orvalho');
    await expect(sword).toBeEnabled();
    const attack = (await sword.boundingBox())!;
    const before = await xy.textContent();
    await session.send('Input.dispatchTouchEvent', {
      type: 'touchStart',
      touchPoints: [
        { id: 1, x: joy.x + 20, y: joy.y + joy.height / 2 },
        { id: 2, x: attack.x + attack.width / 2, y: attack.y + attack.height / 2 }
      ]
    });
    await expect(canvas).toHaveAttribute('data-sweep', 'true');
    await expect(xy).not.toHaveText(before!);
    await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await session.detach();
  });
}

test('long press on the controls never opens the image menu', async ({ page }, info) => {
  test.skip(info.project.name !== 'mobile');
  await page.goto('/');
  const shield = page.getByRole('button', { name: 'Defender' });
  await expect(shield).toBeVisible();
  const result = await shield.evaluate((button) => {
    const { x, y, width, height } = button.getBoundingClientRect();
    const target = document.elementFromPoint(x + width / 2, y + height / 2)!;
    const event = new MouseEvent('contextmenu', { bubbles: true, cancelable: true });
    target.dispatchEvent(event);
    return { tag: target.tagName, prevented: event.defaultPrevented };
  });
  expect(result).toEqual({ tag: 'BUTTON', prevented: true });
});
