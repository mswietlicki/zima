// The story: every place, what stands in it, what a click does, the tasks, and the ending.
// WARNING: this file gives the ending away.
//
// A step that happened is a word in memory.did. In order: met, traded, nose, granny, stove, station, magpie, rod, melted,
// carp, crank, lift, gazer, lens, sneezed, tea, wall, mirror, truth, room, sled, moved, end.
let k = null // the engine, given by start()
const S = () => k.words.says
const P = (part, depth, shift) => [part, depth, shift]
const draw = (name, dx, dy, more) => (g, p) => k.art.draw(g, k.art.sprites[name], p.x + dx, p.y + dy, more)
const at = (name, high) => () => { const p = k.spot(name); return [p.x, p.y - high] }

/** Who speaks: where the words stand, their colour and the pitch of the blips. */
const who = {
  snowman: { at: () => { const it = k.things().find((t) => t.name === 'snowman'); return it ? [it.x + 5, it.y - 4] : at('guest', 15)() }, color: [196, 226, 244], pitch: 1.5 },
  hare: { at: at('burrow', 14), color: [220, 200, 176], pitch: 2.4 },
  owl: { at: at('owl', 14), color: [226, 206, 170], pitch: .8 }, magpie: { at: at('nest', 40), color: [200, 210, 236], pitch: 2.7 },
  carp: { at: at('hole', 14), color: [250, 220, 130], pitch: .6 },
  granny: { at: at('granny', 20), color: [240, 180, 200], pitch: 1.7 }, child: { at: at('child', 16), color: [180, 226, 160], pitch: 2.6 },
  gazer: { at: at('gazer', 20), color: [206, 180, 240], pitch: .9 }, yeti: { at: at('yeti', 26), color: [160, 214, 246], pitch: .45 },
}
/** Later the snowman lives in the cave, and there he speaks from another place. */
const guest = { ...who.snowman, at: at('guest', 16) }

export const SECRETS = ['warm', 'burn', 'green', 'snowed', 'hare', 'nose', 'skate', 'angel', 'echo', 'moon', 'sleep', 'cat', 'crater', 'owl', 'fox', 'clock', 'shop', 'ice', 'carp', 'boat', 'clouds', 'mirror', 'taste', 'deer', 'santa', 'gift', 'cabin', 'cross', 'gondola', 'feeder', 'eyes', 'squirrel', 'boars', 'kulig', 'wolf', 'skier', 'yetiFar', 'ufo', 'dragon', 'end']

const tasks = [
  { id: 'nose', when: (did) => did('met'), done: 'nose' },
  { id: 'stove', when: (did) => did('granny'), done: 'stove' },
  { id: 'lift', when: (did) => did('station'), done: 'lift' },
  { id: 'magpie', when: (did) => did('magpie'), done: 'crank' },
  { id: 'fish', when: (did) => did('seen-hole') || did('rod'), done: 'carp' },
  { id: 'lens', when: (did) => did('gazer'), done: 'lens' },
  { id: 'yeti', when: (did) => did('lens'), done: 'tea' },
  { id: 'cave', when: (did) => did('tea'), done: 'mirror' },
  { id: 'truth', when: (did) => did('mirror'), done: 'truth' },
  { id: 'home', when: (did) => did('truth'), done: 'room' },
  { id: 'move', when: (did) => did('room'), done: 'moved' },
  { id: 'star', when: (did) => did('nose'), done: 'mirror' },
  { id: 'sky', when: (did) => did('moved'), done: 'end' },
]

