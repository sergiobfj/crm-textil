import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import fs from 'node:fs/promises'
import { spawn, execFileSync } from 'node:child_process'
import { createServer } from 'node:net'
import { parseArgs } from 'node:util'
import { createHash } from 'node:crypto'
import { setTimeout as delay } from 'node:timers/promises'

const require = createRequire(import.meta.url)
const frontend = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const project = path.resolve(frontend, '..')
const { values: args } = parseArgs({ options: {
  url: { type: 'string' }, 'production-url': { type: 'string' }, out: { type: 'string' }, filter: { type: 'string' },
  'require-axe': { type: 'boolean' }, 'no-screenshots': { type: 'boolean' },
} })
const output = path.resolve(project, args.out || 'docs/ui-kit/evidence/03.2')
const report = { checks: [], accessibility: [], screenshots: [], auth: [], landing: [], errors: [], consoleErrors: [], limitations: [] }
const processes = []
let browser
let devUrl
let productionUrl
let axePath = process.env.FIO_AXE_PATH
const sha = value => createHash('sha256').update(value).digest('hex')
const categories = ['fundamentos', 'acoes', 'formularios', 'navegacao', 'dados', 'feedback', 'operacionais', 'composicoes']
const scenes = ['shell', 'dashboard', 'kanban', 'ficha', 'remessa', 'states']

async function freePort() {
  const server = createServer()
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
  const port = server.address().port
  await new Promise(resolve => server.close(resolve))
  return port
}

async function startServer(preview = false) {
  const port = await freePort()
  const child = spawn(process.execPath, [path.join(frontend, 'node_modules/vite/bin/vite.js'), ...(preview ? ['preview'] : []), '--host', '127.0.0.1', '--port', String(port), '--strictPort'], { cwd: frontend, stdio: 'pipe', windowsHide: true })
  processes.push(child)
  let log = ''
  child.stdout.on('data', chunk => { log += chunk })
  child.stderr.on('data', chunk => { log += chunk })
  const url = `http://127.0.0.1:${port}`
  for (let attempt = 0; attempt < 150; attempt++) {
    if (child.exitCode !== null) throw Error(`Vite exited: ${log}`)
    try { if ((await fetch(url)).ok) return url } catch { /* wait for the owned server */ }
    await delay(200)
  }
  throw Error(`Vite did not start: ${log}`)
}

async function test(name, run) {
  if (args.filter && !new RegExp(args.filter, 'i').test(name)) return
  try { await run(); report.checks.push({ name, pass: true }); process.stdout.write(`PASS ${name}\n`) }
  catch (error) { report.checks.push({ name, pass: false, error: error.message }); process.stdout.write(`FAIL ${name}: ${error.message}\n`) }
}

async function comparePixels(page, actual, expected) {
  if (actual.equals(expected)) return { identicalBytes: true, changedPixels: 0, maxChannelDelta: 0, accepted: true }
  const pixels = await page.evaluate(async ([actual, expected]) => {
    const decode = async encoded => {
      const bytes = Uint8Array.from(atob(encoded), char => char.charCodeAt(0))
      const bitmap = await createImageBitmap(new Blob([bytes], { type: 'image/png' }))
      const canvas = document.createElement('canvas')
      canvas.width = bitmap.width; canvas.height = bitmap.height
      const context = canvas.getContext('2d', { willReadFrequently: true })
      context.drawImage(bitmap, 0, 0); bitmap.close()
      return { width: canvas.width, height: canvas.height, data: context.getImageData(0, 0, canvas.width, canvas.height).data }
    }
    const [a, b] = await Promise.all([decode(actual), decode(expected)])
    if (a.width !== b.width || a.height !== b.height) return { dimensionsMatch: false }
    let changedPixels = 0, maxChannelDelta = 0
    for (let offset = 0; offset < a.data.length; offset += 4) {
      let delta = 0
      for (let channel = 0; channel < 4; channel++) delta = Math.max(delta, Math.abs(a.data[offset + channel] - b.data[offset + channel]))
      if (delta) changedPixels++
      maxChannelDelta = Math.max(maxChannelDelta, delta)
    }
    return { dimensionsMatch: true, changedPixels, maxChannelDelta }
  }, [actual.toString('base64'), expected.toString('base64')])
  // Only isolated 1/255 raster noise. Geometry and material color differences fail.
  return { identicalBytes: false, ...pixels, accepted: pixels.dimensionsMatch && pixels.changedPixels <= 16 && pixels.maxChannelDelta <= 1 }
}

