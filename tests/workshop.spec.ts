import { readFile } from 'node:fs/promises';
import { expect, test, type Locator, type Page } from '@playwright/test';

async function setNumber(page: Page, label: string, value: string) {
  const field = page.getByRole('spinbutton', { name: label, exact: true });
  await field.fill(value);
  await field.press('Enter');
}

async function save(page: Page) {
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(page.locator('.save-status')).toHaveText('Saved locally');
}

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await expect(
    page.getByRole('main', { name: 'Aircraft design workspace' }),
  ).toBeVisible();
});

async function dragMarker(page: Page, marker: Locator, dx: number, dy: number) {
  await marker.hover();
  const box = await marker.boundingBox();
  if (!box) throw new Error('Missing outline marker');
  await page.mouse.down();
  await page.mouse.move(
    box.x + box.width / 2 + dx,
    box.y + box.height / 2 + dy,
    { steps: 6 },
  );
  await page.mouse.up();
}

test('viewport cameras pan and zoom independently and survive maximizing', async ({
  page,
}) => {
  const button = (name: string) =>
    page.getByRole('button', { name, exact: true });
  const top = page.locator('[data-view=top]');
  const front = page.locator('[data-view=front]');
  const frontBefore = await front.innerHTML();
  const transform = () =>
    top.locator(':scope > g').first().getAttribute('transform');
  const box = (await top.boundingBox())!;
  await page.mouse.move(box.x + 20, box.y + 20);
  await page.mouse.down();
  await page.mouse.move(box.x + 75, box.y + 55, { steps: 5 });
  await page.mouse.up();
  expect(await transform()).not.toBe('translate(0,0)');
  await button('Zoom in Top view').click();
  expect(await front.innerHTML()).toBe(frontBefore);
  const moved = await transform();
  const scale = await top
    .locator(':scope > g > g')
    .last()
    .getAttribute('transform');
  await button('Maximize Top view').click();
  await button('Restore Top view').click();
  expect(await transform()).toBe(moved);
  expect(
    await top.locator(':scope > g > g').last().getAttribute('transform'),
  ).toBe(scale);
  await top.hover();
  await page.mouse.wheel(0, -100);
  await expect(top.locator(':scope > g > g').last()).not.toHaveAttribute(
    'transform',
    scale!,
  );
  await expect(top.locator('g').first()).not.toHaveAttribute(
    'transform',
    'translate(0,0)',
  );
  await top.press('Home');
  expect(await transform()).toBe('translate(0,0)');
  await button('Pan Top view').click();
  const part = top.locator('polygon').last();
  const partBox = (await part.boundingBox())!;
  await part.hover();
  await page.mouse.down();
  await page.mouse.move(partBox.x + 50, partBox.y + 50, { steps: 4 });
  await page.mouse.up();
  expect(await transform()).not.toBe('translate(0,0)');
  await expect(page.getByLabel('Component name', { exact: true })).toHaveValue(
    'Fuselage',
  );
  await expect(button('Undo')).toBeDisabled();
  await button('Fit').click();
  expect(await transform()).toBe('translate(0,0)');
});

test('cockpit styles change geometry, preserve point edits and survive undo and saving', async ({
  page,
}) => {
  const button = (name: string) =>
    page.getByRole('button', { name, exact: true });
  await button('Cockpit').click();
  const style = page.getByLabel('Cockpit style', { exact: true });
  await expect(style).toHaveValue('conventional');
  const drawing = page.locator('[data-view=top] polygon[data-selected=true]');
  const polygons = () =>
    drawing.evaluateAll((items) =>
      items.map((item) => item.getAttribute('points')),
    );
  const cabin = await polygons();
  await style.selectOption('bubble');
  expect(await polygons()).not.toEqual(cabin);
  await button('Undo').click();
  await expect(style).toHaveValue('conventional');
  expect(await polygons()).toEqual(cabin);
  await button('Redo').click();
  await expect(style).toHaveValue('bubble');
  await style.selectOption('open');
  await expect(
    page.locator('[data-view=top] polygon[fill="#15212b"]'),
  ).not.toHaveCount(0);
  await button('Edit points').click();
  await button('Point 3').press('ArrowUp');
  await button('Done').click();
  const editedHeight = await page
    .getByRole('spinbutton', { name: 'Height', exact: true })
    .inputValue();
  await style.selectOption('conventional');
  await expect(
    page.getByRole('spinbutton', { name: 'Height', exact: true }),
  ).toHaveValue(editedHeight);
  await expect(page.getByText(/Custom points are kept/)).toBeVisible();
  await style.selectOption('open');
  const edited = await polygons();
  await save(page);
  await page.reload();
  await button('Cockpit').click();
  await expect(style).toHaveValue('open');
  expect(await polygons()).toEqual(edited);
  await button('Lock Cockpit').click();
  await expect(style).toBeDisabled();
  await button('Unlock Cockpit').click();
  await button('Duplicate').click();
  await expect(style).toHaveValue('open');
  await button('Edit points').click();
  await button('Reset outline').click();
  await button('Done').click();
  await expect(page.getByText(/Custom points are kept/)).toHaveCount(0);
});

