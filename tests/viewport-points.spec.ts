import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.goto('/');
});

test('aircraft context includes parent offsets and uses the shared snapping settings', async ({
  page,
}) => {
  const button = (name: string) =>
    page.getByRole('button', { name, exact: true });
  const x = page.getByRole('spinbutton', {
    name: 'X · Fore / aft',
    exact: true,
  });
  await x.fill('5');
  await x.press('Enter');
  await button('Main wing').click();
  await button('Edit points in Top view').click();
  const view = page.getByRole('region', { name: 'Top viewport', exact: true });
  await view
    .getByLabel('Selected point in Top view', { exact: true })
    .selectOption('1');
  await button('Point tools').click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Grid spacing', { exact: true }).selectOption('0.5');
  for (const name of ['Local axes', 'Align points']) {
    const toggle = dialog.getByRole('button', { name, exact: true });
    if ((await toggle.getAttribute('aria-pressed')) === 'true')
      await toggle.click();
  }
  await dialog.getByRole('button', { name: 'Done', exact: true }).click();
  const expected = await page.locator('[data-view=top]').evaluate((svg) => {
    const matrix = (
      svg.querySelector(':scope > g > g:last-child') as SVGGraphicsElement
    ).getScreenCTM()!;
    const point = new DOMPoint(11, 4.1).matrixTransform(matrix);
    return { x: point.x, y: point.y, scale: matrix.a };
  });
  const marker = view.getByRole('button', { name: 'Point 2', exact: true });
  const box = (await marker.boundingBox())!;
  expect(box.x + box.width / 2).toBeCloseTo(expected.x, 0);
  expect(box.y + box.height / 2).toBeCloseTo(expected.y, 0);
  await marker.hover();
  await page.mouse.down();
  await page.mouse.move(expected.x + 0.31 * expected.scale, expected.y, {
    steps: 4,
  });
  await expect(view.locator('.snap-cue')).toHaveText('Metric grid');
  await page.mouse.up();
  await page.locator('.point-properties summary').click();
  await expect(
    page.getByRole('spinbutton', { name: 'Point 2 Y', exact: true }),
  ).toHaveValue('11.5');
});

test('viewport points follow cameras, drag in meters and undo as one gesture', async ({
  page,
}) => {
  const button = (name: string) =>
    page.getByRole('button', { name, exact: true });
  const view = page.getByRole('region', { name: 'Top viewport', exact: true });
  await button('Edit points in Top view').click();
  await page.locator('.point-properties summary').click();
  const coordinate = page.getByRole('spinbutton', {
    name: 'Point 3 Y',
    exact: true,
  });
  await expect(coordinate).toHaveValue('1.3');
  await button('Zoom in Top view').click();
  await page.locator('[data-view=top]').press('ArrowRight');
  const marker = view.getByRole('button', { name: 'Point 3', exact: true });
  const projected = await page.locator('[data-view=top]').evaluate((svg) => {
    const g = svg.querySelector(
      ':scope > g > g:last-child',
    ) as SVGGraphicsElement;
    const matrix = g.getScreenCTM()!;
    const point = new DOMPoint(1.3, -5.4).matrixTransform(matrix);
    return { x: point.x, y: point.y, scale: matrix.a };
  });
  const box = (await marker.boundingBox())!;
  expect(box.x + box.width / 2).toBeCloseTo(projected.x, 0);
  expect(box.y + box.height / 2).toBeCloseTo(projected.y, 0);
  await marker.hover();
  await page.keyboard.down('Alt');
  await page.mouse.down();
  await page.mouse.move(projected.x + 25, projected.y, { steps: 5 });
  await page.mouse.up();
  await page.keyboard.up('Alt');
  expect(Number(await coordinate.inputValue())).toBeCloseTo(
    1.3 + 25 / projected.scale,
    2,
  );
  await button('Undo').click();
  await expect(coordinate).toHaveValue('1.3');
  await expect(button('Undo')).toBeDisabled();
  await button('Maximize Top view').click();
  await expect(button('Edit points in Top view')).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await expect(marker).toBeVisible();
  await button('Restore Top view').click();
  await button('Pan Top view').click();
  expect(
    await marker.evaluate((el) => getComputedStyle(el).pointerEvents),
  ).toBe('none');
});

