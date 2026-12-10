/* PresentPulse cartoon looks ("My look"): pure SVG, drawn from a small record stored on the person (p.look).
   Every value is checked against the lists below before drawing, because looks arrive from other phones. */
const LOOK = {
  skins: ['#fde3cf', '#f6cfae', '#ecb991', '#d9a06f', '#bf8456', '#9c663e', '#77492b', '#4f2f1c'],
  hairCols: ['#2a2220', '#4a3021', '#6e4429', '#8f5a2e', '#a3472a', '#d9752b', '#e9c25b', '#f3e3b3', '#a7a7b0', '#f8f8f8', '#ff6fb5', '#9b59d0', '#3b82e6', '#18a99a', '#3db35a'],
  eyes: ['#5a3a1a', '#24160d', '#8a6a1f', '#2e8b57', '#2f6fd6', '#6f7f90'],
  tops: ['#ff4fa3', '#3b82e6', '#7bd33a', '#ffd23f', '#ff8a1f', '#e53935', '#8e44ef', '#1ccfc9', '#2b2140', '#ffffff', '#9aa3b5', '#1f3f8f', '#9ff0c6', '#ff7a6b'],
  bottoms: ['#2f5fb3', '#2b2140', '#6b7280', '#8b5a2b', '#1e6b3c', '#b3202a', '#ff4fa3', '#e9d8b4', '#8e44ef', '#ffffff'],
  hairs: [['short', 'Short'], ['spiky', 'Spiky'], ['buzz', 'Buzz'], ['bald', 'Bald'], ['bob', 'Bob'], ['long', 'Long'], ['ponytail', 'Ponytail'], ['bun', 'Bun'], ['curly', 'Curly'], ['braids', 'Braids'], ['quiff', 'Quiff'], ['messy', 'Messy'], ['afro', 'Afro'], ['pigtails', 'Pigtails'], ['spacebuns', 'Space buns'], ['pixie', 'Pixie'], ['bangs', 'Bangs'], ['wavy', 'Wavy'], ['halfup', 'Half-up'], ['sidetail', 'Side tail'], ['mohawk', 'Mohawk'], ['dreads', 'Dreads']],
  glasses: [['none', 'None'], ['round', 'Round'], ['square', 'Square'], ['cateye', 'Cat-eye'], ['shades', 'Shades']],
  heights: [['short', 'Short'], ['average', 'Average'], ['tall', 'Tall']],
  topTypes: [['tee', 'T-shirt'], ['hoodie', 'Hoodie'], ['jersey', 'Jersey'], ['sweater', 'Xmas sweater']],
  botTypes: [['pants', 'Pants'], ['shorts', 'Shorts'], ['skirt', 'Skirt']],
  extras: [['none', 'None'], ['santa', 'Santa hat'], ['elf', 'Elf hat'], ['antlers', 'Antlers'], ['cap', 'Cap'], ['beanie', 'Beanie'], ['headband', 'Headband'], ['bow', 'Bow'], ['headphones', 'Headphones']],
  girlHair: ['long', 'ponytail', 'bun', 'braids', 'pigtails', 'spacebuns', 'bob', 'wavy', 'halfup', 'sidetail', 'curly', 'bangs', 'pixie', 'afro'],
  boyHair: ['short', 'spiky', 'buzz', 'quiff', 'messy', 'curly', 'afro', 'mohawk', 'dreads', 'bald', 'pixie']
};
const LK_INK = '#2b1d3a';
const lkPick = a => a[Math.floor(Math.random() * a.length)];
const lkIds = a => a.map(x => x[0]);
function lookClean(l) {
  if (!l || typeof l !== 'object') return null;
  if (l.sp === 'dog' || l.sp === 'cat') return petClean(l);
  const one = (v, list, d) => list.includes(v) ? v : d;
  return {
    sp: 'human',
    g: l.g === 'boy' ? 'boy' : 'girl',
    skin: one(l.skin, LOOK.skins, LOOK.skins[2]),
    hair: one(l.hair, lkIds(LOOK.hairs), 'long'),
    hairC: one(l.hairC, LOOK.hairCols, LOOK.hairCols[2]),
    eye: one(l.eye, LOOK.eyes, LOOK.eyes[0]),
    glasses: one(l.glasses, lkIds(LOOK.glasses), 'none'),
    height: one(l.height, lkIds(LOOK.heights), 'average'),
    top: one(l.top, lkIds(LOOK.topTypes), 'tee'),
    topC: one(l.topC, LOOK.tops, LOOK.tops[0]),
    bot: one(l.bot, lkIds(LOOK.botTypes), 'pants'),
    botC: one(l.botC, LOOK.bottoms, LOOK.bottoms[0]),
    extra: one(l.extra, lkIds(LOOK.extras), 'none'),
    freckles: !!l.freckles
  };
}
function lookRandom(g) {
  g = g || (Math.random() < .5 ? 'girl' : 'boy');
  return lookClean({
    g, skin: lkPick(LOOK.skins), hair: lkPick(g === 'boy' ? LOOK.boyHair : LOOK.girlHair),
    hairC: Math.random() < .75 ? lkPick(LOOK.hairCols.slice(0, 9)) : lkPick(LOOK.hairCols),
    eye: lkPick(LOOK.eyes), glasses: Math.random() < .7 ? 'none' : lkPick(['round', 'square', 'cateye', 'shades']),
    height: lkPick(['short', 'average', 'average', 'tall']),
    top: lkPick(['tee', 'hoodie', 'jersey', 'sweater']), topC: lkPick(LOOK.tops),
    bot: g === 'boy' ? lkPick(['pants', 'pants', 'shorts']) : lkPick(['pants', 'shorts', 'skirt']), botC: lkPick(LOOK.bottoms),
    extra: Math.random() < .55 ? 'none' : lkPick(['santa', 'elf', 'antlers', 'cap', 'beanie', 'headband', 'bow', 'headphones']),
    freckles: Math.random() < .2
  });
}
function lkShade(hex, f) {   // darker (f<0) or lighter (f>0) version of a colour
  const n = parseInt(hex.slice(1), 16); let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  const m = v => Math.max(0, Math.min(255, Math.round(f < 0 ? v * (1 + f) : v + (255 - v) * f)));
  return '#' + ((1 << 24) + (m(r) << 16) + (m(g) << 8) + m(b)).toString(16).slice(1);
}
const lkS = (fill, extra = '') => `fill="${fill}" stroke="${LK_INK}" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"${extra}`;