test('cockpits can be added, shaped, locked, saved, duplicated and removed', async ({
  page,
}) => {
  const button = (name: string) =>
    page.getByRole('button', { name, exact: true });
  await button('Cockpit').click();
  await expect(
    page.getByLabel('Attach to').locator('option:checked'),
  ).toHaveText('Fuselage');
  await setNumber(page, 'Length', '3.5');
  await button('Edit points').click();
  await button('Point 3').press('ArrowUp');
  await button('Done').click();
  await button('Save').click();
  await expect(page.locator('.save-status')).toHaveText('Saved locally');
  await page.reload();
  await button('Cockpit').click();
  await expect(
    page.getByRole('spinbutton', { name: 'Length', exact: true }),
  ).toHaveValue('3.5');
  await button('Lock Cockpit').click();
  await expect(button('Edit points')).toBeDisabled();
  await button('Unlock Cockpit').click();
  await button('Duplicate').click();
  await expect(button('Cockpit copy')).toBeVisible();
  await button('Delete selected assembly').click();
  await button('Undo').click();
  await expect(button('Cockpit copy')).toBeVisible();
  await page.getByLabel('Add a component').selectOption('cockpit');
  await button('Add component').click();
  await expect(page.locator('.type-badge')).toHaveText('cockpit');
  await expect(page.locator('.component-row')).toHaveCount(7);
});

test('placement holds repeat, stop on release, undo together and respect limits', async ({
  page,
}) => {
  const button = (name: string) =>
    page.getByRole('button', { name, exact: true });
  const z = page.getByRole('spinbutton', { name: /^Z / });
  await button('Increase Z').hover();
  await page.mouse.down();
  await expect
    .poll(async () => Number(await z.inputValue()))
    .toBeGreaterThan(0.2);
  await page.mouse.move(5, 5);
  await page.mouse.up();
  const final = await z.inputValue();
  await page.waitForTimeout(180);
  await expect(z).toHaveValue(final);
  await button('Undo').click();
  await expect(z).toHaveValue('0');
  await button('Decrease Z').press('Space');
  await expect(z).toHaveValue('-0.1');
  await z.fill('199.95');
  await button('Increase Z').click();
  await expect(z).toHaveValue('200');
  await expect(button('Increase Z')).toBeDisabled();
  await button('Undo').click();
  await expect(z).toHaveValue('199.95');
  await button('Decrease Y').focus();
  await page.keyboard.down('Enter');
  const y = page.getByRole('spinbutton', { name: /^Y / });
  await expect
    .poll(async () => Number(await y.inputValue()))
    .toBeLessThan(-0.2);
  await page.keyboard.up('Enter');
  await button('Undo').click();
  await expect(y).toHaveValue('0');
});

