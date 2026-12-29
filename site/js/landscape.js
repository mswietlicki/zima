// The landscape behind the game: mountains, forest, camp, weather, and what happens in it now and then.
// Everything is drawn in big pixels on a small canvas. draw() paints one frame of the scene chosen with place();
// things() says what stands where, and poke() lets a thing play its own reaction.
import { backdrops } from './backdrops.js'

// --- Colours ---------------------------------------------------------------------------------------------------
const DUSK = { k: [20, 24, 42], p: [37, 40, 60], r: [48, 52, 74], t: [240, 240, 236], m: [170, 178, 200], l: [58, 62, 84], e: [133, 136, 156], a: [255, 176, 93], i: [150, 200, 240], w: [255, 190, 110], s: [120, 190, 150], d: [255, 130, 118] }
const SPRING = { k: [214, 234, 240], p: [233, 231, 221], r: [227, 227, 216], t: [36, 37, 28], m: [86, 92, 77], l: [209, 209, 195], e: [110, 100, 80], a: [196, 104, 40], i: [70, 130, 150], w: [230, 150, 50], s: [52, 128, 50], d: [190, 50, 40] }
let palette, dark = true, snowy = true, last = 0, wide_ = 300
const blend = (from, to, amount) => from.map((v, i) => Math.round(v + (to[i] - v) * amount))
const css = (c) => `rgb(${c[0]},${c[1]},${c[2]})`
function season(spring) {
  dark = !spring; snowy = !spring
  const next = { ...(spring ? SPRING : DUSK) }
  next.b = blend(next.a, next.k, .42); next.h = blend(next.a, dark ? [255, 255, 255] : next.k, .45)
  next.x = dark ? [236, 242, 246] : [255, 255, 255]; next.o = [30, 34, 40]
  palette = next
}
season(false)
const winter = () => snowy, christmas = () => snowy
const snowColor = () => blend([255, 255, 255], palette.i, dark ? .16 : .24)
let polish = () => true

const sprites = {
  cat: [['...............mm.', '................m.', 'm..m............m.', 'mmmm...mmmmm...mm.', 'mkkmmmmmmmmmmmmm..', 'mmmmmmemmmemmmmm..', 'dmmmmmmmmmmmmmmm..', '.mmmmmmmmmmmmmm...', '..mm.mm..mm.mm....'], [
    '..............mm..', '..............m...', 'm..m...........m..', 'mmmm..mmmmmmm..mm.', 'mkkmmmmmmmmmmmmm..', 'mmmmmmemmmemmmmm..', 'dmmmmmmmmmmmmmmm..', '.mmmmmmmmmmmmmm...', '..mm.mm..mm.mm....']],
  santa: [['...............mm.', '.dd.............m.', 'dddd............m.', 'tttt...mmmmm...mm.', 'mkkmmmmmmmmmmmmm..', 'mmmmmmemmmemmmmm..', 'dmmmmmmmmmmmmmmm..', '.mmmmmmmmmmmmmm...', '..mm.mm..mm.mm....'], [
    '..............mm..', '.dd...........m...', 'dddd...........m..', 'tttt..mmmmmmm..mm.', 'mkkmmmmmmmmmmmmm..', 'mmmmmmemmmemmmmm..', 'dmmmmmmmmmmmmmmm..', '.mmmmmmmmmmmmmm...', '..mm.mm..mm.mm....']],
  snowman: [['...eeee...', '...eeee...', '..eeeeee..', '...xxxx...', '...xoxo...', '...xxww...', '..dddddd..', '..xxxxxd..', '.xxxoxxx..', '.xxxxxxxx.', '.xxxoxxxx.', '..xxxxxx..']],
}

// The 5 by 7 letters, one byte per column.
const font = {
  0: '3e5149453e', 1: '00427f4000', 2: '4261514946', 3: '2141454b31', 4: '1814127f10', 5: '2745454539', 6: '3c4a494930', 7: '0171090503', 8: '3649494936', 9: '064949291e',
  A: '7e1111117e', B: '7f49494936', C: '3e41414122', D: '7f4141221c', E: '7f49494941', F: '7f09090901', G: '3e4149497a', H: '7f0808087f', I: '417f41', J: '2040413f01', K: '7f08142241',
  L: '7f40404040', M: '7f020c027f', N: '7f0408107f', O: '3e4141413e', P: '7f09090906', Q: '3e4151215e', R: '7f09192946', S: '4649494931', T: '01017f0101', U: '3f4040403f', V: '1f2040201f',
  W: '3f4038403f', X: '6314081463', Y: '0708700807', Z: '6151494543', '-': '080808', '.': '60', ',': '4020', '%': '2313086462', '+': '08083e0808', '/': '2010080402', ':': '36', '!': '5f', '?': '0201510906', '·': '08', ' ': '0000', Ł: '7f48444040', "'": '03',
}
const accents = { Ą: 'A,', Ę: 'E,', Ć: 'C´', Ń: 'N´', Ó: 'O´', Ś: 'S´', Ź: 'Z´', Ż: 'Z.' }

function textPixels(text) {
  const pixels = []
  let x = 0
  for (const letter of String(text).toUpperCase().replace(/\s/g, ' ')) {
    const accent = accents[letter]?.[1]
    const columns = (font[accents[letter]?.[0] ?? letter] ?? font['?']).match(/../g).map((byte) => parseInt(byte, 16))
    columns.forEach((bits, i) => { for (let y = 0; y < 7; y++) if (bits >> y & 1) pixels.push([x + i, y + 2]) })
    if (accent === '´') pixels.push([x + 3, 0], [x + 2, 1])
    if (accent === '.') pixels.push([x + 2, 0])
    if (accent === ',') pixels.push([x + 4, 9], [x + 4, 10])
    x += columns.length + 1
  }
  const plain = !/[ĄĘĆŃÓŚŹŻ]/i.test(text)
  return { pixels: plain ? pixels.map(([px, y]) => [px, y - 2]) : pixels, width: Math.max(1, x - 1), height: plain ? 7 : 11 }
}

function drawSprite(ctx, name, frame, x, y, tint) {
  const frames = sprites[name]
  frames[frame % frames.length].forEach((row, dy) => {
    for (let dx = 0; dx < row.length; dx++) {
      const color = palette[row[dx]]
      if (color) { ctx.fillStyle = tint ? tint(color) : css(color); ctx.fillRect(x + dx, y + dy, 1, 1) }
    }
  })
}

