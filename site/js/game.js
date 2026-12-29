// The engine: one canvas in big pixels, the hero, walking, talking, the bag, the pointer and the clock.
// What there is in each place and what it does is in story.js.
import { art } from './art.js'
import { landscape } from './landscape.js'
import { firstStar } from './backdrops.js'
import { words } from './words.js'
import { sound } from './sound.js'
import { story, SECRETS } from './story.js'

const canvas = document.getElementById('stage'), g = canvas.getContext('2d'), far = document.createElement('canvas'), gf = far.getContext('2d'), shade = document.createElement('canvas'), gs = shade.getContext('2d')
const spoken = document.getElementById('spoken')
const query = new URLSearchParams(location.search)
const pick = (list) => list[Math.floor(Math.random() * list.length)]
const between = (from, to) => from + Math.random() * (to - from)
const clamp = (v, from, to) => Math.max(from, Math.min(to, v))
const hashed = (n) => { const x = Math.sin(n * 91.7) * 43758.5453; return x - Math.floor(x) }
const calm = matchMedia('(prefers-reduced-motion: reduce)')

// --- What is remembered ----------------------------------------------------------------------------------------------
const KEY = 'zima.1', fresh = () => ({ scene: 'camp', items: [], did: [], hat: 0, lights: 0, played: 0 })
const memory = { ...fresh(), found: [], winters: 1, lang: null, sound: true, wait: false }
try {
  const old = JSON.parse(localStorage.getItem(KEY) ?? '{}')
  const list = (v, ok) => Array.isArray(v) ? v.filter((it) => typeof it === 'string' && ok(it)) : []
  Object.assign(memory, {
    scene: story.scenes[old.scene] ? old.scene : 'camp', items: list(old.items, (it) => words.items[it]), did: list(old.did, () => true), found: list(old.found, (it) => SECRETS.includes(it)),
    hat: Number(old.hat) || 0, lights: Number(old.lights) || 0, played: Number(old.played) || 0, winters: Math.max(1, Number(old.winters) || 1), lang: ['pl', 'en'].includes(old.lang) ? old.lang : null, sound: old.sound !== false, wait: old.wait === true,
  })
} catch { /* a fresh start */ }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(memory)) } catch { /* only for this visit */ } }
let L = (query.get('lang') ?? memory.lang ?? navigator.language).startsWith('pl') ? 0 : 1
function language(next) { L = next; document.documentElement.lang = L ? 'en' : 'pl'; landscape.language(L === 0); document.title = words.title[L]; printed.clear() }
const line = (entry) => Array.isArray(entry[L]) ? pick(entry[L]) : entry[L]

const has = (item) => memory.items.includes(item)
const gain = (item) => { if (!has(item)) { memory.items.push(item); got = { item, at: now }; sound.play('get') } save() }
const lose = (item) => { memory.items = memory.items.filter((it) => it !== item); if (held === item) held = null; save() }
const did = (step) => memory.did.includes(step)
/** Notes that something has happened, and tells which tasks that opened or closed. */
function done(...steps) {
  const before = tasks()
  for (const step of steps) if (!did(step)) memory.did.push(step)
  const after = tasks()
  const closed = after.find((t) => t.done && !before.find((b) => b.id === t.id)?.done), opened = after.find((t) => !t.done && !before.some((b) => b.id === t.id))
  if (closed) notes.push({ kind: 'ready', id: closed.id })
  if (opened) notes.push({ kind: 'fresh', id: opened.id })
  save()
}
/** The tasks that are known by now, the open ones first. */
const tasks = () => story.tasks.filter((t) => did(t.done) || t.when(did)).map((t) => ({ id: t.id, done: did(t.done) })).sort((a, b) => a.done - b.done)
function discover(name) { if (memory.found.includes(name) || !SECRETS.includes(name)) return; memory.found.push(name); foundUntil = now + 6000; sound.play('found'); save() }

// --- The stage -------------------------------------------------------------------------------------------------------
let W = 0, H = 0, top = 0, now = 0, cell = 4, ratio = 1
let scene = memory.scene, props = []
let held = null, hot = null, pointer = null, byKey = false, foundUntil = 0, got = null
let speech = null, mark = 0, dim = 1, dimTo = 0, title = true, ending = false
let boost = { until: 0, green: false }, shaken = 0, presents = []
let notes = [], note = null
const flakes = [], prints = []
const GROUND = 46

function layout() {
  ratio = devicePixelRatio || 1
  const wide = innerWidth * ratio, high = innerHeight * ratio
  cell = Math.max(1, Math.floor(Math.min(wide / 232, high / 158)))
  W = Math.min(Math.ceil(wide / cell), Math.round(high / cell * 2.5)); H = Math.min(Math.ceil(high / cell), Math.round(W * 1.3)); top = H - GROUND
  for (const it of [canvas, far, shade]) { it.width = W; it.height = H }
  canvas.style.width = `${W * cell / ratio}px`; canvas.style.height = `${H * cell / ratio}px`
  document.documentElement.style.setProperty('--cell', `${cell / ratio}px`)
  furnish()
  hero.x = clamp(hero.x ?? Math.round(W * .64), 5, W - 5); hero.y = clamp(hero.y ?? top + 14, top + 5, H - 13)
  painted = -1e9
}
/** Puts the things of the current place where they stand in this size of window. */
function furnish() {
  props = story.scenes[scene].props.map((it) => ({ box: [-8, -14, 16, 15], near: [-12, 2], ...it, x: Math.round(W * it.at[0]) + (it.at[2] ?? 0), y: top + it.at[1] }))
}
const spot = (name) => props.find((prop) => prop.name === name)
const visible = (prop) => !prop.when || prop.when()