// --- The camp --------------------------------------------------------------------------------------------------------
const camp = {
  events: true,
  left: { to: 'forest' }, right: { to: 'village' },
  props: [
    { name: 'sign', at: P(.11, 14), box: [-9, -13, 18, 14], near: [13, 2], draw: draw('sign', -8, -11, { left: true }), async click(p) { await k.goTo(p); await k.talk(S().sign) } },
    { name: 'burrow', at: P(.25, 25), box: [-11, -9, 22, 10], near: [-15, 1], sides: true,
      draw(g, p, now) {
        k.art.draw(g, k.art.sprites.burrow, p.x - 10, p.y - 6)
        if (now < peek) { const up = Math.min(5, Math.floor((peek - now) / 90)); g.save(); g.beginPath(); g.rect(p.x - 6, p.y - 14, 12, 14); g.clip(); k.art.draw(g, k.art.sprites.hare, p.x - 3 + (Math.floor(now / 700) % 4 === 0 ? 1 : 0), p.y - 1 - up); g.restore() }
      },
      async click(p) {
        await k.goTo(p); await k.pose('bend', 700); peek = k.now + 3600
        await k.talk(S().crunch, who.hare)
        if (!k.did('traded')) await k.talk(k.has('cone') ? k.words.have : S().burrow)
      },
      uses: { async cone(p) {
        await k.goTo(p); await k.pose('bend', 600); k.lose('cone'); peek = k.now + 9000
        if (!k.did('traded')) { k.done('traded'); k.gain('carrot') }
        k.discover('hare')
        k.lock(); await k.talk(S().trade, who.hare); await k.talk(S().carrot)
      } } },
    { name: 'pond', at: P(.44, 25), flat: true, box: [-27, -5, 54, 11], near: [0, 0],
      draw(g, p) {
        for (let dy = -4; dy <= 5; dy++) {
          const half = Math.round(Math.sqrt(1 - (dy / 5.6) ** 2) * 26)
          g.fillStyle = 'rgb(150,170,206)'; g.fillRect(p.x - half - 1, p.y + dy, half * 2 + 2, 1)
          g.fillStyle = 'rgb(66,104,148)'; g.fillRect(p.x - half, p.y + dy, half * 2, 1)
        }
        g.fillStyle = 'rgb(140,186,220)'
        for (const [dx, dy, long] of [[-17, -1, 7], [-9, 2, 4], [5, -2, 9], [13, 1, 5], [-3, 3, 3]]) g.fillRect(p.x + dx, p.y + dy, long, 1)
      },
      async click(p) {
        const from = k.hero.x < p.x ? -1 : 1
        await k.walk(p.x + from * 28, p.y); k.face(p.x); k.hero.spin = true
        k.hero.slide = { x: p.x - from * 27 }; await k.wait(() => !k.hero.slide)
        k.hero.spin = false; k.discover('skate'); await k.talk(S().skate)
      } },
    { name: 'logs', at: P(.74, 12), box: [-9, -9, 18, 10], near: [-14, 2], draw: draw('logs', -9, -7),
      async click(p) { await k.goTo(p); if (k.has('log')) return k.talk(S().hasLog); await k.pose('bend', 500); k.gain('log'); await k.talk(S().takeLog) } },
    { name: 'fir', at: P(.88, 20), box: [-15, -52, 30, 53], near: [-13, 3], draw: fir,
      async click(p) {
        await k.goTo(p)
        for (let i = 0; i < 3; i++) { k.hero.pose = 'give'; k.shake(); await k.pause(280); k.hero.pose = 'stand'; await k.pause(120) }
        k.snowOff(p.x - 4, p.y - 30, 13)
        // There is always another cone, until the hare has had one.
        if (!k.has('cone') && !k.did('traded')) {
          k.burst(1, () => ({ x: p.x - 9, y: p.y - 34, dx: -3, dy: 0, g: 60, life: 1000, sprite: 'cone' }))
          await k.pause(900); await k.pose('bend', 400); k.gain('cone'); return k.talk(S().shake)
        }
        k.hero.snowy = k.now + 5000; k.discover('snowed'); await k.pause(500); await k.talk(S().snowed)
      } },
  ],
}
let peek = 0
function fir(g, p, now) {
  const lit = party, sway = now < k.shaken ? (Math.floor(now / 70) % 2 ? 1 : -1) : 0, c = k.art.colors, css = k.art.css
  g.fillStyle = css(c.d); g.fillRect(p.x - 2, p.y - 5, 4, 6)
  // Five tiers, each with a light side, a dark side and snow on its edge.
  for (let r = 0; r < 46; r++) {
    const tier = Math.floor(r / 9), into = r % 9, half = Math.round(1 + tier * 1.9 + into * .78), y = p.y - 50 + r, x = p.x + (r < 30 ? sway : 0)
    g.fillStyle = css(c.h); g.fillRect(x - half, y, half * 2 + 1, 1)
    g.fillStyle = css(c.g); g.fillRect(x - half + 1, y, Math.max(1, Math.round(half * .9)), 1)
    if (into > 5 && k.landscape.dark) { g.fillStyle = css(c.w); for (let i = -half; i <= half; i++) if (k.hashed(i * 3 + tier * 17 + into) > (into === 8 ? .35 : .74)) g.fillRect(x + i, y, 1, 1) }
  }
  if (!lit) return
  const set = ['r', 'y', 'i', 'a']
  for (let i = 0; i < 26; i++) {
    const r = 6 + Math.floor(i / 26 * 39), tier = Math.floor(r / 9), half = Math.round(tier * 1.9 + (r % 9) * .78), dx = Math.round((k.hashed(i + 5) * 2 - 1) * half), on = (Math.floor(now / 460) + i) % 4 > 0, color = c[set[i % 4]]
    if (on) { g.globalAlpha = .28; g.fillStyle = css(color); g.fillRect(p.x + dx - 1, p.y - 51 + r, 4, 4); g.globalAlpha = 1 }
    g.fillStyle = css(on ? color : k.art.mix(color, [20, 30, 24], .6)); g.fillRect(p.x + dx, p.y - 50 + r, 2, 2)
  }
}
const toFire = async (fire) => { await k.walk(fire.x + fire.w / 2 + 12, k.top + 7); k.hero.left = true }
const toSnowman = async (it) => { await k.walk(it.x - 9, k.top + 6); k.face(it.x + 99) }

async function snowman(it, poke) {
  await toSnowman(it); poke()
  const s = who.snowman
  if (!k.did('nose')) {
    if (k.did('met')) return k.has('carrot') ? giveNose(it) : k.talk(S().nose_again, s)
    k.lock()
    await k.talk(k.memory.winters > 1 ? S().again1 : S().nose1, s); await k.talk(k.memory.winters > 1 ? S().again2 : S().nose2, s)
    k.done('met')
    return k.has('carrot') ? giveNose(it) : undefined
  }
  if (k.did('mirror') && !k.did('truth')) {
    await k.converse(S().truth, null, s, s, s, s, s, s, null)
    k.done('truth'); return
  }
  if (k.has('sled')) return ride(it)
  await k.talk(k.did('truth') ? S().guilty : S().chat, s)
}
async function giveNose(it) {
  await toSnowman(it); await k.pose('give', 500)
  k.lose('carrot'); k.done('met', 'nose'); k.discover('nose'); landscapeSound('get'); k.hearts(it.x + 5, it.y - 4)
  const s = who.snowman
  await k.converse(S().nosed, s, s, s, s, s)
}
const landscapeSound = (name) => k.sound.play(name)
/** The snowman moves house: the sled, the hat, and a fade to the cave. */
async function ride(it) {
  await toSnowman(it)
  const s = who.snowman
  await k.converse(S().ride, s, null, null, s, null)
  k.sound.play('step'); await k.fade(1, 700)
  k.lose('sled'); k.done('moved'); k.enter('cave', .5)
  const y = k.spot('yeti'); k.hero.x = y.x - 40; k.hero.y = y.y + 2; k.hero.left = false
  await k.fade(0, 700)
  await k.converse(S().moved, guest, who.yeti, guest, guest)
}