async function pageAt(route = '/design-system#fundamentos', options = {}) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce', deviceScaleFactor: 1, ...options })
  page.on('pageerror', error => report.errors.push(error.message))
  page.on('console', message => { if (message.type() === 'error') report.consoleErrors.push(message.text()) })
  await page.goto(devUrl + route)
  await page.evaluate(() => document.fonts.ready)
  if (route.startsWith('/design-system')) await page.locator('.fio-preview, .fio-catalog').waitFor()
  return page
}

async function fixture(page, config) {
  await page.evaluate(async config => {
    const { mountHarness } = await import('/scripts/fixtures/ui-kit-harness.jsx')
    window.__fioHarness = mountHarness(config)
  }, config)
  await page.locator('[data-testid="harness"]').waitFor()
}
const update = (page, patch) => page.evaluate(patch => window.__fioHarness.update(patch), patch)
const focused = locator => locator.evaluate(element => element === document.activeElement)

async function scan(page, name) {
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false, `Page overflow: ${name}`)
  if (!axePath) return
  await page.addScriptTag({ path: axePath })
  const result = await page.evaluate(async () => {
    const result = await window.axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa', 'best-practice'] } })
    return { violations: result.violations.map(item => ({ id: item.id, impact: item.impact, targets: item.nodes.map(node => node.target) })), incomplete: result.incomplete.map(item => ({ id: item.id, targets: item.nodes.map(node => node.target) })) }
  })
  report.accessibility.push({ name, ...result })
  assert.equal(result.violations.length, 0, JSON.stringify(result.violations))
}

async function screenshot(page, name) {
  if (args['no-screenshots']) return
  await page.screenshot({ path: path.join(output, name), fullPage: true, animations: 'disabled' })
  report.screenshots.push(name)
}

