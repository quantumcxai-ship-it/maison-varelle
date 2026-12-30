import { expect, test, type Page } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import routes from '../src/data/routes.json' with { type: 'json' }

const sizes = [[390, 844], [768, 1024], [1280, 800], [1440, 900]] as const

async function walkDown(page: Page) {
  await page.evaluate(async () => {
    for (let y = 0; y < document.documentElement.scrollHeight; y += innerHeight * 0.9) { scrollTo({ top: y, behavior: 'instant' }); await new Promise((r) => setTimeout(r, 60)) }
  })
}

for (const [width, height] of sizes) {
  test.describe(`${width}px`, () => {
    test.use({ viewport: { width, height } })
    for (const { path, title } of routes) {
      test(`${path} loads cleanly`, async ({ page }) => {
        const problems: string[] = []
        // Headless Chromium draws WebGL in software and reports its own read-backs; the site never reads pixels back.
        page.on('console', (m) => ['error', 'warning'].includes(m.type()) && !m.text().includes('GPU stall due to ReadPixels') && problems.push(m.text()))
        page.on('pageerror', (e) => problems.push(e.message))
        page.on('response', (r) => r.status() >= 400 && problems.push(`${r.status()} ${r.url()}`))
        const outside: string[] = []
        page.on('request', (r) => !/^(http:\/\/127\.0\.0\.1|data:|blob:)/.test(r.url()) && outside.push(r.url()))
        // Layout shift with no scrolling or input involved.
        await page.addInitScript(() => { const w = window as unknown as { cls: number }; w.cls = 0; if (!PerformanceObserver.supportedEntryTypes.includes('layout-shift')) return; new PerformanceObserver((l) => l.getEntries().forEach((e) => { const s = e as unknown as { value: number; hadRecentInput: boolean }; if (!s.hadRecentInput) w.cls += s.value })).observe({ type: 'layout-shift', buffered: true }) })
        const res = await page.goto(path)
        expect(res!.status()).toBe(200)
        await expect(page).toHaveTitle(title)
        await expect(page.locator('h1')).toHaveCount(1)
        await walkDown(page)
        await page.waitForFunction(() => [...document.images].every((i) => i.complete || i.loading === 'lazy'))
        const r = await page.evaluate(() => {
          const levels = [...document.querySelectorAll('h1,h2,h3,h4')].filter((e) => !e.closest('[hidden]')).map((e) => +e.tagName[1])
          return {
            overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
            broken: [...document.images].filter((i) => i.complete && !i.naturalWidth).map((i) => i.src),
            noAlt: [...document.images].filter((i) => !i.hasAttribute('alt')).length,
            skips: levels.some((l, i) => i > 0 && l - levels[i - 1] > 1),
            small: [...document.querySelectorAll('main *, footer *')].filter((e) => [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent!.trim()) && parseFloat(getComputedStyle(e).fontSize) < 14).length,
            cls: (window as unknown as { cls: number }).cls,
          }
        })
        expect(r.overflow).toBeLessThanOrEqual(0)
        expect(r.broken).toEqual([]); expect(r.noAlt).toBe(0); expect(r.skips).toBe(false); expect(r.small).toBe(0)
        expect(r.cls).toBeLessThan(0.1)
        expect(problems).toEqual([]); expect(outside).toEqual([])
      })
    }
  })
}

test('every internal link and in-page anchor leads somewhere', async ({ page }) => {
  const links = new Set<string>()
  for (const { path } of routes) {
    await page.goto(path)
    for (const h of await page.locator('a[href]').evaluateAll((as) => as.map((a) => (a as HTMLAnchorElement).href))) if (h.startsWith('http://127')) links.add(h)
  }
  const known = routes.map((r) => r.path)
  for (const l of links) {
    const u = new URL(l)
    expect(known, l).toContain(u.pathname.replace(/(.)\/$/, '$1'))
    if (u.hash) { await page.goto(l); await expect(page.locator(u.hash), l).toHaveCount(1) }
  }
  expect(links.size).toBeGreaterThan(15)
})