test('wing anchors and curves update the aircraft, undo by drag and reopen', async ({
  page,
}) => {
  const button = (name: string) =>
    page.getByRole('button', { name, exact: true });
  const path = () =>
    page.locator('.point-stage path').first().getAttribute('d');
  await button('Main wing').click();
  const drawing = () =>
    page
      .locator('[data-view="top"] polygon[data-selected="true"]')
      .evaluateAll((elements) =>
        elements.map((el) => el.getAttribute('points')),
      );
  const initial = await drawing();
  await button('Edit points').click();
  const original = await path();
  await dragMarker(page, button('Point 2'), -45, -25);
  const moved = await path();
  expect(moved).not.toBe(original);
  await dragMarker(page, button('Incoming handle'), 0, -60);
  const curved = await path();
  expect(curved).not.toBe(moved);
  await button('Undo').click();
  expect(await path()).toBe(moved);
  await button('Undo').click();
  expect(await path()).toBe(original);
  await button('Redo').click();
  await button('Redo').click();
  expect(await path()).toBe(curved);
  await button('Done').click();
  const changed = await drawing();
  expect(changed).not.toEqual(initial);
  await save(page);
  await page.reload();
  await button('Main wing').click();
  expect(await drawing()).toEqual(changed);
  await button('Edit points').click();
  await button('Reset handles').click();
  expect(await path()).toBe(moved);
  await button('Reset outline').click();
  await button('Done').click();
  expect(await drawing()).toEqual(initial);
});

test('edit both fuselage profiles, split and remove points, and nudge a fin', async ({
  page,
}) => {
  const button = (name: string) =>
    page.getByRole('button', { name, exact: true });
  await button('Edit points').click();
  await button('Point 3').press('Shift+ArrowUp');
  await expect(page.locator('output')).toContainText('Z 1.50 m');
  await button('Top · Width').click();
  await button('Point 3').press('ArrowRight');
  await expect(page.locator('output')).toContainText('Y 1.31 m');
  await button('Side · Height').click();
  await expect(page.locator('output')).toContainText('Z 1.50 m');
  await button('Add point').click();
  await expect(button('Point 7')).toBeVisible();
  await button('Remove point').click();
  await expect(button('Point 7')).toHaveCount(0);
  await page.getByLabel('Selected point').selectOption('0');
  await expect(button('Remove point')).toBeDisabled();
  await page.keyboard.press('Escape');
  await button('Vertical tail').click();
  await button('Edit points').click();
  await button('Outgoing handle').press('ArrowUp');
  await expect(button('Reset handles')).toBeEnabled();
  await button('Done').click();
});

test('phone point targets remain reachable beside short handles', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const button = (name: string) =>
    page.getByRole('button', { name, exact: true });
  await button('Main wing').click();
  await button('Edit points').click();
  await dragMarker(page, button('Point 2'), -20, 0);
  await expect(page.locator('output')).not.toContainText('Y 11.00 m');
  await expect(button('Reset handles')).toBeDisabled();
  await dragMarker(page, button('Outgoing handle'), -20, 15);
  await expect(button('Reset handles')).toBeEnabled();
});

test('point controls follow the outline, dimension fields, insertion, undo and reload', async ({
  page,
}) => {
  const button = (name: string) =>
    page.getByRole('button', { name, exact: true });
  const slider = (name: string) =>
    page.getByRole('slider', { name: name + ' slider', exact: true });
  await setNumber(page, 'Height', '2.85');
  await expect(slider('Height')).toHaveValue('2.85');
  await button('Edit points').click();
  await expect(slider('Point 3 Z')).toHaveValue('1.425');
  await button('Done').click();
  await setNumber(page, 'Height', '2.8');
  await button('Edit points').click();
  const controls = page.getByRole('dialog').getByRole('slider');
  await expect(controls).toHaveCount(12);
  await expect(slider('Point 1 X')).toBeDisabled();
  await button('Point 3').press('Shift+ArrowUp');
  await expect(slider('Point 3 Z')).toHaveValue('1.5');
  await slider('Point 3 Z').press('Shift+ArrowRight');
  await expect(page.locator('output')).toContainText('Z 1.60 m');
  await button('Add point').click();
  await expect(controls).toHaveCount(14);
  await setNumber(page, 'Point 4 Z', '2');
  await expect(page.locator('output')).toContainText('Z 2.00 m');
  await button('Remove point').click();
  await expect(controls).toHaveCount(12);
  await button('Undo').click();
  await expect(controls).toHaveCount(14);
  await button('Done').click();
  await expect(slider('Height')).toHaveValue('4');
  await setNumber(page, 'Height', '5');
  await page.locator('.point-properties summary').click();
  await expect(
    page.locator('.point-properties').getByRole('slider'),
  ).toHaveCount(21);
  await expect(slider('Point 4 Z')).toHaveValue('2.5');
  await setNumber(page, 'Point 4 Y', '2');
  await expect(slider('Width')).toHaveValue('4');
  await save(page);
  await page.reload();
  await button('Edit points').click();
  await expect(controls).toHaveCount(14);
  await expect(slider('Point 4 Z')).toHaveValue('2.5');
  await button('Top · Width').click();
  await expect(slider('Point 4 Y')).toHaveValue('2');
});