// --- Landscapes --------------------------------------------------------------------------------------------------
// Each is drawn in its own small pixels (w by h, the ground at the bottom) at the time t in milliseconds. c(token,
// amount) is a colour laid over the sky.
const hash = (n) => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x) }
const ridge = (x, seed, wide, high) => {
  const at = (s, d) => { const i = Math.floor(x / d), f = x / d - i, u = f * f * (3 - 2 * f); return hash(i + s) * (1 - u) + hash(i + 1 + s) * u }
  return Math.round((at(seed, wide) * .68 + at(seed + 50, wide / 3) * .24 + at(seed + 90, wide / 9) * .08) * high)
}
function land(g, c, w, h, base, seed, wide, high, shift, color) {
  g.fillStyle = color
  for (let x = 0; x < w; x++) { const top = base - ridge(x + shift, seed, wide, high); g.fillRect(x, top, 1, h - top) }
  if (!winter()) return
  g.fillStyle = blendCss(g, color)
  for (let x = 0; x < w; x++) { const top = base - ridge(x + shift, seed, wide, high); g.fillRect(x, top, 1, 1 + Math.floor(hash(Math.floor(x + shift) + seed) * 2.4)) }
}
// Snow on something: its own colour, whitened, so far hills stay far.
const blendCss = (g, color) => { const own = color.match(/\d+/g).map(Number); return css(blend(own, snowColor(), dark ? .3 : .5)) }
function clouds(g, c, w, h, t, count) {
  for (let i = 0; i < count; i++) {
    const x = Math.floor((hash(i + 7) * (w + 60) + t / (700 + i * 90)) % (w + 60)) - 40, y = Math.floor(h * (.12 + hash(i + 20) * .38))
    g.fillStyle = c('m', .16)
    g.fillRect(x + 4, y - 3, 13, 3); g.fillRect(x, y, 26, 3); g.fillRect(x + 9, y - 5, 7, 2)
  }
}
function moon(g, c, x, y, r) {
  mark('moon', x - r, y - r, r * 2 + 1, r * 2 + 1)
  g.fillStyle = c(dark ? 'h' : 'w', dark ? .5 : .4)
  for (let dy = -r; dy <= r; dy++) { const half = Math.round(Math.sqrt(r * r - dy * dy)); g.fillRect(x - half, y + dy, half * 2 + 1, 1) }
  g.fillStyle = c(dark ? 'a' : 'w', .25)
  g.fillRect(x - 3, y - 2, 2, 2); g.fillRect(x + 2, y + 1, 3, 2)
}
function pines(g, c, w, base, shift, gap, tall, color, seed, wide, high) {
  g.fillStyle = color
  for (let i = Math.floor(shift / gap) - 1; i < (shift + w) / gap + 1; i++) {
    if (hash(i + 400) < .3) continue
    const world = Math.floor(i * gap + hash(i) * gap), x = world - Math.floor(shift), size = Math.round(tall * (.6 + hash(i + 9) * .5)), y = base - (high ? ridge(world, seed, wide, high) : 0)
    mark('pine', x - 4, y - size, 9, size)
    for (let r = 0; r < size; r++) { const half = Math.floor((r % 4 + r / 2.6) * .55); g.fillStyle = winter() && r % 4 === 0 ? blendCss(g, color) : color; g.fillRect(x - half, y - size + r, half * 2 + 1, 1) }
  }
}
const tinted = (c, amount) => (color) => c(color, amount)

// What there is to find in the landscapes: high mountains with a cross on the summit, a cable car and a cabin, and
// the camp. A hill is [base, seed, wide, high, shift], as land() has it.
// Things under a pointer: every named thing notes its box while the scene is painted, and poke() looks it up.
let spots = null // only while the scene is being painted
let things = []
let hills = null // the scene's hill, where it stands still
const mark = (name, x, y, wide, high) => { spots?.push({ name, x: Math.round(x), y: Math.round(y), wide, high }) }
const slope = ([base, seed, wide, high, shift], x) => base - ridge(x + shift, seed, wide, high)

/** The rocky range behind the hills: the height of its edge at x. */
function crag([base, seed, , high, shift], x) {
  const at = x + shift, i = Math.floor(at / 44)
  let top = 0
  for (let k = i - 1; k <= i + 1; k++) {
    const middle = k * 44 + hash(k + seed) * 26 + 9, tall = high * (.72 + hash(k + seed + 7) * .72)
    top = Math.max(top, tall - Math.abs(at - middle) * (.62 + hash(k + seed + 3) * .5))
  }
  return base - Math.round(top + hash(Math.floor(at / 3) + seed) * 2)
}
// The highest places of a landscape, looked for once per size of window.
const found = new Map()
function summit(key, w, hill, from, to, height) {
  const id = [key, w, ...hill].join()
  if (!found.has(id)) {
    if (found.size > 60) found.clear()
    let best = Math.floor(w * from)
    for (let x = best; x < w * to; x++) if (height(hill, x) < height(hill, best)) best = x
    found.set(id, best)
  }
  return found.get(id)
}

function mountains(g, c, w, h, hill, moves) {
  const snow = snowColor()
  for (let x = 0; x < w; x++) {
    const top = crag(hill, x), low = slope(hill, x)
    if (top >= low) continue
    g.fillStyle = c('i', .085); g.fillRect(x, top, 1, low - top)
    const at = Math.floor(x + hill[4]), cap = Math.round((hill[0] - top) * (winter() ? .34 : .14) + hash(at) * 4 - 2)
    if (cap > 0) { g.fillStyle = c(snow, dark ? .2 : .75); g.fillRect(x, top, 1, Math.min(cap, low - top)) }
    if (hash(at + 31) > .72) { g.fillStyle = c('i', .15); g.fillRect(x, top + cap + 1 + Math.floor(hash(at + 9) * 6), 1, 3) }
  }
  if (moves) return
  // The cross on the summit, as on Giewont.
  const x = summit('cross', w, hill, .05, .95, crag), y = crag(hill, x)
  g.fillStyle = c('t', .5); g.fillRect(x, y - 6, 1, 6); g.fillRect(x - 1, y - 5, 3, 1)
  mark('cross', x - 3, y - 8, 7, 10)
}

/** On the hills: gullies, a cabin with a light in the window, and a cable car to the rocks. */
function hillside(g, c, w, h, hill, t) {
  if (spots) hills = hill
  const color = (key, amount = 1) => c(pelt[key] ?? key, amount * .62)
  for (let x = 0; x < w; x++) {
    const seed = hash(x + 610)
    if (seed < .9) continue
    const top = slope(hill, x) + 4, long = 3 + Math.floor(hash(x + 9) * 7), lean = hash(x + 4) > .5 ? 1 : -1
    g.fillStyle = winter() ? c(snowColor(), dark ? .16 : .5) : c('a', .19)
    for (let k = 0; k < long; k++) g.fillRect(x + lean * (k >> 1), top + k, 1, 1)
  }
  const cx = summit('cabin', w, hill, .06, .48, slope) - 9, cy = slope(hill, cx + 5) - 7
  figure(g, color, 'cabin', 0, cx, cy)
  g.fillStyle = winter() ? c(snowColor(), dark ? .5 : .95) : color('b')
  for (let r = 0; r < 5; r++) g.fillRect(cx + 4 - r, cy + r, 3 + r * 2, 1)
  g.fillStyle = cabinLit ? c('w', .9) : c('k', .8); g.fillRect(cx + 2, cy + 6, 2, 2)
  for (let i = 0; i < 4; i++) { const age = (t / 130 + i * 6) % 24; g.fillStyle = c('m', .4 * (1 - age / 24)); g.fillRect(cx + 9 + Math.round(Math.sin(age / 4 + i) * 1.5 + age / 5), cy - 1 - Math.round(age / 1.8), 2, 1) }
  mark('cabin', cx - 1, cy - 2, 13, 12)
  // The cable car goes up, waits, and comes back.
  const ax = summit('cable', w, hill, .56, .94, crag), ay = crag(hill, ax), side = ax > w * .75 ? -1 : 1, bx = Math.round(ax + side * Math.max(26, Math.min(70, w * .16))), by = slope(hill, bx)
  if (by - ay < 8) return
  const p = Math.max(0, Math.min(1, Math.abs((t / 42000) % 2 - 1) * 1.3 - .15)), line = (q) => Math.round(ay - 2 + (by - 3 - ay) * q + Math.sin(q * Math.PI) * 4), many = Math.abs(bx - ax)
  g.fillStyle = c('m', .34); for (let k = 0; k <= many; k++) g.fillRect(ax + side * k, line(k / many), 1, 1)
  g.fillStyle = c('m', .6); g.fillRect(ax - 2, ay - 3, 5, 4); g.fillRect(bx - 2, by - 4, 5, 5)
  g.fillStyle = c('w', .7); g.fillRect(ax, ay - 2, 1, 1); g.fillRect(bx, by - 2, 1, 1)
  const gx = Math.round(ax + (bx - ax) * p), gy = line(p)
  g.fillStyle = c('m', .7); g.fillRect(gx, gy, 1, 2); g.fillStyle = c('d', .75); g.fillRect(gx - 2, gy + 2, 5, 4); g.fillStyle = c('w', .8); g.fillRect(gx - 1, gy + 3, 3, 1)
  mark('gondola', gx - 4, gy - 1, 9, 9)
}