// --- The hero --------------------------------------------------------------------------------------------------------
const hero = { x: null, y: null, left: false, pose: 'stand', going: null, hidden: false, snowy: 0, spin: false, slide: null, step: 0, lift: 0 }
class Stop extends Error {}
let act = 0, busy = false, locked = false, passing = false
const waits = new Set()
/** Something for the current action to wait for; it ends with Stop when another action begins. */
function wait(over) { const mine = act; return new Promise((resolve, reject) => waits.add({ mine, over, resolve, reject })) }
const pause = (ms) => { const until = now + ms; return wait(() => now >= until) }
function settle() {
  for (const it of [...waits]) {
    if (it.mine !== act) { waits.delete(it); it.reject(new Stop()) } else if (it.over()) { waits.delete(it); it.resolve() }
  }
}
/** `remark`: what is said on the way is only a passing remark, which never waits for a click. */
async function perform(action, remark = false) {
  const mine = ++act
  settle()
  Object.assign(hero, { pose: 'stand', going: null, slide: null, hidden: false, spin: false })
  speech = null; busy = true; locked = false; passing = remark
  try { await action() } catch (error) { if (!(error instanceof Stop)) { console.error(error); window.game.errors.push(String(error)) } }
  if (mine === act) { busy = false; locked = false; hero.pose = 'stand'; hero.going = null; hero.spin = false; rest = now + between(16000, 30000) }
}
async function walk(x, y) {
  hero.going = { x: clamp(Math.round(x), 5, W - 5), y: clamp(Math.round(y), top + 5, H - 13) }
  hero.pose = 'walk'
  await wait(() => !hero.going)
  hero.pose = 'stand'
}
const face = (x) => { hero.left = x < hero.x }
async function goTo(prop) {
  const [dx, dy] = prop.near, side = prop.sides && hero.x > prop.x ? -1 : 1
  await walk(prop.x + dx * side, prop.y + dy); face(prop.x + (dx ? 0 : 1))
}
async function pose(name, ms) { hero.pose = name; await pause(ms); hero.pose = 'stand' }
const GOLD = [250, 214, 120]
/** Says something over a head: the hero's, or somebody else's; `who.caption` puts it on the dark screen instead. */
async function say(text, who) {
  speech = { text, who, color: who?.color ?? GOLD, since: now, until: now + 1800 + text.length * 85, important: !passing, over: false }
  spoken.textContent = text
  if (!who?.caption) sound.voice(who?.pitch ?? 1, text.length)
  const mine = speech
  await wait(() => mine.over || (now >= mine.until && !(mine.important && memory.wait)))
  if (speech === mine) speech = null
}
const talk = (entry, who) => say(line(entry), who)
/** Whether the words on the screen stay until a click: the player's setting, for all but passing remarks. */
const waiting = () => Boolean(memory.wait && speech?.important && !speech.over)
/** Ends the line. One that waits ignores the second half of a double click, so that no line is lost unread. */
function hurry() { if (speech && !(waiting() && now - speech.since < 300)) speech.over = true }
/** A conversation that a click only hurries on: lines in order, and who says each. */
async function scene_(entry, ...who) {
  locked = true
  const lines = entry[L]
  for (let i = 0; i < lines.length; i++) await say(lines[i], who[i])
}
const lock = () => { locked = true }

/** Fades to another place and walks in from one side ('left', 'right' or a part of the width). */
async function travel(to, from) {
  locked = true
  dimTo = 1; sound.play('step'); await pause(330)
  enter(to, from)
  dimTo = 0
  await walk(from === 'left' ? 20 : from === 'right' ? W - 20 : hero.x, hero.y)
  locked = false
  const arrive = story.scenes[scene].arrive
  if (arrive) await arrive()
}
function enter(to, from) {
  scene = to; memory.scene = to; prints.length = 0; flakes.length = 0; presents = []; hot = null; boost.until = 0
  landscape.place(to, Boolean(story.scenes[to].events) && !calm.matches)
  furnish()
  hero.y = clamp(hero.y, top + 11, top + 24)
  hero.x = from === 'left' ? 4 : from === 'right' ? W - 4 : typeof from === 'number' ? Math.round(W * from) : hero.x
  hero.left = from === 'right'
  sceneSince = now; painted = -1e9; save(); sound.place(to)
}
let sceneSince = 0

// --- Small things that fly -------------------------------------------------------------------------------------------
const burst = (n, make) => { for (let i = 0; i < n && flakes.length < 900; i++) flakes.push(make(i)) }
const snowOff = (x, y, wide) => burst(34, () => ({ x: x + between(-wide, wide), y: y + between(-8, 8), dx: between(-4, 4), dy: between(4, 14), g: 26, life: between(700, 1700), color: art.colors.w }))
const hearts = (x, y) => { for (let i = 0; i < 3; i++) flakes.push({ x: x + i * 5 - 5, y: y - i * 2, dx: between(-2, 2), dy: -7, g: 0, life: 1800 + i * 300, sprite: 'heart' }) }
const sparks = (x, y, n) => burst(n, () => ({ x: x + between(-3, 3), y, dx: between(-9, 9), dy: between(-34, -10), g: 10, life: between(700, 2000), color: pick([art.colors.y, art.colors.a, art.colors.e]) }))
/** A rocket: up, and then a ball of falling light. */
function rocket() {
  const x = between(W * .1, W * .9), y = between(H * .08, H * .34), color = pick([[255, 120, 110], [255, 210, 120], [140, 220, 170], [150, 200, 255], [220, 160, 255]]), many = calm.matches ? 14 : 44
  sound.play('boom')
  burst(many, (i) => { const a = i / many * Math.PI * 2, far_ = i % 2 ? 26 : 15; return { x, y, dx: Math.cos(a) * far_, dy: Math.sin(a) * far_, g: 9, life: between(900, 1900), color: i % 5 ? color : [255, 255, 255], size: i % 2 ? 2 : 1 } })
}