// --- The dark forest -------------------------------------------------------------------------------------------------
const forest = {
  ground: 'dark', events: false, right: { to: 'camp' },
  left: { to: 'lake', closed: () => k.has('lantern') ? null : S().dark },
  async arrive() { if (!k.has('lantern')) { await k.pause(500); await k.talk(S().dark) } },
  props: [
    { name: 'dark', at: P(.42, 20), when: () => !k.has('lantern'), box: [-90, -60, 180, 82], near: [0, 0], async click() { await k.talk(S().dark) } },
    { name: 'crater', at: P(.62, 26), flat: true, when: () => k.has('lantern'), box: [-15, -7, 30, 14], near: [-19, 0], sides: true,
      draw(g, p) {
        g.fillStyle = 'rgb(66,80,120)'; for (let dy = -6; dy <= 6; dy++) { const half = Math.round(Math.sqrt(1 - (dy / 6.6) ** 2) * 15); g.fillRect(p.x - half, p.y + dy, half * 2, 1) }
        const rows = k.art.hero.angel[1]
        g.fillStyle = 'rgb(20,26,44)'; rows.forEach((row, dy) => { for (let dx = 0; dx < row.length; dx++) if (row[dx] !== '.') g.fillRect(p.x - 10 + dx, p.y - 4 + dy, 1, 1) })
        // Steps lead from it to the right, to the camp.
        for (let i = 0; i < 7; i++) g.fillRect(p.x + 18 + i * 6, p.y - 1 + (i % 2) * 2, 2, 1)
      },
      async click(p) { await k.goTo(p); await k.pose('bend', 600); k.discover('crater'); if (k.did('mirror')) return k.talk(S().crater_star); await k.converse(S().crater) } },
    { name: 'owl', at: P(.8, 8), back: true, when: () => k.has('lantern'), box: [-8, -30, 16, 32], near: [-12, 8],
      draw(g, p, now) { g.fillStyle = 'rgb(58,44,40)'; g.fillRect(p.x - 3, p.y - 17, 7, 18); g.fillStyle = 'rgb(196,210,232)'; g.fillRect(p.x - 3, p.y - 18, 7, 1); k.art.draw(g, k.art.sprites.owl, p.x - 4, p.y - 29, { swap: Math.floor(now / 200) % 19 === 0 ? { y: [150, 128, 108], o: [150, 128, 108] } : undefined }) },
      async click(p) { await k.goTo(p); k.discover('owl'); if (k.did('mirror')) return k.talk(S().owl_star, who.owl2); await k.converse(S().owl, who.owl2, null, who.owl2) } },
    { name: 'nest', at: P(.34, 9), back: true, when: () => k.has('lantern'), box: [-16, -46, 32, 47], near: [15, 6],
      draw(g, p, now) {
        for (let y = 0; y < 150 && p.y - y >= 0; y++) { const half = 5 + (y < 6 ? (6 - y) >> 1 : 0); g.fillStyle = 'rgb(58,44,40)'; g.fillRect(p.x - half, p.y - y, half * 2, 1); if (k.hashed(y * 3) > .6) { g.fillStyle = 'rgb(84,66,58)'; g.fillRect(p.x - 3 + Math.floor(k.hashed(y) * 6), p.y - y, 1, 2) } }
        g.fillStyle = 'rgb(58,44,40)'; g.fillRect(p.x - 18, p.y - 28, 16, 2)
        g.fillStyle = 'rgb(134,98,62)'; g.fillRect(p.x - 19, p.y - 32, 16, 4); g.fillStyle = 'rgb(92,64,40)'; for (let i = 0; i < 8; i++) g.fillRect(p.x - 20 + i * 2 + (i % 2), p.y - 33 + (i * 3) % 5, 3, 1)
        if (!k.did('crank')) { g.fillStyle = 'rgb(200,206,220)'; g.fillRect(p.x - 17, p.y - 35, 2, 3); g.fillStyle = 'rgb(204,58,50)'; g.fillRect(p.x - 17, p.y - 37, 2, 2) }
        else if (Math.floor(now / 300) % 5 === 0) { g.fillStyle = '#ffe28c'; g.fillRect(p.x - 14, p.y - 34, 2, 2) }
        k.art.draw(g, k.art.sprites.magpie, p.x - 12, p.y - 39 + (Math.floor(now / 260) % 7 === 0 ? 1 : 0))
      },
      async click(p) {
        await k.goTo(p); k.hero.left = true
        if (k.did('crank')) return k.talk(S().magpie_after, who.magpie)
        if (!k.did('magpie')) { await k.converse(S().magpie, who.magpie, who.magpie, null); k.done('magpie'); return k.has('scale') ? swap(p) : undefined }
        if (k.has('scale')) return swap(p)
        await k.talk(S().magpie_no, who.magpie)
      },
      uses: { scale: (p) => swap(p) } },
    { name: 'den', at: P(.14, 16), when: () => k.has('lantern'), box: [-17, -12, 34, 13], near: [18, 5], sides: true,
      draw(g, p, now) {
        g.fillStyle = 'rgb(92,64,44)'; g.fillRect(p.x - 16, p.y - 10, 32, 10); g.fillStyle = 'rgb(122,90,60)'; g.fillRect(p.x - 16, p.y - 10, 32, 2); g.fillStyle = 'rgb(214,224,240)'; g.fillRect(p.x - 14, p.y - 12, 27, 2)
        g.fillStyle = 'rgb(14,12,20)'; g.fillRect(p.x - 10, p.y - 8, 20, 8)
        k.art.draw(g, k.art.sprites.fox, p.x - 7, p.y - 6)
        if (now % 3000 < 1500) k.letters('Z', p.x + 12 + now % 3000 / 500, p.y - 10 - now % 3000 / 200, [170, 180, 210])
      },
      async click(p) { await k.goTo(p); await k.pose('bend', 600); k.discover('fox'); await k.talk(S().den) } },
  ],
}
who.owl2 = { ...who.owl, at: at('owl', 32) }
async function swap(p) {
  await k.goTo(p); k.hero.left = true; await k.pose('reach', 600)
  k.lose('scale'); k.gain('crank'); k.done('magpie', 'crank')
  await k.converse(S().swap, who.magpie, null)
}