let cabinLit = true
let tentUntil = 0

/** The camp around the fire at x: a tent, the cat keeping warm, and a feeder for the birds. */
function camp(g, c, w, h, t, x) {
  const base = h - 6, wide = w > 150, color = (key, amount = 1) => c(pelt[key] ?? key, amount)
  mark('fire', x - 7, base - 16, 15, 16)
  const cat = snowy ? 'santa' : 'cat'
  drawSprite(g, cat, Math.floor(t / 900), x + 13, base - 9, tinted(c, .85))
  mark('cat', x + 13, base - 9, 18, 9)
  const tx = wide ? x + 48 : x - 30, lit = last < tentUntil
  if (lit) { g.fillStyle = c('w', .14); g.fillRect(tx - 14, base - 1, 29, 2) }
  for (let r = 0; r < 13; r++) {
    const half = Math.round(r * .84), y = base - 13 + r
    g.fillStyle = c('i', lit ? .62 : .42); g.fillRect(tx - half, y, half, 1)
    g.fillStyle = c('i', lit ? .46 : .28); g.fillRect(tx, y, half + 1, 1)
    if (r > 4) { const door = Math.round((r - 4) * .4); g.fillStyle = lit ? c('w', .9) : c('k', .9); g.fillRect(tx - door - 1, y, door * 2 + 1, 1) }
    if (winter() && r < 6) { g.fillStyle = c(snowColor(), .8); g.fillRect(tx - half, y, 1 + (r & 1), 1); g.fillRect(tx + half - (r & 1), y, 1 + (r & 1), 1) }
  }
  g.fillStyle = c('e', .8); g.fillRect(tx, base - 15, 1, 2)
  mark('tent', tx - 11, base - 14, 23, 14)
  const fx = Math.floor(w * (wide ? .3 : .1)), fy = base - 15
  g.fillStyle = color('z', .9); g.fillRect(fx, fy + 5, 1, 10); g.fillRect(fx - 4, fy + 5, 9, 1); g.fillRect(fx - 3, fy + 2, 1, 3); g.fillRect(fx + 3, fy + 2, 1, 3)
  for (let r = 0; r < 3; r++) { g.fillStyle = winter() && r < 2 ? c(snowColor(), .85) : color('z', .9); g.fillRect(fx - 1 - r * 2, fy - 1 + r, 3 + r * 4, 1) }
  // A bullfinch comes for a while, pecks and leaves again.
  const visit = (t / 1000) % 47
  if (visit < 19) {
    const away = Math.max(0, 1.5 - visit, visit - 17.5) / 1.5
    figure(g, color, 'finch', away ? 1 : Math.floor(t / 450) % 5 === 0 ? 2 : 0, fx - 2 - away * 34, fy + 1 - away * 22)
  }
  mark('feeder', fx - 6, fy - 3, 13, 18)
}

function snowfall(g, c, w, h, t, strength) {
  const flake = (amount) => css(blend(palette.k, dark ? [255, 255, 255] : palette.i, amount))
  for (let i = 0; i < w * h / 700; i++) {
    const near = i % 5 === 0, speed = near ? 85 : 150
    const y = Math.floor((hash(i + 500) * h + t / speed) % h), x = Math.floor((hash(i + 700) * w + Math.sin(t / 1900 + i) * 5 + t / 400) % w)
    g.fillStyle = flake((near ? .62 : .34) * (strength < 1 ? .8 : 1))
    g.fillRect(x, y, 1, 1)
    if (near && i % 15 === 0) g.fillRect(x + 1, y, 1, 1)
  }
  // It lies deeper where the wind left it.
  g.fillStyle = css(blend(palette.k, snowColor(), dark ? .5 * Math.min(1, strength + .2) : .9))
  for (let x = 0; x < w; x++) { const deep = 1 + ridge(x, 77, 40, 4); g.fillRect(x, h - deep, 1, deep) }
}