// --- What is under a point -------------------------------------------------------------------------------------------
const rename = (name) => name === 'yeti' && scene !== 'cave' ? 'yetiFar' : name
const things = () => landscape.things().map((it) => ({ ...it, key: it.name, name: rename(it.name) }))
function under(x, y) {
  const inside = (left, up, wide, high) => x >= left && x < left + wide && y >= up && y < up + high
  if (!hero.hidden && inside(hero.x - 5, hero.y - 17, 10, 18)) return { name: 'hero', own: true }
  const gift = presents.find((it) => inside(it.x - 6, it.y - it.high - 9, 12, 12))
  if (gift) return { name: 'gift', own: true, prop: gift }
  for (const prop of props.filter(visible).sort((a, b) => (b.flat ? -1e4 : 0) + b.y - (a.flat ? -1e4 : 0) - a.y)) if (inside(prop.x + prop.box[0], prop.y + prop.box[1], prop.box[2], prop.box[3])) return { name: prop.name, own: true, prop }
  const exits = story.scenes[scene]
  if (y > top - 24) { if (exits.left && x < 13) return { name: 'left', own: true }; if (exits.right && x > W - 13) return { name: 'right', own: true } }
  const near = things().filter((it) => inside(it.x - 2, it.y - 2, it.w + 4, it.h + 4))
  // The last one drawn is in front, and the many pines only count where nothing else is.
  const thing = near.findLast((it) => it.name !== 'pine') ?? near.at(-1)
  if (thing) return thing
  if (y >= top - 2) return { name: 'ground', own: true }
  if (exits.indoors) return { name: 'nothing', own: true }
  return { name: y > top - 14 ? 'pine' : y > top - 36 ? 'mountain' : 'sky', x: x - 2, y: y - 2, w: 4, h: 4 }
}

function click(x, y) {
  sound.wake()
  if (title || ending) return
  if (locked || waiting()) return hurry()
  const slot = slots().find((it) => x >= it.x - 1 && x < it.x + 20 && y >= it.y - 1 && y < it.y + 20)
  if (slot) { held = held === slot.item ? null : slot.item; sound.play('tick'); return }
  const target = under(x, y), again = hot_ === target.name && now - clicked < 600
  hot_ = target.name; clicked = now
  sound.play('tick')
  if (held && target.name !== 'ground' && target.name !== 'left' && target.name !== 'right') {
    const item = held, use = target.prop?.uses?.[item] ?? story.uses[`${item} ${target.name}`]
    held = null
    return perform(use ? () => use(target.prop ?? target) : () => talk(words.no), !use)
  }
  held = null
  if (target.name === 'left' || target.name === 'right') {
    const side = target.name, exit = story.scenes[scene][side]
    return perform(async () => {
      if (exit.closed?.()) { await walk(side === 'left' ? 16 : W - 16, clamp(y, top + 11, top + 24)); return talk(exit.closed()) }
      // A second click doesn't wait for the walk.
      if (!again) await walk(side === 'left' ? 5 : W - 5, clamp(y, top + 11, top + 24))
      await travel(exit.to, side === 'left' ? 'right' : 'left')
    })
  }
  if (target.name === 'ground') return perform(() => walk(x, y))
  if (target.name === 'nothing') return
  if (target.name === 'gift') return perform(() => openGift(target.prop), true)
  if (target.name === 'hero') return perform(story.hero, true)
  if (target.prop) return perform(() => target.prop.click(target.prop, x, y))
  perform(() => story.landscape(target, () => landscape.poke(target.key && story.near.has(target.key) ? target.key : x, y)), true)
}
let hot_ = '', clicked = -1e9
async function openGift(at) {
  await walk(at.x - 8, at.y + 1); face(at.x); await pose('bend', 700)
  presents = presents.filter((it) => it !== at)
  burst(26, () => ({ x: at.x, y: at.y - 4, dx: between(-16, 16), dy: between(-26, -8), g: 30, life: 1500, color: pick([art.colors.r, art.colors.y, art.colors.g, art.colors.i]) }))
  memory.hat = (memory.hat + 1) % hats.length; discover('gift'); save(); await talk(words.says.gift)
}

// --- Alone -----------------------------------------------------------------------------------------------------------
// With nobody at the mouse the hero lives a quiet life, as in the screen saver this game grew out of.
let rest = 20000, touched = 0
function alone() {
  const fire = things().find((it) => it.name === 'fire')
  const quiet = [() => walk(between(W * .2, W * .8), between(top + 8, H - 16)), async () => { face(between(0, W)); await pause(4000) }]
  if (fire) quiet.push(async () => { await walk(fire.x + fire.w / 2 + 12, top + 7); hero.left = true; hero.pose = 'sit'; await pause(between(14000, 30000)) }, () => lieDown(between(W * .56, W * .7)))
  perform(pick(quiet))
}
async function lieDown(x) {
  await walk(x, top + 25)
  hero.pose = 'angel'; hero.snowy = now + 6000; await pause(3800)
  prints.push({ x: hero.x, y: hero.y, angel: true, at: now, left: hero.left })
}