// --- The lake --------------------------------------------------------------------------------------------------------
const lake = {
  ground: 'ice', events: true, right: { to: 'forest' },
  props: [
    { name: 'hut', at: P(.2, 9), back: true, box: [-19, -34, 40, 36], near: [22, 5],
      draw(g, p) {
        g.fillStyle = 'rgb(96,70,56)'; g.fillRect(p.x - 16, p.y - 20, 32, 20); g.fillStyle = 'rgb(76,54,44)'; for (let x = -16; x < 16; x += 4) g.fillRect(p.x + x, p.y - 20, 1, 20)
        for (let r = 0; r < 12; r++) { const half = 7 + r; g.fillStyle = r > 9 ? 'rgb(80,50,50)' : 'rgb(206,218,240)'; g.fillRect(p.x - half, p.y - 32 + r, half * 2, 1) }
        g.fillStyle = 'rgb(50,34,32)'; g.fillRect(p.x - 11, p.y - 15, 10, 15); g.fillStyle = 'rgb(20,24,42)'; g.fillRect(p.x + 4, p.y - 15, 7, 6); g.fillStyle = 'rgb(140,150,176)'; g.fillRect(p.x + 7, p.y - 15, 1, 6)
        if (!k.did('rod')) k.art.draw(g, k.art.sprites.rod, p.x + 13, p.y - 9)
      },
      async click(p) { await k.goTo(p); if (k.did('rod')) return k.talk(S().hut); await k.pose('give', 500); k.gain('rod'); k.done('rod'); await k.talk(S().takeRod) } },
    { name: 'hole', at: P(.54, 26), flat: true, box: [-12, -7, 24, 13], near: [-15, 1], sides: true,
      draw(g, p, now) {
        for (let dy = -4; dy <= 4; dy++) { const half = Math.round(Math.sqrt(1 - (dy / 4.8) ** 2) * 11); g.fillStyle = 'rgb(206,222,242)'; g.fillRect(p.x - half - 1, p.y + dy, half * 2 + 2, 1); g.fillStyle = k.did('melted') ? 'rgb(10,14,34)' : 'rgb(140,176,212)'; g.fillRect(p.x - half, p.y + dy, half * 2, 1) }
        if (k.did('melted')) { const x = Math.round(Math.sin(now / 900) * 5); g.fillStyle = now % 2600 < 1300 && !k.did('carp') ? 'rgb(236,188,76)' : 'rgb(60,84,130)'; g.fillRect(p.x + x - 1, p.y, 3, 1) }
        if (now < carp) k.art.draw(g, k.art.sprites.carp, p.x - 7, p.y - 7 - Math.round(Math.abs(Math.sin(now / 400)) * 2))
      },
      async click(p) {
        await k.goTo(p)
        if (!k.did('melted')) { await k.pause(900); k.sound.play('splash'); k.done('melted', 'seen-hole'); await k.talk(S().melt) }
        if (k.did('carp')) return k.talk(S().carp_after, who.carp)
        k.done('seen-hole')
        if (k.has('rod') && k.has('ginger')) return fish(p)
        await k.talk(k.has('rod') ? S().bait : S().norod)
      },
      uses: { rod: (p) => fish(p), ginger: (p) => fish(p) } },
    { name: 'boat', at: P(.84, 14), box: [-12, -8, 24, 9], near: [-16, 3], draw: draw('boat', -11, -5), async click(p) { await k.goTo(p); k.discover('boat'); await k.talk(S().boat) } },
    { name: 'ice', at: P(.36, 30), flat: true, box: [-14, -5, 28, 8], near: [0, -4],
      draw(g, p, now) { g.fillStyle = 'rgba(200,226,250,.35)'; for (let i = 0; i < 3; i++) g.fillRect(p.x - 11 + i * 3, p.y - 3 + i * 2, 18 - i * 3, 1); if (now % 2400 < 300) { g.fillStyle = '#fff'; g.fillRect(p.x + 6, p.y - 3, 1, 1) } },
      async click(p) { await k.walk(p.x, p.y - 5); k.hero.pose = 'bend'; await k.pause(500); k.hero.pose = 'stand'; k.discover('ice'); await k.talk(k.did('mirror') ? S().ice_star : S().ice) } },
  ],
}
let carp = 0
async function fish(p) {
  await k.goTo(p)
  if (k.did('carp')) return k.talk(S().carp_after, who.carp)
  if (!k.did('melted')) { await k.pause(900); k.sound.play('splash'); k.done('melted') }
  k.done('seen-hole')
  if (!k.has('rod')) return k.talk(S().norod)
  if (!k.has('ginger')) return k.talk(S().bait)
  await k.pose('give', 1500); k.sound.play('splash'); carp = k.now + 60000
  k.burst(24, () => ({ x: p.x, y: p.y - 2, dx: k.between(-12, 12), dy: k.between(-26, -8), g: 50, life: 900, color: k.art.colors.i }))
  k.lose('ginger'); k.lose('rod'); k.gain('scale'); k.done('carp'); k.discover('carp')
  await k.converse(S().carp, who.carp, who.carp, null, who.carp, who.carp)
  k.sound.play('splash'); carp = 0
}