async function main() {
  await fs.mkdir(output, { recursive: true })
  const { chromium } = require(process.env.FIO_PLAYWRIGHT_MODULE || 'playwright')
  if (!axePath) { try { axePath = require.resolve('axe-core/axe.min.js') } catch { /* explicitly reported below */ } }
  if (!axePath && args['require-axe']) throw Error('Axe unavailable. Set FIO_AXE_PATH or make axe-core resolvable.')
  if (!axePath) report.limitations.push('Axe unavailable; accessibility scans skipped. Keyboard and semantics still tested.')
  await fs.access(path.join(frontend, 'dist/index.html'))
  devUrl = args.url || await startServer()
  productionUrl = args['production-url'] || await startServer(true)
  browser = await chromium.launch({ headless: true, ...(process.env.FIO_BROWSER_PATH ? { executablePath: process.env.FIO_BROWSER_PATH } : { channel: 'chrome' }) })

  await test('Public API retains exactly 37 components', async () => {
    const p = await pageAt()
    assert.equal(await p.evaluate(async () => Object.keys(await import('/src/components/ui/index.js')).length), 37)
    await p.close()
  })

  await test('Modal closes once, restores focus and does not steal focus on later unmount', async () => {
    const p = await pageAt()
    await fixture(p, { kind: 'modal', open: false })
    const scope = p.getByTestId('harness')
    await scope.getByTestId('opener').click()
    const dialog = p.getByRole('dialog', { name: 'Diálogo de teste' })
    await dialog.waitFor()
    for (const key of ['Tab', 'Tab', 'Tab', 'Tab', 'Shift+Tab', 'Shift+Tab']) {
      await p.keyboard.press(key)
      assert.ok(await dialog.evaluate(element => element.contains(document.activeElement)))
    }
    await scan(p, 'modal-keyboard')
    await p.keyboard.press('Escape')
    await dialog.waitFor({ state: 'hidden' })
    assert.ok(await focused(scope.getByTestId('opener')))
    await scope.getByTestId('other').focus()
    await update(p, { mounted: false })
    await p.waitForFunction(() => !document.querySelector('[data-testid="harness"] dialog'))
    assert.ok(await focused(scope.getByTestId('other')))
    await update(p, { mounted: true, open: true })
    await dialog.waitFor()
    await update(p, { mounted: false })
    await dialog.waitFor({ state: 'detached' })
    assert.ok(await focused(scope.getByTestId('other')))
    await p.close()
  })

  await test('Modal initially open survives StrictMode and restores its initial trigger', async () => {
    const p = await pageAt()
    await fixture(p, { kind: 'modal', open: true, focusBeforeMount: true })
    const dialog = p.getByRole('dialog', { name: 'Diálogo de teste' })
    await dialog.waitFor()
    await p.keyboard.press('Escape')
    await dialog.waitFor({ state: 'hidden' })
    assert.ok(await focused(p.getByTestId('initial-trigger')))
    await p.close()
  })

  await test('Modal explicit close, backdrop and non-dismissible state', async () => {
    const p = await pageAt()
    await fixture(p, { kind: 'modal' })
    const opener = p.getByTestId('harness').getByTestId('opener')
    const dialog = p.getByRole('dialog', { name: 'Diálogo de teste' })
    await opener.click(); await dialog.waitFor()
    await dialog.getByRole('button', { name: 'Concluir teste' }).click()
    await dialog.waitFor({ state: 'hidden' }); assert.ok(await focused(opener))
    await opener.click(); await dialog.waitFor(); await p.mouse.click(4, 4)
    await dialog.waitFor({ state: 'hidden' }); assert.ok(await focused(opener))
    await update(p, { open: true, dismissible: false }); await dialog.waitFor()
    await p.keyboard.press('Escape'); assert.ok(await dialog.isVisible())
    await update(p, { open: false }); await dialog.waitFor({ state: 'hidden' })
    await p.close()
  })

  const items = [{ id: 'a', label: 'A', content: 'Painel A' }, { id: 'b', label: 'B', content: 'Painel B' }, { id: 'c', label: 'C', content: 'Painel C' }]
  for (const controlled of [false, true]) await test(`Tabs dynamic recovery, empty and disabled (${controlled ? 'controlled' : 'uncontrolled'})`, async () => {
    const p = await pageAt()
    await fixture(p, { kind: 'tabs', items, controlled, value: 'a', acceptChanges: true })
    const scope = p.getByTestId('harness')
    await scope.getByRole('tab', { name: 'A', exact: true }).waitFor()
    await scope.getByRole('tab', { name: 'A', exact: true }).focus()
    await update(p, { items: items.slice(1) })
    await p.waitForFunction(() => document.querySelector('[data-testid="harness"] [role="tab"][aria-selected="true"]')?.textContent === 'B')
    assert.equal(await scope.locator('[role="tab"][tabindex="0"]').count(), 1)
    await p.waitForFunction(() => document.activeElement?.getAttribute('role') === 'tab' && document.activeElement.textContent === 'B')
    await scope.getByRole('tab', { name: 'B', exact: true }).focus(); await p.keyboard.press('End')
    assert.equal(await scope.getByRole('tab', { name: 'C', exact: true }).getAttribute('aria-selected'), 'true')
    await update(p, { items: items.map(item => ({ ...item, disabled: true })) })
    await p.waitForFunction(() => document.querySelectorAll('[data-testid="harness"] [role="tab"]:disabled').length === 3)
    assert.equal(await scope.locator('[aria-selected="true"]').count(), 0)
    assert.equal(await scope.locator('[role="tab"][tabindex="0"]').count(), 0)
    await scan(p, `tabs-all-disabled-${controlled}`)
    await update(p, { items: [] })
    await p.waitForFunction(() => document.querySelectorAll('[data-testid="harness"] [role="tab"]').length === 0)
    assert.equal(await scope.getByRole('tablist').count(), 0)
    await scan(p, `tabs-empty-${controlled}`)
    await update(p, { items: [items[1]] })
    await scope.getByRole('tab', { name: 'B', exact: true }).waitFor()
    assert.equal(await scope.getByRole('tab', { name: 'B', exact: true }).getAttribute('aria-selected'), 'true')
    await p.close()
  })

  await test('Controlled Tabs notifies one recovery without depending on parent acceptance', async () => {
    const p = await pageAt()
    await fixture(p, { kind: 'tabs', items, controlled: true, value: 'missing' })
    const scope = p.getByTestId('harness')
    await scope.getByRole('tab', { name: 'A', exact: true }).waitFor()
    await p.waitForFunction(() => window.__fioHarness.events.length === 1)
    await update(p, { unrelatedRender: true }); await p.waitForTimeout(100)
    assert.deepEqual(await p.evaluate(() => window.__fioHarness.events), ['a'])
    await scope.getByTestId('other').focus()
    await update(p, { items: items.slice(1) })
    await p.waitForFunction(() => window.__fioHarness.events.length === 2)
    assert.ok(await focused(scope.getByTestId('other')))
    assert.equal(await scope.getByRole('tab', { name: 'B', exact: true }).getAttribute('aria-selected'), 'true')
    await p.close()
  })

  await test('Kanban empty arrays, fragments and absent content show help; zero and cards remain content', async () => {
    const p = await pageAt()
    await fixture(p, { kind: 'kanban', content: 'array' })
    const scope = p.getByTestId('harness')
    for (const content of ['array', 'absent', 'null', 'false', 'nested', 'fragment', 'whitespace']) {
      await update(p, { content }); await p.waitForTimeout(30)
      assert.equal(await scope.getByText('Nenhuma remessa nesta etapa.', { exact: true }).count(), 1, content)
    }
    for (const content of ['zero', 'card']) {
      await update(p, { content }); await p.waitForTimeout(30)
      assert.equal(await scope.locator('.fio-kanban-empty').count(), 0, content)
    }
    await p.close()
  })

  await test('Legacy and official controls coexist regardless of stylesheet order', async () => {
    const p = await pageAt('/')
    const legacyMetrics = () => p.locator('.hero-actions .button').first().evaluate(element => { const s = getComputedStyle(element); return { radius: s.borderRadius, height: element.getBoundingClientRect().height, size: s.fontSize } })
    const before = await legacyMetrics()
    const imageBefore = await p.screenshot({ fullPage: true, animations: 'disabled' })
    await fixture(p, { kind: 'coexistence' })
    const scope = p.getByTestId('harness')
    await scope.getByTestId('official').getByRole('button').waitFor()
    assert.deepEqual(await legacyMetrics(), before)
    const measure = () => scope.evaluate(element => Object.fromEntries(['legacy', 'official'].map(name => {
      const button = element.querySelector(`[data-testid="${name}"] button`)
      const badge = element.querySelector(`[data-testid="${name}"] span`)
      return [name, { button: { radius: getComputedStyle(button).borderRadius, height: button.getBoundingClientRect().height }, badge: { radius: getComputedStyle(badge).borderRadius, fontSize: getComputedStyle(badge).fontSize, background: getComputedStyle(badge).backgroundColor } }]
    })))
    const mixed = await measure()
    assert.equal(mixed.legacy.button.radius, '999px'); assert.equal(mixed.official.button.radius, '6px')
    assert.equal(mixed.official.button.height, 36)
    await p.evaluate(() => {
      const styles = [...document.querySelectorAll('style[data-vite-dev-id]')]
      const ui = styles.find(node => node.dataset.viteDevId.endsWith('/styles/ui.css'))
      const globals = styles.find(node => node.dataset.viteDevId.endsWith('/styles/globals.css'))
      globals.before(ui)
    })
    assert.deepEqual(await measure(), mixed)
    await p.evaluate(() => window.__fioHarness.unmount())
    const imageAfter = await p.screenshot({ fullPage: true, animations: 'disabled' })
    report.coexistence = { before, after: await legacyMetrics(), controls: mixed, image: await comparePixels(p, imageAfter, imageBefore) }
    assert.ok(report.coexistence.image.accepted, JSON.stringify(report.coexistence.image))
    await p.close()
  })

  await test('Shared fonts load without authentication styles', async () => {
    const authCss = await fs.readFile(path.join(frontend, 'src/styles/auth.css'), 'utf8')
    const fontsCss = await fs.readFile(path.join(frontend, 'src/styles/fonts.css'), 'utf8')
    assert.ok(!authCss.includes('@font-face')); assert.equal((fontsCss.match(/@font-face/g) || []).length, 2)
    const p = await pageAt()
    await p.evaluate(() => {
      const sheet = [...document.querySelectorAll('style[data-vite-dev-id]')].find(node => node.dataset.viteDevId.endsWith('/styles/auth.css'))
      if (sheet) sheet.sheet.disabled = true
    })
    const loaded = await p.evaluate(async () => {
      const faces = await Promise.all([document.fonts.load('400 14px "FIO Inter"'), document.fonts.load('600 14px "FIO Inter"'), document.fonts.load('400 32px "FIO DM Serif Display"')])
      return faces.every(group => group.length > 0 && group.every(face => face.status === 'loaded'))
    })
    assert.ok(loaded); await p.close()
  })

  await test('Composition tab panels contain the controlled preview and expansion returns to the same scene', async () => {
    const p = await pageAt('/design-system#composicoes')
    await p.getByRole('tab', { name: 'Kanban', exact: true }).click()
    const tab = p.getByRole('tab', { name: 'Kanban', exact: true })
    const panelId = await tab.getAttribute('aria-controls')
    assert.equal(await p.locator(`[id="${panelId}"] [data-composition="kanban"]`).count(), 1)
    await p.getByRole('link', { name: 'Expandir prévia' }).click()
    await p.locator('.fio-preview').waitFor()
    assert.equal(await p.locator('.fio-catalog').count(), 0)
    assert.equal(await p.locator('main').count(), 1)
    await p.getByRole('link', { name: 'Voltar ao catálogo' }).click()
    await p.getByRole('tab', { name: 'Kanban', exact: true }).waitFor()
    assert.equal(await p.getByRole('tab', { name: 'Kanban', exact: true }).getAttribute('aria-selected'), 'true')
    await p.close()
  })

  await test('Existing field, password, search, menu and pagination interactions remain functional', async () => {
    const p = await pageAt('/design-system#formularios')
    const password = p.getByLabel('Senha de exemplo', { exact: true })
    await password.fill('synthetic-password'); await p.getByRole('button', { name: 'Mostrar senha', exact: true }).click()
    assert.equal(await password.getAttribute('type'), 'text'); await password.fill('')
    const search = p.getByRole('searchbox', { name: 'Buscar produto no exemplo' })
    await search.fill('Linho'); await p.getByRole('button', { name: 'Limpar busca' }).click()
    assert.equal(await search.inputValue(), ''); assert.ok(await focused(search))
    await p.goto(devUrl + '/design-system#navegacao')
    const trigger = p.getByRole('button', { name: 'Ações do exemplo', exact: true })
    await trigger.focus(); await p.keyboard.press('ArrowDown')
    await p.getByRole('menuitem', { name: 'Ver detalhes', exact: true }).waitFor()
    await p.keyboard.press('End'); assert.ok(await focused(p.getByRole('menuitem', { name: 'Descartar exemplo', exact: true })))
    await p.keyboard.press('Escape'); assert.ok(await focused(trigger))
    const pagination = p.locator('[data-component="Pagination"]')
    assert.ok(await pagination.getByRole('button', { name: 'Página anterior' }).isDisabled())
    await pagination.getByRole('button', { name: 'Próxima página' }).click()
    await pagination.getByText('Página 2 de 5', { exact: true }).waitFor()
    await p.close()
  })

  for (const [width, height] of [[1440, 900], [768, 1024], [390, 844]]) {
    for (const category of categories) await test(`Catalog ${category} ${width}px: reflow and accessibility`, async () => {
      const p = await pageAt(`/design-system#${category}`, { viewport: { width, height } })
      await scan(p, `catalog-${category}-${width}`)
      await p.close()
    })
  }
  for (const [width, height] of [[1920, 1080], [1440, 900], [1280, 800], [768, 1024], [390, 844]]) {
    for (const scene of scenes) await test(`Expanded ${scene} ${width}px: context, reflow and accessibility`, async () => {
      const p = await pageAt(`/design-system?preview=${scene}`, { viewport: { width, height } })
      const active = await p.locator('[data-composition] .fio-sidebar-nav [aria-current="page"]:visible').allTextContents()
      if (width >= 800) assert.deepEqual(active, ['kanban', 'ficha', 'remessa'].includes(scene) ? ['Produção'] : scene === 'dashboard' ? ['Visão geral'] : [])
      assert.equal(await p.locator('.fio-catalog').count(), 0)
      await scan(p, `expanded-${scene}-${width}`)
      if (width === 1440 || scene === 'dashboard' && [1920, 768, 390].includes(width) || scene === 'kanban' && width === 1920 || scene === 'remessa' && width === 390) await screenshot(p, `expanded-${scene}-${width}x${height}.png`)
      await p.close()
    })
  }

  await test('Touch and mobile navigation preserve accessible targets', async () => {
    const p = await pageAt('/design-system?preview=remessa', { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })
    const heights = await p.locator('.fio-input:not(.fio-textarea),.fio-icon-button').evaluateAll(nodes => nodes.filter(node => node.getClientRects().length).map(node => node.getBoundingClientRect().height))
    assert.ok(heights.every(height => height >= 44))
    await p.getByRole('button', { name: 'Abrir navegação', exact: true }).click()
    const dialog = p.getByRole('dialog', { name: 'Navegação', exact: true })
    await dialog.waitFor(); await scan(p, 'expanded-mobile-navigation')
    await dialog.getByRole('button', { name: 'Visão geral', exact: true }).click()
    await dialog.waitFor({ state: 'hidden' })
    await p.locator('[data-composition="dashboard"]').waitFor()
    await p.setViewportSize({ width: 320, height: 740 }); await p.waitForTimeout(100)
    assert.equal(await p.evaluate(() => document.documentElement.scrollWidth > innerWidth), false)
    await p.close()
  })

  await test('Authentication remains pixel-identical in five dimensions', async () => {
    for (const [width, height] of [[1920, 1080], [1440, 900], [1280, 800], [768, 1024], [390, 844]]) {
      const p = await pageAt('/login', { viewport: { width, height } })
      for (const [mode, query] of [['login', ''], ['recovery', '?modo=recuperar']]) {
        await p.goto(devUrl + '/login' + query); await p.evaluate(() => document.fonts.ready)
        const image = await p.screenshot({ fullPage: true, animations: 'disabled' })
        const approved = await fs.readFile(path.join(project, `docs/brand-pilot/evidence/01.1/${mode}-${width}x${height}.png`))
        report.auth.push({ mode, width, height, identical: image.equals(approved), sha256: sha(image), approvedSha256: sha(approved) })
        assert.ok(image.equals(approved), `${mode} ${width}`)
      }
      await p.close()
    }
  })

  await test('Landing base preserves pixels at 1440, 900 and 375px with isolated raster tolerance', async () => {
    for (const width of [1440, 900, 375]) {
      const p = await pageAt('/', { viewport: { width, height: 900 } })
      const image = await p.screenshot({ fullPage: true, animations: 'disabled' })
      const approved = await fs.readFile(path.join(project, `docs/brand-pilot/evidence/after-landing-${width}.png`))
      const comparison = await comparePixels(p, image, approved)
      report.landing.push({ width, ...comparison, sha256: sha(image), approvedSha256: sha(approved) })
      assert.ok(comparison.accepted, `Landing ${width}: ${JSON.stringify(comparison)}`)
      await p.close()
    }
  })

  await test('Production omits catalog, expanded preview and test fixtures', async () => {
    const files = await fs.readdir(path.join(frontend, 'dist/assets'))
    for (const file of files.filter(file => /\.(js|css)$/.test(file))) {
      const source = await fs.readFile(path.join(frontend, 'dist/assets', file), 'utf8')
      assert.ok(!/DesignSystemPage|fio-catalog|fio-preview|fio-shell|ui-kit-harness/.test(source), file)
    }
    const p = await browser.newPage()
    await p.goto(productionUrl + '/design-system?preview=kanban')
    assert.equal(await p.locator('.fio-catalog,.fio-preview').count(), 0)
    assert.equal(await p.locator('.site-header').count(), 1)
    await p.close()
  })

  await test('Backend, dependencies, approved auth markup and Landing source are unchanged', async () => {
    const diff = execFileSync('git', ['diff', '7c2e91c', '--name-only', '--', 'backend', 'frontend/src/pages/LoginPage.jsx', 'frontend/src/components/auth', 'frontend/src/pages/LandingPage.jsx', 'frontend/package-lock.json'], { cwd: project, encoding: 'utf8' })
    assert.equal(diff.trim(), '')
    const before = JSON.parse(execFileSync('git', ['show', '7c2e91c:frontend/package.json'], { cwd: project, encoding: 'utf8' }))
    const after = JSON.parse(await fs.readFile(path.join(frontend, 'package.json'), 'utf8'))
    assert.deepEqual(after.dependencies, before.dependencies); assert.deepEqual(after.devDependencies, before.devDependencies)
  })
  await test('No new JavaScript runtime errors', async () => assert.deepEqual(report.errors, []))
  report.limitations.push('Chrome with viewport/touch emulation. Real devices, Safari, Firefox and screen readers remain pending.')
  report.limitations.push('Axe inconclusive color-contrast nodes require manual review; no rule is suppressed. Existing favicon 404 remains outside scope.')
}

try { await main() }
catch (error) { report.fatal = error.stack; process.exitCode = 1 }
finally {
  await browser?.close()
  for (const child of processes) child.kill()
  await fs.mkdir(output, { recursive: true })
  await fs.writeFile(path.join(output, 'validation.json'), JSON.stringify(report, null, 2))
  const failures = report.checks.filter(check => !check.pass)
  console.log(JSON.stringify({ checks: report.checks.length, failures: failures.map(check => check.name), axeScans: report.accessibility.length, screenshots: report.screenshots.length, fatal: report.fatal }))
  if (failures.length) process.exitCode = 1
}