// --- Events ------------------------------------------------------------------------------------------------------
// Now and then something happens: a deer at the edge of the trees, Santa, or stranger things. One at a time, with
// quiet between them.
// An event is { when, where, hilly, often, start(), paint(e, g, ink, w, h, age) }. Paint returns false when it is over.
const QUIET = [14000, 40000] // milliseconds between two events
const pelt = { n: [150, 104, 66], u: [204, 112, 48], g: [122, 96, 72], f: [232, 184, 148], y: [226, 210, 190], r: [204, 52, 46], q: [148, 34, 34], z: [110, 78, 48] }
const figures = {
  deer: [
    ['..............g..g.', '...........g..g.g..', '............gggg...', '.............ng....', '............nnnn...', '............nnonn..', '............nnnnno.', '...........nnnn....', 'y.........nnnnn....', 'ynnnnnnnnnnnnn.....', 'nnnnnnnnnnnnnn.....', 'nnnnnnnnnnnnn......', '.nnnnyyyynnnn......', '.nn.......nn.......', '.n.n......n.n......', '.n.n......n.n......', '.n.n......n.n......', '.z.z......z.z......'],
    ['..............g..g.', '...........g..g.g..', '............gggg...', '.............ng....', '............nnnn...', '............nnonn..', '............nnnnno.', '...........nnnn....', 'y.........nnnnn....', 'ynnnnnnnnnnnnn.....', 'nnnnnnnnnnnnnn.....', 'nnnnnnnnnnnnn......', '.nnnnyyyynnnn......', '.nnn......nnn......', '.n..n.....n..n.....', 'n...n....n....n....', 'n....n...n....n....', 'z....z...z.....z...'],
    ['...................', '...................', '...................', '...................', '...................', '...................', '...................', '...................', 'y..................', 'ynnnnnnnnnnnn......', 'nnnnnnnnnnnnnnn....', 'nnnnnnnnnnnnnnnn...', '.nnnnyyyynnnn.nn...', '.nn.......nn..nn.g.', '.n.n......n.n.nnnng', '.n.n......n.n.nong.', '.n.n......n.n..nn..', '.z.z......z.z..o...'],
  ],
  fox: [
    ['............u.u.', '............uuu.', 'uu.........uuouu', 'yuuuuuuuuuuuuyyo', '.uuuuuuuuuuuuy..', '...uuuuuuyuu....', '...u.u...u.u....', '...z.z...z.z....'],
    ['............u.u.', 'uu..........uuu.', 'yuu........uuouu', '..uuuuuuuuuuuyyo', '...uuuuuuuuuuy..', '...uuuuuuyuu....', '..u...u.u...u...', '.z....z.z....z..'],
  ],
  hare: [
    ['.....m.m.', '.....m.m.', '.....mmm.', '.mmm.mmom', 'mmmmmmmm.', 'xmmmmmm..', '.mm..m.m.'],
    ['.........', '....mm...', '.....mmm.', '..mmmmmom', 'xmmmmmmm.', 'mm....mm.', 'm......m.'],
  ],
  cat: [
    ['m...........m.m.', 'm...........mmm.', 'mm.........mmwmm', '.mmmmmmmmmmmmmm.', '..mmmmmmmmmmm...', '..mmmmmmmmmm....', '..m.m....m.m....', '..m.m....m.m....'],
    ['.m..........m.m.', 'mm..........mmm.', 'm..........mmwmm', 'mmmmmmmmmmmmmmm.', '..mmmmmmmmmmm...', '..mmmmmmmmmm....', '.m...m..m...m...', 'm....m..m....m..'],
  ],
  owl: [
    ['mm.........mm', '.mmm.....mmm.', '..mmmmymmmm..', '....mymym....', '.....mwm.....', '......m......'],
    ['.............', '....mmymm....', '..mmmymymmm..', '.mmm.mwm.mmm.', 'mm....m....mm', '.............'],
  ],
  squirrel: [
    ['.uu.......', 'uuuu...u..', 'uu.u..uuo.', 'uu.uuuuuuo', '.uuuuuuy..', '..uuuuy...', '..z..z....'],
    ['..........', '..........', '.......u..', 'uuu...uuo.', '.uuuuuuuuo', '...uuuuy..', '..z....z..'],
  ],
  boar: [
    ['..zzzzz.......', '.zzzzzzzz.z...', 'zzzzzzzzzzzz..', 'zzzzzzzzzzozz.', '.zzzzzzzzzzznn', '.zzzzzzzzzxn..', '..zz...zz.....', '..z.z..z.z....'],
    ['..zzzzz.......', '.zzzzzzzz.z...', 'zzzzzzzzzzzz..', 'zzzzzzzzzzozz.', '.zzzzzzzzzzznn', '.zzzzzzzzzxn..', '..zz...zz.....', '.z..z.z...z...'],
  ],
  piglet: [['.nnnn..', 'nyynnon', 'nnyynnn', '.n..n..'], ['.nnnn..', 'nyynnon', 'nnyynnn', 'n..n...']],
  horse: [
    ['...........n...', '..........znn..', '.........znnon.', 'z.......znnnnnn', 'zz......znnn.nn', 'znnnnnnnnnnn...', 'z.nnnnnnnnnn...', '..nnnnnnnnnn...', '..nn.....nn....', '..n.n....n.n...', '..n.n....n.n...', '..z.z....z.z...'],
    ['...........n...', '..........znn..', '.........znnon.', 'z.......znnnnnn', 'zz......znnn.nn', 'znnnnnnnnnnn...', 'z.nnnnnnnnnn...', '..nnnnnnnnnn...', '..nn.....nn....', '.n..n...n..n...', 'n...n..n...n...', 'z...z..z...z...'],
  ],
  kulig: [['.....rrr...iii...sss..', '.....fff...fff...fff..', '....rrrrr.iiiii.sssss.', 'aaaaaaaaaaaaaaaaaaaaaa', 'ahhhhhhhhhhhhhhhhhhhha', '.aaaaaaaaaaaaaaaaaaaaa', '..z....z....z....z....', 'zzzzzzzzzzzzzzzzzzzzzz']],
  wolf: [
    ['..............', '..............', '.........m.m..', '.........mmmm.', 'm......mmmmomm', 'mmmmmmmmmm....', '.mmmmmmmmm....', '.mm....mm.....', '.m.m...m.m....', '.m.m...m.m....'],
    ['............m.', '...........mm.', '.........mmm..', '........mmmm..', 'm.....mmmm....', 'mmmmmmmmmm....', '.mmmmmmmmm....', '.mm....mm.....', '.m.m...m.m....', '.m.m...m.m....'],
  ],
  yeti: [
    ['............', '...xxxxxx...', '..xxxxxxxx..', '..xiiiiiix..', '..xioiioix..', '..xiiiiiix..', 'xxxxiooixxxx', 'xxxxxxxxxxxx', 'xxxxxxxxxxxx', '..xxxxxxxx..', '..xxxxxxxx..', '..xxxxxxxx..'],
    ['xx.........x', 'xx.xxxxxx.xx', '.xxxxxxxxxx.', '..xiiiiiix..', '..xioiioix..', '..xiiiiiix..', '..xxiooixx..', '..xxxxxxxx..', '..xxxxxxxx..', '..xxxxxxxx..', '..xxxxxxxx..', '..xxxxxxxx..'],
  ],
  skier: [['..r..', '..f..', '.rrr.', 'm.i.m', '.ii..', 'wwwww']],
  ufo: [['.....iiiii.....', '....iitiiii....', '..mmmmmmmmmmm..', 'mmwmmwmmmwmmwmm', '..eeeeeeeeeee..', '....eeeeeee....'], ['.....iiiii.....', '....iitiiii....', '..mmmmmmmmmmm..', 'mmsmmdmmmdmmsmm', '..eeeeeeeeeee..', '....eeeeeee....']],
  jet: [['m........', 'mm..mm...', 'mmmmmmmmm', '.mimimimm', '...mm....', '..mm.....']],
  hedgehog: [['...zzzz...', '..zzzzzzz.', '.zzzzzzzn.', 'zzzzzzznon', 'zzzzzznnno', '..z...z...'], ['...zzzz...', '..zzzzzzz.', '.zzzzzzzn.', 'zzzzzzznon', 'zzzzzznnno', '...z.z....']],
  dragon: [
    ['......ss..............', '......sss.............', '.......sss.........ss.', '.......ssss.......ssss', '........ssss.....ssoss', '........sssss...sss.ss', 's....sssssssssssss....', '.ss.ssssssssssssss....', '..sssssyyyyyyysss.....', '.....ss....ss.........'],
    ['......................', '......................', '...................ss.', '..................ssss', '.................ssoss', '................sss.ss', 's....sssssssssssss....', '.ss.ssssssssssssss....', '..sssssssssyyysss.....', '......sssss..ss.......', '......ssss............', '.....sss..............'],
  ],
  cabin: [['...........', '...........', '...........', '...........', '...........', '.zzzzzzzzz.', '.zzzzzzzzz.', '.zzzzzznnz.', '.zzzzzznnz.']],
  finch: [['oo...', 'oddo.', '.ddoo', '.o.o.'], ['o...o', '.odo.', '..d..', '.....'], ['.....', 'oo...', 'odddo', '.o.oo']],
  bird: [['m...m', '.m.m.', '..m..'], ['.....', 'mm.mm', '..m..']],
  team: [
    ['.......g.g', '.......gg.', '.......nnn', '.nnnnnnnnn', 'ynnnnnnn..', '.nn..nn...', 'n......n..'],
    ['.......g.g', '.......gg.', '.......nnn', '.nnnnnnnnn', 'ynnnnnnn..', '.nn..nn...', '..n.n.....'],
  ],
  sleigh: [['.......rr.........', '......rrrr........', '.....xxxxx........', '..zz...foff.......', '.zzzz..xxxx.......', 'zzzzz.rrxxr.......', 'zzzzzrrrrrrf....w.', '.qrrrrrrrrrrrr.ww.', '.qrrrrrrrrrrrrrr..', '..qrrrrrrrrrrrr...', '...w...w....w...w.', '.wwwwwwwwwwwwwwww.']],
  gift: [['.y.y.', '..y..', 'rryrr', 'yyyyy', 'rryrr']],
  balloon: [['....rrrrr....', '..rrryyyrrr..', '.rrryyyyyrrr.', 'rrrryyyyyrrrr', 'rrrryyyyyrrrr', 'rrrryyyyyrrrr', 'rrrryyyyyrrrr', '.rrryyyyyrrr.', '.rrrryyyrrrr.', '..rrryyyrrr..', '...rryyyrr...', '....ryyyr....', '....g...g....', '.....g.g.....', '....zzzzz....', '....zzzzz....', '.....zzz.....']],
}
// Where animals walk, counted up from the bottom, and what kind of place it is.
let place = 'forest', floor = 4

