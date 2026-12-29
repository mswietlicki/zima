// The title, the notebook and the last page: plain HTML over the canvas, so that they can be read, tabbed and spoken.
import { game } from './game.js'
import { story } from './story.js'
import { art } from './art.js'
const $ = (id) => document.getElementById(id)
const { words, memory } = game
const w = (key) => words[key][game.L]
const started = () => memory.did.length > 0 || memory.items.length > 0 || memory.scene !== 'camp'
let armed = false

function texts() {
  for (const it of document.querySelectorAll('[data-text]')) it.textContent = w(it.dataset.text)
  $('start').textContent = w(started() ? 'go_on' : 'start')
  for (const it of document.querySelectorAll('[data-language]')) it.setAttribute('aria-pressed', String(Number(it.dataset.language) === game.L))
  for (const it of document.querySelectorAll('[data-sound]')) it.textContent = w(memory.sound ? 'sound_on' : 'sound_off')
  for (const it of document.querySelectorAll('[data-wait]')) it.textContent = w(memory.wait ? 'wait_on' : 'wait_off')
  $('open').setAttribute('aria-label', w('notebook'))
  $('restart').textContent = w(armed ? 'sure' : 'again')
  $('titlerestart').hidden = !started(); $('titlerestart').textContent = w(armed ? 'sure' : 'again')
  $('winters').textContent = memory.winters > 1 ? `${w('end_winter')} ${memory.winters}` : ''
}
function pages() {
  const list = $('tasks'); list.replaceChildren()
  for (const task of game.tasks()) {
    const [name, hint] = words.tasks[task.id][game.L], row = document.createElement('li')
    row.className = task.done ? 'done' : ''
    const label = document.createElement('span'); label.textContent = `${task.done ? '✓' : '□'} ${name}`; row.append(label)
    if (!task.done) { const more = document.createElement('details'), head = document.createElement('summary'), text = document.createElement('p'); head.textContent = w('hint'); text.textContent = hint; more.append(head, text); row.append(more) }
    list.append(row)
  }
  if (!list.children.length) { const row = document.createElement('li'); row.textContent = w('how'); list.append(row) }
  $('count').textContent = `${w('found')}: ${memory.found.length}/${game.SECRETS.length}`
}
function open() { if (game.title || game.ending) return; armed = false; texts(); pages(); $('notebook').showModal() }
function sound() { memory.sound = !memory.sound; game.sound.set(memory.sound); if (memory.sound) game.sound.wake(); game.save(); texts() }

$('start').addEventListener('click', () => { const first = !started(); game.sound.wake(); $('title').hidden = true; $('open').hidden = false; game.begin(); if (first) game.perform(story.wake) })
$('titlerestart').addEventListener('click', () => { if (!armed) { armed = true; return texts() } armed = false; $('title').hidden = true; $('open').hidden = false; game.sound.wake(); game.begin(); game.restart() })
$('open').addEventListener('click', open)
$('restart').addEventListener('click', () => { if (!armed) { armed = true; return texts() } armed = false; $('notebook').close(); game.restart() })
$('next').addEventListener('click', () => { $('end').hidden = true; $('open').hidden = false; game.restart() })
for (const it of document.querySelectorAll('[data-language]')) it.addEventListener('click', () => { memory.lang = it.dataset.language === '0' ? 'pl' : 'en'; game.language(Number(it.dataset.language)); game.save(); texts(); pages() })
for (const it of document.querySelectorAll('[data-sound]')) it.addEventListener('click', sound)
for (const it of document.querySelectorAll('[data-wait]')) it.addEventListener('click', () => { memory.wait = !memory.wait; game.save(); texts() })
for (const it of document.querySelectorAll('[data-full]')) { it.hidden = !document.fullscreenEnabled; it.addEventListener('click', () => { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen().catch(() => {}) }) }
$('notebook').addEventListener('click', (event) => { if (event.target === $('notebook')) $('notebook').close() })
$('notebook').addEventListener('close', () => $('stage').focus())
addEventListener('keydown', (event) => {
  if (event.ctrlKey || event.altKey || event.metaKey || $('notebook').open) return
  if (event.key === 'n' || event.key === 'N') open(); else if (event.key === 'm' || event.key === 'M') sound()
})
story.ended(() => {
  const minutes = Math.max(1, Math.round(memory.played / 60000))
  $('stats').textContent = `${w('end_time')}: ${minutes} min · ${w('found')}: ${memory.found.length}/${game.SECRETS.length}`
  $('open').hidden = true; $('end').hidden = false; texts(); $('next').focus()
  game.clear()
})
// The notebook's picture on its button.
const icon = $('open').querySelector('canvas'); icon.width = 9; icon.height = 9; art.draw(icon.getContext('2d'), art.sprites.notes, 0, 0)
texts()
document.body.classList.add('ready')