test('all four viewports edit the shared body with locks and hidden parts respected', async ({
  page,
}) => {
  const button = (name: string) =>
    page.getByRole('button', { name, exact: true });
  await page.locator('.point-properties summary').click();
  for (const label of ['Top', 'Front', 'Left side', 'Bottom']) {
    await button(`Edit points in ${label} view`).click();
    const view = page.getByRole('region', {
      name: `${label} viewport`,
      exact: true,
    });
    await view
      .getByRole('button', { name: 'Point 3', exact: true })
      .press('Shift+ArrowRight');
  }
  await expect(
    page.getByRole('spinbutton', { name: 'Point 3 Y', exact: true }),
  ).toHaveValue('1.4');
  await expect(
    page.getByRole('spinbutton', { name: 'Point 3 X', exact: true }),
  ).toHaveValue('-5.3');
  await button('Lock Fuselage').click();
  for (const label of ['Top', 'Front', 'Left side', 'Bottom'])
    await expect(button(`Edit points in ${label} view`)).toBeDisabled();
  await expect(page.locator('.viewport-point-editor')).toHaveCount(0);
  await button('Unlock Fuselage').click();
  await button('Hide Fuselage').click();
  await expect(button('Edit points in Top view')).toBeDisabled();
  await button('Show Fuselage').click();
  await button('Save').click();
  await expect(page.locator('.save-status')).toHaveText('Saved locally');
  await page.reload();
  await page.locator('.point-properties summary').click();
  await expect(
    page.getByRole('spinbutton', { name: 'Point 3 Y', exact: true }),
  ).toHaveValue('1.4');
});

test('the point menu keeps part focus and offers every aircraft view with sliders and snapping', async ({
  page,
}) => {
  const button = (name: string) =>
    page.getByRole('button', { name, exact: true });
  await button('Main wing').click();
  await button('Edit points in Bottom view').click();
  await button('Point tools').click();
  const dialog = page.getByRole('dialog');
  const mode = dialog.getByLabel('Editing view', { exact: true });
  await expect(mode).toHaveValue('bottom');
  for (const value of ['part', 'top', 'front', 'side', 'bottom']) {
    await mode.selectOption(value);
    await expect(
      dialog.getByRole('button', { name: 'Point 2', exact: true }),
    ).toBeVisible();
  }
  await dialog.getByLabel('Selected point', { exact: true }).selectOption('1');
  await dialog
    .getByRole('button', { name: 'Point 2', exact: true })
    .press('ArrowLeft');
  await expect(
    dialog.getByRole('spinbutton', { name: 'Point 2 Y', exact: true }),
  ).toHaveValue('11.01');
  await dialog.getByRole('button', { name: 'Add point', exact: true }).click();
  await expect(
    dialog.getByRole('button', { name: 'Point 5', exact: true }),
  ).toBeVisible();
  await dialog
    .getByRole('button', { name: 'Remove point', exact: true })
    .click();
  await expect(
    dialog.getByRole('button', { name: 'Point 5', exact: true }),
  ).toHaveCount(0);
  const snap = dialog.getByRole('button', { name: 'Snap', exact: true });
  const enabled = await snap.getAttribute('aria-pressed');
  await dialog.getByRole('button', { name: 'Point 2', exact: true }).press('s');
  await expect(snap).not.toHaveAttribute('aria-pressed', enabled!);
  await dialog.getByRole('button', { name: 'Point 2', exact: true }).press('s');
  await expect(snap).toHaveAttribute('aria-pressed', enabled!);
  await snap.click();
  await expect(snap).not.toHaveAttribute('aria-pressed', enabled!);
  await dialog.getByRole('button', { name: 'Done', exact: true }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await button('Edit points').click();
  await expect(mode).toHaveValue('part');
  await page.keyboard.press('Escape');
});