// --- The village -----------------------------------------------------------------------------------------------------
const village = {
  left: { to: 'camp' },
  props: [
    { name: 'house', at: P(.11, 2, 26), back: true, box: [-28, -38, 48, 38], near: [8, 8], async click(p) { return granny(p) } },
    { name: 'granny', at: P(.11, 7, 33), box: [-7, -17, 14, 18], near: [13, 3], draw: (g, p, now) => k.art.draw(g, k.art.sprites.granny, p.x - 5, p.y - 16 + (Math.floor(now / 900) % 5 === 0 ? 1 : 0)), click: granny, uses: { log: stove } },
    { name: 'child', at: P(.38, 18), box: [-7, -13, 30, 15], near: [-13, 1],
      draw(g, p, now) { k.art.draw(g, k.art.sprites.child, p.x - 4, p.y - 12 - (now % 1800 < 160 ? 1 : 0)); if (!k.did('sled')) k.art.draw(g, k.art.sprites.sled, p.x + 6, p.y - 5) },
      async click(p) {
        await k.goTo(p)
        if (k.did('room') && !k.did('sled')) { k.lock(); await k.converse(S().sled, who.child, who.child, null); k.gain('sled'); k.done('sled'); return }
        await k.talk(k.did('sled') ? S().child_after : S().child, who.child)
      } },
    { name: 'clock', at: P(.5, 0), back: true, box: [-9, -46, 19, 45], near: [0, 8], async click(p) { await k.goTo(p); k.hero.pose = 'reach'; k.discover('clock'); await k.talk(S().clock) } },
    { name: 'shop', at: P(.62, 0, 12), back: true, box: [-13, -22, 26, 22], near: [0, 8], async click(p) { await k.goTo(p); k.discover('shop'); await k.talk(S().shop) } },
    { name: 'station', at: P(.84, 0), back: true, box: [-17, -34, 36, 34], near: [-4, 7],
      draw(g, p) { const x = p.x, y = p.y - 16; g.fillStyle = 'rgb(204,58,50)'; g.fillRect(x - 7, y + 1, 15, 13); g.fillStyle = 'rgb(255,214,140)'; g.fillRect(x - 5, y + 3, 5, 5); g.fillRect(x + 1, y + 3, 5, 5); g.fillStyle = 'rgb(150,36,36)'; g.fillRect(x - 7, y + 11, 15, 1); g.fillStyle = 'rgb(168,176,190)'; g.fillRect(x + 11, y + 4, 4, 4); if (k.did('lift')) k.art.draw(g, k.art.sprites.crank, x + 9, y + 1) },
      async click(p) { await k.goTo(p); if (k.did('lift')) return lift(); if (k.has('crank')) return crank(p); k.done('station'); await k.talk(S().station) },
      uses: { crank } },
  ],
}
async function granny() {
  const p = k.spot('granny')
  await k.goTo(p)
  if (!k.did('stove')) {
    const known = k.did('granny')
    if (!known) { await k.converse(S().granny, who.granny, who.granny); k.done('granny') }
    if (k.has('log')) return stove(p)
    if (known) await k.talk(S().granny_wait, who.granny)
    return
  }
  await k.talk(S().granny_after, who.granny)
}
async function stove(p) {
  if (k.did('stove')) return k.talk(S().granny_after, who.granny)
  await k.goTo(p); await k.pose('give', 500)
  k.lose('log'); k.gain('lantern'); k.gain('ginger'); k.done('granny', 'stove'); k.sparks(p.x - 20, p.y - 14, 20)
  await k.converse(S().stove, who.granny, who.granny, null)
}
async function crank(p) {
  if (k.did('lift')) return lift()
  await k.goTo(p); await k.pose('give', 500); k.lose('crank'); k.done('station', 'lift'); k.sound.play('ready')
  await k.talk(S().crank); await lift()
}
async function lift() {
  k.lock(); k.sound.play('engine'); k.hero.hidden = true
  await k.pause(500); await k.fade(1, 700); k.enter(k.scene === 'village' ? 'high' : 'village', k.scene === 'village' ? .1 : .84); k.hero.y = k.top + 9
  await k.fade(0, 500); k.hero.hidden = false; await k.walk(k.hero.x + (k.scene === 'high' ? 14 : -14), k.hero.y + 6)
}

// --- Above the clouds ------------------------------------------------------------------------------------------------
const high = {
  right: { to: 'cave' }, events: false,
  props: [
    { name: 'down', at: P(.1, 0), back: true, box: [-14, -32, 32, 32], near: [2, 7], draw(g, p) { const x = p.x, y = p.y - 15; g.fillStyle = 'rgb(204,58,50)'; g.fillRect(x - 6, y + 1, 15, 12); g.fillStyle = 'rgb(255,214,140)'; g.fillRect(x - 4, y + 3, 5, 5); g.fillRect(x + 2, y + 3, 5, 5) }, async click(p) { await k.goTo(p); await lift() } },
    { name: 'gazer', at: P(.6, 12), box: [-7, -17, 14, 18], near: [-13, 2], draw: (g, p, now) => k.art.draw(g, k.art.sprites.gazer, p.x - 5, p.y - 16 + (Math.floor(now / 1100) % 4 === 0 ? 1 : 0)),
      async click(p) {
        await k.goTo(p)
        if (k.did('mirror')) return k.talk(S().gazer_star, who.gazer)
        if (k.did('lens')) return k.talk(S().gazer_after, who.gazer)
        if (k.did('gazer')) return k.talk(S().gazer_wait, who.gazer)
        await k.converse(S().gazer, who.gazer, who.gazer); k.done('gazer')
      } },
    { name: 'scope', at: P(.7, 13), box: [-10, -16, 24, 17], near: [-2, 3],
      draw(g, p, now) { k.art.draw(g, k.art.sprites.scope, p.x - 8, p.y - 13); if (!k.did('lens')) { g.fillStyle = 'rgb(190,226,250)'; g.fillRect(p.x + 5, p.y - 14, 4, 4); g.fillRect(p.x + 8, p.y - 11, 1, 3); if (now % 1500 < 200) { g.fillStyle = '#fff'; g.fillRect(p.x + 6, p.y - 13, 1, 1) } } },
      async click(p) {
        await k.goTo(p)
        if (k.did('lens')) return k.talk(S().scope)
        await k.pose('reach', 900); k.sound.play('splash')
        k.burst(12, () => ({ x: p.x + 6, y: p.y - 11, dx: k.between(-2, 2), dy: 2, g: 40, life: 800, color: k.art.colors.i }))
        k.done('gazer', 'lens'); k.gain('tea')
        await k.converse(S().lens, null, who.gazer, who.gazer, null, who.gazer)
      } },
    { name: 'clouds', at: P(.87, 0), back: true, box: [-18, -40, 26, 39], near: [-2, 8], async click(p) { await k.goTo(p); k.discover('clouds'); await k.talk(S().clouds) } },
  ],
}