// --- Drawing ---------------------------------------------------------------------------------------------------------
const hats = [{}, { r: [70, 142, 84] }, { r: [126, 88, 168] }, { r: [58, 142, 176] }, { r: [236, 188, 76] }]
const printed = new Map()
/** Pixel letters with a dark edge, as adventure games had them. `big` makes them bigger. */
function letters(text, x, y, color, wide = Math.min(38, Math.floor((W - 12) / 6)), big = 1, ink = g) {
  const key = `${text}|${color}|${wide}`
  let picture = printed.get(key)
  if (!picture) {
    const lines = ['']
    for (const word of text.split(' ')) { const last = lines.length - 1; if (lines[last] && lines[last].length + word.length + 1 > wide) lines.push(word); else lines[last] += (lines[last] ? ' ' : '') + word }
    const shapes = lines.map((row) => landscape.text(row)), width = Math.max(...shapes.map((s) => s.width)) + 2
    picture = document.createElement('canvas'); picture.width = width; picture.height = lines.length * 13 + 1; picture.tail = shapes.at(-1).width
    const p = picture.getContext('2d')
    for (const edge of [true, false]) {
      p.fillStyle = edge ? 'rgb(12,14,24)' : art.css(color)
      shapes.forEach((shape, i) => {
        const left = 1 + Math.floor((width - 2 - shape.width) / 2), up = 1 + i * 13 + (shape.height < 11 ? 2 : 0)
        for (const [px, py] of shape.pixels) if (edge) p.fillRect(left + px - 1, up + py - 1, 3, 3); else p.fillRect(left + px, up + py, 1, 1)
      })
    }
    if (printed.size > 80) printed.clear()
    printed.set(key, picture)
  }
  const w = picture.width * big, h = picture.height * big
  ink.imageSmoothingEnabled = false
  const left = clamp(Math.round(x - w / 2), 3, Math.max(3, W - w - 3)), up = clamp(Math.round(y - h), 2, H - h - 1)
  ink.drawImage(picture, left, up, w, h)
  return [left + (w + picture.tail * big) / 2, up + h]
}
/** A small arrow at the end of words that wait for a click. */
function more([right, bottom]) {
  if (!waiting()) return
  const x = Math.min(right + 1, W - 8), y = bottom - 7 + Math.floor(now / 400) % 2
  g.fillStyle = 'rgb(12,14,24)'; g.fillRect(x - 1, y - 1, 7, 5)
  g.fillStyle = art.css(GOLD); for (let i = 0; i < 3; i++) g.fillRect(x + i, y + i, 5 - i * 2, 1)
}

const base = () => landscape.palette.k
const tone = (c, p) => art.css(art.mix(base(), c, p))
const grounds = {
  snow: () => tone([206, 218, 244], .34), dark: () => tone([170, 190, 226], .16), ice: () => tone([120, 170, 214], .34), rock: () => 'rgb(26,36,62)', grass: () => 'rgb(120,170,96)',
}
function ground() {
  const kind = landscape.dark ? story.scenes[scene].ground ?? 'snow' : 'grass'
  g.fillStyle = grounds[kind](); g.fillRect(0, top, W, H - top)
  if (kind === 'ice') {
    // The moon on the ice, and long cracks.
    const x = Math.floor(W * .72)
    for (let y = top; y < H; y++) { const half = 3 + Math.round((y - top) * .22 + Math.sin(now / 600 + y) * 1.6); g.fillStyle = `rgba(255,214,150,${.2 - (y - top) * .003})`; g.fillRect(x - half, y, half * 2, 1) }
    for (let i = 0; i < W / 34; i++) { let cx = hashed(i) * W, cy = top + 4 + hashed(i + 9) * (H - top - 8); g.fillStyle = tone([220, 240, 255], .5); for (let k = 0; k < 16; k++) { g.fillRect(Math.round(cx), Math.round(cy), 2, 1); cx += 2; cy += (hashed(i * 7 + k) - .5) * 2.2 } }
  }
  const bright = kind === 'grass' ? 'rgb(146,196,112)' : kind === 'rock' ? 'rgb(44,62,100)' : tone([230, 238, 255], kind === 'dark' ? .24 : .46)
  for (let i = 0; i < W / 8; i++) {
    const x = Math.floor(hashed(i) * W), y = top + 5 + Math.floor(hashed(i + 70) * (H - top - 7)), long = 7 + Math.floor(hashed(i + 140) * 20)
    g.fillStyle = bright; g.fillRect(x, y, long, 1); g.fillRect(x + 4, y - 1, Math.max(1, long - 9), 1)
    if (kind === 'grass') { g.fillStyle = pick2(i); g.fillRect(x + 3, y - 3, 2, 2); g.fillStyle = 'rgb(70,120,60)'; g.fillRect(x + 3, y - 1, 1, 2) } else if ((Math.floor(now / 420) + i) % 9 === 0 && kind !== 'rock') { g.fillStyle = '#fff'; g.fillRect(x + long, y + 3, 1, 1) }
  }
  // Wherever the hero steps, the snow melts down to the grass. Nobody mentions it.
  for (const p of prints) {
    const faded = 1 - (now - p.at) / (p.angel ? 180000 : 60000)
    g.globalAlpha = Math.max(0, faded) * .8
    if (p.angel) { g.fillStyle = '#1b2236'; const rows = art.hero.angel[1]; rows.forEach((row, dy) => { for (let dx = 0; dx < row.length; dx++) if (row[dx] !== '.') g.fillRect(Math.round(p.x - 10) + (p.left ? 19 - dx : dx), Math.round(p.y) - 5 + dy, 1, 1) }) } else if (kind === 'snow' || kind === 'dark') { g.fillStyle = '#41603f'; g.fillRect(p.x, p.y, 2, 1); if (p.x % 3 === 0) { g.fillStyle = '#7fae5c'; g.fillRect(p.x, p.y - 1, 1, 1) } }
    g.globalAlpha = 1
  }
  while (prints.length && (prints.length > 260 || now - prints[0].at > (prints[0].angel ? 180000 : 60000))) prints.shift()
}
const pick2 = (i) => ['#f4e07a', '#f4f4f4', '#d79ad8'][i % 3]

