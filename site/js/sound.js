// Small sounds and a slow music box, made on the spot with Web Audio: no files. Nothing plays before the first click.
let context = null, out = null, on = true, timer = 0, mood = 'camp', beat = 0
const SCALES = { camp: [0, 3, 5, 7, 10], forest: [0, 2, 3, 7, 8], lake: [0, 2, 5, 7, 9], village: [0, 2, 4, 7, 9], high: [0, 2, 4, 6, 9], cave: [0, 3, 5, 6, 10], summit: [0, 4, 7, 9, 11], end: [0, 2, 4, 7, 9] }
const hertz = (n) => 440 * 2 ** (n / 12)
function tone(pitch, at, long, loud, type = 'triangle', to) {
  const o = context.createOscillator(), v = context.createGain()
  o.type = type; o.frequency.setValueAtTime(pitch, at)
  if (to) o.frequency.exponentialRampToValueAtTime(to, at + long)
  v.gain.setValueAtTime(0, at); v.gain.linearRampToValueAtTime(loud, at + .008); v.gain.exponentialRampToValueAtTime(.0001, at + long)
  o.connect(v).connect(out); o.start(at); o.stop(at + long + .02)
}
function noise(at, long, loud, cut) {
  const size = Math.floor(context.sampleRate * long), buffer = context.createBuffer(1, size, context.sampleRate), data = buffer.getChannelData(0)
  for (let i = 0; i < size; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / size) ** 2
  const s = context.createBufferSource(), f = context.createBiquadFilter(), v = context.createGain()
  s.buffer = buffer; f.type = 'lowpass'; f.frequency.value = cut; v.gain.value = loud
  s.connect(f).connect(v).connect(out); s.start(at)
}
/** One bar of the music box: a low note, and a few of the scale's notes above it, with rests. */
function music() {
  if (!on || !context || document.hidden) return
  const t = context.currentTime + .05, scale = SCALES[mood], root = [-9, -9, -14, -12][Math.floor(beat / 2) % 4]
  tone(hertz(root - 12), t, 2.6, .05, 'sine')
  for (let i = 0; i < 4; i++) if (Math.random() < .62) tone(hertz(root + 12 + scale[Math.floor(Math.random() * scale.length)] + (Math.random() < .3 ? 12 : 0)), t + i * .6 + Math.random() * .02, 1.6, .035)
  beat++
}
const effects = {
  tick: (t) => tone(880, t, .05, .03, 'square'),
  step: (t) => noise(t, .16, .1, 900),
  get: (t) => [0, 4, 7].forEach((n, i) => tone(hertz(n + 3), t + i * .07, .25, .07, 'square')),
  found: (t) => [7, 12, 16].forEach((n, i) => tone(hertz(n), t + i * .08, .5, .06)),
  ready: (t) => [0, 7, 12].forEach((n, i) => tone(hertz(n), t + i * .1, .5, .07)),
  fresh: (t) => [5, 3].forEach((n, i) => tone(hertz(n), t + i * .12, .3, .05)),
  bell: (t) => [0, 1.1, 2.2, 3.3, 4.4].forEach((d) => { tone(hertz(-14), t + d, 2.2, .12, 'sine'); tone(hertz(1.5), t + d, 1.2, .05, 'sine') }),
  boom: (t) => { noise(t, .7, .16, 700); tone(160, t, .3, .06, 'sine', 40) },
  rise: (t) => { tone(220, t, 3.6, .07, 'triangle', 1760); [0, 4, 7, 12, 16, 19, 24].forEach((n, i) => tone(hertz(n - 5), t + .4 + i * .42, 1.8, .05)) },
  win: (t) => [0, 0, 0, 4, 7, 4, 7, 12].forEach((n, i) => { tone(hertz(n + 3), t + [0, .15, .3, .45, .75, 1.05, 1.2, 1.35][i], i === 7 ? 1.6 : .3, .08, 'square'); tone(hertz(n - 9), t + [0, .15, .3, .45, .75, 1.05, 1.2, 1.35][i], .5, .05) }),
  splash: (t) => { noise(t, .5, .2, 1500); tone(500, t, .25, .04, 'sine', 180) },
  engine: (t) => { for (let i = 0; i < 14; i++) tone(90 + i * 4, t + i * .14, .12, .05, 'sawtooth') },
}
export const sound = {
  /** Browsers allow sound only after a click. */
  wake() {
    if (!on) return
    if (!context) {
      try { context = new AudioContext() } catch { on = false; return }
      out = context.createGain(); out.gain.value = .7; out.connect(context.destination)
      timer = setInterval(music, 2600)
    }
    if (context.state === 'suspended') context.resume()
  },
  play(name) { if (on && context?.state === 'running') effects[name]?.(context.currentTime + .01) },
  /** A few quick blips instead of a voice; everybody has a pitch of their own. */
  voice(pitch, long) { if (on && context?.state === 'running') for (let i = 0; i < Math.min(9, long / 5); i++) tone(190 * pitch * (1 + Math.random() * .35), context.currentTime + i * .075, .06, .022, 'square') },
  place(name) { mood = SCALES[name] ? name : 'camp' },
  set(next) { on = next; if (!on && context) context.suspend(); else if (on && context) context.resume() },
}