test('grid snaps real drags, Alt bypasses, and the master switch keeps choices', async ({
  page,
}) => {
  const button = (name: string) =>
    page.getByRole('button', { name, exact: true });
  await button('Edit points').click();
  await button('Align points').click();
  await button('Local axes').click();
  await page.getByLabel('Grid spacing').selectOption('0.5');
  const marker = button('Point 3');
  await marker.hover();
  const box = await marker.boundingBox();
  if (!box) throw new Error('Marker did not render');
  await page.mouse.down();
  await page.mouse.move(
    box.x + box.width / 2 + 30,
    box.y + box.height / 2 - 27,
    { steps: 4 },
  );
  await expect(page.locator('.snap-cue')).toHaveText('Metric grid');
  await page.mouse.up();
  const x = page.getByRole('spinbutton', { name: 'Point 3 X', exact: true });
  const z = page.getByRole('spinbutton', { name: 'Point 3 Z', exact: true });
  expect(Number(await x.inputValue()) % 0.5).toBeCloseTo(0);
  expect(Number(await z.inputValue()) % 0.5).toBeCloseTo(0);
  await page.keyboard.down('Alt');
  await dragMarker(page, marker, 8, -6);
  await page.keyboard.up('Alt');
  expect(Number(await x.inputValue()) % 0.5).not.toBeCloseTo(0);
  await page.keyboard.press('s');
  await expect(button('Snap')).toHaveAttribute('aria-pressed', 'false');
  await expect(button('Metric grid')).toBeDisabled();
  await button('Snap').click();
  await expect(button('Align points')).toHaveAttribute('aria-pressed', 'false');
  await button('Metric grid').click();
  await expect(page.getByLabel('Grid spacing')).toBeDisabled();
  await button('Right angles').click();
  await button('Part anchors').click();
  await button('Part edges').click();
  await expect(page.locator('.snap-reference circle').first()).toBeVisible();
  const anchor = page.locator('.snap-reference circle').first();
  const point = await anchor.boundingBox();
  const start = await marker.boundingBox();
  if (!point || !start) throw new Error('Missing reference geometry');
  await marker.hover();
  await page.mouse.down();
  await page.mouse.move(
    point.x + point.width / 2 + 1,
    point.y + point.height / 2 + 1,
    { steps: 4 },
  );
  await expect(page.locator('.snap-cue')).toContainText('Part anchors');
  await page.mouse.up();
  await button('Done').click();
  await button('Edit points').click();
  await expect(button('Part edges')).toHaveAttribute('aria-pressed', 'true');
  await expect(button('Right angles')).toHaveAttribute('aria-pressed', 'true');
});

test('wing size sliders track local tip offsets and preserve the edited outline', async ({
  page,
}) => {
  const button = (name: string) =>
    page.getByRole('button', { name, exact: true });
  await button('Main wing').click();
  await button('Edit points').click();
  await setNumber(page, 'Point 2 Y', '12');
  await setNumber(page, 'Point 3 X', '2.3');
  await button('Done').click();
  await expect(page.getByRole('slider', { name: 'Span slider' })).toHaveValue(
    '24',
  );
  await expect(
    page.getByRole('slider', { name: 'Tip chord slider' }),
  ).toHaveValue('2');
  await setNumber(page, 'Span', '26');
  await setNumber(page, 'Tip chord', '3');
  await button('Edit points').click();
  await expect(
    page.getByRole('slider', { name: 'Point 2 Y slider' }),
  ).toHaveValue('13');
  await expect(
    page.getByRole('slider', { name: 'Point 3 X slider' }),
  ).toHaveValue('3.3');
});