/** A light on the ice instead of a person. */
function reflection() {
  const x = Math.round(hero.x), y = Math.round(hero.y) + 7, long = 6 + Math.round(Math.sin(now / 300) * 1.4)
  g.fillStyle = '#ffe9b0'
  for (let i = 0; i <= long; i++) { g.globalAlpha = .55 * (1 - i / (long + 1)); g.fillRect(x - i, y, 1, 1); g.fillRect(x + i, y, 1, 1); if (i < 5) { g.fillRect(x, y - i, 1, 1); g.fillRect(x, y + i, 1, 1) } }
  g.globalAlpha = .12; g.fillRect(x - 5, y - 3, 11, 7); g.globalAlpha = 1
}
function drawHero() {
  if (hero.hidden) return
  const swap = { ...hats[memory.hat % hats.length] }
  let rows = art.hero[hero.pose]
  if (hero.pose === 'angel') rows = rows[Math.floor(now / 380) % 2]
  else if (hero.pose === 'walk') rows = rows[Math.floor(hero.step / 3.4) % 4]
  else rows = rows[0]
  if (hero.snowy > now) Object.assign(swap, { b: [206, 218, 230], r: [240, 244, 248], c: [186, 202, 216] })
  const bare = did('moved') // the hat went to the snowman
  if (bare) Object.assign(swap, { r: [255, 226, 140], w: [255, 246, 214] })
  const left = hero.spin ? Math.floor(now / 130) % 2 === 0 : hero.left, wide = rows[0].length, y = hero.y - hero.lift
  if (did('mirror')) {
    const glow = 9 + Math.sin(now / 420) * 1.5
    g.fillStyle = '#ffdf90'
    for (const [r, a] of [[glow + 5, .05], [glow, .08], [glow - 4, .1]]) { g.globalAlpha = a; for (let dy = -r; dy <= r; dy++) { const half = Math.round(Math.sqrt(Math.max(0, r * r - dy * dy))); g.fillRect(Math.round(hero.x) - half, Math.round(y - 10 + dy), half * 2 + 1, 1) } }
    g.globalAlpha = 1
    if (Math.random() < .12) flakes.push({ x: hero.x + between(-7, 7), y: y - between(2, 18), dx: between(-2, 2), dy: -5, g: 0, life: 900, color: art.colors.e })
  }
  if (hero.pose !== 'angel' && !hero.lift) { g.globalAlpha = .26; g.fillStyle = '#000'; g.fillRect(Math.round(hero.x) - 4, Math.round(hero.y), 9, 1); g.globalAlpha = 1 }
  if (has('lantern') && scene === 'forest' && ['stand', 'walk'].includes(hero.pose)) art.draw(g, art.sprites.lantern, hero.x + (left ? -12 : 5), y - 9)
  art.draw(g, rows, hero.x - wide / 2, y - rows.length + (hero.pose === 'angel' ? 3 : 0), { left, swap })
  if (now < mark) letters('!', hero.x, y - 19, GOLD)
}
/** More fire on the fire, for a while after something was thrown in. */
function flames(thing) {
  const x = Math.round(thing.x + thing.w / 2), left = Math.min(1, (boost.until - now) / 8000)
  const [outer, inner] = boost.green ? [[70, 178, 120], [170, 236, 190]] : [[236, 120, 48], [250, 210, 110]]
  for (let i = -5; i <= 5; i++) {
    const tall = Math.round((17 - Math.abs(i) * 2.6) * (.6 + .6 * hashed(i + Math.floor(now / 110))) * left)
    if (tall < 1) continue
    g.fillStyle = art.css(outer); g.fillRect(x + i, top - 11 - tall, 1, tall)
    if (tall > 4) { g.fillStyle = art.css(inner); g.fillRect(x + i, top - 11 - (tall >> 1), 1, tall >> 1) }
  }
}
/** The dark of the forest, with holes where there is light. */
function darkness() {
  const lit = has('lantern'), glow = did('mirror') ? 26 : 0
  gs.globalCompositeOperation = 'source-over'; gs.globalAlpha = 1; gs.clearRect(0, 0, W, H); gs.fillStyle = `rgba(4,6,16,${lit ? .64 : .93})`; gs.fillRect(0, 0, W, H)
  gs.globalCompositeOperation = 'destination-out'; gs.fillStyle = '#000'
  const flicker = Math.floor(now / 140) % 3, radius = lit ? 74 + glow + flicker : 17
  for (const [r, a] of [[radius, .3], [radius * .8, .4], [radius * .6, .5], [radius * .4, .6]]) { gs.globalAlpha = a; for (let dy = -Math.round(r); dy <= r; dy++) { const half = Math.round(Math.sqrt(r * r - dy * dy)); gs.fillRect(Math.round(hero.x) - half, Math.round(hero.y - 14 + dy), half * 2, 1) } }
  g.drawImage(shade, 0, 0)
  if (!lit) for (let i = 0; i < 5; i++) if ((Math.floor(now / 900) + i * 2) % 5 > 1) { const x = Math.round(W * (.12 + i * .15)), y = top - 8 - Math.round(hashed(i + 4) * 26); g.fillStyle = '#ffcf70'; g.fillRect(x, y, 1, 1); g.fillRect(x + 3, y, 1, 1) }
}