test('anchor links land on their section', async ({ page }) => {
  await page.goto('/')
  await page.locator('[data-menu=experiences]').hover()
  await page.getByRole('link', { name: 'Made by hand' }).click()
  await expect(page).toHaveURL(/experiences#local/)
  await expect.poll(() => page.locator('#local').evaluate((e) => Math.abs(e.getBoundingClientRect().top))).toBeLessThan(140)
})

test('dropdown works by keyboard and closes on Escape', async ({ page }) => {
  await page.goto('/about')
  const stay = page.locator('[data-menu=stay]')
  await stay.focus(); await page.keyboard.press('Enter')
  await expect(stay).toHaveAttribute('aria-expanded', 'true')
  await page.waitForTimeout(300)
  await page.keyboard.press('Tab')
  await expect(page.locator('#menu-stay a').first()).toBeFocused()
  for (let i = 0; i < 4; i++) await page.keyboard.press('Tab')
  await expect(page.locator('#menu-stay .p-all')).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(page.locator('[data-menu=dining]')).toBeFocused()
  await expect(stay).toHaveAttribute('aria-expanded', 'false')
  await page.keyboard.press('Enter'); await page.keyboard.press('Escape')
  await expect(page.locator('.dd')).toBeHidden()
})

test.describe('phone', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })
  test('menu opens, navigates and closes', async ({ page }) => {
    await page.goto('/')
    const btn = page.getByRole('button', { name: 'Menu' })
    await btn.tap()
    await expect(page.locator('#sheet')).toBeVisible()
    await page.waitForTimeout(700)
    await page.locator('#sheet').getByRole('link', { name: 'Garden Pavilion' }).tap()
    await expect(page.locator('h1')).toHaveText('Garden Pavilion')
    await expect(page.locator('#sheet')).toBeHidden()
    await btn.tap(); await page.keyboard.press('Escape')
    await expect(page.locator('#sheet')).toBeHidden()
  })
  test('tabs, room photographs, room selector and walk respond to touch', async ({ page }) => {
    await page.goto('/dining')
    await page.getByRole('tab', { name: 'The Indigo Bar' }).tap()
    await expect(page.getByRole('tabpanel')).toHaveCount(1)
    await expect(page.getByRole('tab', { name: 'The Indigo Bar' })).toHaveAttribute('aria-selected', 'true')
    await page.goto('/stay/courtyard-room')
    await page.locator('.room-thumbs button').nth(1).tap()
    await expect(page.locator('.room-main img').nth(1)).toHaveClass('is-active')
    await page.goto('/walk')
    await page.getByRole('button', { name: 'Garden Gate' }).tap()
    await page.getByRole('button', { name: 'Go down' }).tap()
    await expect(page.locator('#stroll')).toBeVisible()
  })
})

test('menu tabs move with arrow keys', async ({ page }) => {
  await page.goto('/dining')
  await page.getByRole('tab').first().focus()
  await page.keyboard.press('ArrowRight')
  await expect(page.getByRole('tab', { name: 'The Lantern Court' })).toBeFocused()
  await page.keyboard.press('End')
  await expect(page.getByRole('tab', { name: 'The Indigo Bar' })).toHaveAttribute('aria-selected', 'true')
})

test('gallery filters and lightbox work by keyboard', async ({ page }) => {
  await page.goto('/gallery')
  const all = await page.locator('.gallery li').count()
  await page.getByRole('button', { name: 'Craft', exact: true }).click()
  expect(await page.locator('.gallery li').count()).toBeLessThan(all)
  const first = page.locator('.gallery button').first()
  await first.focus(); await page.keyboard.press('Enter')
  const box = page.locator('dialog[open]')
  await expect(box).toBeVisible()
  const src = await box.locator('img').getAttribute('src')
  await page.keyboard.press('ArrowRight')
  await expect(box.locator('img')).not.toHaveAttribute('src', src!)
  await page.keyboard.press('Escape')
  await expect(box).toHaveCount(0)
  await expect(first).toBeFocused()
})

test('the tour runs from pin to enquiry by keyboard', async ({ page }) => {
  await page.goto('/walk')
  const press = async (name: string | RegExp) => { const b = page.getByRole('button', { name, exact: typeof name === 'string' }); await b.focus(); await page.keyboard.press('Enter') }
  await expect(page.getByRole('button', { name: 'Choose a way in' })).toBeDisabled()
  await press('West Walk'); await press(/^Go down/)
  await page.locator('#stroll').focus(); await page.keyboard.press('End')
  await press(/^View the Royal Residence/); await press(/^Enter the room/)
  await press(/^View the salon/); await press(/^View the library/)
  await expect(page.getByRole('heading', { name: 'Is this your room?' })).toBeVisible()
  await press('Yes')
  await page.getByRole('link', { name: 'Enquire about this room' }).click()
  await expect(page.getByLabel('Room preference')).toHaveValue('Royal Residence')
})