// --- The cave --------------------------------------------------------------------------------------------------------
const cave = {
  ground: 'rock', indoors: true, left: { to: 'high' }, right: { to: 'summit' },
  props: [
    { name: 'wall', at: P(.29, 0), back: true, box: [-32, -46, 64, 46], near: [6, 8],
      draw(g, p) {
        // Three drawings in chalk: it falls, it gets up, it is sent the wrong way.
        g.save(); g.translate(p.x - 30, p.y - 42)
        for (let i = 0; i < 3; i++) { g.fillStyle = 'rgba(96,132,186,.32)'; g.fillRect(i * 21, 0, 18, 30) }
        g.fillStyle = '#ffe08a'; for (const [x, y] of [[9, 6], [8, 7], [9, 7], [10, 7], [9, 8]]) g.fillRect(x, y, 1, 1); g.fillStyle = 'rgba(255,224,138,.5)'; for (let i = 0; i < 5; i++) g.fillRect(10 + i, 5 - i, 1, 1)
        g.fillStyle = '#8fc0a0'; for (const x of [2, 7, 13]) for (let r = 0; r < 8; r++) g.fillRect(x + 1 - (r >> 2), 20 + r, 1 + (r >> 2) * 2, 1)
        g.fillStyle = '#d8433a'; g.fillRect(28, 9, 5, 2); g.fillRect(29, 8, 3, 1); g.fillStyle = '#ffe08a'; g.fillRect(28, 11, 5, 5); g.fillRect(26, 13, 9, 1); g.fillRect(28, 16, 1, 4); g.fillRect(32, 16, 1, 4)
        g.fillStyle = '#eef3fa'; g.fillRect(46, 12, 4, 4); g.fillRect(45, 16, 6, 6); g.fillStyle = '#e87a30'; g.fillRect(50, 14, 2, 1); g.fillStyle = '#eef3fa'; g.fillRect(51, 17, 5, 1); g.fillRect(54, 16, 1, 3)
        g.fillStyle = '#d8433a'; g.fillRect(54, 22, 3, 1); g.fillStyle = '#ffe08a'; g.fillRect(54, 23, 3, 3)
        g.restore()
      },
      async click(p) {
        if (!k.did('tea')) { await k.goTo(k.spot('yeti')); return k.talk(S().wall_no) }
        await k.goTo(p); await k.converse(S().wall); k.done('wall')
      } },
    { name: 'yeti', at: P(.56, 12), box: [-12, -23, 24, 24], near: [-21, 3],
      draw(g, p, now) { k.art.draw(g, k.art.sprites.yeti, p.x - 11, p.y - 22 + (!k.did('tea') && now % 2600 < 240 ? 1 : 0)); g.fillStyle = 'rgb(204,58,50)'; g.fillRect(p.x - 6, p.y - 13, 13, 2); g.fillRect(p.x + 3, p.y - 11, 3, 5); if (k.did('tea')) k.art.draw(g, k.art.sprites.tea, p.x - 16, p.y - 11) },
      click: yeti, uses: { tea: giveTea } },
    { name: 'guest', at: P(.56, 14, 23), when: () => k.did('moved'), box: [-7, -14, 14, 15], near: [12, 3],
      draw(g, p) { k.art.draw(g, k.art.sprites.snowman, p.x - 5, p.y - 12, { swap: { o: k.hats[k.memory.hat % k.hats.length].r ?? k.art.colors.r } }); g.fillStyle = '#22222a'; g.fillRect(p.x - 2, p.y - 8, 1, 1); g.fillRect(p.x, p.y - 8, 1, 1); k.art.draw(g, k.art.sprites.tea, p.x + 4, p.y - 8) },
      async click(p) { await k.goTo(p); await k.talk(S().guest, guest) } },
    { name: 'mirror', at: P(.82, 5), back: true, box: [-13, -42, 26, 43], near: [-3, 6],
      draw(g, p, now) {
        for (let r = 0; r < 38; r++) { const half = Math.round(11 * Math.sqrt(1 - ((r - 19) / 20) ** 2)); g.fillStyle = 'rgb(70,104,156)'; g.fillRect(p.x - half - 1, p.y - 39 + r, half * 2 + 2, 1); g.fillStyle = (r + 60 - Math.floor(now / 160) % 60) % 60 < 3 ? 'rgb(206,234,252)' : 'rgb(130,176,220)'; g.fillRect(p.x - half, p.y - 39 + r, half * 2, 1) }
        g.fillStyle = 'rgba(255,255,255,.4)'; for (let i = 0; i < 9; i++) g.fillRect(p.x - 6 + i, p.y - 14 - i, 2, 1)
        // Whoever stands before it sees what is really there.
        if (Math.abs(k.hero.x - p.x) < 22 && !k.hero.hidden) k.firstStar(g, k.clamp(Math.round(k.hero.x), p.x - 5, p.x + 5), p.y - 20, now, .8)
      },
      async click(p) {
        await k.goTo(p)
        if (k.did('mirror')) return k.talk(S().mirror_after)
        await k.converse(S().mirror, null, null, null, who.yeti, who.yeti)
        k.sound.play('found'); k.sparks(k.hero.x, k.hero.y - 10, 40); k.done('tea', 'wall', 'mirror'); k.discover('mirror')
      } },
  ],
}
async function yeti(p) {
  await k.goTo(p)
  if (!k.did('tea')) { if (!k.did('sneezed') || !k.has('tea')) { k.snowOff(p.x - 14, p.y - 14, 4); await k.converse(S().sneeze, who.yeti, null); k.done('sneezed') } return k.has('tea') ? giveTea(p) : undefined }
  if (k.did('moved')) return k.talk(S().yeti_guest, who.yeti)
  if (k.did('room')) return k.talk(S().room_after, who.yeti)
  if (k.did('truth')) { await k.converse(S().room, null, who.yeti, who.yeti); return k.done('room') }
  await k.talk(S().yeti_after, who.yeti)
}
async function giveTea(p) {
  await k.goTo(p); await k.pose('give', 600); k.lose('tea'); k.done('tea'); k.hearts(p.x, p.y - 26)
  await k.converse(S().tea, who.yeti, null, who.yeti, who.yeti)
}