const slots = () => memory.items.map((item, i) => ({ item, x: W - 23 - i * 22, y: 4 }))
function panel() {
  for (const { item, x, y } of slots()) {
    g.fillStyle = 'rgba(12,14,26,.78)'; g.fillRect(x, y, 19, 19)
    const fresh_ = got?.item === item && now - got.at < 2600 && Math.floor(now / 200) % 2
    g.fillStyle = held === item || fresh_ ? art.css(art.colors.y) : 'rgba(160,170,196,.65)'; g.fillRect(x, y, 19, 1); g.fillRect(x, y + 18, 19, 1); g.fillRect(x, y, 1, 19); g.fillRect(x + 18, y, 1, 19)
    const rows = art.sprites[item]; g.save(); g.beginPath(); g.rect(x + 1, y + 1, 17, 17); g.clip(); art.draw(g, rows, x + 9.5 - rows[0].length / 2, y + 9.5 - rows.length / 2); g.restore()
  }
  const name = hot && (hot.name === 'ground' ? words.walk[L] : exitName(hot.name) ?? words.places[hot.name]?.[L])
  const over = pointer && slots().find((it) => pointer.x >= it.x && pointer.x < it.x + 19 && pointer.y >= it.y && pointer.y < it.y + 19)
  let text = over ? words.items[over.item][L][0] : name
  if (held && !over) text = `${words.use[L]} ${words.items[held][L][1]}${hot && hot.name !== 'ground' && name ? `: ${name}` : '...'}`
  if (text && !locked && !note) letters(text, W / 2, H - 1, [214, 224, 240], Math.floor((W - 12) / 6))
  if (note) letters(`${words[note.kind][L]}: ${words.tasks[note.id][L][0]}`, W / 2, H - 1, note.kind === 'ready' ? [150, 220, 160] : GOLD, Math.floor((W - 12) / 6))
  if (now < foundUntil) letters(`${words.found[L]} ${memory.found.length}/${SECRETS.length}`, W / 2, slots().length > 2 ? 42 : 19, GOLD)
  else if (now - sceneSince < 3200 && !locked) letters(words.scenes[scene][L], W / 2, slots().length > 2 ? 42 : 19, [214, 224, 240], 18)
}
const exitName = (name) => (name === 'left' || name === 'right') && story.scenes[scene][name] ? words.scenes[story.scenes[scene][name].to][L] : undefined