test('the aerial map takes a pin where you click and turns when dragged', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/walk')
  await expect(page.locator('.aerial.is-ready')).toBeVisible({ timeout: 20_000 })
  await page.locator('.site-header, header').first().getByRole('button', { name: 'Pause moving images' }).click()
  const spot = () => page.locator('.mark').first().evaluate((e) => e.getBoundingClientRect().x)
  await page.mouse.move(600, 800); await page.waitForTimeout(600)
  const x = await spot(); await page.mouse.down(); await page.mouse.move(760, 800, { steps: 6 }); await page.mouse.up()
  await expect.poll(async () => Math.abs((await spot()) - x)).toBeGreaterThan(8)
  await expect(page.locator('.ways [aria-pressed=true]')).toHaveCount(0)
  await page.waitForTimeout(1500)
  const garden = await page.locator('.mark').nth(2).evaluate((e) => { const r = e.getBoundingClientRect(); return [r.x, r.y] })
  await page.mouse.click(garden[0], garden[1])
  await expect(page.getByRole('button', { name: 'Garden Gate' })).toHaveAttribute('aria-pressed', 'true')
  await expect(page.locator('.pin')).toContainText('Garden Gate')
})

test('the aerial map keeps its picture and its buttons when the rest cannot load', async ({ page }) => {
  await page.route('**/map/*/cams.json', (r) => r.abort())
  await page.goto('/walk')
  await expect(page.locator('.aerial.is-still')).toBeVisible()
  await expect(page.locator('.aerial img')).toHaveJSProperty('complete', true)
  expect(await page.locator('.aerial img').evaluate((i: HTMLImageElement) => i.naturalWidth)).toBeGreaterThan(900)
  await page.getByRole('button', { name: 'Upper Gallery' }).click()
  await expect(page.getByRole('button', { name: /^Go down/ })).toBeEnabled()
})

test('the whole map can be reached again from every step of the tour', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/walk')
  const back = page.getByRole('button', { name: 'Back to the map' }), go = (name: string | RegExp) => page.getByRole('button', { name }).click()
  const spot = () => page.locator('.mark').nth(3).evaluate((e) => Math.round(e.getBoundingClientRect().x))
  await expect(page.locator('.aerial.is-ready')).toBeVisible({ timeout: 20_000 })
  await expect(back).toHaveCount(0)
  await expect.poll(spot).toBeGreaterThan(0)
  const x = await spot()
  const whole = async () => { await expect(back).toHaveCount(0); await expect(page.locator('.ways [aria-pressed=true]')).toHaveCount(0); await expect(page.locator('.aerial.is-ready')).toBeVisible(); await expect.poll(spot, { timeout: 10_000 }).toBe(x) }
  // From a dropped pin.
  await go('Palm Court'); await expect.poll(async () => Math.abs((await spot()) - x), { timeout: 10_000 }).toBeGreaterThan(40)
  await page.evaluate(() => scrollTo({ top: document.querySelector('.tour')!.getBoundingClientRect().top + scrollY + innerHeight * 0.4, behavior: 'instant' }))
  await expect(back).toBeInViewport({ ratio: 1 }); expect((await back.boundingBox())!.y).toBeGreaterThan(60)
  await back.click(); await whole()
  // From the passage, the room card, inside the room and the question.
  const steps = [async () => {}, async () => { await page.locator('#stroll').fill('1'); await go(/^View the/) }, async () => { await go(/^Enter the room/); await page.locator('.hotspot').waitFor() }, async () => { await go(/^View the washroom/); await go(/^View outside/); await page.getByText('Is this your room?').waitFor() }]
  for (let n = 1; n <= steps.length; n++) {
    await go('Palm Court'); await go(/^Go down/); await page.locator('#stroll').waitFor()
    for (const step of steps.slice(0, n)) await step()
    await back.click(); await whole()
  }
})

test('on a phone every pin label is clear of the way back and the header', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/walk')
  await expect(page.locator('.aerial.is-ready')).toBeVisible({ timeout: 20_000 })
  for (const name of ['Palm Court', 'Upper Gallery', 'Garden Gate', 'West Walk']) {
    await page.getByRole('button', { name, exact: true }).click(); await page.waitForTimeout(3000)
    const [label, back, header] = await Promise.all(['.pin > span', '.tour-back', 'header'].map(async (s) => (await page.locator(s).first().boundingBox())!))
    for (const other of [back, header]) expect(label.x >= other.x + other.width || label.y >= other.y + other.height, name).toBe(true)
    expect(label.x, name).toBeGreaterThanOrEqual(0); expect(label.x + label.width, name).toBeLessThanOrEqual(390)
  }
})