let body = null // the box around what the current event has drawn
function figure(g, ink, name, frame, x, y, left, amount = 1) {
  const frames = figures[name]
  if (body) { body.x0 = Math.min(body.x0, x); body.y0 = Math.min(body.y0, y); body.x1 = Math.max(body.x1, x + frames[0][0].length); body.y1 = Math.max(body.y1, y + frames[0].length) }
  x = Math.round(x); y = Math.round(y)
  frames[frame % frames.length].forEach((row, dy) => {
    for (let dx = 0; dx < row.length; dx++) if (row[dx] !== '.') { g.fillStyle = ink(row[dx], amount); g.fillRect(x + (left ? row.length - 1 - dx : dx), y + dy, 1, 1) }
  })
}
const between = (from, to) => from + Math.random() * (to - from)
const chance = (p) => Math.random() < p
  const open = (from, to) => between(from, to)

/** An animal that crosses the whole ground at `pace` cells a second. */
const crossing = (name, pace, step, hop = 0) => ({
  start: () => ({ left: chance(.5) }),
  paint(e, g, ink, w, h, age) {
    const frames = figures[name], wide = frames[0][0].length, far = age / 1000 * pace - wide
    if (far > w) return false
    const beat = age / step, lift = hop ? Math.round(Math.abs(Math.sin(beat * Math.PI / 2)) * hop) : 0
    figure(g, ink, name, Math.floor(beat), e.left ? w - far - wide : far, h - floor - frames[0].length - lift, e.left)
  },
})

