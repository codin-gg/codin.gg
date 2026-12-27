import { test, expect } from '@playwright/test'

const PAGES = [
  { name: 'home', path: '/index.html' },
  { name: 'identity', path: '/identity.html' },
  { name: 'software', path: '/software.html' },
  { name: 'training', path: '/training.html' },
  { name: 'events', path: '/events.html' },
  { name: 'library', path: '/library.html' },
  { name: 'privacy', path: '/privacy.html' }
]

const DETERMINISTIC_INIT = () => {
  let seed = 0x2026c0de
  Math.random = () => {
    let t = (seed += 0x6d2b79f5)
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }

  let frames = 0
  const origRAF = window.requestAnimationFrame.bind(window)
  window.requestAnimationFrame = (cb) => {
    if (frames++ < 1) return origRAF(() => cb(200))
    return 0
  }
}

for (const { name, path } of PAGES) {
  test(`visual parity: ${name}`, async ({ page }) => {
    await page.addInitScript(DETERMINISTIC_INIT)
    await page.goto(path, { waitUntil: 'networkidle' })

    await page.evaluate(async () => {
      const imgs = [
        ...document.querySelectorAll('img'),
        ...Array.from(document.querySelectorAll('*')).flatMap((el) =>
          el.shadowRoot ? [...el.shadowRoot.querySelectorAll('img')] : []
        )
      ]
      await Promise.all(
        imgs.map((img) => {
          img.loading = 'eager'
          return img.complete
            ? Promise.resolve()
            : new Promise((resolve) => {
              img.addEventListener('load', resolve, { once: true })
              img.addEventListener('error', resolve, { once: true })
            })
        })
      )
    })

    await expect(page).toHaveScreenshot(`${name}.png`, {
      fullPage: true,
      animations: 'disabled',
      maxDiffPixelRatio: 0.002
    })
  })
}

test('home design tokens and game-of-life canvas are intact', async ({ page, viewport }) => {
  await page.addInitScript(DETERMINISTIC_INIT)
  await page.goto('/index.html', { waitUntil: 'networkidle' })

  const tokens = await page.evaluate(() => {
    const body = getComputedStyle(document.body)
    const cta = getComputedStyle(document.querySelector('.cta'))
    const badge = getComputedStyle(document.querySelector('.badge'))
    const suffix = getComputedStyle(document.querySelector('.logo .suffix'))
    const gol = document.querySelector('game-of-life')
    const golStyle = getComputedStyle(gol)
    const canvas = gol?.shadowRoot?.querySelector('canvas')
    return {
      bg: body.backgroundColor,
      text: body.color,
      ctaBg: cta.backgroundColor,
      badgeColor: badge.color,
      suffixColor: suffix.color,
      golDisplay: golStyle.display,
      canvasWidth: canvas?.width || 0
    }
  })

  expect(tokens.bg).toBe('rgb(226, 232, 228)')
  expect(tokens.text).toBe('rgb(26, 26, 26)')
  expect(tokens.ctaBg).toBe('rgb(244, 208, 63)')
  expect(tokens.badgeColor).toBe('rgb(127, 169, 138)')
  expect(tokens.suffixColor).toBe('rgb(244, 208, 63)')

  if (viewport.width > 900) {
    expect(tokens.golDisplay).toBe('block')
    expect(tokens.canvasWidth).toBeGreaterThan(0)
  } else {
    expect(tokens.golDisplay).toBe('none')
  }
})

test('codin-library web component renders and filters books', async ({ page }) => {
  await page.addInitScript(DETERMINISTIC_INIT)
  await page.goto('/library.html', { waitUntil: 'networkidle' })

  await expect(page.locator('.menu a.active')).toHaveAttribute('aria-current', 'page')
  await expect(page.locator('.menu a.active')).toHaveText('Library')

  const items = page.locator('codin-library').locator('.book-item')
  const initialCount = await items.count()
  expect(initialCount).toBeGreaterThan(0)

  const xpChip = page.locator('codin-library').locator('.chip', { hasText: 'Agile & XP' })
  await xpChip.click()
  await expect(items).toHaveCount(4)

  const search = page.locator('codin-library').locator('#searchInput')
  await search.fill('Kent Beck')
  await expect(items).toHaveCount(2)
})
