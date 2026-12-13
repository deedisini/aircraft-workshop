import { expect, test, type Page, type Locator } from '@playwright/test';

const button = (page: Page, name: string) =>
  page.getByRole('button', { name, exact: true });
const divider = (page: Page, name: string) =>
  page.getByRole('separator', { name, exact: true });
const width = (page: Page, id: string) =>
  page.locator('#' + id).evaluate((el) => el.clientWidth);
const height = (page: Page, id: string) =>
  page.locator('#' + id).evaluate((el) => el.clientHeight);

async function resize(page: Page, name: string, dx: number, dy = 0) {
  const box = (await divider(page, name).boundingBox())!;
  const x = box.x + box.width / 2,
    y = box.y + box.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + dx, y + dy, { steps: 5 });
  await page.mouse.up();
}

async function drag(
  page: Page,
  from: Locator,
  to: Locator,
  cue: string,
  offset?: number,
) {
  const source = (await from.boundingBox())!;
  const target = (await to.boundingBox())!;
  await page.mouse.move(
    source.x + source.width / 2,
    source.y + source.height / 2,
  );
  await page.mouse.down();
  await page.mouse.move(
    target.x + target.width / 2,
    target.y + (offset ?? target.height / 2),
    { steps: 10 },
  );
  await expect(page.locator('.organize-hint')).toContainText(cue);
  await page.mouse.up();
}

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await expect(button(page, 'Move Main wing')).toBeVisible();
});

test('drop before, attach, detach, undo and reopen a saved hierarchy', async ({
  page,
}) => {
  const grip = button(page, 'Move Vertical tail');
  const rows = page.locator('.component-select');
  const parent = page.locator('#parent-component option:checked');
  await drag(
    page,
    grip,
    button(page, 'Main wing'),
    'Place before Main wing',
    3,
  );
  await expect(rows).toHaveText([
    'Fuselage',
    'Vertical tail',
    'Main wing',
    'Horizontal tail',
    'Cockpit',
  ]);
  await drag(
    page,
    grip,
    button(page, 'Horizontal tail'),
    'Attach to Horizontal tail',
  );
  await expect(parent).toHaveText('Horizontal tail');
  await expect(page.getByRole('spinbutton', { name: /^X / })).toHaveValue(
    '-0.5',
  );
  await drag(
    page,
    grip,
    page.getByText('Aircraft root', { exact: true }),
    'Move to aircraft root',
  );
  await expect(parent).toHaveText('Aircraft origin');
  await expect(page.getByRole('spinbutton', { name: /^X / })).toHaveValue('6');
  await button(page, 'Undo').click();
  await expect(parent).toHaveText('Horizontal tail');
  await button(page, 'Save').click();
  await expect(page.locator('.save-status')).toHaveText('Saved locally');
  await page.reload();
  await button(page, 'Vertical tail').click();
  await expect(parent).toHaveText('Horizontal tail');
  await drag(
    page,
    button(page, 'Move Horizontal tail'),
    button(page, 'Vertical tail'),
    'own children',
  );
  await expect(page.getByRole('alert')).toContainText('own children');
  await expect(button(page, 'Undo')).toBeDisabled();
  await button(page, 'Lock Vertical tail').click();
  await expect(button(page, 'Move Vertical tail')).toBeDisabled();
  await expect(button(page, 'Move Horizontal tail')).toBeDisabled();
});

test('keyboard moves can be cancelled, committed and reversed', async ({
  page,
}) => {
  const grip = button(page, 'Move Vertical tail');
  const rows = page.locator('.component-select');
  await grip.press('Space');
  await page.keyboard.press('ArrowUp');
  await page.keyboard.press('Escape');
  await expect(button(page, 'Undo')).toBeDisabled();
  await grip.press('Space');
  for (const cue of [
    'Place after Horizontal tail',
    'Attach to Horizontal tail',
    'Place before Horizontal tail',
  ]) {
    await page.keyboard.press('ArrowUp');
    await expect(page.locator('.organize-hint')).toHaveText(cue);
  }
  await page.keyboard.press('Space');
  await expect(rows.nth(2)).toHaveText('Vertical tail');
  await button(page, 'Move selected up').click();
  await expect(rows.nth(1)).toHaveText('Vertical tail');
  await button(page, 'Move selected down').click();
  await expect(rows.nth(2)).toHaveText('Vertical tail');
  await button(page, 'Move selected to aircraft root').click();
  await expect(page.locator('#parent-component option:checked')).toHaveText(
    'Aircraft origin',
  );
  await expect(rows.last()).toHaveText('Vertical tail');
});

test('independent workspace dividers persist, lock and reset without editing the aircraft', async ({
  page,
}) => {
  const sidebar = 'Resize assembly sidebar';
  const before = await width(page, 'assembly');
  const right = await width(page, 'properties');
  const upper = await height(page, 'upper');
  await resize(page, sidebar, 60);
  expect(await width(page, 'assembly')).toBeGreaterThan(before + 50);
  await resize(page, 'Resize properties sidebar', -35);
  expect(await width(page, 'properties')).toBeGreaterThan(right + 25);
  await resize(page, 'Resize viewport rows', 0, 50);
  expect(await height(page, 'upper')).toBeGreaterThan(upper + 40);
  await resize(page, 'Resize top and front views', 50);
  await resize(page, 'Resize side and bottom views', -50);
  expect(await width(page, 'top')).toBeGreaterThan(await width(page, 'front'));
  expect(await width(page, 'side')).toBeLessThan(await width(page, 'bottom'));
  await divider(page, sidebar).press('ArrowRight');
  const changed = await width(page, 'assembly');
  expect(changed).toBeGreaterThan(before + 61);
  await button(page, 'Lock layout').click();
  await resize(page, sidebar, -70);
  expect(await width(page, 'assembly')).toBe(changed);
  await expect(button(page, 'Undo')).toBeDisabled();
  await button(page, 'Save').click();
  await expect(page.locator('.save-status')).toHaveText('Saved locally');
  await page.reload();
  await expect(divider(page, sidebar)).toHaveAttribute('aria-disabled', 'true');
  expect(await width(page, 'assembly')).toBe(changed);
  await button(page, 'Unlock layout').click();
  await button(page, 'Maximize Top view').click();
  await button(page, 'Restore Top view').click();
  expect(await width(page, 'top')).toBeGreaterThan(await width(page, 'front'));
  await button(page, 'Hide assembly panel').click();
  await expect(divider(page, sidebar)).toHaveCount(0);
  await button(page, 'Show assembly panel').click();
  expect(await width(page, 'assembly')).toBe(changed);
  await button(page, 'Reset layout').click();
  expect(await width(page, 'assembly')).toBe(before);
  expect(await height(page, 'upper')).toBe(upper);
  expect(await width(page, 'top')).toBe(await width(page, 'front'));
  await expect(page.locator('.save-status')).toHaveText('Saved locally');
});

test('corrupt layout settings fall back to a usable workspace', async ({
  page,
}) => {
  await page.evaluate(() =>
    localStorage.setItem('aircraft-workshop.layout.v1', 'invalid'),
  );
  await page.reload();
  await expect(page.locator('.layout-warning')).toContainText('Default sizes');
  await button(page, 'Dismiss layout notice').click();
  await expect(page.locator('.layout-warning')).toHaveCount(0);
  await button(page, 'Reset layout').click();
  await page.reload();
  await expect(page.locator('.layout-warning')).toHaveCount(0);
  await expect(page.locator('[data-view]')).toHaveCount(4);
});