const events = {
  // A handful of them, one after another.
  // Santa, four reindeer and now and then a present over the side.
  santa: {
    when: christmas, often: 4,
    start: () => ({ left: chance(.5), y: open(.08, .65, 14), drops: [between(.2, .45), between(.55, .8)] }),
    paint(e, g, ink, w, h, age) {
      const long = 82, pace = 21, far = age / 1000 * pace - long, fall = 7
      const at = (x) => Math.round(e.y * h + Math.sin((far + x) / 26) * 4 - (far + x) / w * h * .05)
      const put = (x, wide) => e.left ? w - far - x - wide : far + x
      let busy = far < w + 24
      for (let i = 0; i < 14; i++) {
        const x = -2 - i * 2 - hash(i) * 3
        if ((Math.floor(age / 180) + i) % 3) { g.fillStyle = ink('w', 1 - i / 15); g.fillRect(Math.round(put(x, 1)), at(x) + 9 + Math.floor(hash(i + 40) * 4), 1, 1) }
      }
      g.fillStyle = ink('e', .9)
      for (let x = 16; x < 74; x++) g.fillRect(Math.round(put(x, 1)), at(x) + 7, 1, 1)
      for (let i = 0; i < 4; i++) {
        const x = 24 + i * 14
        figure(g, ink, 'team', Math.floor(age / 270) + i % 2, put(x, 10), at(x) + 3, e.left)
        if (i === 3) { g.fillStyle = ink('d'); g.fillRect(Math.round(put(x + 10, 1)), at(x) + 5, 1, 1) }
      }
      figure(g, ink, 'sleigh', 0, put(0, 18), at(0), e.left)
      for (const drop of e.drops) {
        // Seconds since this present left the sleigh.
        const since = age / 1000 - (drop * w + long) / pace, y = at(0) + 10 + since * fall
        if (since < 0) { busy = true; continue }
        if (y > h - floor - 5) continue
        busy = true
        const x = (e.left ? w - drop * w : drop * w) + Math.sin(since * 1.4) * 3
        g.fillStyle = ink('t', .8); g.fillRect(Math.round(x) - 1, Math.round(y) - 6, 7, 1); g.fillRect(Math.round(x), Math.round(y) - 7, 5, 1)
        g.fillStyle = ink('e', .8); g.fillRect(Math.round(x) - 1, Math.round(y) - 5, 1, 2); g.fillRect(Math.round(x) + 5, Math.round(y) - 5, 1, 2); g.fillRect(Math.round(x), Math.round(y) - 3, 1, 2); g.fillRect(Math.round(x) + 4, Math.round(y) - 3, 1, 2)
        figure(g, ink, 'gift', 0, x, y - 1)
      }
      return busy
    },
  },
  // It comes out of the trees, looks around, grazes a while and goes on its way.
  deer: {
    where: ['forest'], often: 5,
    start: () => ({ left: chance(.5), stop: between(.1, .32), stay: between(12000, 20000), back: chance(.5) }),
    paint(e, g, ink, w, h, age) {
      const pace = 9, wide = 19, there = (e.stop * w + wide) / pace * 1000, gone = age - there - e.stay
      e.there = there
      let x = e.stop * w, frame = 0, left = e.left
      if (age < there) { x = age / 1000 * pace - wide; frame = Math.floor(age / 360) }
      else if (gone < 0) { const calmly = (age - there) % 7000; frame = calmly > 2200 && calmly < 6200 ? 2 : 0 }
      else { x += (e.back ? -1 : 1) * gone / 1000 * pace; frame = Math.floor(gone / 360); if (e.back) left = !left }
      if (gone > 0 && (x < -wide || x > w)) return false
      figure(g, ink, 'deer', frame === 2 && age >= there && gone < 0 ? 2 : frame % 2, e.left ? w - x - wide : x, h - floor - 18, left)
    },
  },
  squirrel: { where: ['forest'], often: 3, ...crossing('squirrel', 22, 170, 2) },
  // A sow and her four striped piglets, one of them always late.
  boars: {
    where: ['forest'], often: 3,
    start: () => ({ left: chance(.5) }),
    paint(e, g, ink, w, h, age) {
      const lead = age / 1000 * 11 - 14
      for (let i = 0; i < 5; i++) {
        const back = i ? 6 + i * 9 + (i === 4 ? 9 + Math.sin(age / 1700) * 6 : 0) : 0, x = lead - back, wide = i ? 7 : 14
        figure(g, ink, i ? 'piglet' : 'boar', Math.floor(age / (i ? 150 : 260)) + i, e.left ? w - x - wide : x, h - floor - (i ? 4 : 8) - (i && Math.floor(age / 300 + i) % 3 === 0 ? 1 : 0), e.left)
      }
      return lead - 60 < w
    },
  },
  // A sleigh ride with torches.
  kulig: {
    when: winter, where: ['forest'], often: 3,
    start: () => ({ left: chance(.5) }),
    paint(e, g, ink, w, h, age) {
      const far = age / 1000 * 15 - 46, put = (x, wide) => Math.round(e.left ? w - far - x - wide : far + x), base = h - floor
      g.fillStyle = ink('z'); for (let x = 20; x < 34; x++) g.fillRect(put(x, 1), base - 5, 1, 1)
      figure(g, ink, 'horse', Math.floor(age / 210), put(31, 15), base - 12, e.left)
      figure(g, ink, 'kulig', 0, put(0, 22), base - 9, e.left)
      for (const x of [2, 21]) {
        const flame = Math.floor(age / 130 + x) % 3
        g.fillStyle = ink('z'); g.fillRect(put(x, 1), base - 13, 1, 7)
        g.fillStyle = ink('w'); g.fillRect(put(x - 1, 3), base - 15, 3, 2); g.fillRect(put(x + flame - 1, 1), base - 17, 1, 2)
        g.globalAlpha = .07; for (const [dx, dy] of [[5, 2], [4, 4], [2, 5]]) g.fillRect(put(x - dx, dx * 2 + 1), base - 15 - dy, dx * 2 + 1, dy * 2 + 1); g.globalAlpha = 1
      }
      return far < w
    },
  },
  // On top of the hill, against the stars.
  wolf: {
    when: () => dark, hilly: true, where: ['forest'], often: 3,
    start: () => ({}),
    paint(e, g, ink, w, h, age) {
      const top = summit('wolf', w, hills, .2, .9, slope), walk = Math.max(0, 5000 - age, age - 17000) / 1000 * 5, x = top - 6 - (age < 9000 ? walk : -walk), y = (at) => slope(hills, Math.round(at) + 6) - 9
      const howl = age > 6500 && age < 15500 && age % 4500 > 1500
      const shown = Math.min(1, age / 1500, (22000 - age) / 1500)
      figure(g, ink, 'wolf', howl ? 1 : 0, x, y(x), false, Math.max(0, shown) * .9)
      if (howl) for (let i = 0; i < 3; i++) { const p = (age / 1100 + i / 3) % 1; g.fillStyle = ink('t', .7 * (1 - p)); for (let a = -2; a <= 2; a++) g.fillRect(Math.round(x + 15 + p * 13 - Math.abs(a) * .6), Math.round(y(x) - 2 - p * 9 + a * (1 + p)), 1, 1) }
      return age < 22000
    },
  },
  // Down the hill in curves, with a track behind.
  skier: {
    when: winter, hilly: true, where: ['forest'], often: 4,
    start: () => ({ side: chance(.5) ? 1 : -1 }),
    paint(e, g, ink, w, h, age) {
      const from = summit('ski', w, hills, .2, .8, slope), at = (time) => { const s = time / 1000 * 7; return [from + e.side * (s * .8 + Math.sin(s / 3.4) * 4), slope(hills, Math.round(from + e.side * s * .8)) + s * .22] }
      const [x, y] = at(age), left = at(age + 90)[0] < x
      g.fillStyle = ink('i', dark ? .35 : .5); for (let k = 1; k < 45; k++) if (age > k * 130) { const [tx, ty] = at(age - k * 130); g.fillRect(Math.round(tx), Math.round(ty), 1, 1) }
      if (y > h - floor - 5 || x < -6 || x > w + 6 || age > 16000) return false
      figure(g, ink, 'skier', 0, x - 2, y - 5, left)
    },
  },
  // Somebody lives up there, and is shy.
  yeti: {
    when: winter, hilly: true, where: ['forest'], often: 1,
    start: () => ({ at: between(.15, .85) }),
    paint(e, g, ink, w, h, age) {
      const x = Math.round(e.at * w), up = Math.min(1, age / 1600, (9000 - age) / 500), top = Math.min(...Array.from({ length: 12 }, (_, i) => slope(hills, x + i)))
      if (up <= 0) return false
      // Only what is above the edge of the hill shows.
      g.save(); g.beginPath()
      for (let i = 0; i < 12; i++) g.rect(x + i, 0, 1, slope(hills, x + i))
      g.clip(); figure(g, ink, 'yeti', age > 3000 && age < 7000 ? Math.floor(age / 360) : 0, x, top + 3 - up * 11); g.restore()
    },
  },
  plane: {
    often: 2,
    start: () => ({ left: chance(.5), y: open(.05, .4, 8) }),
    paint(e, g, ink, w, h, age) {
      const x = age / 1000 * 17 - 9, y = Math.round(e.y * h), put = (at, wide) => Math.round(e.left ? w - at - wide : at)
      if (dark) {
        g.fillStyle = ink('m', .7); g.fillRect(put(x, 7), y + 2, 7, 1)
        if (age % 1300 < 200) { g.fillStyle = ink('t'); g.fillRect(put(x + 3, 2), y + 1, 2, 2) }
        g.fillStyle = ink(age % 900 < 450 ? 'd' : 's'); g.fillRect(put(x + 1, 1), y + 3, 1, 1)
      } else {
        for (let i = 2; i < 90; i++) { g.fillStyle = ink('m', .3 * (1 - i / 90)); g.fillRect(put(x - i, 1), y + 2, 1, i > 45 ? 2 : 1) }
        figure(g, ink, 'jet', 0, put(x, 9), y, e.left, .8)
      }
      return x - 90 < w
    },
  },
  // Visitors. They only borrow the hare.
  ufo: {
    where: ['forest', 'town'], often: .7,
    start: () => ({ x: between(.2, .8), left: chance(.5) }),
    paint(e, g, ink, w, h, age) {
      const ease = (p) => p * p * (3 - 2 * p), come = ease(Math.min(1, age / 3500)), go = Math.max(0, age - 14000) / 1000, ground = h - floor, high = ground - 48
      const x = e.x * w - 7 + (e.left ? 1 : -1) * (1 - come) * w - go * go * 40 * (e.left ? 1 : -1), y = high - (1 - come) * 30 - go * go * 22 + Math.sin(age / 500) * 1.5
      if (age > 4000 && age < 13600) {
        const lift = Math.max(0, Math.min(1, (age - 6500) / 5500))
        for (let r = Math.round(y) + 6; r < ground; r++) { const half = 2 + (r - y) * .17; g.globalAlpha = .13 + .05 * ((r + Math.floor(age / 90)) % 4 === 0); g.fillStyle = ink('s'); g.fillRect(Math.round(x + 7 - half), r, Math.round(half * 2), 1) }
        g.globalAlpha = 1
        if (lift < 1) figure(g, ink, 'hare', lift ? 1 : 0, x + 3 + Math.sin(age / 300) * (lift ? 1 : 0), ground - 7 - lift * (ground - y - 13), Math.floor(age / 700) % 2 === 1 && lift > 0)
      }
      figure(g, ink, 'ufo', Math.floor(age / 270), x, y)
      return y > -14
    },
  },
  // There be dragons, very seldom.
  dragon: {
    when: () => dark, often: .6,
    start: () => ({ left: chance(.5), y: open(.1, .45, 12) }),
    paint(e, g, ink, w, h, age) {
      const x = age / 1000 * 16 - 22, y = e.y * h + Math.sin(age / 700) * 3, put = (at) => Math.round(e.left ? w - x - at - 1 : x + at), blow = age % 6500
      figure(g, ink, 'dragon', Math.floor(age / 330), e.left ? w - x - 22 : x, y, e.left)
      if (blow > 4200) for (let i = 0; i < 26; i++) { const p = ((blow - 4200) / 620 + hash(i)) % 1; if (blow - 4200 < p * 620) continue; g.fillStyle = ink(p < .4 ? 'w' : 'd', 1 - p * .8); g.fillRect(put(23 + p * 20), Math.round(y + 5 + (hash(i + 30) - .4) * p * 13), p < .6 ? 2 : 1, 1) }
      return x < w
    },
  },
  // New Year's Eve, from six in the evening until two at night.
  fireworks: {
    when: () => false, often: 0,
    start: () => ({ shots: Array.from({ length: 13 }, (_, i) => ({ at: i * 1000 + between(0, 700), x: between(.1, .9), y: between(.1, .45), color: ['d', 'w', 's', 'i', 'a'][i % 5], many: 14 + i % 3 * 6 })) }),
    paint(e, g, ink, w, h, age) {
      for (const s of e.shots) {
        const since = age - s.at, x = s.x * w, y = s.y * h
        if (since < 0 || since > 2900) continue
        if (since < 900) { const p = since / 900, at = h - floor - (h - floor - y) * (1 - (1 - p) ** 2); g.fillStyle = ink('w'); g.fillRect(Math.round(x), Math.round(at), 1, 2); g.fillStyle = ink('w', .4); g.fillRect(Math.round(x), Math.round(at) + 2, 1, 4); continue }
        const p = (since - 900) / 2000, far = (1 - (1 - p) ** 3) * 21
        for (let i = 0; i < s.many; i++) for (const k of [1, .62]) {
          if (p > .6 && (i + Math.floor(age / 90)) % 3 === 0) continue
          const angle = i / s.many * Math.PI * 2
          g.fillStyle = ink(k === 1 ? s.color : 't', 1 - p); g.fillRect(Math.round(x + Math.cos(angle) * far * k), Math.round(y + Math.sin(angle) * far * k + p * p * 9), 1, 1)
        }
      }
      return age < 16500
    },
  },
  fox: { where: ['forest', 'town'], often: 3, ...crossing('fox', 20, 200) },
  hare: { where: ['forest'], often: 3, ...crossing('hare', 17, 260, 3) },
  owl: {
    when: () => dark, where: ['forest'], often: 3,
    start: () => ({ left: chance(.5), y: open(.15, .65, 8) }),
    paint(e, g, ink, w, h, age) {
      const x = age / 1000 * 19 - 13, glide = age % 3600 > 2000
      figure(g, ink, 'owl', glide ? 0 : Math.floor(age / 200), e.left ? w - x - 13 : x, e.y * h + Math.sin(age / 1300) * 6, e.left)
      return x < w
    },
  },
  birds: {
    when: () => !dark, often: 4,
    start: () => ({ left: chance(.5), y: open(.12, .6, 16) }),
    paint(e, g, ink, w, h, age) {
      const lead = age / 1000 * 15
      for (let i = 0; i < 9; i++) { const row = Math.ceil(i / 2), x = lead - row * 8, y = e.y * h + 8 + (i % 2 ? -1 : 1) * row * 3 + Math.sin(age / 900 + i) * 1.2; figure(g, ink, 'bird', Math.floor(age / 300) + i, e.left ? w - x : x, y) }
      return lead - 40 < w
    },
  },
  balloon: {
    when: () => !dark, often: 2,
    start: () => ({ left: chance(.5), y: open(.1, .6, 18) }),
    paint(e, g, ink, w, h, age) { const x = age / 1000 * 7 - 13; figure(g, ink, 'balloon', 0, e.left ? w - x - 13 : x, e.y * h + Math.sin(age / 2600) * 4); return x < w },
  },
  // Northern lights: curtains that brighten, sway and fade over the stars.
  aurora: {
    when: () => dark && winter(), often: 2,
    start: () => ({ seed: between(0, 90), y: between(.16, .3), long: 34000 }),
    paint(e, g, ink, w, h, age) {
      const bright = Math.sin(Math.min(1, age / e.long) * Math.PI)
      for (let band = 0; band < 2; band++) {
        g.fillStyle = css(palette[band ? 'i' : 's'])
        for (let x = 0; x < w; x += 2) {
          const sway = Math.sin(x / 31 + age / 5200 + e.seed + band * 2) * 9 + Math.sin(x / 13 - age / 3900 + e.seed) * 3
          const glow = (.5 + .5 * Math.sin(x / 9 + age / 1500 + band * 3)) * Math.sin(x / w * Math.PI), high = h * (.1 + .09 * glow), y = h * (e.y + band * .07) + sway
          for (let k = 0; k < 5; k++) { g.globalAlpha = bright * (.05 + .13 * glow) * (k + 1) / 5; const from = Math.round(y - high + k * high / 5); g.fillRect(x, from, 2, Math.round(y - high + (k + 1) * high / 5) - from) }
        }
      }
      g.globalAlpha = 1
      return age < e.long
    },
  },
}

