// The far part of every place: g is the canvas, c(colour, amount) a colour laid over the evening, w the width, h the
// line where the ground begins, t the time, s the state of the story, T the tools of landscape.js.
const skies = new Map()
/** The sky of 16:59: dark above, the last red over the mountains, mixed pixel by pixel. */
function sky(g, w, h, t, s, T) {
  const spring = !T.dark, key = `${w} ${h} ${spring}`
  if (!skies.has(key)) {
    if (skies.size > 8) skies.clear()
    const picture = document.createElement('canvas'); picture.width = w; picture.height = h
    const p = picture.getContext('2d')
    const steps = spring ? [[150, 200, 226], [176, 216, 232], [206, 230, 232], [238, 238, 214]] : [[13, 16, 36], [20, 24, 50], [34, 34, 68], [62, 48, 84], [112, 68, 90], [170, 98, 86]]
    const tones = 26
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const at = (y / h) ** 1.25 * (tones - 1), level = Math.min(tones - 1, Math.floor(at + [[0, .5], [.75, .25]][y % 2][x % 2] * .9)), q = level / (tones - 1) * (steps.length - 1), i = Math.min(steps.length - 2, Math.floor(q))
      p.fillStyle = T.css(T.blend(steps[i], steps[i + 1], q - i)); p.fillRect(x, y, 1, 1)
    }
    skies.set(key, picture)
  }
  g.drawImage(skies.get(key), 0, 0)
  if (s.stars) stars(g, w, h, t, s, T)
}
/** Only after the first one has risen. */
function stars(g, w, h, t, s, T) {
  const many = Math.min(1, s.stars)
  for (let i = 0; i < w * h / 260 * many; i++) {
    const blink = (Math.floor(t / 430) + i) % 9 === 0
    g.fillStyle = T.css(T.blend(T.palette.k, i % 6 ? [220, 226, 244] : [255, 214, 140], blink ? .35 : .85))
    g.fillRect(Math.floor(T.hash(i) * w), Math.floor(T.hash(i + 300) * h * .62), 1, 1)
  }
}
/** The first star, with rays that breathe. */
export function firstStar(g, x, y, t, size = 1) {
  const long = Math.round((8 + Math.sin(t / 500) * 2) * size)
  for (let r = 14 * size; r > 2; r -= 3) { g.globalAlpha = .05; g.fillStyle = '#ffe6a8'; for (let dy = -r; dy <= r; dy++) { const half = Math.round(Math.sqrt(r * r - dy * dy)); g.fillRect(Math.round(x - half), Math.round(y + dy), half * 2 + 1, 1) } }
  for (let i = 1; i <= long; i++) { g.globalAlpha = 1 - i / (long + 1); g.fillStyle = '#fff2c8'; g.fillRect(x - i, y, 1, 1); g.fillRect(x + i, y, 1, 1); g.fillRect(x, y - i, 1, 1); g.fillRect(x, y + i, 1, 1); if (i < long / 2.4) { g.fillRect(x - i, y - i, 1, 1); g.fillRect(x + i, y - i, 1, 1); g.fillRect(x - i, y + i, 1, 1); g.fillRect(x + i, y + i, 1, 1) } }
  g.globalAlpha = 1; g.fillStyle = '#ffffff'; g.fillRect(x - 1, y - 1, 3, 3)
}
/** Clouds seen from above, in slow rows. */
function cloudSea(g, w, h, t, T, from) {
  for (let row = 0; row < 5; row++) {
    const y = from + row * Math.max(5, Math.round((h - from) / 5))
    g.fillStyle = T.css(T.blend([54, 50, 84], [126, 112, 142], row / 5 + .1))
    for (let x = 0; x < w; x++) { const up = T.ridge(x + t / (420 - row * 60) + row * 90, 5 + row, 34, 11); g.fillRect(x, Math.round(y - up), 1, h - y + up) }
  }
}

// What doesn't move is painted once for each size.
const stills = new Map()
function still(g, name, w, h, paint) {
  const key = `${name} ${w} ${h}`
  if (!stills.has(key)) {
    if (stills.size > 8) stills.clear()
    const picture = document.createElement('canvas'); picture.width = w; picture.height = h
    paint(picture.getContext('2d')); stills.set(key, picture)
  }
  g.drawImage(stills.get(key), 0, 0)
}

