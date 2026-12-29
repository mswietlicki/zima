# Zima, 16:59

A small point-and-click adventure in big pixels. It is Christmas Eve, a minute to five, and it has been for a very long
time: the first star hasn't come out, and without it nobody may sit down to supper. Play it at
**[zima.swietlicki.net](https://zima.swietlicki.net/)**, in Polish or English, on a computer or a phone.

![The camp in the snow](site/preview.png)

It grew out of a screen saver: a winter landscape in which something happened now and then. The landscape is still here,
with its deer, sleighs, cable car and stranger visitors, and if nobody touches the mouse, the hero goes back to sitting by
the fire.

- Seven places to walk between, thirteen tasks, and a story that isn't quite what the snowman says it is
- 40 discoveries. Some things only pass by now and then
- About fifteen minutes. The game remembers where you were, in your browser only: no accounts, no cookies, no tracking
- For slow readers: a setting keeps important text on the screen until you click
- Every picture is drawn by code, and every sound is made on the spot. There are no libraries and no build step

## Play it locally

Any web server will do:

```
python -m http.server 8000 -d site
```

and open http://localhost:8000. Opening `index.html` straight from the disk doesn't work, because the scripts are modules.

## How it is made

| File in `site/js` | What |
|---|---|
| `game.js` | The engine: the canvas, the hero, walking, talking, the bag, the pointer, keys and the clock |
| `story.js` | Every place, what a click does, the tasks and the ending. **Reading it spoils the story** |
| `words.js` | Every text, Polish and English |
| `landscape.js` | Hills, weather, and the events that pass by |
| `backdrops.js` | The far part of each place |
| `art.js` | The people and things: rows of letters, one letter per pixel |
| `sound.js` | Sounds and the music box, with Web Audio |
| `menu.js` | The title, the notebook and the last page, in plain HTML |

A pixel of the game is a whole number of screen pixels, so everything stays sharp. The arrow keys, Tab and Enter play it
without a mouse, and what is said is also told to screen readers. With "reduce motion" the snow, the passing events and
most of the fireworks stay away.

## Test

```
node tests/play.cjs [folder for pictures]
```

plays the whole game in three screen sizes, checks each step of the story, and takes pictures of it. It needs Playwright
with Chromium.