test('the map still reaches a place when its flight cannot load', async ({ page }) => {
  await page.route('**/map/**/*.mp4', (r) => r.abort())
  await page.goto('/walk')
  await expect(page.locator('.aerial.is-ready')).toBeVisible({ timeout: 20_000 })
  const spot = () => page.locator('.mark').nth(3).evaluate((e) => e.getBoundingClientRect().x)
  const x = await spot()
  await page.getByRole('button', { name: 'West Walk' }).click()
  await expect.poll(async () => Math.abs((await spot()) - x), { timeout: 8000 }).toBeGreaterThan(100)
  await page.getByRole('button', { name: /^Go down/ }).click()
  await expect(page.locator('#stroll')).toBeVisible()
})

test('rooms dive moves with scroll and with its buttons', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/')
  await page.getByRole('button', { name: 'Pause moving images' }).click()
  await page.locator('.dive').waitFor()
  await page.evaluate(() => document.querySelector('.dive')!.scrollIntoView({ behavior: 'instant' }))
  await expect(page.locator('.dive-label')).toHaveText('Courtyard Room')
  await page.locator('.dive-copy').getByRole('button', { name: 'Garden Pavilion' }).click()
  await expect(page.locator('.dive-label')).toHaveText('Garden Pavilion')
  await expect(page.locator('.dive-card.is-size')).toHaveAttribute('href', /garden-pavilion/)
  await page.evaluate(() => scrollBy({ top: innerHeight * 2, behavior: 'instant' }))
  await expect(page.locator('.dive-label')).toHaveText('Royal Residence')
})

test('framed rooms move only with scrolling, and scrolling back undoes it', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/')
  await page.locator('.dive').waitFor()
  const to = (n: number) => page.evaluate((v) => { const r = document.querySelector('.dive')!.getBoundingClientRect(); scrollTo({ top: scrollY + r.top + v * innerHeight, behavior: 'instant' }) }, n)
  const shot = () => page.locator('.dive canvas').evaluate((c: HTMLCanvasElement) => c.toDataURL('image/jpeg', 0.4))
  const small = () => page.locator('.dive canvas').evaluate((c: HTMLCanvasElement) => { const t = document.createElement('canvas'); t.width = 96; t.height = 60; const g = t.getContext('2d')!; g.drawImage(c, 0, 0, 96, 60); return [...g.getImageData(0, 0, 96, 60).data] })
  const apart = (x: number[], y: number[]) => x.reduce((n, v, i) => n + Math.abs(v - y[i]), 0) / x.length
  await to(0.4); await page.waitForLoadState('networkidle'); await page.waitForTimeout(1200)
  const a = await shot(); await page.waitForTimeout(700)
  expect(await shot()).toBe(a)
  const before = await small()
  await to(1.6); await page.waitForTimeout(1200); const away = apart(await small(), before); expect(away).toBeGreaterThan(10)
  await to(0.4); await page.waitForTimeout(1200); const back = apart(await small(), before); console.log(`away ${away.toFixed(2)}, back ${back.toFixed(2)}`); expect(back).toBeLessThan(1.5)
  await page.locator('.dive-card').first().click()
  await expect(page.locator('.dive-card strong').first()).toHaveText('Sitting Room')
})

test('moving images can be paused', async ({ page }) => {
  await page.goto('/')
  await page.locator('.weft').waitFor()
  await page.evaluate(() => document.querySelector('.weft')!.scrollIntoView({ behavior: 'instant' }))
  await page.waitForTimeout(800)
  const pause = page.getByRole('button', { name: 'Pause moving images' })
  await pause.focus(); await page.keyboard.press('Enter')
  await expect(pause).toHaveAttribute('aria-pressed', 'true')
  await page.waitForTimeout(500)
  const shot = () => page.locator('.weft canvas').evaluate((c: HTMLCanvasElement) => c.toDataURL('image/jpeg', 0.4))
  const a = await shot(); await page.waitForTimeout(600)
  expect(await shot()).toBe(a)
})