/* hair behind the head (long styles, tails, buns) */
function lkHairBack(l) {
  const c = l.hairC, s = lkS(c);
  switch (l.hair) {
    case 'bob': return `<path d="M30 50C28 24 44 15 60 15S92 24 90 50L91 72Q84 76 80 70L40 70Q36 76 29 72Z" ${s}/>`;
    case 'long': return `<path d="M30 48C27 22 44 14 60 14S93 22 90 48L95 108Q84 112 76 106L60 104L44 106Q36 112 25 108Z" ${s}/>`;
    case 'wavy': return `<path d="M30 48C27 22 44 14 60 14S93 22 90 48Q98 62 90 74Q99 88 92 104Q82 110 74 102L46 102Q38 110 28 104Q21 88 30 74Q22 62 30 48Z" ${s}/>`;
    case 'halfup': return `<path d="M30 48C27 22 44 14 60 14S93 22 90 48L94 102Q84 108 76 102L44 102Q36 108 26 102Z" ${s}/><circle cx="60" cy="13" r="8" ${s}/>`;
    case 'bangs': return `<path d="M30 48C27 22 44 14 60 14S93 22 90 48L92 84Q84 90 78 84L42 84Q36 90 28 84Z" ${s}/>`;
    case 'ponytail': return `<path d="M82 30Q104 36 98 62Q94 80 100 92Q86 94 86 76Q86 60 78 44Z" ${s}/>`;
    case 'sidetail': return `<path d="M36 40Q18 52 22 78Q24 96 34 104Q40 92 38 80Q36 62 46 46Z" ${s}/>`;
    case 'bun': return `<circle cx="60" cy="12" r="11" ${s}/>`;
    case 'spacebuns': return `<circle cx="36" cy="22" r="11" ${s}/><circle cx="84" cy="22" r="11" ${s}/>`;
    case 'pigtails': return `<path d="M32 44Q14 46 14 66Q16 80 26 84Q24 70 34 58Z" ${s}/><path d="M88 44Q106 46 106 66Q104 80 94 84Q96 70 86 58Z" ${s}/>`;
    case 'braids': {
      let o = '';
      for (const x of [30, 90]) for (let i = 0; i < 5; i++) o += `<ellipse cx="${x}" cy="${58 + i * 10}" rx="6.5" ry="6.5" ${s}/>`;
      return o;
    }
    case 'afro': return `<circle cx="60" cy="42" r="38" ${s}/>`;
    case 'curly': {
      let o = '';
      for (const [x, y] of [[30, 58], [90, 58], [28, 44], [92, 44], [30, 70], [90, 70]]) o += `<circle cx="${x}" cy="${y}" r="9" ${s}/>`;
      return o;
    }
    case 'dreads': {
      let o = '';
      for (const x of [30, 37, 83, 90]) o += `<rect x="${x - 3.5}" y="40" width="7" height="${x === 30 || x === 90 ? 50 : 44}" rx="3.5" ${s}/>`;
      return o;
    }
  }
  return '';
}
/* hair over the forehead */
function lkHairFront(l) {
  const c = l.hairC, s = lkS(c), cap = `<path d="M32 50C30 26 44 18 60 18S90 26 88 50C83 40 72 35 60 35S37 40 32 50Z" ${s}/>`;
  switch (l.hair) {
    case 'bald': return `<path d="M46 28Q52 24 58 25" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" opacity=".7"/>`;
    case 'buzz': return `<path d="M33 46C33 27 46 21 60 21S87 27 87 46C80 38 70 35 60 35S40 38 33 46Z" fill="${c}" opacity=".85" stroke="${LK_INK}" stroke-width="2" stroke-linejoin="round"/>`;
    case 'short': return `<path d="M32 50C29 26 44 17 60 17S91 26 88 50C86 42 80 38 76 37Q66 44 50 40Q40 40 32 50Z" ${s}/>`;
    case 'spiky': return `<path d="M32 50L28 32L40 33L40 17L51 26L60 10L68 26L80 16L80 33L92 32L88 50C83 41 72 37 60 37S37 41 32 50Z" ${s}/>`;
    case 'quiff': return `${cap}<path d="M42 34C40 12 72 6 86 22C74 16 62 20 56 34Z" ${s}/>`;
    case 'messy': return `<path d="M32 50L30 34L36 36L34 22L44 28L46 16L54 24L60 12L66 24L74 16L76 28L86 22L84 36L90 34L88 50C82 42 74 37 60 38S38 42 32 50Z" ${s}/>`;
    case 'mohawk': return `<path d="M33 46C33 27 46 21 60 21S87 27 87 46C80 38 70 35 60 35S40 38 33 46Z" fill="${c}" opacity=".5"/><path d="M52 34L50 8L56 16L60 4L64 16L70 8L68 34Z" ${s}/>`;
    case 'pixie': return `<path d="M32 50C29 26 44 17 60 17S91 26 88 50L86 46C76 44 58 34 44 42Q36 44 32 50Z" ${s}/>`;
    case 'bangs': return `<path d="M32 52C29 26 44 17 60 17S91 26 88 52L86 42L34 42Z" ${s}/>`;
    case 'bob': return `<path d="M32 52C29 26 44 17 60 17S91 26 88 52C84 42 74 36 62 34C54 38 42 42 32 52Z" ${s}/>`;
    case 'curly': case 'afro': {
      let o = cap; for (const [x, y] of [[36, 36], [46, 27], [60, 23], [74, 27], [84, 36]]) o += `<circle cx="${x}" cy="${y}" r="${l.hair === 'afro' ? 8 : 9}" ${s}/>`;
      return o;
    }
    case 'dreads': return `${cap}<path d="M44 26L44 36M54 22L54 36M66 22L66 36M76 26L76 36" stroke="${lkShade(c, -.35)}" stroke-width="2"/>`;
    case 'braids': case 'pigtails': case 'spacebuns': case 'ponytail': case 'bun': case 'sidetail':
      return `<path d="M32 50C30 26 44 18 60 18S90 26 88 50C84 40 72 34 61 34L60 24L59 34C48 34 36 40 32 50Z" ${s}/>`;
  }
  return `<path d="M32 50C30 26 44 18 60 18S90 26 88 50C84 40 72 34 61 34L60 26L59 34C48 34 36 40 32 50Z" ${s}/>`;   // long, wavy, halfup
}
function lkFace(l) {
  const sk = l.skin, eye = l.eye;
  let o = `<circle cx="31" cy="54" r="6" ${lkS(sk)}/><circle cx="89" cy="54" r="6" ${lkS(sk)}/>`;
  o += `<circle cx="60" cy="50" r="28" ${lkS(sk)}/>`;
  for (const x of [49, 71]) o += `<ellipse cx="${x}" cy="53" rx="6" ry="6.6" fill="#fff" stroke="${LK_INK}" stroke-width="2"/><circle cx="${x}" cy="54" r="3.8" fill="${eye}"/><circle cx="${x}" cy="54.4" r="1.8" fill="${LK_INK}"/><circle cx="${x + 1.4}" cy="52.4" r="1.1" fill="#fff"/>`;
  if (l.g === 'girl') o += `<path d="M42 48L40 45.5M44.5 46.5L43.5 43.8M78 48L80 45.5M75.5 46.5L76.5 43.8" stroke="${LK_INK}" stroke-width="1.8" stroke-linecap="round"/>`;
  o += `<path d="M43 44Q49 41 54 43M66 43Q71 41 77 44" fill="none" stroke="${lkShade(l.hair === 'bald' ? sk : l.hairC, -.45)}" stroke-width="2.2" stroke-linecap="round"/>`;
  o += `<path d="M59 60Q60 62 61 60" fill="none" stroke="${lkShade(sk, -.35)}" stroke-width="1.8" stroke-linecap="round"/>`;
  o += `<path d="M53 66Q60 71 67 66" fill="none" stroke="${LK_INK}" stroke-width="2.2" stroke-linecap="round"/>`;
  o += `<ellipse cx="42" cy="63" rx="4" ry="2.4" fill="#ff7b9c" opacity=".45"/><ellipse cx="78" cy="63" rx="4" ry="2.4" fill="#ff7b9c" opacity=".45"/>`;
  if (l.freckles) for (const [x, y] of [[44, 60], [47, 62], [41, 61.5], [73, 60], [76, 62], [79, 61.5]]) o += `<circle cx="${x}" cy="${y}" r=".95" fill="${lkShade(sk, -.45)}"/>`;
  return o;
}
function lkGlasses(l) {
  const st = `fill="none" stroke="${LK_INK}" stroke-width="2.2"`;
  switch (l.glasses) {
    case 'round': return `<circle cx="49" cy="53" r="8" ${st}/><circle cx="71" cy="53" r="8" ${st}/><path d="M57 53H63M41 52L32 50M79 52L88 50" ${st}/>`;
    case 'square': return `<rect x="40" y="46" width="18" height="14" rx="3" ${st}/><rect x="62" y="46" width="18" height="14" rx="3" ${st}/><path d="M58 52H62M40 51L32 50M80 51L88 50" ${st}/>`;
    case 'cateye': return `<path d="M39 47Q49 45 58 48Q58 60 49 60Q41 60 39 47ZM81 47Q71 45 62 48Q62 60 71 60Q79 60 81 47Z" fill="#ff9fcf" fill-opacity=".35" stroke="${LK_INK}" stroke-width="2.2"/><path d="M58 50H62M39 47L33 44M81 47L87 44" ${st}/>`;
    case 'shades': return `<path d="M39 47H58Q58 60 49 60Q40 60 39 47ZM62 47H81Q80 60 71 60Q62 60 62 47Z" fill="${LK_INK}"/><path d="M58 48H62M39 47L32 49M81 47L88 49" ${st}/><path d="M43 50L47 50" stroke="#fff" stroke-width="1.6" stroke-linecap="round" opacity=".7"/>`;
  }
  return '';
}
function lkExtra(l) {
  switch (l.extra) {
    case 'santa': return `<path d="M30 36Q40 6 66 8Q88 10 98 30L90 34Q80 20 70 22Q78 30 82 34Z" ${lkS('#d92b2b')}/><circle cx="96" cy="34" r="6.5" ${lkS('#fff')}/><rect x="27" y="30" width="66" height="11" rx="5.5" ${lkS('#fff')}/>`;
    case 'elf': return `<path d="M32 36Q46 0 74 4Q90 8 100 20Q86 18 82 24Q86 28 88 36Z" ${lkS('#2fa84f')}/><circle cx="101" cy="20" r="4.5" ${lkS('#ffd23f')}/><path d="M30 34H90L88 42H32Z" ${lkS('#d92b2b')}/><path d="M40 34V42M50 34V42M60 34V42M70 34V42M80 34V42" stroke="#ffd23f" stroke-width="2"/>`;
    case 'antlers': {
      const a = 'M0 0C-2-10-4-16-6-22M-4-12L-12-16M-5-17L-2-25';
      return `<g transform="translate(42 26)"><path d="${a}" fill="none" stroke="${LK_INK}" stroke-width="6.5" stroke-linecap="round"/><path d="${a}" fill="none" stroke="#a0693a" stroke-width="3.6" stroke-linecap="round"/></g><g transform="translate(78 26) scale(-1 1)"><path d="${a}" fill="none" stroke="${LK_INK}" stroke-width="6.5" stroke-linecap="round"/><path d="${a}" fill="none" stroke="#a0693a" stroke-width="3.6" stroke-linecap="round"/></g><path d="M38 29Q60 18 82 29" fill="none" stroke="${LK_INK}" stroke-width="2.6"/>`;
    }
    case 'cap': return `<path d="M31 40C30 20 44 14 60 14S90 20 89 40Z" ${lkS(l.topC)}/><path d="M60 38Q86 36 104 42Q100 48 86 46L60 44Z" ${lkS(lkShade(l.topC, -.25))}/><circle cx="60" cy="14" r="2.6" ${lkS(l.topC)}/>`;
    case 'beanie': return `<path d="M31 40C30 18 44 12 60 12S90 18 89 40Z" ${lkS('#2f6fd6')}/><rect x="28" y="34" width="64" height="10" rx="4" ${lkS('#1f4fa8')}/><circle cx="60" cy="9" r="6" ${lkS('#fff')}/>`;
    case 'headband': return `<path d="M32 42C34 24 46 20 60 20S86 24 88 42" fill="none" stroke="${LK_INK}" stroke-width="7.5" stroke-linecap="round"/><path d="M32 42C34 24 46 20 60 20S86 24 88 42" fill="none" stroke="#ff4fa3" stroke-width="4.5" stroke-linecap="round"/>`;
    case 'bow': return `<g transform="translate(78 22)"><path d="M0 0L-13-7L-13 7ZM0 0L13-7L13 7Z" ${lkS('#ff4fa3')}/><circle r="4" ${lkS('#ff8cc4')}/></g>`;
    case 'headphones': return `<path d="M30 54C26 18 94 18 90 54" fill="none" stroke="${LK_INK}" stroke-width="6.5"/><path d="M30 54C26 18 94 18 90 54" fill="none" stroke="#3b82e6" stroke-width="3.4"/><rect x="23" y="46" width="12" height="18" rx="5" ${lkS('#3b82e6')}/><rect x="85" y="46" width="12" height="18" rx="5" ${lkS('#3b82e6')}/>`;
  }
  return '';
}
/* neck, top and arms; legs are drawn by lkLegs. legLen sets the height. */
function lkBody(l, legLen) {
  const sk = l.skin, tc = l.topC, dk = lkShade(tc, -.25), y0 = 120 + legLen;
  let o = '';
  const sleeveLong = l.top === 'hoodie' || l.top === 'sweater';
  // arms (behind the torso)
  const armCol = l.top === 'jersey' ? sk : (sleeveLong ? tc : sk);
  o += `<path d="M38 86Q28 98 28 120" fill="none" stroke="${LK_INK}" stroke-width="12.4" stroke-linecap="round"/><path d="M38 86Q28 98 28 120" fill="none" stroke="${armCol}" stroke-width="8" stroke-linecap="round"/>`;
  o += `<path d="M82 86Q92 98 92 120" fill="none" stroke="${LK_INK}" stroke-width="12.4" stroke-linecap="round"/><path d="M82 86Q92 98 92 120" fill="none" stroke="${armCol}" stroke-width="8" stroke-linecap="round"/>`;
  if (l.top === 'tee') o += `<path d="M36 82L26 98L36 102L42 92Z" ${lkS(tc)}/><path d="M84 82L94 98L84 102L78 92Z" ${lkS(tc)}/>`;
  if (sleeveLong) o += `<rect x="22" y="114" width="12" height="6" rx="2" ${lkS(dk)}/><rect x="86" y="114" width="12" height="6" rx="2" ${lkS(dk)}/>`;
  o += `<circle cx="28" cy="${sleeveLong ? 124 : 122}" r="5" ${lkS(sk)}/><circle cx="92" cy="${sleeveLong ? 124 : 122}" r="5" ${lkS(sk)}/>`;
  o += `<rect x="53" y="72" width="14" height="14" rx="4" ${lkS(sk)}/>`;
  // torso
  o += `<path d="M38 84Q60 76 82 84L84 ${y0 - legLen + 2}Q60 ${y0 - legLen + 6} 36 ${y0 - legLen + 2}Z" ${lkS(tc)}/>`;
  const by = 120;   // bottom of the top
  if (l.top === 'hoodie') o += `<path d="M44 82Q60 96 76 82" fill="none" stroke="${LK_INK}" stroke-width="2.2"/><path d="M54 90V100M66 90V100" stroke="${LK_INK}" stroke-width="1.8" stroke-linecap="round"/><path d="M46 106H74L72 116H48Z" ${lkS(dk)}/>`;
  if (l.top === 'jersey') o += `<path d="M46 81Q60 90 74 81" fill="none" stroke="${LK_INK}" stroke-width="2.2"/><text x="60" y="110" text-anchor="middle" font-family="Arial Black,Arial,sans-serif" font-weight="900" font-size="16" fill="#fff" stroke="${LK_INK}" stroke-width="1">25</text><path d="M37 ${by - 4}H83" stroke="#fff" stroke-width="2.4"/>`;
  if (l.top === 'tee') o += `<path d="M50 81Q60 88 70 81" fill="none" stroke="${LK_INK}" stroke-width="2.2"/>`;
  if (l.top === 'sweater') {
    o += `<path d="M48 81Q60 88 72 81" fill="none" stroke="${LK_INK}" stroke-width="2.2"/>`;
    o += `<path d="M37 92L42 96L47 92L52 96L57 92L62 96L67 92L72 96L77 92L82 96" fill="none" stroke="#fff" stroke-width="2.2" stroke-linejoin="round"/>`;
    o += `<path d="M60 98L67 110H53Z" fill="#2fa84f" stroke="${LK_INK}" stroke-width="1.6" stroke-linejoin="round"/><path d="M60 94L61.2 96.6L64 97L62 99L62.5 101.8L60 100.4L57.5 101.8L58 99L56 97L58.8 96.6Z" fill="#ffd23f"/>`;
    o += `<path d="M38 ${by - 3}H82" stroke="#fff" stroke-width="2.4" stroke-dasharray="3 3"/>`;
  }
  return o;
}
function lkLegs(l, legLen) {
  const sk = l.skin, bc = l.botC, y = 116, end = y + 4 + legLen;
  let o = '';
  // legs (skin under shorts/skirt, fabric for pants)
  const legCol = l.bot === 'pants' ? bc : sk;
  for (const x of [50, 70]) o += `<rect x="${x - 6}" y="${y}" width="12" height="${legLen + 6}" rx="5" ${lkS(legCol)}/>`;
  if (l.bot === 'shorts') o += `<path d="M37 ${y - 2}H83L84 ${y + 18}H62L60 ${y + 8}L58 ${y + 18}H36Z" ${lkS(bc)}/>`;
  if (l.bot === 'skirt') o += `<path d="M38 ${y - 2}H82L90 ${y + 20}Q60 ${y + 26} 30 ${y + 20}Z" ${lkS(bc)}/>`;
  if (l.bot === 'pants') o += `<path d="M37 ${y - 2}H83L83 ${y + 8}H37Z" ${lkS(bc)}/><path d="M60 ${y + 4}V${y + 12}" stroke="${LK_INK}" stroke-width="2"/>`;
  // shoes
  o += `<path d="M42 ${end}H57Q59 ${end + 8} 56 ${end + 9}H38Q36 ${end + 4} 42 ${end}Z" ${lkS('#3a3346')}/><path d="M63 ${end}H78Q84 ${end + 4} 82 ${end + 9}H64Q61 ${end + 8} 63 ${end}Z" ${lkS('#3a3346')}/>`;
  o += `<path d="M39 ${end + 6.5}H56M64 ${end + 6.5}H81" stroke="#fff" stroke-width="1.8"/>`;
  return o;
}
const LK_CACHE = new Map();
/* kind 'head': round picture with shoulders. kind 'body': the whole figure, feet on the ground. */
function lookSVG(look, kind = 'head', bg = '') {
  const l = lookClean(look); if (!l) return '';
  const key = kind + bg + JSON.stringify(l);
  if (LK_CACHE.has(key)) return LK_CACHE.get(key);
  if (l.sp !== 'human') { const svg = petSVG(l, kind, bg); if (LK_CACHE.size > 400) LK_CACHE.clear(); LK_CACHE.set(key, svg); return svg; }
  const legLen = { short: 18, average: 28, tall: 38 }[l.height];
  const back = lkHairBack(l), head = lkFace(l) + lkHairFront(l) + lkGlasses(l) + lkExtra(l);
  let svg;
  if (kind === 'body') {
    const dy = 196 - (129 + legLen);   // feet on the ground whatever the height
    svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 -6 120 206" class="lkbody" aria-hidden="true"><ellipse cx="60" cy="196" rx="30" ry="3.5" fill="${LK_INK}" opacity=".12"/><g transform="translate(0 ${dy})">${back}${lkLegs(l, legLen)}${lkBody(l, legLen)}${head}</g></svg>`;
  } else {
    const id = 'lkc' + (LK_CACHE.size + 1);
    svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="18 4 84 84" class="lkhead" aria-hidden="true"><defs><clipPath id="${id}"><circle cx="60" cy="46" r="42"/></clipPath></defs><circle cx="60" cy="46" r="42" fill="${bg || '#fff6e0'}"/><g clip-path="url(#${id})">${back}${lkBody(l, 28)}${head}</g></svg>`;
  }
  if (LK_CACHE.size > 400) LK_CACHE.clear();
  LK_CACHE.set(key, svg);
  return svg;
}
/* one hair tile, used in the builder: the current look with that hair */
function lookHairTile(l, hair) { return lookSVG(Object.assign({}, l, { hair, extra: 'none', glasses: 'none' }), 'head'); }

/* ===== Dogs and cats ===== */
let LK_PID = 0;
const PET = {
  furs: ['#2a2220', '#5b3a26', '#8a5a2e', '#c98a4a', '#e8c07a', '#f3e6c8', '#ffffff', '#9aa0aa', '#5e6470', '#e07b39'],
  noses: ['#2a2220', '#f08aa6', '#6e4429'],
  dogEyes: ['#5a3a1a', '#24160d', '#8a6a1f', '#3b82e6'],
  catEyes: ['#7cc242', '#f2c12e', '#4aa3f0', '#e08a1e', '#2e8b57', 'odd'],
  collars: ['none', '#e53935', '#3b82e6', '#2fa84f', '#ffd23f', '#ff4fa3', '#8e44ef', '#2b2140'],
  dogEars: [['floppy', 'Floppy'], ['pointy', 'Pointy'], ['folded', 'Folded'], ['long', 'Long']],
  catEars: [['pointy', 'Pointy'], ['folded', 'Folded'], ['tufted', 'Tufted'], ['round', 'Round']],
  dogMarks: [['none', 'Plain'], ['spots', 'Spots'], ['patch', 'Eye patch'], ['blaze', 'White face']],
  catMarks: [['none', 'Plain'], ['tabby', 'Tabby'], ['tuxedo', 'Tuxedo'], ['calico', 'Calico'], ['points', 'Siamese']],
  sizes: [['small', 'Small'], ['medium', 'Medium'], ['big', 'Big']],
  extras: [['none', 'None'], ['santa', 'Santa hat'], ['elf', 'Elf hat'], ['antlers', 'Antlers'], ['sweater', 'Xmas sweater'], ['bandana', 'Bandana'], ['bow', 'Bow']]
};
function petClean(l) {
  const one = (v, list, d) => list.includes(v) ? v : d, dog = l.sp === 'dog';
  return {
    sp: dog ? 'dog' : 'cat',
    ears: one(l.ears, lkIds(dog ? PET.dogEars : PET.catEars), dog ? 'floppy' : 'pointy'),
    fur: one(l.fur, PET.furs, PET.furs[dog ? 3 : 9]),
    mark: one(l.mark, lkIds(dog ? PET.dogMarks : PET.catMarks), 'none'),
    fur2: one(l.fur2, PET.furs, PET.furs[6]),
    eye: one(l.eye, dog ? PET.dogEyes : PET.catEyes, (dog ? PET.dogEyes : PET.catEyes)[0]),
    nose: one(l.nose, PET.noses, PET.noses[dog ? 0 : 1]),
    collar: one(l.collar, PET.collars, PET.collars[1]),
    size: one(l.size, lkIds(PET.sizes), 'medium'),
    extra: one(l.extra, lkIds(PET.extras), 'none')
  };
}
function petRandom(sp) {
  const dog = sp === 'dog';
  return petClean({ sp, ears: lkPick(lkIds(dog ? PET.dogEars : PET.catEars)), fur: lkPick(PET.furs), mark: lkPick(lkIds(dog ? PET.dogMarks : PET.catMarks)), fur2: lkPick(PET.furs),
    eye: lkPick(dog ? PET.dogEyes : PET.catEyes), nose: dog ? (Math.random() < .8 ? PET.noses[0] : lkPick(PET.noses)) : lkPick(PET.noses), collar: lkPick(PET.collars), size: lkPick(lkIds(PET.sizes)),
    extra: Math.random() < .5 ? 'none' : lkPick(['santa', 'elf', 'antlers', 'sweater', 'bandana', 'bow']) });
}
const petLight = c => c === '#ffffff' ? '#f1ece4' : lkShade(c, .55);
function petEars(l, front) {
  const f = l.fur, s = lkS(f), inner = l.mark === 'points' ? lkShade(l.fur, -.45) : '#f6a7b8', dk = l.mark === 'points' ? lkShade(f, -.45) : f, sd = lkS(dk);
  if (l.sp === 'dog') {
    if (front) {
      if (l.ears === 'floppy') return `<path d="M34 32Q22 34 22 52Q22 66 30 68Q36 60 38 44Z" ${sd}/><path d="M86 32Q98 34 98 52Q98 66 90 68Q84 60 82 44Z" ${sd}/>`;
      if (l.ears === 'long') return `<path d="M35 32Q20 36 20 62Q20 82 30 84Q38 70 38 46Z" ${sd}/><path d="M85 32Q100 36 100 62Q100 82 90 84Q82 70 82 46Z" ${sd}/>`;
      if (l.ears === 'folded') return `<path d="M36 30L30 14L50 24Q44 32 36 30Z" ${sd}/><path d="M84 30L90 14L70 24Q76 32 84 30Z" ${sd}/>`;
      return '';
    }
    if (l.ears === 'pointy') return `<path d="M34 36L30 8L54 26Z" ${sd}/><path d="M37 30L35 15L48 25Z" fill="${inner}"/><path d="M86 36L90 8L66 26Z" ${sd}/><path d="M83 30L85 15L72 25Z" fill="${inner}"/>`;
    return '';
  }
  if (front) return '';
  switch (l.ears) {
    case 'folded': return `<path d="M36 34Q34 22 46 24Q44 32 36 34Z" ${sd}/><path d="M84 34Q86 22 74 24Q76 32 84 34Z" ${sd}/>`;
    case 'round': return `<path d="M34 38Q30 18 50 26Z" ${sd}/><path d="M86 38Q90 18 70 26Z" ${sd}/>`;
    case 'tufted': return `<path d="M33 38L28 4L54 26Z" ${sd}/><path d="M36 31L33 12L48 25Z" fill="${inner}"/><path d="M28 4L27 -2M28 4L31 -1" stroke="${LK_INK}" stroke-width="1.8" stroke-linecap="round"/><path d="M87 38L92 4L66 26Z" ${sd}/><path d="M84 31L87 12L72 25Z" fill="${inner}"/><path d="M92 4L93 -2M92 4L89 -1" stroke="${LK_INK}" stroke-width="1.8" stroke-linecap="round"/>`;
  }
  return `<path d="M34 38L31 10L54 26Z" ${sd}/><path d="M37 31L35 16L48 25Z" fill="${inner}"/><path d="M86 38L89 10L66 26Z" ${sd}/><path d="M83 31L85 16L72 25Z" fill="${inner}"/>`;
}
function petFace(l) {
  const dog = l.sp === 'dog', f = l.fur, f2 = l.fur2, light = petLight(f);
  let o = `<ellipse cx="60" cy="50" rx="30" ry="${dog ? 27 : 26}" ${lkS(f)}/>`;
  const cid = 'ph' + (++LK_PID), clip = `clip-path="url(#${cid})"`;
  let marks = '';
  if (l.mark === 'spots') marks = `<circle cx="76" cy="38" r="6" fill="${f2}"/><circle cx="40" cy="64" r="4" fill="${f2}"/><circle cx="46" cy="32" r="3" fill="${f2}"/>`;
  if (l.mark === 'patch') marks = `<ellipse cx="47" cy="48" rx="11" ry="10" fill="${f2}"/>`;
  if (l.mark === 'blaze') marks = `<path d="M54 24Q60 20 66 24L66 46L54 46Z" fill="#fff"/>`;
  if (l.mark === 'tabby') marks = `<path d="M52 26L54 34M60 24V34M68 26L66 34M32 48L40 50M32 56L40 56M88 48L80 50M88 56L80 56" stroke="${lkShade(f, -.4)}" stroke-width="3" stroke-linecap="round"/>`;
  if (l.mark === 'tuxedo') marks = `<path d="M30 58Q44 52 60 54Q76 52 90 58L90 80L30 80Z" fill="#fff"/>`;
  if (l.mark === 'calico') marks = `<path d="M30 30Q40 22 52 26Q50 40 36 44Q30 40 30 30Z" fill="#e07b39"/><path d="M90 32Q84 22 72 24Q72 36 86 40Z" fill="#2a2220"/>`;
  if (l.mark === 'points') marks = `<ellipse cx="60" cy="58" rx="16" ry="14" fill="${lkShade(f, -.45)}" opacity=".85"/>`;
  if (marks) o += `<defs><clipPath id="${cid}"><ellipse cx="60" cy="50" rx="30" ry="${dog ? 27 : 26}"/></clipPath></defs><g ${clip}>${marks}</g><ellipse cx="60" cy="50" rx="30" ry="${dog ? 27 : 26}" fill="none" stroke="${LK_INK}" stroke-width="2.4"/>`;
  // eyes
  for (const [x, i] of [[47, 0], [73, 1]]) {
    const ec = l.eye === 'odd' ? (i ? '#4aa3f0' : '#f2c12e') : l.eye;
    if (dog) o += `<ellipse cx="${x}" cy="49" rx="5.5" ry="6.2" fill="${LK_INK}"/><circle cx="${x}" cy="50" r="3.4" fill="${ec}"/><circle cx="${x}" cy="50.5" r="1.8" fill="${LK_INK}"/><circle cx="${x + 1.6}" cy="47" r="1.5" fill="#fff"/>`;
    else o += `<path d="M${x - 7} 49Q${x} 40 ${x + 7} 49Q${x} 57 ${x - 7} 49Z" fill="${ec}" stroke="${LK_INK}" stroke-width="2"/><path d="M${x} 44V54" stroke="${LK_INK}" stroke-width="2.6" stroke-linecap="round"/><circle cx="${x + 2.4}" cy="47" r="1.2" fill="#fff"/>`;
  }
  if (dog) {
    o += `<ellipse cx="60" cy="63" rx="15" ry="11" fill="${l.mark === 'blaze' ? '#fff' : light}" stroke="${LK_INK}" stroke-width="2.2"/>`;
    o += `<ellipse cx="60" cy="58" rx="6.5" ry="4.6" fill="${l.nose}" stroke="${LK_INK}" stroke-width="1.8"/><circle cx="58" cy="57" r="1.3" fill="#fff" opacity=".6"/>`;
    o += `<path d="M60 62.5V66M52 66Q56 70 60 66Q64 70 68 66" fill="none" stroke="${LK_INK}" stroke-width="2" stroke-linecap="round"/><path d="M57 68.5Q60 75 63 68.5" fill="#ff7b9c" stroke="${LK_INK}" stroke-width="1.6"/>`;
  } else {
    o += `<path d="M56.5 58H63.5L60 62Z" fill="${l.nose}" stroke="${LK_INK}" stroke-width="1.6" stroke-linejoin="round"/><path d="M60 62Q57 66 54 64M60 62Q63 66 66 64" fill="none" stroke="${LK_INK}" stroke-width="1.8" stroke-linecap="round"/>`;
    o += `<path d="M46 60L30 57M46 63L30 64M74 60L90 57M74 63L90 64" stroke="${LK_INK}" stroke-width="1.3" stroke-linecap="round" opacity=".7"/>`;
  }
  o += `<ellipse cx="40" cy="60" rx="4" ry="2.4" fill="#ff7b9c" opacity=".35"/><ellipse cx="80" cy="60" rx="4" ry="2.4" fill="#ff7b9c" opacity=".35"/>`;
  return o;
}
/* sitting body; returns the y where it touches the ground */
function petBody(l) {
  const dog = l.sp === 'dog', f = l.fur, sz = { small: [19, 22], medium: [23, 27], big: [27, 32] }[l.size], [rx, ry] = sz, cy = 70 + ry, bot = 70 + 2 * ry;
  const sweater = l.extra === 'sweater', bc = sweater ? '#d92b2b' : f;
  let o = '';
  // tail behind
  o += dog ? `<path d="M${60 + rx - 4} ${bot - 10}Q${60 + rx + 18} ${bot - 18} ${60 + rx + 14} ${bot - 34}" fill="none" stroke="${LK_INK}" stroke-width="9" stroke-linecap="round"/><path d="M${60 + rx - 4} ${bot - 10}Q${60 + rx + 18} ${bot - 18} ${60 + rx + 14} ${bot - 34}" fill="none" stroke="${f}" stroke-width="5" stroke-linecap="round"/>`
    : `<path d="M${60 + rx - 6} ${bot - 6}Q${60 + rx + 26} ${bot - 4} ${60 + rx + 16} ${bot - 40}Q${60 + rx + 12} ${bot - 52} ${60 + rx + 20} ${bot - 56}" fill="none" stroke="${LK_INK}" stroke-width="9" stroke-linecap="round"/><path d="M${60 + rx - 6} ${bot - 6}Q${60 + rx + 26} ${bot - 4} ${60 + rx + 16} ${bot - 40}Q${60 + rx + 12} ${bot - 52} ${60 + rx + 20} ${bot - 56}" fill="none" stroke="${l.mark === 'points' ? lkShade(f, -.45) : f}" stroke-width="5" stroke-linecap="round"/>`;
  o += `<ellipse cx="60" cy="${cy}" rx="${rx}" ry="${ry}" ${lkS(bc)}/>`;
  if (!sweater) o += `<ellipse cx="60" cy="${cy + 2}" rx="${rx * .5}" ry="${ry * .62}" fill="${l.mark === 'tuxedo' || l.mark === 'blaze' ? '#fff' : petLight(f)}"/>`;
  else o += `<path d="M${60 - rx + 3} ${cy - 6}L${60 - rx + 8} ${cy - 1}L${60 - rx + 13} ${cy - 6}L${60 - rx + 18} ${cy - 1}L${60 - rx + 23} ${cy - 6}L${60 - rx + 28} ${cy - 1}L${60 - rx + 33} ${cy - 6}L${60 - rx + 38} ${cy - 1}" fill="none" stroke="#fff" stroke-width="2.2" stroke-linejoin="round"/><path d="M60 ${cy + 2}L66 ${cy + 12}H54Z" fill="#2fa84f" stroke="${LK_INK}" stroke-width="1.4" stroke-linejoin="round"/>`;
  if (l.mark === 'spots' && !sweater) o += `<circle cx="${60 - rx * .55}" cy="${cy - 4}" r="4" fill="${l.fur2}"/><circle cx="${60 + rx * .5}" cy="${cy + 6}" r="5" fill="${l.fur2}"/>`;
  // front legs and paws
  for (const x of [50, 70]) o += `<rect x="${x - 6}" y="${cy}" width="12" height="${bot - cy}" rx="6" ${lkS(sweater ? (dog ? f : f) : f)}/><ellipse cx="${x}" cy="${bot - 1}" rx="8" ry="4.5" ${lkS(l.mark === 'tuxedo' || l.mark === 'points' ? (l.mark === 'points' ? lkShade(f, -.45) : '#fff') : f)}/>`;
  return { o, bot };
}
function petNeck(l) {
  let o = '';
  if (l.collar !== 'none' && l.extra !== 'bandana') o += `<path d="M38 71Q60 80 82 71" fill="none" stroke="${LK_INK}" stroke-width="7.5" stroke-linecap="round"/><path d="M38 71Q60 80 82 71" fill="none" stroke="${l.collar}" stroke-width="4.2" stroke-linecap="round"/>` +
    (l.sp === 'dog' ? `<circle cx="60" cy="81" r="4.5" ${lkS('#ffd23f')}/>` : `<circle cx="60" cy="81" r="4.5" ${lkS('#ffd23f')}/><path d="M57 81H63" stroke="${LK_INK}" stroke-width="1.4"/>`);
  if (l.extra === 'bandana') o += `<path d="M38 70Q60 78 82 70L60 94Z" ${lkS('#d92b2b')}/><circle cx="54" cy="78" r="1.4" fill="#fff"/><circle cx="64" cy="80" r="1.4" fill="#fff"/><circle cx="60" cy="86" r="1.4" fill="#fff"/>`;
  return o;
}
function petHat(l) {
  if (['santa', 'elf', 'antlers', 'bow'].includes(l.extra)) return lkExtra({ extra: l.extra, topC: '#e53935' });
  return '';
}
function petSVG(l, kind, bg) {
  const b = petBody(l), head = petEars(l, false) + petFace(l) + petEars(l, true) + petNeck(l) + petHat(l);
  if (kind === 'body') {
    const dy = 196 - b.bot - 3;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 -6 120 206" class="lkbody" aria-hidden="true"><ellipse cx="60" cy="196" rx="34" ry="3.5" fill="${LK_INK}" opacity=".12"/><g transform="translate(0 ${dy})">${b.o}${head}</g></svg>`;
  }
  const id = 'lkp' + (LK_CACHE.size + 1);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="18 4 84 84" class="lkhead" aria-hidden="true"><defs><clipPath id="${id}"><circle cx="60" cy="46" r="42"/></clipPath></defs><circle cx="60" cy="46" r="42" fill="${bg || '#fff6e0'}"/><g clip-path="url(#${id})">${b.o}${head}</g></svg>`;
}