let event = null, heard = () => {}
let nextEvent = between(6000, 16000)
let before = []
const begin = (name, time) => {
  event = { ...events[name].start(), name, since: time }; before = [name, ...before].slice(0, 5)
  heard(name)
}
function choose() {
  const able = Object.entries(events).filter(([name, e]) => (!e.hilly || hills) && !before.includes(name) && (e.when?.() ?? true) && (!e.where || e.where.includes(place)))
  let left = Math.random() * able.reduce((sum, [, e]) => sum + e.often, 0)
  return able.find(([, e]) => (left -= e.often) < 0)?.[0]
}

// --- Easter eggs -------------------------------------------------------------------------------------------------
// What a click on the bare background finds. Each of the things in the picture answers in its own way: a word in pixel
// letters, sparks, a jump. Nothing says so anywhere. `effects` are { since, life, paint(g, ink, w, h, age) }.
let effects = []
let moonPokes = 0
let hop = -1e9
let hidden = 0 // the eyes between the trees stay away after a poke
const sayings = {
  fire: ['TRZASK', 'CRACKLE'], cat: ['MRRR', 'PURR'], snowman: ['HEJ!', 'HI!'], tent: ['CHRRR', 'ZZZ'], gondola: ['JUHU!', 'YAY!'], feeder: ['FIU FIU', 'TWEET'], 'christmas-star': ['WESOŁYCH ŚWIĄT', 'MERRY CHRISTMAS'], cabin: ['DOBRANOC', 'GOOD NIGHT'],
  santa: ['HO HO HO', 'HO HO HO'], deer: ['!', '!'], fox: ['?', '?'], hare: ['!!', '!!'], squirrel: ['MÓJ!', 'MINE!'], owl: ['HU HU', 'HOO HOO'], boars: ['CHRUM', 'OINK'], kulig: ['WIO!', 'GEE-UP!'], wolf: ['AUUU', 'AWOO'], skier: ['Z DROGI!', 'WATCH OUT!'],
  yeti: ['BRRR', 'BRRR'], ufo: ['PI PI PI', 'BEEP BEEP'], dragon: ['ROAR', 'ROAR'], robot: ['BIP', 'BEEP'], balloon: ['AHOJ!', 'AHOY!'], birds: ['KRA KRA', 'CAW CAW'], hedgehog: ['TUP TUP', 'TIP TAP'], plane: ['BZZZ', 'BZZZ'],
}
function say(text, x, y, wait = 0, bright = 1) {
  const shape = textPixels(text)
  effects.push({ since: last + wait, life: 2200, paint(g, ink, w, h, age) {
    const left = Math.round(Math.max(2, Math.min(w - shape.width - 2, x - shape.width / 2))), top = Math.round(Math.max(2, y - shape.height - 3 - age / 420))
    g.fillStyle = ink('t', bright * Math.min(1, age / 200, (2200 - age) / 600))
    for (const [dx, dy] of shape.pixels) g.fillRect(left + dx, top + dy, 1, 1)
  } })
}
const speak = (name, x, y) => { const word = sayings[name]; if (word) say(word[polish() ? 0 : 1], x, y) }
function burst(x, y, many, color, up) {
  const bits = Array.from({ length: many }, () => ({ x: x + between(-3, 3), y, dx: between(-9, 9), dy: -between(up * .4, up), life: between(700, 1700) }))
  effects.push({ since: last, life: 1700, paint(g, ink, w, h, age) {
    const s = age / 1000
    for (const b of bits) if (age < b.life) { g.fillStyle = ink(color, 1 - age / b.life); g.fillRect(Math.round(b.x + b.dx * s), Math.round(b.y + b.dy * s + 16 * s * s), 1, 1) }
  } })
}
const answers = {
  fire: ({ x, y, wide }) => burst(x + wide / 2, y + 4, 34, 'w', 34),
  snowman: () => { hop = last },
  tent: () => { tentUntil = last + 7000 },
  cabin: () => { cabinLit = !cabinLit },
  // The third knock on the moon is heard further away.
  moon({ x, y, wide }) {
    const middle = x + (wide >> 1), cy = y + (wide >> 1)
    effects.push({ since: last, life: 3600, paint(g, ink, w, h, age) {
      g.fillStyle = ink('k'); g.fillRect(middle - 2, cy - 1, 1, 2)
      if (age > 1300 && age < 1800) g.fillRect(middle + 1, cy, 3, 1); else g.fillRect(middle + 2, cy - 1, 1, 2)
      g.fillRect(middle - 1, cy + 3, 3, 1); g.fillRect(middle - 2, cy + 2, 1, 1); g.fillRect(middle + 2, cy + 2, 1, 1)
    } })
    if (++moonPokes % 3 === 0 && alive) begin('ufo', last)
  },
  // Snow falls off the tree, and sometimes somebody lives there.
  pine({ x, y, wide, high }) {
    if (winter()) for (let i = 0; i < 3; i++) burst(x + wide / 2, y + high * (.3 + i * .25), 8, 'x', 4)
    if (!event && place === 'forest' && chance(.3)) begin(dark && chance(.4) ? 'owl' : 'squirrel', last)
  },
  // The mountains answer.
  mountain({ x, y }) { const word = polish() ? 'HOP HOP' : 'HELLO'; say(word, x, y); say(word, x + 34, y - 9, 900, .6); say(word, x - 30, y - 15, 1800, .35) },
  eyes: () => { hidden = last + 60000 },
  santa: () => { const at = ((last - event.since) / 1000 * 21 - 82) / wide_; if (at > 0 && at < 1) event.drops.push(at) },
  deer: () => { event.stay = Math.min(event.stay, Math.max(0, last - event.since - event.there)) },
}
answers.cross = answers.mountain
/** Knocks at a point of the page, or at a thing by its name. Gives the name of what answered. */
const poke = (x, y) => {
  let thing
  if (typeof x === 'string') thing = things.findLast((it) => it.name === x)
  else {
    thing = things.findLast((it) => x >= it.x - 1 && x <= it.x + it.wide + 1 && y >= it.y - 1 && y <= it.y + it.high + 1)
    if (!thing && hills && y < hills[0] && y > Math.min(crag(hills, Math.floor(x)), slope(hills, Math.floor(x)))) thing = { name: 'mountain', x, y, wide: 0, high: 0 }
  }
  if (!thing) return null
  speak(thing.name, thing.x + thing.wide / 2, thing.y)
  answers[thing.name]?.(thing)
  return thing.name
}
const snowmanHop = () => { const p = (last - hop) / 620; return p >= 0 && p < 1 ? Math.round(Math.sin(p * Math.PI) * 6) : 0 }