const day = (n: number) => { const d = new Date(); d.setDate(d.getDate() + n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` }

test('enquiry form validates, sends nothing and claims nothing', async ({ page }) => {
  await page.goto('/enquire?room=royal-residence')
  await expect(page.getByLabel('Room preference')).toHaveValue('Royal Residence')
  await expect(page.getByText('Preview only.')).toBeVisible()
  const submit = page.getByRole('button', { name: 'Preview my enquiry' })
  await submit.click()
  await expect(page.locator('.error')).toHaveCount(5)
  await expect(page.getByLabel('Name', { exact: true })).toBeFocused()
  await page.getByLabel('Name', { exact: true }).fill('Test Guest')
  await page.getByLabel('Contact email').fill('guest@nowhere')
  await page.getByLabel('Arrival').fill(day(10)); await page.getByLabel('Departure').fill(day(9))
  await page.getByLabel('Guests').fill('40'); await page.getByLabel('Your message').fill('A quiet week, please.')
  await submit.click()
  await expect(page.locator('.error')).toHaveText([/full email/, /after arrival/, /between 1 and 12/])
  await page.getByLabel('Arrival').fill(day(-1)); await submit.click()
  await expect(page.getByText('Arrival cannot be in the past.')).toBeVisible()
  await page.getByLabel('Contact email').fill('guest@example.com')
  await page.getByLabel('Arrival').fill(day(10)); await page.getByLabel('Departure').fill(day(14)); await page.getByLabel('Guests').fill('2')
  const sent: string[] = []
  page.on('request', (r) => sent.push(`${r.method()} ${r.url()}`))
  await submit.click()
  await expect(page.locator('.summary')).toBeFocused()
  await expect(page.locator('.summary')).toContainText('No enquiry has been sent and no room is being held')
  expect(sent.filter((s) => !/\.(webp|woff2)$/.test(s))).toEqual([])
  expect(await page.evaluate(() => localStorage.length + sessionStorage.length + document.cookie.length)).toBe(0)
  expect(page.url()).not.toContain('guest')
  await page.getByRole('button', { name: 'Edit the details' }).click()
  await expect(page.getByLabel('Name', { exact: true })).toHaveValue('Test Guest')
})

test('footer email carries into the form without touching the URL', async ({ page }) => {
  await page.goto('/about')
  await page.locator('#band-email').fill('nope'); await page.keyboard.press('Enter')
  await expect(page.locator('#band-error')).toContainText('full email')
  await page.locator('#band-email').fill('guest@example.com'); await page.keyboard.press('Enter')
  await expect(page.getByLabel('Contact email')).toHaveValue('guest@example.com')
  expect(page.url()).not.toContain('guest')
})

for (const width of [390, 1440]) {
  test(`all text arrives with motion and none is left hidden, ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 })
    for (const path of ['/about', '/dining', '/stay/courtyard-room', '/enquire']) {
      await page.goto(path)
      await expect.poll(() => page.locator('[data-in]').count(), { message: path }).toBeGreaterThan(15)
      for (let more = true; more;) { more = await page.evaluate(() => { const y = scrollY; scrollBy({ top: innerHeight * 0.8, behavior: 'instant' }); return scrollY !== y }); await page.waitForTimeout(150) }
      await expect.poll(() => page.evaluate(() => [...document.querySelectorAll<HTMLElement>('[data-in]:not([data-in=done])')].filter((e) => e.offsetParent).map((e) => e.textContent)), { message: path }).toEqual([])
      // Text no rule reaches would sit there without motion.
      expect(await page.evaluate(() => [...document.querySelectorAll<HTMLElement>('main *, footer *')].filter((e) => [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent!.trim()) && e.offsetParent && !e.closest('[data-in], .sr-only, option')).map((e) => e.textContent)), path).toEqual([])
    }
  })
}

test('text that takes focus is never hidden, and a page change plays the curtain', async ({ page }) => {
  await page.goto('/about')
  const link = page.getByRole('link', { name: 'Walk the house' }).first()
  await link.evaluate((e) => (e as HTMLElement).focus({ preventScroll: true }))
  await expect(link).not.toHaveAttribute('data-in', 'wait')
  await expect(page.locator('.curtain')).toHaveCount(0)
  await page.locator('.desktop-nav').getByRole('link', { name: 'Gallery' }).click()
  await expect(page.locator('.curtain i')).toHaveCount(9)
  await expect(page.getByRole('heading', { level: 1, name: 'Gallery' })).toBeVisible()
  await expect.poll(() => page.locator('.curtain i').evaluateAll((a) => a.every((i) => i.getBoundingClientRect().height < 1))).toBe(true)
})

