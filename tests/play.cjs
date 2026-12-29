// Plays the whole game in a browser, in three sizes, and checks every step of the story.
// A fourth run turns on the setting that keeps important text until a click.
//   node tests/play.cjs [folder for pictures]
// Needs Playwright with Chromium. The page runs with ?test: time stands still until the test moves it.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert')
const site = path.join(__dirname, '..', 'site'), out = process.argv[2]
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png' }
const server = http.createServer((req, res) => { const file = path.join(site, req.url.split('?')[0].replace(/\/$/, '/index.html')); if (!file.startsWith(site) || !fs.existsSync(file)) { res.writeHead(404); return res.end() } res.writeHead(200, { 'content-type': types[path.extname(file)] }); fs.createReadStream(file).pipe(res) })
if (out) fs.mkdirSync(out, { recursive: true })

async function play(browser, base, size, lang) {
  const context = await browser.newContext({ ...size.context, locale: lang }), page = await context.newPage(), problems = []
  page.on('console', (m) => { if (m.type() === 'error' && !m.text().includes('favicon')) problems.push(m.text()) }); page.on('pageerror', (e) => problems.push(String(e)))
  const shot = async (name) => { if (out) await page.screenshot({ path: path.join(out, `${size.name}-${name}.png`) }) }
  const state = () => page.evaluate(() => window.game.state)
  const step = (ms) => page.evaluate((t) => window.game.step(t), ms)
  // Promises settle between the steps, so time moves in small bites until the action is over.
  const finish = (limit = 90000) => page.evaluate(async (max) => { const rest = () => new Promise((r) => { setTimeout(r) }); let t = 0; do { window.game.step(100, t % 1000 > 0); t += 100; await rest() } while (window.game.state.busy && t < max); window.game.step(50); return t }, limit)
  const press = (x, y) => page.evaluate(([a, b]) => { window.game.click(a, b) }, [x, y])
  /** Clicks a thing by its name, where it can really be hit. */
  const click = async (name, { wait = true } = {}) => {
    if (process.env.VERBOSE) console.log(size.name, name, Date.now() % 1e6)
    const where = await page.evaluate((n) => {
      const g = window.game, { W, H, top } = g.state
      if (n === 'left' || n === 'right') return [n === 'left' ? 4 : W - 4, top + 17]
      const p = g.spot(n), it = p ? { x: p.x + p.box[0], y: p.y + p.box[1], w: p.box[2], h: p.box[3] } : g.things().findLast((t) => t.name === n)
      if (!it) return null
      for (let i = 0; i < 400; i++) { const x = it.x + (i % 20 + .5) / 20 * it.w, y = it.y + (Math.floor(i / 20) + .5) / 20 * it.h; if (x > 0 && y > 0 && x < W && y < H && g.under(x, y).name === n) return [x, y] }
      return null
    }, name)
    assert(where, `${size.name}: ${name} can't be clicked`)
    await press(...where); if (wait) await finish()
  }
  const take = async (item, name) => { const s = await page.evaluate((i) => window.game.slots().find((it) => it.item === i), item); assert(s, `${item} isn't in the bag`); await press(s.x + 9, s.y + 9); await click(name) }
  const did = async (...steps) => { for (const s of steps) assert(await page.evaluate((n) => window.game.did(n), s), `${size.name}: ${s} hasn't happened`) }
  const has = async (item) => assert(await page.evaluate((n) => window.game.has(n), item), `${size.name}: no ${item}`)
  const go = async (side, to) => { await click(side); assert.equal((await state()).scene, to) }

  // With the setting on, a line that waits is read for a moment and then clicked away.
  const reader = () => page.evaluate(() => { const { step } = window.game; window.game.step = (ms, quiet) => { step(ms, quiet); if (window.game.state.waiting && window.reads !== false) window.game.click(1, 1) } })
  await page.goto(`${base}/?test`); await page.waitForSelector('body.ready'); await step(1500); await shot('00-title')
  const s = await state(); console.log(size.name, lang, `${s.W}x${s.H} cell ${s.cell}`)
  if (size.wait) {
    await page.click('#title [data-wait]'); await reader(); await page.evaluate(() => { window.reads = false }); await page.click('#start'); await finish(60000)
    const first = await state(); assert(first.waiting && first.speech, 'the first words did not wait'); await finish(60000); assert.equal((await state()).speech, first.speech); await shot('01-waits')
    await press(1, 1); await finish(1000); const next = await state(); assert(next.waiting && next.speech !== first.speech, 'a click did not bring the next words'); await page.evaluate(() => { window.reads = true })
  } else await page.click('#start')
  await finish(); await step(3000); await shot('01-camp')
  await click('snowman'); await did('met'); await click('fir'); await has('cone')
  await take('cone', 'burrow'); await has('carrot'); await take('carrot', 'snowman'); await did('nose'); await shot('02-nose')
  await go('left', 'forest'); await shot('03-dark'); await click('left'); assert.equal((await state()).scene, 'forest'); await go('right', 'camp')
  await click('logs'); await has('log')
  await go('right', 'village'); await click('granny'); await did('granny'); await shot('04-village'); await click('station'); await did('station'); await click('clock'); await click('shop'); await click('child')
  await did('stove'); await has('lantern'); await has('ginger'); await go('left', 'camp')
  await go('left', 'forest'); await step(1500); await shot('05-forest'); for (const n of ['crater', 'owl', 'den', 'nest']) await click(n); await did('magpie')
  await go('left', 'lake'); await click('hut'); await has('rod'); await click('ice'); await click('boat'); await shot('06-lake')
  await click('hole', { wait: false }); await page.evaluate(async () => { for (let i = 0; i < 120; i++) { window.game.step(100); await new Promise((r) => setTimeout(r)) } }); await shot('07-carp'); await finish(); await did('melted', 'carp'); await has('scale')
  await go('right', 'forest'); await take('scale', 'nest'); await has('crank'); await go('right', 'camp'); await go('right', 'village'); await take('crank', 'station'); assert.equal((await state()).scene, 'high')
  await click('gazer'); await shot('08-high'); await click('scope'); await did('lens'); await has('tea'); await click('clouds')
  await go('right', 'cave'); await click('wall'); assert(!(await page.evaluate(() => window.game.did('wall')))); await click('yeti'); await did('tea'); await click('wall'); await did('wall'); await click('mirror', { wait: false }); await page.evaluate(async () => { for (let i = 0; i < 60; i++) { window.game.step(100); await new Promise((r) => setTimeout(r)) } }); await shot('09-mirror'); await finish(); await did('mirror')
  await go('right', 'summit'); await click('gap'); assert.equal((await state()).ending, false); await click('peak'); await shot('10-summit'); await go('left', 'cave'); await go('left', 'high'); await click('down')
  await go('left', 'camp'); await click('snowman'); await did('truth')
  // Halfway: everything survives a reload.
  await page.reload(); await page.waitForSelector('body.ready'); await step(300); if (size.wait) { assert(await page.evaluate(() => window.game.memory.wait)); await reader() } await page.click('#start'); await finish(); await did('truth', 'crank'); assert.equal((await state()).scene, 'camp')
  await go('right', 'village'); await click('station'); await go('right', 'cave'); await click('yeti'); await did('room'); await go('left', 'high'); await click('down'); await click('child'); await has('sled'); await go('left', 'camp')
  await page.click('#open'); await shot('11-notebook'); await page.keyboard.press('Escape')
  await take('sled', 'snowman'); await did('moved'); assert.equal((await state()).scene, 'cave'); await shot('12-moved'); await click('guest')
  await go('right', 'summit'); await click('gap', { wait: false })
  let seen = new Set(), last = '', n = 0
  for (let i = 0; i < 400 && !(await state()).ending; i++) {
    await page.evaluate(async () => { for (let i = 0; i < 5; i++) { window.game.step(100); await new Promise((r) => setTimeout(r)) } })
    const now = await state(); if (now.speech && now.speech !== last && out) { last = now.speech; await step(300); await shot(`2${String.fromCharCode(97 + n++)}-end`) }
    seen.add(now.scene); if (i === 12 || i === 15) await shot(`20-rise${i}`)
  }
  assert((await state()).ending, 'the ending never ended'); assert(await page.evaluate(() => window.game.memory.found.includes('end'))); await shot('30-end')
  assert.deepEqual([...seen].sort(), ['camp', 'cave', 'summit', 'village'])
  assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('zima.1')).did.length), 0); await page.click('#next'); await finish(); assert.equal(await page.evaluate(() => window.game.memory.winters), 2); assert(!(await page.evaluate(() => window.game.did('nose')))); await click('snowman')
  assert.deepEqual(await page.evaluate(() => window.game.errors), []); assert.deepEqual(problems, []); await context.close()
}
server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}`, browser = await chromium.launch(); let bad = 0
  const sizes = [{ name: 'desktop', lang: 'pl-PL', context: { viewport: { width: 1440, height: 900 } } }, { name: 'waiting', lang: 'pl-PL', wait: true, context: { viewport: { width: 1000, height: 700 } } }, { name: 'phone', lang: 'en-GB', context: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, hasTouch: true, isMobile: true } }, { name: 'sideways', lang: 'pl-PL', context: { viewport: { width: 844, height: 390 }, deviceScaleFactor: 3, hasTouch: true, isMobile: true } }]
  await Promise.all(sizes.filter((it) => !process.env.ONLY || it.name === process.env.ONLY).map(async (size) => { try { await play(browser, base, size, size.lang); console.log(size.name, 'ok') } catch (error) { bad++; console.error(size.name, error.message) } }))
  await browser.close(); server.close(); process.exitCode = bad ? 1 : 0
})