// --- The summit ------------------------------------------------------------------------------------------------------
const summit = {
  left: { to: 'cave' },
  props: [
    { name: 'peak', at: P(.72, -12), back: true, box: [-9, -16, 18, 28], near: [-6, 22], draw: draw('cross', -5, -12), async click(p) { await k.goTo(p); k.discover('cross'); await k.talk(S().peak) } },
    { name: 'gap', at: [.5, 0], back: true, box: [-17, 0, 34, 34], near: [0, 20],
      // Nobody has turned the light off here for long: only an outline is left.
      draw(g, p, now) {
        if (rising) return
        const { x, y } = gap(), on = k.did('mirror')
        g.fillStyle = on ? '#ffe6a8' : 'rgb(110,112,150)'; g.globalAlpha = on ? .55 + .35 * Math.sin(now / 350) : .55
        for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2 - Math.PI / 2, b = (i + 1) / 10 * Math.PI * 2 - Math.PI / 2, r = i % 2 ? 5 : 12, q = i % 2 ? 12 : 5; for (let s = 0; s < 1; s += .22) g.fillRect(Math.round(x + (Math.cos(a) * r * (1 - s) + Math.cos(b) * q * s)), Math.round(y + (Math.sin(a) * r * (1 - s) + Math.sin(b) * q * s)), 1, 1) }
        g.globalAlpha = 1
      },
      async click(p) {
        await k.walk(p.x, k.top + 22); k.hero.pose = 'reach'
        if (k.did('moved')) return finale()
        await k.talk(k.did('mirror') ? S().gap_wait : S().gap)
      } },
  ],
}
const gap = () => ({ x: Math.round(k.W * .5), y: Math.floor(k.top * .26) })

// --- The end ---------------------------------------------------------------------------------------------------------
let rising = false, party = false, stars = 0
async function finale() {
  k.lock()
  await k.converse(S().rise)
  const to = gap(), from = k.hero.y, high_ = from - to.y
  rising = true; k.hero.pose = 'reach'; k.sound.play('rise')
  const start = k.now, long = 4200
  await k.wait(() => {
    const p = Math.min(1, (k.now - start) / long), ease = p * p * (3 - 2 * p)
    k.hero.lift = Math.round(high_ * ease); k.hero.x = k.hero.x + (to.x - k.hero.x) * .06
    k.burst(2, () => ({ x: k.hero.x + k.between(-4, 4), y: k.hero.y - k.hero.lift, dx: k.between(-6, 6), dy: k.between(4, 20), g: 12, life: k.between(500, 1400), color: k.pick([k.art.colors.e, k.art.colors.y, k.art.colors.w]) }))
    return p >= 1
  })
  k.hero.hidden = true
  k.burst(140, (i) => { const a = i / 140 * Math.PI * 2, r = 20 + i % 5 * 14; return { x: to.x, y: to.y, dx: Math.cos(a) * r, dy: Math.sin(a) * r, g: 0, life: k.between(800, 2200), color: i % 3 ? k.art.colors.e : k.art.colors.w } })
  stars = .02; const lit = k.now; k.sound.play('win')
  await k.wait(() => { stars = Math.min(1, .02 + (k.now - lit) / 3200); return stars >= 1 })
  k.done('end'); k.discover('end')
  await k.pause(1500)

  // Five o'clock.
  await k.fade(1); k.enter('village', .5); k.stage({ bare: true }); k.hero.hidden = true
  await k.fade(0); k.sound.play('bell')
  await k.talk(S().bong, { at: () => [k.W * .5, k.top - 72], color: [240, 240, 236], pitch: .3 })
  await k.talk(S().table, who.granny); await k.talk(S().saw, who.child)

  // Everybody at one table, and fireworks.
  await k.fade(1); party = true; k.enter('camp', .4); k.stage({ bare: true, over: table }); k.hero.hidden = true
  await k.fade(0); k.sound.play('win')
  let next = 0
  const rockets = () => { if (k.now > next) { k.rocket(); next = k.now + k.between(380, 900) } }
  const watch = (over) => k.wait(() => { rockets(); return over() }), later = (ms) => { const end = k.now + ms; return () => k.now >= end }
  await watch(later(2500))
  if (!k.calm) k.landscape.play('santa')
  for (const text of S().party[k.L]) { const talk = k.say(text, { at: () => [k.W / 2, k.top - 58], color: [250, 214, 120], pitch: 1 }).finally(() => { said = true }); let said = false; await watch(() => said); await talk }
  await watch(later(2500))

  // Spring, on time.
  await k.fade(1); party = false; stars = 0; k.landscape.season(true); k.enter('camp', .4); k.stage({ bare: true }); k.hero.hidden = true
  await k.fade(0)
  const middle = { at: () => [k.W / 2, k.top - 58], color: [255, 246, 210], pitch: 1 }
  await k.say(S().spring[k.L][0], middle)
  await k.pause(700); await k.say(S().spring[k.L][1], middle)
  await k.fade(1); k.landscape.season(false); k.enter('cave', .4); k.hero.hidden = true
  await k.fade(0); await k.talk(S().card, guest); await k.pause(900)

  // And then it is December.
  await k.fade(1); k.stage({ bare: true }); await k.pause(400); await k.say(S().fall[k.L][0], { caption: true })
  k.stage({ bare: true }); again = true; k.enter('camp', .64); k.hero.hidden = false; k.hero.lift = 0; k.hero.y = k.top + 22; k.hero.pose = 'angel'
  await k.fade(0); await k.pause(1700); k.hero.pose = 'stand'; k.hero.left = false; await k.pause(700)
  const it = k.things().find((t) => t.name === 'snowman')
  if (it) await toSnowman(it)
  await k.talk(S().wake_end); await k.talk(S().twist, who.snowman)
  await k.pause(1200); await k.fade(1, 900)
  rising = false; again = false; k.memory.winters++; k.save()
  k.finish(); onEnd()
}
let again = false, onEnd = () => {}
/** Christmas Eve supper: a long white table, everybody who had a part in it, and one empty seat. */
function table(g, now) {
  const { art, W, top } = k, y = top + 26, x = Math.round(W * .47), bob = (i) => Math.floor(now / 380 + i) % 4 === 0 ? 1 : 0, half = Math.min(76, Math.round(W * .32))
  const seat = (name, dx, high, i, more) => art.draw(g, art.sprites[name], Math.round(x + dx), y - high - 4 - bob(i), more)
  seat('yeti', -half - 6, 20, 0); seat('gazer', -half * .52, 14, 1); seat('granny', -half * .2, 14, 2); seat('child', half * .32, 11, 3, { left: true }); seat('snowman', half * .58, 13, 4, { swap: { o: art.colors.r } }); seat('hare', half * .86, 7, 5)
  g.fillStyle = '#e9e4da'; g.fillRect(x - half, y - 4, half * 2, 3); g.fillStyle = '#c9c4c4'; g.fillRect(x - half, y - 1, half * 2, 6); g.fillStyle = '#b2adb4'; for (let i = -half; i < half; i += 9) g.fillRect(x + i, y - 1, 1, 6)
  // Twelve dishes.
  for (let i = 0; i < 12; i++) { const at_ = Math.round(x - half + 6 + i * (half * 2 - 12) / 11.4); g.fillStyle = '#f7f7f4'; g.fillRect(at_ - 2, y - 5, 5, 1); g.fillStyle = ['#b03048', '#d9a860', '#7a9a58', '#e0c890'][i % 4]; g.fillRect(at_ - 1, y - 6, 3, 1) }
  for (const dx of [-half * .36, half * .16]) { const c = Math.round(x + dx); g.fillStyle = '#f0ead8'; g.fillRect(c, y - 10, 1, 5); g.fillStyle = Math.floor(now / 130) % 3 ? '#ffd070' : '#fff0b0'; g.fillRect(c, y - 12, 1, 2); g.globalAlpha = .12; g.fillRect(c - 4, y - 15, 9, 8); g.globalAlpha = 1 }
  // The empty chair.
  const e = Math.round(x + half * .06); g.fillStyle = '#86603c'; g.fillRect(e - 4, y - 14, 1, 10); g.fillRect(e + 2, y - 14, 1, 10); g.fillRect(e - 4, y - 14, 7, 1); g.fillRect(e - 4, y - 11, 7, 1)
  art.draw(g, art.sprites.fox, Math.round(x - half - 30), y - 2); art.draw(g, art.sprites.owl, k.spot('sign').x - 4, k.spot('sign').y - 22); art.draw(g, art.sprites.magpie, k.spot('fir').x - 24, k.spot('fir').y - 2 - bob(7))
}