test.describe('reduced motion', () => {
  test.use({ contextOptions: { reducedMotion: 'reduce' } })
  test('text simply stands there', async ({ page }) => {
    await page.goto('/about')
    await expect(page.locator('h1')).toBeVisible()
    await expect(page.locator('[data-in]')).toHaveCount(0)
    await page.locator('.footer').getByRole('link', { name: 'Gallery' }).click()
    await expect(page.locator('h1')).toHaveText('Gallery'); await expect(page.locator('.curtain')).toHaveCount(0)
  })
  test('scroll scenes become still layouts and photographs are visible', async ({ page }) => {
    await page.goto('/')
    await expect(page.locator('.hero-area')).toHaveClass(/is-still/)
    await expect(page.locator('.why')).toHaveClass(/is-still/)
    await expect(page.locator('.sand-scene')).toHaveCount(0)
    await expect(page.getByRole('button', { name: 'Pause moving images' })).toHaveCount(0)
    expect(await page.locator('.slat-photo img').evaluateAll((a) => a.every((i) => getComputedStyle(i).opacity === '1'))).toBe(true)
    await page.locator('.dive').waitFor()
  await page.evaluate(() => document.querySelector('.dive')!.scrollIntoView({ behavior: 'instant' }))
    await page.waitForTimeout(800)
    const shot = () => page.locator('.dive canvas').evaluate((c: HTMLCanvasElement) => c.toDataURL('image/jpeg', 0.4))
    const a = await shot(); await page.waitForTimeout(600)
    expect(await shot()).toBe(a)
  })
})

test('keyboard focus is visible and skip link works', async ({ page, browserName }) => {
  test.skip(browserName === 'webkit', 'Safari leaves links out of the Tab order by default')
  await page.goto('/')
  // A cold browser window can take a moment to receive focus, and keys sent before that go nowhere.
  await page.waitForFunction(() => document.hasFocus())
  await page.keyboard.press('Tab')
  await expect(page.locator('.skip')).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.locator('#main')).toBeFocused()
  await page.keyboard.press('Tab')
  expect(await page.evaluate(() => getComputedStyle(document.activeElement!).outlineStyle)).toBe('solid')
})

test.describe('GitHub Pages subpath', () => {
  test.use({ baseURL: 'http://127.0.0.1:4281/maison-varelle/' })
  test('deep links, navigation, images and 404 work', async ({ page }) => {
    const bad: string[] = []
    page.on('response', (r) => r.status() >= 400 && bad.push(r.url()))
    for (const { path, title } of routes) { expect((await page.goto(path.slice(1) || './'))!.status()).toBe(200); await expect(page).toHaveTitle(title) }
    await page.goto('stay/heritage-suite')
    await page.getByRole('link', { name: 'All rooms and suites' }).last().click()
    await expect(page).toHaveURL(/maison-varelle\/stay$/)
    await expect(page.locator('main img').first()).toHaveJSProperty('complete', true)
    await page.reload(); await expect(page.locator('h1')).toHaveText('Rooms and suites')
    expect(bad).toEqual([])
    expect((await page.goto('no-such-room'))!.status()).toBe(404)
    await expect(page.locator('h1')).toHaveText('There is no door here')
  })
})

for (const width of [390, 1440]) {
  test(`accessibility audit, WCAG 2.2 A and AA, ${width}px`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.setViewportSize({ width, height: 900 })
    const found: string[] = []
    for (const { path } of routes) {
      await page.goto(path)
      await walkDown(page)
      const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze()
      found.push(...violations.map((v) => `${path} ${v.id}: ${v.nodes.slice(0, 3).map((n) => n.html.slice(0, 120)).join(' | ')}`))
    }
    expect(found).toEqual([])
  })
}

test('photographs start loading before they scroll into view', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/experiences')
  await page.evaluate(() => scrollTo({ top: document.querySelector<HTMLElement>('#excursions')!.offsetTop - innerHeight - 300, behavior: 'instant' }))
  await expect.poll(() => page.locator('#excursions .exp-main img').evaluate((i: HTMLImageElement) => i.complete && i.naturalWidth > 0)).toBe(true)
  expect(await page.locator('#excursions .exp-main').evaluate((e) => e.classList.contains('is-seen'))).toBe(false)
})