/** Two eyes in the dark between the trees, now here and now there. */
function eyes(g, ink, w, h, time) {
  if (!dark || place !== 'forest' || time < hidden) return
  const turn = Math.floor(time / 23000), since = time % 23000
  if (since > 6500 || hash(turn + 12) < .35) return
  const x = Math.round((.06 + hash(turn) * .88) * w), y = h - floor - 7 - Math.floor(hash(turn + 5) * 4)
  mark('eyes', x - 1, y - 1, 5, 3)
  if (since % 2300 < 180) return
  g.fillStyle = ink('w', .85); g.fillRect(x, y, 1, 1); g.fillRect(x + 2, y, 1, 1)
}

const happenings = (g, w, h, time, strength) => {
  if (!alive) { event = null; effects = effects.filter((it) => time - it.since < it.life); for (const it of effects) if (time >= it.since) it.paint(g, (color, amount = 1) => css(blend(palette.k, typeof color === 'string' ? pelt[color] ?? palette[color] : color, amount)), w, h, time - it.since); return }
  // A little stronger than the landscape, so that it is noticed, and still far weaker than text.
  const ink = (color, amount = 1) => css(blend(palette.k, typeof color === 'string' ? pelt[color] ?? palette[color] : color, Math.min(1, amount * (.4 + strength * .55))))
  eyes(g, ink, w, h, time)
  if (!event && time >= nextEvent) { const name = choose(); if (name) begin(name, time) }
  if (event) {
    body = { x0: 1e9, y0: 1e9, x1: -1e9, y1: -1e9 }
    const { name } = event
    if (events[name].paint(event, g, ink, w, h, time - event.since) === false) { event = null; nextEvent = time + between(...QUIET) }
    else if (body.x1 > 0 && body.x0 < w) mark(name, body.x0, body.y0, body.x1 - body.x0, body.y1 - body.y0)
    body = null
  }
  effects = effects.filter((it) => time - it.since < it.life)
  for (const it of effects) if (time >= it.since) it.paint(g, ink, w, h, time - it.since)
}
/** Plays one now: play('santa'). Without a name, any that fits. */
const play = (name) => { if (!alive) return false; if (events[name]?.hilly && !hills) return false; name = events[name] ? name : choose(); if (name) begin(name, last); return name }


// --- The scene ---------------------------------------------------------------------------------------------------
let scene = 'camp', alive = true
/** Chooses the scene. Random events only happen where there is a wood or a hill for them. */
function choosePlace(name, events_ = false) { scene = name; alive = events_; event = null; effects = []; hills = null; things = []; nextEvent = last + between(6000, 16000) }
const tools = { get dark() { return dark }, get palette() { return palette }, hash, ridge, land, moon, clouds, pines, mountains, hillside, camp, crag, slope, summit, mark, figure, drawSprite, tinted, blend, css, snowColor, pelt, snowmanHop, get last() { return last } }
function draw(g, w, h, top, time, state) {
  last = time; wide_ = w
  const c = (color, amount) => css(blend(palette.k, typeof color === 'string' ? palette[color] : color, Math.min(1, amount)))
  g.fillStyle = css(palette.k); g.fillRect(0, 0, w, h)
  spots = []; hills = null
  backdrops[scene](g, c, w, top, time + 60000, state, tools)
  happenings(g, w, top, time, 1)
  if (snowy && state.snow !== false) snowfall(g, c, w, top, time, 1)
  things = spots; spots = null
}
export const landscape = {
draw, place: choosePlace, season, play, poke, text: textPixels, hash, ridge, blend, css, snowfall,
language: (pl) => { polish = () => pl },
things: () => things.map(({ name, x, y, wide, high }) => ({ name, x, y, w: wide, h: high })),
get dark() { return dark }, get palette() { return palette }, onEvent: (listener) => { heard = listener },
}