// --- The landscape of the camp and whatever passes by ----------------------------------------------------------------
const near = new Set(['fire', 'cat', 'tent', 'snowman', 'feeder'])
const scenery = {
  async fire(it, poke) { await toFire(it); poke(); if (k.has('log') || k.has('cone')) k.done('fire'); k.hero.pose = 'sit'; k.discover('warm'); await k.pause(900); k.hero.pose = 'sit'; await k.talk(S().warm); k.hero.pose = 'sit'; await k.pause(7000) },
  snowman,
  async tent(it, poke) {
    await k.walk(it.x + it.w / 2, k.top + 5); poke(); await k.talk(S().sleep); k.lock(); k.hero.hidden = true
    await k.fade(1, 1500); await k.fade(0, 700); k.hero.hidden = false; k.discover('sleep'); await k.talk(S().woke)
  },
  async cat(it, poke) { await k.walk(it.x - 7, k.top + 6); k.face(it.x + 99); await k.pose('bend', 700); poke(); k.hearts(it.x + it.w / 2, it.y - 4); k.discover('cat'); await k.talk(S().cat) },
  async moon(it, poke) { k.face(it.x); poke(); k.hero.pose = 'reach'; k.discover('moon'); await k.pause(500); k.hero.pose = 'stand'; await k.talk(S().moon) },
  async mountain(it, poke) { k.face(it.x); poke(); k.hero.pose = 'reach'; k.discover('echo'); await k.talk(S().echo) },
  async sky(it) { k.face(it.x); await k.talk(S().sky) },
  async santa(it, poke) {
    poke(); k.face(it.x); k.discover('santa'); k.hero.pose = 'reach'; await k.talk(S().santa)
    k.present(k.clamp(k.hero.x + (k.hero.x < k.W / 2 ? 26 : -26), 20, k.W - 40))
  },
  async deer(it, poke) { poke(); k.face(it.x); k.hearts(it.x + it.w / 2, it.y - 2); k.discover('deer'); await k.talk(S().deer) },
}
const throwIn = (item, green, name) => async (it) => { await toFire(it); await k.pose('give', 500); k.lose(item); k.feed(green); k.sparks(it.x + it.w / 2, k.top - 12, 40); k.discover(name); await k.talk(green ? S().green : S().burn) }

export const story = {
  scenes: { camp, forest, lake, village, high, cave, summit }, tasks, near,
  uses: {
    'log fire': throwIn('log', false, 'burn'), 'cone fire': throwIn('cone', true, 'green'), 'carrot snowman': giveNose,
    'cone snowman': async (it) => { await toSnowman(it); await k.talk(k.words.no, who.snowman) },
    'sled snowman': ride, 'ginger hero': async () => { k.discover('taste'); await k.talk(S().eat) }, 'ginger child': async (p) => { await k.goTo(p); await k.talk(S().eat, who.child) },
    'log house': (p) => stove(p),
  },
  async landscape(it, poke) {
    if (scenery[it.name]) return scenery[it.name](it, poke)
    if (near.has(it.name)) await k.walk(it.x - 8, k.top + 6)
    poke(); k.face(it.x); k.discover(it.name)
    await k.talk(S()[it.name] ?? S().thing)
  },
  async hero() {
    if (++pats % 3) return k.talk(k.did('mirror') ? S().me_star : S().me)
    if (k.scene === 'camp') await k.lieDown(k.W * .62)
    else return k.talk(S().me)
    k.hero.pose = 'stand'; k.discover('angel'); await k.talk(S().angel)
  },
  /** The first moments of a new winter. */
  async wake() { k.lock(); k.hero.pose = 'angel'; k.hero.y = k.top + 25; await k.pause(1600); k.hero.pose = 'stand'; await k.pause(300); await k.talk(S().wake); await k.talk(S().wake2) },
  /** What the backdrops need to know. */
  look: () => ({ snowman: again || (!k.did('moved') && k.landscape.dark), nose: k.did('nose') && !again, stove: k.did('stove'), stars, snow: true }),
  start(engine) { k = engine },
  ended(then) { onEnd = then },
  reset() { rising = false; party = false; again = false; stars = 0; carp = 0; peek = 0 },
}
let pats = 0
for (const [name, place] of Object.entries(story.scenes)) for (const prop of place.props) if (prop.name === 'house') prop.uses = { log: () => stove(k.spot('granny')) }