export const backdrops = {
  camp(g, c, w, h, t, s, T) {
    sky(g, w, h, t, s, T)
    if (T.dark) T.moon(g, c, Math.floor(w * .34), Math.floor(h * .2), 6); else T.clouds(g, c, w, h, t, 5)
    if (s.stars) firstStar(g, Math.floor(w * .66), Math.floor(h * .16), t, 1.3)
    const size = Math.min(h, 120), x = Math.floor(w * .62), base = h - 8, hill = [h - 9, 31, 70, size * .4, 0]
    T.mountains(g, c, w, h, hill)
    T.land(g, c, w, h, ...hill, c('a', .15))
    T.hillside(g, c, w, h, hill, t)
    T.pines(g, c, w, h - 7, 4, 12, 17, c('s', .36))
    g.fillStyle = T.dark ? c('m', .26) : c('s', .5); g.fillRect(0, base, w, 8)
    T.camp(g, c, w, h, t, x)
    const glow = .1 + .03 * Math.sin(t / 300)
    for (let r = 22; r > 4; r -= 6) { g.fillStyle = c('w', glow * (1.7 - r / 22)); g.fillRect(x - r, base - 1, r * 2, 2 + (22 - r >> 3)) }
    g.fillStyle = c('e', .7); g.fillRect(x - 6, base - 2, 13, 2); g.fillRect(x - 4, base - 3, 9, 1)
    if (T.dark) for (let i = -4; i <= 4; i++) {
      const tall = Math.round((9 - Math.abs(i) * 1.7) * (.7 + .5 * T.hash(i + Math.floor(t / 180))))
      g.fillStyle = c('a', .95); g.fillRect(x + i, base - 3 - tall, 1, tall)
      if (tall > 4) { g.fillStyle = c('h', .95); g.fillRect(x + i, base - 3 - (tall >> 1), 1, tall >> 1) }
    }
    if (T.dark) for (let i = 0; i < 6; i++) { const y = (t / 70 + i * 9) % 40; g.fillStyle = c('w', .8 * (1 - y / 40)); g.fillRect(x + Math.round(Math.sin(y / 5 + i * 2) * 5), Math.round(base - 12 - y), 1, 1) }
    if (s.snowman) {
      const sx = Math.floor(w * .54), sy = h - 13 - T.snowmanHop()
      T.drawSprite(g, 'snowman', 0, sx, sy, T.tinted(c, .95))
      if (!s.nose) { g.fillStyle = c('x', .95); g.fillRect(sx + 5, sy + 5, 2, 1) }
      T.mark('snowman', sx, sy, 10, 12)
    }
  },

  // Old trunks that go up out of the picture. How much of it can be seen depends on the lantern.
  forest(g, c, w, h, t, s, T) {
    sky(g, w, h, t, s, T)
    still(g, 'forest', w, h, (g) => {
    for (const [gap, thick, tone, seed] of [[13, 3, [34, 38, 62], 3], [23, 6, [27, 31, 52], 8], [44, 11, [19, 23, 40], 15]]) {
      for (let i = -1; i < w / gap + 1; i++) {
        const x = Math.round(i * gap + T.hash(i + seed) * gap * .7), wide = Math.round(thick * (.7 + T.hash(i + seed + 40) * .6)), lean = (T.hash(i + seed + 9) - .5) * 8
        for (let y = 0; y < h; y++) { const at = Math.round(x + lean * (1 - y / h)), root = Math.max(0, y - h + 6) >> 1; g.fillStyle = T.css(tone); g.fillRect(at - root, y, wide + root * 2, 1); if (T.hash(y * 3 + i * 7 + seed) > .7) { g.fillStyle = T.css(T.blend(tone, [120, 130, 160], .16)); g.fillRect(at + 1 + Math.floor(T.hash(y + i) * (wide - 1)), y, 1, 2) } }
        // Branches, with snow on them.
        for (let k = 0; k < 3; k++) {
          const y = Math.round(h * (.12 + k * .2 + T.hash(i * 5 + k + seed) * .12)), side = T.hash(i + k * 3 + seed) > .5 ? 1 : -1, long = Math.round(thick * 1.3 + T.hash(i + k + seed) * 12)
          for (let r = 0; r < long; r++) { const bx = x + (side > 0 ? wide + r : -r) + Math.round(lean * (1 - y / h)), by = y - Math.round(r * .35); g.fillStyle = T.css(tone); g.fillRect(bx, by, 1, r < long / 2 ? 2 : 1); if (T.hash(bx + by) > .35) { g.fillStyle = T.css(T.blend(tone, [220, 230, 244], .42)); g.fillRect(bx, by - 1, 1, 1) } }
        }
      }
    }
    })
    g.fillStyle = c('i', .2); g.fillRect(0, h - 3, w, 3)
  },

  lake(g, c, w, h, t, s, T) {
    sky(g, w, h, t, s, T)
    T.moon(g, c, Math.floor(w * .72), Math.floor(h * .34), 9)
    if (s.stars) firstStar(g, Math.floor(w * .4), Math.floor(h * .16), t)
    const size = Math.min(h, 120), hill = [h - 3, 74, 92, size * .3, 20]
    T.mountains(g, c, w, h, hill)
    T.land(g, c, w, h, ...hill, c('i', .13))
    T.land(g, c, w, h, h - 2, 12, 40, size * .14, 0, c('s', .2))
    T.pines(g, c, w, h, 60, 9, 11, c('s', .3))
  },

  village(g, c, w, h, t, s, T) {
    sky(g, w, h, t, s, T)
    if (s.stars) firstStar(g, Math.floor(w * .3), Math.floor(h * .16), t, 1.2)
    const size = Math.min(h, 120), hill = [h - 8, 58, 84, size * .42, 140]
    T.mountains(g, c, w, h, hill)
    T.land(g, c, w, h, ...hill, c('a', .13))
    T.pines(g, c, w, h - 10, 30, 14, 14, c('s', .28), 58, 84, size * .16)
    const snow = T.css(T.blend(T.palette.k, T.snowColor(), .72))
    const house = (x, wide, tall, wall, seed) => {
      const base = h - 1, roof = Math.round(wide * .42)
      g.fillStyle = c(wall, .5); g.fillRect(x, base - tall, wide, tall)
      g.fillStyle = c(wall, .36); for (let y = base - tall + 3; y < base; y += 4) g.fillRect(x, y, wide, 1)
      for (let r = 0; r < roof; r++) { const inset = Math.round((roof - r) * wide / 2 / roof); g.fillStyle = r > roof - 3 ? c('d', .3) : snow; g.fillRect(x - 2 + inset, base - tall - roof + r, wide + 4 - inset * 2, 1) }
      g.fillStyle = c('e', .5); g.fillRect(x + wide - 8, base - tall - roof + 2, 4, 9); g.fillStyle = snow; g.fillRect(x + wide - 9, base - tall - roof + 1, 6, 1)
      const smokes = seed !== 1 || s.stove
      if (smokes) for (let i = 0; i < 5; i++) { const age = (t / 110 + i * 8 + seed * 5) % 40; g.globalAlpha = .4 * (1 - age / 40); g.fillStyle = c('m', .9); g.fillRect(x + wide - 7 + Math.round(Math.sin(age / 5) * 2 + age / 9), base - tall - roof - 1 - Math.floor(age / 2), 3, 2) }
      g.globalAlpha = 1
    }
    const window_ = (x, y, wide, tall, lit) => { g.fillStyle = c('e', .7); g.fillRect(x - 1, y - 1, wide + 2, tall + 2); g.fillStyle = lit ? c('w', .92) : c('k', .9); g.fillRect(x, y, wide, tall); g.fillStyle = c('e', .7); g.fillRect(x + (wide >> 1), y, 1, tall) }
    // Houses farther back, the church in the middle, Granny's cottage and the cable car's station.
    house(Math.round(w * .36), 26, 13, 'e', 4); window_(Math.round(w * .36) + 5, h - 11, 4, 4, true); window_(Math.round(w * .36) + 16, h - 11, 4, 4, true)
    house(Math.round(w * .62), 24, 14, 'a', 7); window_(Math.round(w * .62) + 9, h - 12, 5, 4, true)
    house(Math.round(w * .11), 44, 21, 'a', 1)
    const gx = Math.round(w * .11)
    g.fillStyle = c('d', .42); g.fillRect(gx + 28, h - 16, 9, 15); g.fillStyle = c('w', .9); g.fillRect(gx + 35, h - 9, 1, 1)
    window_(gx + 7, h - 17, 13, 10, s.stove)
    // The church, whose clock everybody looks at.
    const cx = Math.round(w * .5), base = h - 1
    g.fillStyle = c('m', .5); g.fillRect(cx - 9, base - 46, 18, 46); g.fillStyle = c('m', .4); g.fillRect(cx + 3, base - 46, 6, 46)
    for (let r = 0; r < 18; r++) { const half = Math.round(r * .6); g.fillStyle = r % 4 ? c('d', .34) : snow; g.fillRect(cx - half, base - 64 + r, half * 2 + 1, 1) }
    g.fillStyle = c('w', .9); g.fillRect(cx, base - 70, 1, 6); g.fillRect(cx - 1, base - 68, 3, 1)
    g.fillStyle = c('k', .9); g.fillRect(cx - 6, base - 42, 13, 13); g.fillStyle = c('t', .92); g.fillRect(cx - 5, base - 41, 11, 11)
    // One minute to five: the big hand trembles just before the top. Later: five sharp.
    g.fillStyle = c('k', 1)
    if (s.stars) g.fillRect(cx, base - 40, 1, 5)
    else { const shake = Math.floor(t / 500) % 2; g.fillRect(cx - 1, base - 40 + shake, 1, 3 - shake); g.fillRect(cx, base - 37, 1, 2) }
    for (const [dx, dy] of [[0, 0], [1, 1], [1, 2], [2, 3]]) g.fillRect(cx + dx, base - 36 + dy, 1, 1)
    g.fillStyle = c('d', .5); g.fillRect(cx - 3, base - 11, 7, 11); g.fillStyle = c('w', .8); g.fillRect(cx - 1, base - 25, 3, 7)
    T.mark('clock', cx - 7, base - 43, 15, 15)
    // The station, and the rope up into the mountains.
    const sx = Math.round(w * .84)
    g.fillStyle = c('m', .5); for (let k = 0; k < w - sx + 6; k++) g.fillRect(sx + 8 + k, Math.round(h - 32 - k * .8), 1, 1)
    g.fillStyle = c('e', .55); g.fillRect(sx - 14, h - 25, 28, 24); g.fillStyle = c('e', .4); for (let x = sx - 11; x < sx + 14; x += 4) g.fillRect(x, h - 25, 1, 24)
    g.fillStyle = snow; g.fillRect(sx - 17, h - 28, 34, 3); g.fillStyle = c('k', .85); g.fillRect(sx - 9, h - 17, 19, 16)
    g.fillStyle = c('m', .8); g.fillRect(sx + 6, h - 33, 5, 5)
    // Lamps along the street.
    for (const at of [.32, .74]) { const x = Math.round(w * at); g.fillStyle = c('e', .8); g.fillRect(x, h - 20, 1, 20); g.fillStyle = '#ffd58c'; for (const [r, a] of [[11, .05], [8, .07], [4, .16]]) { g.globalAlpha = a; for (let dy = -r; dy <= r; dy++) { const half = Math.round(Math.sqrt(r * r - dy * dy)); g.fillRect(x - half, h - 21 + dy, half * 2 + 1, 1) } } g.globalAlpha = 1; g.fillStyle = c('w', 1); g.fillRect(x - 1, h - 22, 3, 3); g.fillStyle = snow; g.fillRect(x - 2, h - 23, 5, 1) }
  },

  // Above the clouds: the stargazer's hut.
  high(g, c, w, h, t, s, T) {
    sky(g, w, h, t, s, T)
    if (s.stars) firstStar(g, Math.floor(w * .7), Math.floor(h * .16), t)
    const far = [h - 16, 90, 60, h * .3, 0]
    T.mountains(g, c, w, h, far, true)
    cloudSea(g, w, h, t, T, Math.round(h * .66))
    T.land(g, c, w, h, h, 17, 46, 11, 0, c('i', .42))
    const x = Math.round(w * .34), snow = T.css(T.blend(T.palette.k, T.snowColor(), .75))
    g.fillStyle = c('a', .3); g.fillRect(x - 22, h - 22, 44, 22); g.fillStyle = c('a', .2); for (let y = h - 20; y < h; y += 3) g.fillRect(x - 22, y, 44, 1)
    for (let r = 0; r < 18; r++) { const half = Math.round(5 + r * 1.2); g.fillStyle = r > 15 ? c('d', .3) : snow; g.fillRect(x - half, h - 40 + r, half * 2, 1) }
    g.fillStyle = c('w', .92); g.fillRect(x - 15, h - 16, 8, 7); g.fillStyle = c('e', .7); g.fillRect(x - 11, h - 16, 1, 7); g.fillRect(x - 15, h - 13, 8, 1)
    g.fillStyle = c('d', .42); g.fillRect(x + 5, h - 16, 9, 16)
    for (let i = 0; i < 5; i++) { const age = (t / 120 + i * 8) % 40; g.globalAlpha = .45 * (1 - age / 40); g.fillStyle = c('m', .9); g.fillRect(x + 12 + Math.round(Math.sin(age / 5) * 2 + age / 6), h - 42 - Math.floor(age / 2), 3, 2) }
    g.globalAlpha = 1
    // The upper station.
    const sx = Math.round(w * .1)
    g.fillStyle = c('m', .5); for (let k = 0; k < sx + 6; k++) g.fillRect(sx - 6 - k, Math.round(h - 30 + k * .8), 1, 1)
    g.fillStyle = c('e', .55); g.fillRect(sx - 11, h - 23, 24, 23); g.fillStyle = snow; g.fillRect(sx - 14, h - 26, 30, 3); g.fillStyle = c('k', .85); g.fillRect(sx - 7, h - 16, 17, 16)
  },

  cave(g, c, w, h, t, s, T) {
    still(g, 'cave', w, h, (g) => {
    g.fillStyle = 'rgb(16,22,40)'; g.fillRect(0, 0, w, h)
    for (let i = 0; i < w * h / 60; i++) { g.fillStyle = `rgba(110,150,200,${(.05 + T.hash(i + 9) * .12).toFixed(2)})`; g.fillRect(Math.floor(T.hash(i) * w), Math.floor(T.hash(i + 500) * h), 2 + Math.floor(T.hash(i + 80) * 6), 1) }
    // Light from outside, on both ends.
    for (const side of [0, 1]) for (let r = 0; r < 34; r++) { g.fillStyle = side ? `rgba(150,130,190,.018)` : `rgba(140,170,220,.018)`; const wide = 40 - r; g.fillRect(side ? w - wide : 0, h - 58 + r, wide, 58 - r) }
    // Icicles from the roof, and the vault itself.
    for (let x = 0; x < w; x++) { const vault = Math.round(h * .16 + T.ridge(x, 33, 50, 16) + Math.abs(x / w - .5) ** 3 * h * 2.2); g.fillStyle = 'rgb(10,14,28)'; g.fillRect(x, 0, 1, vault); g.fillStyle = 'rgb(44,66,104)'; g.fillRect(x, vault, 1, 1) }
    for (let i = 0; i < w / 9; i++) {
      const x = Math.floor(i * 9 + T.hash(i + 3) * 7), from = Math.round(h * .16 + T.ridge(x, 33, 50, 16) + Math.abs(x / w - .5) ** 3 * h * 2.2), long = Math.round(5 + T.hash(i + 21) * 26)
      for (let r = 0; r < long; r++) { const half = Math.floor((1 - r / long) * 2.4); g.fillStyle = r % 5 === 0 ? 'rgb(150,196,232)' : 'rgb(84,126,176)'; g.fillRect(x - half, from + r, half * 2 + 1, 1) }
    }
    })
    // Crystals that glow in turns.
    for (let i = 0; i < 7; i++) {
      const x = Math.round(w * (.06 + i * .15)), glow = .5 + .5 * Math.sin(t / 900 + i * 1.7), tall = 7 + Math.floor(T.hash(i + 60) * 12)
      for (const [dx, k] of [[-4, .6], [0, 1], [4, .7]]) for (let r = 0; r < tall * k; r++) { const half = r < 2 ? 0 : 1; g.fillStyle = T.css(T.blend([50, 84, 140], [150, 226, 250], glow * (1 - r / tall / 1.4))); g.fillRect(x + dx - half + Math.round(dx * (1 - r / tall) * -.4), Math.round(h - tall * k + r), half * 2 + 1, 1) }
    }
  },

  summit(g, c, w, h, t, s, T) {
    sky(g, w, h, t, s, T)
    T.moon(g, c, Math.floor(w * .16), Math.floor(h * .3), 8)
    T.mountains(g, c, w, h, [h - 2, 40, 60, h * .16, 0], true)
    cloudSea(g, w, h, t, T, Math.round(h * .74))
    // The last rock.
    for (let x = 0; x < w; x++) { const top = Math.round(h - 4 - Math.max(0, 15 - Math.abs(x - w * .72) * .34) - T.hash(x >> 1) * 1.6); g.fillStyle = c('i', .3); g.fillRect(x, top, 1, h - top); g.fillStyle = T.css(T.blend(T.palette.k, T.snowColor(), .7)); g.fillRect(x, top, 1, 2) }
    if (s.stars) firstStar(g, Math.floor(w * .5), Math.floor(h * .26), t, 1.6)
  },
}