// --- The clock -------------------------------------------------------------------------------------------------------
let before = 0, printedAt = 0, painted = -1e9, show = null
function move(dt) {
  if (hero.slide) {
    const d = hero.slide.x - hero.x, pace = 26 * dt
    if (Math.abs(d) <= pace) { hero.x = hero.slide.x; hero.slide = null } else hero.x += Math.sign(d) * pace
    return
  }
  if (!hero.going) return
  const dx = hero.going.x - hero.x, dy = hero.going.y - hero.y, long = Math.hypot(dx, dy * 1.6), pace = 44 * dt
  if (long <= pace) { hero.x = hero.going.x; hero.y = hero.going.y; hero.going = null; return }
  if (Math.abs(dx) > 1) hero.left = dx < 0
  hero.x += dx / long * pace; hero.y += dy / long * pace; hero.step += pace * .8
  if (hero.step - printedAt > 4) { printedAt = hero.step; prints.push({ x: Math.round(hero.x) - 1 + (Math.floor(hero.step / 4) % 2 ? 2 : -1), y: Math.round(hero.y), at: now }) }
}
function frame(stamp) {
  requestAnimationFrame(frame)
  if (stamp - before < 42) return
  const dt = Math.min(.2, (stamp - before) / 1000)
  before = stamp; now += dt * 1000
  if (!query.has('test')) step(dt)
}
/** Moves the time on and paints. `quiet` leaves the painting out, which the tests do most of the time. */
function step(dt, quiet) {
  move(dt); settle()
  if (!title && !ending) memory.played += dt * 1000
  if (!busy && !title && !ending && now > rest && now - touched > 45000) alone()
  if (!locked && !note && notes.length) { note = notes.shift(); note.until = now + 5500; sound.play(note.kind) }
  if (note && now > note.until) note = null
  dim += clamp(dimTo - dim, -dt * 3.4, dt * 3.4)
  for (const gift of presents) gift.high = Math.max(0, gift.high - 14 * dt)
  if (quiet) return
  const state = story.look()
  // The landscape moves more slowly than the hero, like the backgrounds of old games.
  if (now - painted > 85) { painted = now; gf.imageSmoothingEnabled = false; landscape.draw(gf, W, H, top, now, { ...state, snow: !calm.matches && !story.scenes[scene].indoors }) }
  g.drawImage(far, 0, 0)
  ground()
  if (show?.under) show.under(g, now)
  if (scene === 'lake' && !hero.hidden) reflection()
  const fire = things().find((it) => it.name === 'fire')
  if (fire && now < boost.until) { flames(fire); if (Math.random() < .25) sparks(fire.x + fire.w / 2, top - 12, 1) }
  const seen = props.filter((p) => p.draw && visible(p))
  for (const p of seen) if (p.flat) p.draw(g, p, now)
  const standing = seen.filter((p) => !p.flat).map((p) => [p.y + (p.back ? -40 : 0), () => p.draw(g, p, now)])
  standing.push([hero.y, drawHero])
  for (const gift of presents) standing.push([gift.y, () => { art.draw(g, art.sprites.gift, gift.x - 4, gift.y - gift.high - 6); if (gift.high > 0) { g.fillStyle = 'rgba(230,236,242,.85)'; g.fillRect(gift.x - 6, gift.y - gift.high - 14, 12, 2); g.fillRect(gift.x - 4, gift.y - gift.high - 16, 8, 2); g.fillRect(gift.x - 6, gift.y - gift.high - 12, 1, 5); g.fillRect(gift.x + 5, gift.y - gift.high - 12, 1, 5) } }])
  standing.sort((a, b) => a[0] - b[0]).forEach(([, paint]) => paint())
  if (scene === 'forest' && landscape.dark) darkness()
  for (let i = flakes.length - 1; i >= 0; i--) {
    const f = flakes[i]
    f.life -= dt * 1000; f.dy += f.g * dt; f.x += f.dx * dt; f.y += f.dy * dt
    if (f.life <= 0) { flakes.splice(i, 1); continue }
    if (f.sprite) art.draw(g, art.sprites[f.sprite], f.x - 1, f.y); else { g.fillStyle = art.css(f.color); const size = f.size ?? 1; g.fillRect(Math.round(f.x), Math.round(f.y), size, size) }
  }
  if (show?.over) show.over(g, now)
  if (!title && !ending) {
    if (!locked) for (const side of ['left', 'right']) if (story.scenes[scene][side]) { const push = Math.floor(now / 400) % 2; art.draw(g, art.sprites.go, side === 'left' ? 2 - push : W - 8 + push, top + 14, { left: side === 'left' }) }
    if (speech && !speech.who?.caption) { const at = speech.who?.at?.() ?? [hero.x, hero.y - hero.lift - (hero.pose === 'sit' ? 17 : 21)]; more(letters(speech.text, at[0], at[1], speech.color)) }
    if (byKey && hot && !locked) frameBox(hot)
    if (!show?.bare) panel()
  }
  if (dim > .01) { g.globalAlpha = Math.min(1, dim); g.fillStyle = '#05070f'; g.fillRect(0, 0, W, H); g.globalAlpha = 1; if (speech?.who?.caption) more(letters(speech.text, W / 2, H / 2 + 6, GOLD)) }
  if (title) logo()
  if (now - saved > 15000) { saved = now; save() }
}
let saved = 0
function logo() {
  const [name, hour] = words.title[L].split(', '), big = Math.min(5, Math.floor((W - 16) / (name.length * 6)))
  // On a phone held sideways the menu needs the room below.
  if (H * cell / ratio < 480) { letters(`${name} ${hour}`, W / 2, H * .04 + 39, GOLD, 40, 3); return }
  letters(name, W / 2, H * .1 + 13 * big, [240, 244, 252], 40, big)
  letters(hour, W / 2, H * .1 + 13 * big + 28, GOLD, 40, 2)
}

// --- The pointer and the keys ----------------------------------------------------------------------------------------
const arrow = document.getElementById('pointer'), tip = { arrow: [0, 0], hand: [3, 0] }
let shown = ''
function cursor() {
  const name = title || ending || !pointer || byKey || pointer.touch ? '' : held ?? (hot && !['ground', 'sky', 'nothing'].includes(hot.name) ? 'hand' : 'arrow')
  arrow.hidden = !name
  if (!name) return
  const rows = art.sprites[name], size = Math.max(2, Math.round(cell / ratio * .6)), [dx, dy] = tip[name] ?? [rows[0].length / 2, rows.length / 2]
  if (shown !== name + size) {
    shown = name + size
    arrow.width = rows[0].length; arrow.height = rows.length
    arrow.style.width = `${arrow.width * size}px`; arrow.style.height = `${arrow.height * size}px`
    art.draw(arrow.getContext('2d'), rows, 0, 0)
  }
  arrow.style.transform = `translate(${pointer.page[0] - dx * size}px, ${pointer.page[1] - dy * size}px)`
}
function locate(event) {
  const box = canvas.getBoundingClientRect(), size = cell / ratio
  pointer = { x: (event.clientX - box.left) / size, y: (event.clientY - box.top) / size, page: [event.clientX, event.clientY], touch: event.pointerType === 'touch' }
  byKey = false; touched = now
  hot = title || ending ? null : under(pointer.x, pointer.y)
  cursor()
}
canvas.addEventListener('pointermove', locate)
canvas.addEventListener('pointerleave', () => { if (!byKey) { pointer = null; hot = null; cursor() } })
canvas.addEventListener('pointerdown', (event) => { if (event.button) return; locate(event); click(pointer.x, pointer.y); hot = title || ending ? null : under(pointer.x, pointer.y); cursor() })
canvas.addEventListener('contextmenu', (event) => event.preventDefault())