test('four consistent views, geometry edits, selection, undo and redo', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await expect(page.locator('svg[data-view]')).toHaveCount(4);
  const before = await page.locator('[data-view="top"]').innerHTML();
  await setNumber(page, 'Length', '24');
  await expect(page.getByTestId('aircraft-length')).toHaveText('24.0 m');
  expect(await page.locator('[data-view="top"]').innerHTML()).not.toEqual(
    before,
  );
  await page.getByRole('button', { name: 'Main wing', exact: true }).click();
  await setNumber(page, 'Span', '30');
  await expect(page.getByTestId('aircraft-span')).toHaveText('30.0 m');
  for (const view of ['top', 'front', 'side', 'bottom']) {
    expect(
      await page
        .locator(`[data-view="${view}"] polygon[data-selected="true"]`)
        .count(),
    ).toBeGreaterThan(0);
  }
  await page.getByRole('button', { name: 'Undo', exact: true }).click();
  await expect(
    page.getByRole('spinbutton', { name: 'Span', exact: true }),
  ).toHaveValue('22');
  await page.getByRole('button', { name: 'Redo', exact: true }).click();
  await expect(
    page.getByRole('spinbutton', { name: 'Span', exact: true }),
  ).toHaveValue('30');
  expect(errors).toEqual([]);
});

test('local save survives closing and reopening the app', async ({
  page,
  context,
}) => {
  await page
    .getByLabel('Project name', { exact: true })
    .fill('Persistence demonstrator');
  await page.getByLabel('Project name', { exact: true }).press('Enter');
  await setNumber(page, 'Length', '23.5');
  await save(page);
  await page.close();
  const reopened = await context.newPage();
  await reopened.goto('/');
  await expect(
    reopened.getByLabel('Project name', { exact: true }),
  ).toHaveValue('Persistence demonstrator');
  await expect(
    reopened.getByRole('spinbutton', { name: 'Length', exact: true }),
  ).toHaveValue('23.5');
  await expect(reopened.locator('.save-status')).toHaveText('Saved locally');
});

