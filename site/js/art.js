// The pixel art of the foreground: rows of letters, one letter per pixel.
const colors = {
  r: [204, 58, 50], q: [150, 36, 36], w: [240, 244, 248], v: [196, 210, 222], f: [236, 188, 150], o: [34, 34, 42], y: [236, 188, 76], b: [58, 104, 156], c: [42, 78, 122], n: [70, 62, 78],
  z: [134, 90, 52], d: [92, 60, 36], t: [198, 150, 96], g: [70, 128, 74], h: [48, 96, 62], a: [232, 122, 48], m: [150, 128, 108], u: [122, 102, 86], i: [124, 178, 206], j: [90, 142, 176], p: [226, 214, 196],
  s: [168, 176, 190], x: [104, 112, 130], l: [128, 96, 158], k: [90, 66, 118], e: [255, 226, 140],
}
const head = ['....w.....', '...rrr....', '..rrrrr...', '..wwwww...', '..fffof...', '..fffff...', '..yyyyy...']
const body = ['.bbbbbyy..', '.bbbbbbb..', '.bcbbbcb..', '.bcbbbcb..', '.fcbbbcf..', '..bbbbb...']
const hero = {
  stand: [[...head, ...body, '..nn.nn...', '..nn.nn...', '..oo.oo...', '..ooooooo.']],
  walk: [
    [...head, ...body, '..nn.nn...', '.nn...nn..', '.oo...oo..', '.ooo..ooo.'],
    [...head, ...body, '...nnn....', '...nnn....', '...ooo....', '...oooo...'],
    [...head, '.bbbbbyy..', '.bbbbbbbb.', '.bbbbbbcf.', 'bcbbbbb...', 'fcbbbbb...', '..bbbbb...', '..nn.nn...', '.nn...nn..', '.oo...oo..', '.ooo..ooo.'],
    [...head, ...body, '...nnn....', '...nnn....', '...ooo....', '...oooo...'],
  ],
  reach: [['....w...f.', '...rrr..b.', '..rrrrr.b.', '..wwwww.b.', '..fffof.b.', '..fffffbb.', '..yyyyybb.', '.bbbbbyy..', '.bbbbbb...', '.bcbbbb...', '.bcbbbb...', '.fcbbbb...', '..bbbbb...', '..nn.nn...', '..nn.nn...', '..oo.oo...', '..ooooooo.']],
  give: [[...head, '.bbbbbyy..', '.bbbbbbbbf', '.bcbbbbbb.', '.bcbbbb...', '.fcbbbb...', '..bbbbb...', '..nn.nn...', '..nn.nn...', '..oo.oo...', '..ooooooo.']],
  bend: [['..........', '..........', '..........', '..........', '......w...', '.....rrr..', '....rrrrr.', '....wwwww.', '...bfffof.', '..bbfffff.', '.bbbyyyyy.', '.bbbbbb.f.', '..bbbb..f.', '..nn.nn...', '..nn.nn...', '..oo.oo...', '..ooooooo.']],
  sit: [['..........', '..........', '..........', '..........', ...head, '.bbbbbyy..', '.bcbbbbbf.', '.bcbbbbbf.', '.fbbnnnnn.', '..bbnnnnoo', '........oo']],
  // Lying in the snow, seen from above; the arms and legs move.
  angel: [
    ['....................', '...bbf......nnnoo...', '.www.bb....nn.......', 'wrrwffbbbbbbn.......', 'wrrwfobbbbbbn.......', '.www.bb....nn.......', '...bbf......nnnoo...', '....................'],
    ['.....f..........oo..', '.....bb.....nnnn....', '.www..b....nn.......', 'wrrwffbbbbbbn.......', 'wrrwfobbbbbbn.......', '.www..b....nn.......', '.....bb.....nnnn....', '.....f..........oo..'],
  ],
}
const sprites = {
  sign: ['...tttttttttt..', '..tzzzzzzzzzzt.', '.tzozozozozozzt', '..tzzzzzzzzzzt.', '...tttttttttt..', '.......dd......', '.......dd......', '.......dd......', '.......dd......', '.......dd......', '......wddw.....', '....wwwwwwww...'],
  logs: ['.....wwwwwww......', '....wzzzzztttw....', '....dzzzzztzttd...', '...wwwwwwwwwwwww..', '..zzzzttt.zzzzttt.', '.dzzzztzttzzzztzt.', '.dddddttt.ddddttt.', 'wwwwwwwwwwwwwwwwww'],
  burrow: ['.......vwwwww........', '....wwwwwwwwwwww.....', '..wwwwwwooooowwwww...', '.wwwwwwoooooooowwww..', '.wwwwwoooooooooowwww.', 'vwwwwwoooooooooowwwww', 'vvwwwwoooooooooowwwvv'],
  hare: ['.m..m.', '.m..m.', '.mm.m.', '.mmmm.', 'mommom', 'mmmmmm', '.mppm.'],
  log: ['..zzzzzzz.', '.zzzzzzttt', 'dzzzzzttzt', 'dddddddtt.'],
  cone: ['...z...', '..tzt..', '.ztztz.', '.tztzt.', '.ztztz.', '..tzt..', '...z...'],
  carrot: ['.....g.g', '......gg', '....aagg', '...aaaa.', '..aaaa..', '.aaa....', 'aa......'],
  star: ['....y....', '....y....', '...yyy...', 'yyyywyyyy', '.yywwyyy.', '..yyyyy..', '..yy.yy..', '.yy...yy.'],
  gift: ['..y..y..', '...yy...', 'rrryyrrr', 'yyyyyyyy', 'rrryyrrr', 'rrryyrrr', 'qqqyyqqq'],
  note: ['..oo', '..oo', '..o.', '.oo.', 'ooo.', '.o..'],
  heart: ['r.r', 'rrr', '.r.'],
  arrow: ['oo.........', 'owo........', 'owwo.......', 'owwwo......', 'owwwwo.....', 'owwwwwo....', 'owwwwwwo...', 'owwwwooo...', 'owowwo.....', 'oo.owwo....', '....oo.....'],
  hand: ['...oo.......', '..owwo......', '..owwo......', '..owwooo....', '..owwowwoo..', '..owwowwowo.', 'ooowwwwwwwo.', 'owowwwwwwwo.', 'owwwwwwwwwo.', '.owwwwwwwwo.', '..owwwwwwo..', '...oooooo...'],
  // People and animals.
  granny: ['....sss....', '...sssss...', '..rrrrrrr..', '..rfffffr..', '..rofofor..', '..rfffffr..', '...rrrrr...', '..lllllll..', '.lllllllll.', '.llpppppll.', '.flppppplf.', '..lpppppl..', '..lpppppl..', '..lllllll..', '..lllllll..', '...oo.oo...'],
  child: ['...yy...', '..gggg..', '.gggggg.', '.wwwwww.', '..foff..', '..ffff..', '.rrrrrr.', '.aaaaaa.', 'faaaaaaf', '.aaaaaa.', '..nn.nn.', '..oo.oo.'],
  gazer: ['...kkkk....', '...kkkk....', '.kkkkkkkk..', '..ffffff...', '..fofofff..', '..wfffww...', '..wwwwww...', '.kwwwwwkk..', '.kkwwwkkk..', '.kkkwkkkk..', '.kykkkkyk..', '.fkkkkkkf..', '..kkykkk...', '..kkkkkk...', '..kkkkkk...', '..oo.oo....'],
  yeti: ['.......wwwwwwww.......', '.....wwwwwwwwwwww.....', '....wwwwwwwwwwwwww....', '....wwiiiiiiiiiiww....', '...wwiiwwiiiiwwiiww...', '...wwiiwoiiiiwoiiww...', '...wwiiiiiiiiiiiiww...', '...wwwiiioooooiiwww...', '....wwwiiiiiiiiwww....', '..wwwwwwwwwwwwwwwwww..', '.wwwwvwwwwwwwwwwvwwww.', 'wwwwwvwwwwwwwwwwvwwwww', 'wwwwvwwwwvwwvwwwwvwwww', 'wwwwvwwwwwwwwwwwwvwwww', 'wwwwvwwwwwwwwwwwwvwwww', '.iiivwwwvwwwwvwwwviii.', '..iivwwwwwwwwwwwwvii..', '....wwwwwwwwwwwwww....', '....wwwwwwvvwwwwww....', '....wwwwwv..vwwwww....', '...wwwwww....wwwwww...', '...iiiiii....iiiiii...'],
  owl: ['m.......m', 'mm.....mm', '.mmmmmmm.', '.myymyym.', '.moymoym.', '.mmmamm..', '.mppppmm.', '.mpmpmpm.', '.mppppmm.', '..mmmmm..', '...a.a...'],
  magpie: ['.........oo..', '........oooo.', '........owooa', '...oowwwwoo..', '.oooowwwww...', 'ooooooowww...', 'jo....o.o....'],
  fox: ['...aaaaaa.....', '.aaaaaaaaaa...', 'aaawwaaaaaaa..', 'aawwwaaoaaawa.', '.aawwaaaaaaaao', '..aaaaaaawww..'],
  carp: ['....yy........', '..yyyyyyy...y.', '.yoyytytyy.yy.', 'yyyytytytyyyy.', '.wyytytytyy.y.', '..tyyyyyy...y.', '....t.........'],
  snowman: ['...oooo...', '...oooo...', '..oooooo..', '...wwww...', '...wowo...', '...wwaa...', '..rrrrrr..', '..wwwwwr..', '.wwwowww..', '.wwwwwwww.', '.wwwowwww.', '..wwwwww..'],
  // Things to carry.
  lantern: ['...ss...', '..s..s..', '..ssss..', '.sseess.', '.seeees.', '.seewes.', '.seeees.', '..ssss..', '.ssssss.'],
  ginger: ['...zz...', '..zzzz..', '..zwzw..', 'zzzzzzzz', 'zwzzzzwz', '..zrrz..', '..zzzz..', '.zzzzzz.', '.zw..wz.'],
  rod: ['.........w', '........zw', '.......z.w', '......z..w', '.....z...w', '....z...sw', '..xz...s..', '.xz.......', 'zz........'],
  scale: ['..yyy..', '.yeeey.', 'yeweety', 'yeeeety', 'yeeetty', '.yttty.', '..yyy..'],
  crank: ['ss......', 'sss.....', '.sss....', '..sss...', '...sss..', '....ssss', '.....srr', '.....srr', '......rr'],
  tea: ['..s..s..', '...s..s.', '........', 'rrrrrr..', 'rwrwrwrr', 'rrrrrr.r', 'rwrwrwrr', 'rrrrrr..', '.rrrr...'],
  sled: ['................z', 'zzzzzzzzzzzzzzzz.', '.d....d....d..dz.', '.d....d....d..d..', 'ssssssssssssssss.', '................s'],
  // Furniture.
  scope: ['..............ss', '............ssyy', '..........ssssy.', '........yssss...', '......ssssy.....', '....sssss.......', '..ssssx.........', '.xsss.z.........', '..x..zzz........', '....z.z.z.......', '...z..z..z......', '..z...z...z.....', '.z....z....z....'],
  cross: ['.....x.....', '.....x.....', '...xxxxx...', '.....x.....', '.....x.....', '.....x.....', '.....x.....', '.....x.....', '.....x.....', '.....x.....', '.....x.....', '....xxx....', '...wwwww...'],
  boat: ['z.....................z', 'dzw...wwwwwwwwwww...wzd', '.dzzzzzzzzzzzzzzzzzzzd.', '..dzzzzzzzzzzzzzzzzzd..', '...ddddddddddddddddd...', 'wwwwwwwwwwwwwwwwwwwwwww'],
  notes: ['.ooooooo.', 'oorrrrrro', '.orwwwwro', 'oorrrrrro', '.orrrrrro', 'oorrrrrro', '.orrrrrro', 'oorrrrrro', '.ooooooo.'],
  go: ['..o....', '.oyo...', '.oyyo..', '.oyyyo.', '.oyyo..', '.oyo...', '..o....'],
}
const css = (c) => `rgb(${c[0]},${c[1]},${c[2]})`
const mix = (a, b, p) => a.map((v, i) => Math.round(v + (b[i] - v) * p))
/** Draws rows of letters; `swap` gives other colours for some letters, `veil` is [colour, amount] over all of it. */
function draw(g, rows, x, y, { left = false, swap, veil } = {}) {
  x = Math.round(x); y = Math.round(y)
  rows.forEach((row, dy) => {
    for (let dx = 0; dx < row.length; dx++) {
      let color = swap?.[row[dx]] ?? colors[row[dx]]
      if (!color) continue
      if (veil) color = mix(color, veil[0], veil[1])
      g.fillStyle = css(color)
      g.fillRect(x + (left ? row.length - 1 - dx : dx), y + dy, 1, 1)
    }
  })
}
export const art = { colors, hero, sprites, draw, css, mix }