/** Every place that a key can go to, from left to right, and then the things in the bag. */
function stops() {
  const list = props.filter(visible).map((p) => ({ x: p.x + p.box[0] + p.box[2] / 2, y: p.y + p.box[1] + p.box[3] / 2 }))
  const known = new Set(['pine', 'eyes'])
  for (const it of things()) if (!known.has(it.name)) { known.add(it.name); list.push({ x: it.x + it.w / 2, y: it.y + it.h / 2 }) }
  if (story.scenes[scene].left) list.push({ x: 5, y: top + 17 })
  if (story.scenes[scene].right) list.push({ x: W - 5, y: top + 17 })
  return [...list.filter((it) => it.x >= 0 && it.x < W).sort((a, b) => a.x - b.x), ...slots().map((s) => ({ x: s.x + 9, y: s.y + 9 }))]
}
function frameBox() {
  const p = pointer, r = 6 + Math.floor(now / 300) % 2
  g.fillStyle = art.css(art.colors.y)
  for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { g.fillRect(Math.round(p.x + sx * r - (sx > 0 ? 3 : 0)), Math.round(p.y + sy * r), 4, 1); g.fillRect(Math.round(p.x + sx * r), Math.round(p.y + sy * r - (sy > 0 ? 3 : 0)), 1, 4) }
}
let stop = -1
canvas.addEventListener('keydown', (event) => {
  if (title || ending || event.ctrlKey || event.altKey || event.metaKey) return
  touched = now
  if (locked) { if (['Enter', ' ', 'Tab', 'ArrowRight', 'ArrowLeft'].includes(event.key)) { event.preventDefault(); if (event.key !== 'Tab') hurry() } return }
  if (waiting() && ['Enter', ' ', 'Escape'].includes(event.key)) { event.preventDefault(); return hurry() }
  const go = { ArrowRight: 1, ArrowLeft: -1, Tab: event.shiftKey ? -1 : 1 }[event.key]
  if (go) {
    const list = stops(), next = stop + go
    // Past the last one, Tab leaves the game for the buttons.
    if (event.key === 'Tab' && (next >= list.length || next < 0)) { stop = -1; byKey = false; return }
    event.preventDefault()
    stop = (next + list.length) % list.length
    pointer = { ...list[stop], page: [0, 0] }; byKey = true; hot = under(pointer.x, pointer.y); cursor()
    const slot = slots().find((it) => pointer.x > it.x && pointer.x < it.x + 19 && pointer.y > it.y && pointer.y < it.y + 19)
    spoken.textContent = slot ? words.items[slot.item][L][0] : exitName(hot.name) ?? words.places[hot.name]?.[L] ?? ''
  } else if ((event.key === 'Enter' || event.key === ' ') && byKey) { event.preventDefault(); click(pointer.x, pointer.y) } else if (event.key === 'Escape') held = null
})

landscape.onEvent((name) => {
  if (title || locked || (busy && hero.pose !== 'sit')) return
  mark = now + 1600
  const it = things().find((thing) => thing.key === name); if (it && hero.pose !== 'sit') face(it.x)
})

// --- For the story, the menus and the tests --------------------------------------------------------------------------
export const game = {
  art, words, sound, landscape, firstStar, hero, memory, SECRETS, tasks, hats,
  has, gain, lose, did, done, discover, walk, goTo, face, pose, pause, wait, say, talk, converse: scene_, lock, travel, enter, lieDown, spot, things, letters,
  burst, snowOff, hearts, sparks, rocket, between, pick, clamp, hashed, save, language, layout, perform,
  fade: async (to, ms = 500) => { dimTo = to; await pause(ms) },
  shake: () => { shaken = now + 260 }, present: (x) => { presents = [...presents.slice(-2), { x, y: hero.y, high: hero.y + 10 }] },
  feed: (green) => { boost = { until: now + (green ? 30000 : 45000), green } },
  stage: (next) => { show = next },
  begin() { title = false; dimTo = 0; sceneSince = now; touched = now; rest = now + 20000; canvas.focus() },
  finish() { ending = true; speech = null; cursor() },
  /** A new winter: only the discoveries and the count of winters stay. */
  clear() { Object.assign(memory, fresh()); save() },
  restart() { this.clear(); story.reset(); ending = false; title = false; show = null; notes = []; note = null; landscape.season(false); hero.lift = 0; hero.hidden = false; hero.x = null; hero.y = null; enter('camp'); layout(); touched = now; canvas.focus(); perform(story.wake) },
  get L() { return L }, get W() { return W }, get H() { return H }, get top() { return top }, get now() { return now }, get scene() { return scene }, get title() { return title }, get ending() { return ending }, get busy() { return busy }, get locked() { return locked }, get shaken() { return shaken }, get speech() { return speech?.text }, get held() { return held }, get calm() { return calm.matches },
}
window.game = { ...Object.fromEntries(['memory', 'hero', 'spot', 'did', 'has', 'things', 'tasks'].map((k) => [k, game[k]])), errors: [], click, under, slots, get state() { return { scene, busy, locked, title, ending, speech: speech?.text, waiting: waiting(), W, H, top, cell, ratio, now } }, step: (ms, quiet) => { for (let t = 0; t < ms; t += 50) { now += 50; step(.05, quiet || t + 50 < ms) } } }

story.start(game)
language(L)
sound.set(memory.sound)
landscape.place(scene, Boolean(story.scenes[scene].events) && !calm.matches)
layout()
addEventListener('resize', layout)
addEventListener('pagehide', save)
requestAnimationFrame((stamp) => { before = stamp; dimTo = 0; requestAnimationFrame(frame) })