test('template switching and reopening the current project preserve latest edits', async ({
  page,
}) => {
  await save(page);
  await setNumber(page, 'Length', '25');
  await page.getByRole('button', { name: 'Projects', exact: true }).click();
  await page
    .getByRole('button', { name: /AW-18 Regional commuter.*CURRENT/ })
    .click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(
    page.getByRole('spinbutton', { name: 'Length', exact: true }),
  ).toHaveValue('25');
  await page.getByRole('button', { name: 'New aircraft', exact: true }).click();
  await page.getByRole('button', { name: /AW-08 Light aircraft/ }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(
    page.getByRole('spinbutton', { name: 'Length', exact: true }),
  ).toHaveValue('8.5');
  await page.getByRole('button', { name: 'Projects', exact: true }).click();
  await page.getByRole('button', { name: /AW-18 Regional commuter/ }).click();
  await expect(
    page.getByRole('spinbutton', { name: 'Length', exact: true }),
  ).toHaveValue('25');
});

test('JSON backup restores geometry and invalid imports leave work intact', async ({
  page,
}) => {
  await setNumber(page, 'Length', '21');
  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export JSON', exact: true }).click();
  const download = await downloadPromise;
  const filePath = await download.path();
  expect(filePath).not.toBeNull();
  const contents = await readFile(filePath!, 'utf8');
  const original = JSON.parse(contents) as {
    id: string;
    components: { id: string }[];
  };
  await setNumber(page, 'Length', '28');
  await page.getByLabel('Import project file').setInputFiles({
    name: 'backup.aircraft.json',
    mimeType: 'application/json',
    buffer: Buffer.from(contents),
  });
  await expect(
    page.getByRole('spinbutton', { name: 'Length', exact: true }),
  ).toHaveValue('21');
  const copyPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export JSON', exact: true }).click();
  const copyPath = await (await copyPromise).path();
  const copy = JSON.parse(await readFile(copyPath!, 'utf8')) as {
    id: string;
    components: { id: string }[];
  };
  expect(copy.id).not.toBe(original.id);
  expect(copy.components[0].id).not.toBe(original.components[0].id);
  await page.getByLabel('Import project file').setInputFiles({
    name: 'bad.json',
    mimeType: 'application/json',
    buffer: Buffer.from('{"schemaVersion":99}'),
  });
  await expect(page.getByRole('alert')).toContainText(
    'Unsupported project schema',
  );
  await expect(
    page.getByRole('spinbutton', { name: 'Length', exact: true }),
  ).toHaveValue('21');
});

test('invalid numeric input is rejected and assembly visibility, locks and deletion work', async ({
  page,
}) => {
  await setNumber(page, 'Length', '-5');
  await expect(
    page.getByRole('spinbutton', { name: 'Length', exact: true }),
  ).toHaveValue('18');
  await expect(page.getByRole('alert')).toContainText('Previous value kept');
  await page
    .getByRole('button', { name: 'Lock Fuselage', exact: true })
    .click();
  await expect(
    page.getByRole('spinbutton', { name: 'Length', exact: true }),
  ).toBeDisabled();
  await expect(
    page.getByRole('button', { name: 'Edit points', exact: true }),
  ).toBeDisabled();
  await expect(page.getByRole('button', { name: 'Increase Z' })).toBeDisabled();
  await expect(
    page.getByRole('button', { name: 'Delete selected assembly' }),
  ).toBeDisabled();
  await page
    .getByRole('button', { name: 'Unlock Fuselage', exact: true })
    .click();
  await page.getByRole('button', { name: 'Edit points', exact: true }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Undo' }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(
    page.getByRole('button', { name: 'Edit points', exact: true }),
  ).toBeDisabled();
  await page.getByRole('button', { name: 'Redo', exact: true }).click();
  await page
    .getByRole('button', { name: 'Hide Fuselage', exact: true })
    .click();
  await expect(page.locator('svg[data-view] polygon')).toHaveCount(0);
  await page
    .getByRole('button', { name: 'Show Fuselage', exact: true })
    .click();
  await page.getByRole('button', { name: 'Delete selected assembly' }).click();
  await expect(page.locator('.component-row')).toHaveCount(0);
  await page.getByRole('button', { name: 'Undo', exact: true }).click();
  await expect(page.locator('.component-row')).toHaveCount(5);
});

test('blank projects can be assembled, renamed, attached and duplicated', async ({
  page,
}) => {
  await page.getByRole('button', { name: 'New aircraft', exact: true }).click();
  await page.getByRole('button', { name: /NEW Blank project/ }).click();
  await expect(page.locator('.component-row')).toHaveCount(0);
  await page.getByLabel('Add a component').selectOption('fuselage');
  await page
    .getByRole('button', { name: 'Add component', exact: true })
    .click();
  await page.getByLabel('Add a component').selectOption('wing');
  await page
    .getByRole('button', { name: 'Add component', exact: true })
    .click();
  await page.getByLabel('Attach to').selectOption({ label: 'Fuselage' });
  await page.getByLabel('Component name', { exact: true }).fill('Primary wing');
  await page.getByLabel('Component name', { exact: true }).press('Enter');
  await page.getByRole('button', { name: 'Fuselage', exact: true }).click();
  await page.getByRole('button', { name: 'Duplicate', exact: true }).click();
  await expect(page.locator('.component-row')).toHaveCount(4);
  await expect(
    page.getByRole('button', { name: 'Fuselage copy', exact: true }),
  ).toBeVisible();
  await save(page);
  await page.reload();
  await expect(page.locator('.component-row')).toHaveCount(4);
});

test('autosave persists modified projects after 30 seconds', async ({
  page,
}) => {
  await page.clock.install();
  // Reload installs the application interval on the controlled browser clock.
  await page.reload();
  await expect(
    page.getByRole('spinbutton', { name: 'Length', exact: true }),
  ).toBeVisible();
  await setNumber(page, 'Length', '29');
  await page.clock.fastForward(31_000);
  await expect(page.locator('.save-status')).toHaveText('Saved locally');
  await page.reload();
  await expect(
    page.getByRole('spinbutton', { name: 'Length', exact: true }),
  ).toHaveValue('29');
});

test('storage failures keep current edits open and export available', async ({
  page,
}) => {
  await setNumber(page, 'Length', '27');
  await page.evaluate(() => {
    IDBObjectStore.prototype.put = function () {
      throw new DOMException('Test storage is full', 'QuotaExceededError');
    };
  });
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('Test storage is full');
  await expect(
    page.getByRole('spinbutton', { name: 'Length', exact: true }),
  ).toHaveValue('27');
  await expect(page.locator('.save-status')).toContainText('Unsaved changes');
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export JSON', exact: true }).click();
  expect((await download).suggestedFilename()).toMatch(/\.aircraft\.json$/);
});

test('view controls, keyboard saving and narrow layouts remain usable', async ({
  page,
}) => {
  await page.getByRole('button', { name: 'Zoom in', exact: true }).click();
  await expect(page.locator('.zoom-controls > span')).toHaveText('125%');
  await page.getByRole('button', { name: 'Fit', exact: true }).click();
  await page.getByRole('button', { name: 'Maximize Top view' }).click();
  await expect(page.locator('svg[data-view]')).toHaveCount(1);
  await page.getByRole('button', { name: 'Restore Top view' }).click();
  await expect(page.locator('svg[data-view]')).toHaveCount(4);
  await page.getByRole('button', { name: 'Grid', exact: true }).click();
  await expect(
    page.getByRole('button', { name: 'Grid', exact: true }),
  ).toHaveAttribute('aria-pressed', 'false');
  await page
    .getByRole('spinbutton', { name: 'Length', exact: true })
    .fill('26');
  await page.keyboard.press('Control+s');
  await expect(page.locator('.save-status')).toHaveText('Saved locally');
  await page.reload();
  await expect(
    page.getByRole('spinbutton', { name: 'Length', exact: true }),
  ).toHaveValue('26');
  await page.setViewportSize({ width: 390, height: 844 });
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(390);
  await expect(
    page.getByRole('button', { name: 'New aircraft', exact: true }),
  ).toBeVisible();
  const narrowLength = page.getByRole('spinbutton', {
    name: 'Length',
    exact: true,
  });
  await narrowLength.scrollIntoViewIfNeeded();
  const narrowBox = (await narrowLength.boundingBox())!;
  expect(narrowBox.x).toBeGreaterThanOrEqual(0);
  expect(narrowBox.x + narrowBox.width).toBeLessThanOrEqual(390);
  expect(narrowBox.y).toBeGreaterThanOrEqual(0);
  expect(narrowBox.y + narrowBox.height).toBeLessThanOrEqual(844);
  await setNumber(page, 'Length', '27');
  await expect(narrowLength).toHaveValue('27');
});

test('canvas selection and slider gestures update a single undo step', async ({
  page,
}) => {
  await page.getByRole('button', { name: 'Main wing', exact: true }).click();
  const wingId = await page
    .locator('[data-view="top"] polygon[data-selected="true"]')
    .first()
    .getAttribute('data-component-id');
  await page.getByRole('button', { name: 'Fuselage', exact: true }).click();
  const wing = page
    .locator(`[data-view="top"] polygon[data-component-id="${wingId}"]`)
    .last();
  await wing.click();
  await expect(page.getByLabel('Component name', { exact: true })).toHaveValue(
    'Main wing',
  );
  const slider = page.getByRole('slider', { name: 'Span slider', exact: true });
  const box = (await slider.boundingBox())!;
  await page.mouse.move(box.x + box.width * 0.3, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * 0.5, box.y + box.height / 2, {
    steps: 6,
  });
  await page.mouse.up();
  await expect(
    page.getByRole('spinbutton', { name: 'Span', exact: true }),
  ).not.toHaveValue('22');
  await page.getByRole('button', { name: 'Undo', exact: true }).click();
  await expect(
    page.getByRole('spinbutton', { name: 'Span', exact: true }),
  ).toHaveValue('22');
  await expect(
    page.getByRole('button', { name: 'Undo', exact: true }),
  ).toBeDisabled();
});
