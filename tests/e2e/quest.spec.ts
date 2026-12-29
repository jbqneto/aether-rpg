import { expect, test } from '@playwright/test';

test('three conversations, forest mission, single reward across reload', async ({ page }, info) => {
  const touch = info.project.name === 'mobile';
  const cdp = touch ? await page.context().newCDPSession(page) : null;
  test.setTimeout(155000);
  await page.goto('/');
  const header = page.locator('header');
  const prompt = page.getByRole('status');
  const xy = page.getByTestId('coordinates');
  const press = (key = 'e') =>
    touch
      ? page.getByRole('button', { name: key === 'e' ? 'Interagir' : 'Atacar' }).tap()
      : page.keyboard.press(key);
  const at = async (area: string) =>
    expect(page.locator('.tracker strong')).toHaveText(area, { timeout: 10000 });
  async function go(axis: number, value: number) {
    const start = Number((await xy.innerText()).split(',')[axis]);
    const sign = Math.sign(value - start);
    if (Math.abs(value - start) < 18) return;
    const key = axis ? (sign > 0 ? 's' : 'w') : sign > 0 ? 'd' : 'a';
    const joy = cdp && (await page.getByTestId('joystick').boundingBox())!;
    const push = (type: 'touchStart' | 'touchMove', px: number) =>
      cdp!.send('Input.dispatchTouchEvent', {
        type,
        touchPoints: [
          {
            x: joy!.x + joy!.width / 2 + (axis ? 0 : sign * px),
            y: joy!.y + joy!.height / 2 + (axis ? sign * px : 0)
          }
        ]
      });
    const near = (px: number) =>
      page.waitForFunction(
        ([axis, value, sign, px]: number[]) => {
          const v = document.querySelector('[data-testid=coordinates]')!.textContent!.split(',');
          return (Number(v[axis!]) - value!) * sign! >= -px!;
        },
        [axis, value, sign, px],
        { timeout: 10000 }
      );
    const far = Math.abs(value - start) > 60;
    if (cdp) await push('touchStart', far ? 44 : 20);
    else await page.keyboard.down(key);
    try {
      // Slow down before the target (half stick, or guarding): under load the release arrives late and overshoots.
      if (far) await near(60);
      if (!cdp) await page.keyboard.down('Shift');
      else if (far) await push('touchMove', 20);
      await near(12);
    } finally {
      if (cdp) await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      else {
        await page.keyboard.up(key);
        await page.keyboard.up('Shift');
      }
    }
    await page.waitForTimeout(170);
  }
  const x = (value: number) => go(0, value),
    y = (value: number) => go(1, value);
  // Cross town on the lower street (open from y=431 to 494): a late release at y=350 hit the inn corner.
  const street = 450;
  async function use(label: string) {
    await expect(prompt).toContainText(label);
    await press();
  }
  // Portals have no button: standing still on them switches the area.
  async function cross(label: string) {
    await expect(prompt).toContainText(label);
    await expect(page.getByRole('button', { name: 'Interagir' })).toHaveCount(0);
  }
  async function talk(name: string, button: string) {
    await use('Falar com ' + name);
    const choice = page.getByRole('dialog', { name }).getByRole('button', { name: button });
    if (touch) await choice.tap();
    else await choice.click();
  }
  async function visit(name: string, button: string) {
    await y(356);
    await cross(name === 'Maela' ? 'Casa de Maela' : 'Pousada');
    await at(name === 'Maela' ? 'Casa de Maela' : 'Pousada');
    await y(180);
    await talk(name, button);
  }
  async function leave() {
    await y(267);
    await cross('Vila');
    await at('Vila do Cobre');
    await y(street);
  }
  async function battle(count: number) {
    for (let i = 0; i < 18; i++) {
      if ((await header.innerText()).includes(count === 4 ? '20/120' : 'Brotos ' + count + '/3')) return;
      await press('Space');
      await page.waitForTimeout(320);
    }
    await expect(header).toContainText(count === 4 ? '20/120' : 'Brotos ' + count + '/3');
  }
  async function collect(n: number) {
    await y(215);
    await use('Colher');
    await expect(header).toContainText(n === 3 ? 'Volte a Maela' : 'Ervas ' + n + '/3');
  }
  await at('Vila do Cobre');
  await x(532);
  await talk('Iren', 'Continuar');
  await y(street);
  await x(800);
  await visit('Tomas', 'Descansar');
  await leave();
  await x(224);
  await visit('Maela', 'Aceitar missão');
  await expect(header).toContainText('Ervas 0/3');
  await leave();
  await x(512);
  await y(96);
  await cross('Bosque');
  await at('Bosque do Orvalho');
  await y(575);
  await battle(1);
  await y(318);
  await battle(2);
  await y(148);
  await use('Colher');
  await expect(header).toContainText('Ervas 1/3');
  await y(435);
  await x(240);
  await y(324);
  await battle(3);
  await collect(2);
  await y(435);
  await x(912);
  await y(325);
  await battle(4);
  await collect(3);
  await expect(header).toContainText('Volte a Maela');
  await y(435);
  await x(576);
  await y(742);
  await cross('Vila');
  await at('Vila do Cobre');
  await y(street);
  await x(224);
  await visit('Maela', 'Entregar ervas');
  await expect(header).toContainText('25 moedas');
  await expect(header).toContainText('Nv. 2');
  await page.getByRole('button', { name: /Recebido/ }).click();
  await page.reload();
  await at('Casa de Maela');
  await talk('Maela', 'Continuar');
  await expect(header).toContainText('25 moedas');
  await expect(header).toContainText('Tônico ×4');
});
