import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import os from 'node:os';
const require = createRequire(import.meta.url);
const sharp = require('sharp');

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT_WEBP = path.join(REPO, 'web/public/images/products');
const OUT_SVG = path.join(REPO, 'design/svg/products');
const PREVIEW = process.env.PREVIEW_DIR ?? path.join(os.tmpdir(), 'benavente-assets-preview');
for (const d of [OUT_WEBP, OUT_SVG, PREVIEW]) fs.mkdirSync(d, { recursive: true });

// ---------- color helpers ----------
function hexToRgb(h) {
  const s = h.replace('#', '');
  return [0, 2, 4].map((i) => parseInt(s.slice(i, i + 2), 16));
}
function mix(a, b, t) {
  const A = hexToRgb(a);
  const B = hexToRgb(b);
  return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join('');
}
const lighten = (c, t) => mix(c, '#ffffff', t);
const darken = (c, t) => mix(c, '#000000', t);
function isDark(hex) {
  const [r, g, b] = hexToRgb(hex).map((v) => v / 255);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b < 0.42;
}
// Sombras cálidas para prendas claras (evita grises apagados), neutras para oscuras.
function warmDark(hex, t) {
  return mix(hex, isDark(hex) ? '#000000' : '#3A2A18', t);
}

// ---------- shared background / defs ----------
function palette(fill, variant = 'bone') {
  const dark = isDark(fill);
  const bg = variant === 'sand'
    ? { a: '#E8DDCA', b: '#D6C8B0', arch: '#F1E9DB', shadow: '#3A2C16' }
    : { a: '#F5F0E7', b: '#E6DCCB', arch: '#FBF8F2', shadow: '#3A2C16' };
  return {
    fill,
    dark,
    light: dark ? lighten(fill, 0.14) : lighten(fill, 0.2),
    shade: warmDark(fill, dark ? 0.25 : 0.18),
    deep: warmDark(fill, dark ? 0.42 : 0.34),
    line: dark ? lighten(fill, 0.22) : darken(fill, 0.22),
    stitch: dark ? lighten(fill, 0.34) : darken(fill, 0.3),
    highlight: dark ? '#ffffff' : '#ffffff',
    bg,
  };
}

function defs(id, c) {
  return `<defs>
  <linearGradient id="${id}-paper" x1="0" y1="0" x2="0.7" y2="1">
    <stop offset="0" stop-color="${c.bg.a}"/>
    <stop offset="1" stop-color="${c.bg.b}"/>
  </linearGradient>
  <linearGradient id="${id}-cloth" x1="0.1" y1="0" x2="0.9" y2="1">
    <stop offset="0" stop-color="${lighten(c.fill, c.dark ? 0.16 : 0.1)}"/>
    <stop offset="0.45" stop-color="${c.fill}"/>
    <stop offset="1" stop-color="${darken(c.fill, c.dark ? 0.14 : 0.08)}"/>
  </linearGradient>
  <linearGradient id="${id}-cloth-soft" x1="0" y1="0" x2="0.6" y2="1">
    <stop offset="0" stop-color="${lighten(c.fill, 0.14)}"/>
    <stop offset="1" stop-color="${darken(c.fill, 0.06)}"/>
  </linearGradient>
  <filter id="${id}-blur" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="16"/></filter>
  <filter id="${id}-blur6" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="7"/></filter>
  <filter id="${id}-blur2" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="2.5"/></filter>
</defs>`;
}

function background(id, c, { shadowY = 856, shadowRx = 232, arch = true } = {}) {
  return `
  <rect width="800" height="1000" fill="url(#${id}-paper)"/>
  ${arch ? `<path d="M 166 862 L 166 478 A 234 234 0 0 1 634 478 L 634 862 Z" fill="${c.bg.arch}" opacity="0.72"/>` : ''}
  <circle cx="634" cy="196" r="34" fill="#1F3CFF" opacity="0.9"/>
  <rect x="56" y="902" width="52" height="5" rx="2.5" fill="#1F3CFF" opacity="0.9"/>
  <rect x="116" y="902" width="16" height="5" rx="2.5" fill="${c.bg.shadow}" opacity="0.35"/>
  <ellipse cx="400" cy="${shadowY}" rx="${shadowRx}" ry="24" fill="${c.bg.shadow}" opacity="0.16" filter="url(#${id}-blur)"/>`;
}

function label(id, c, x = 520, y = 742) {
  return `<g>
    <rect x="${x}" y="${y}" width="20" height="34" rx="3" fill="#1F3CFF"/>
    <path d="M ${x + 6} ${y + 9} v 16 M ${x + 6} ${y + 9} h 6 a 4 4 0 0 1 0 8 h -6 M ${x + 6} ${y + 17} h 7 a 4 4 0 0 1 0 8 h -7" fill="none" stroke="#F5F0E7" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>
  </g>`;
}

// ---------- POLO (short sleeve, regular / oversize; long sleeve) ----------
function polo(id, fill, opts = {}) {
  const { oversize = false, longSleeve = false, variant = 'bone', pocket = false } = opts;
  const c = palette(fill, variant);
  const g = `url(#${id}-cloth)`;
  const O = oversize;
  const sw = O ? 214 : 240; // shoulder x left
  const nw = O ? 318 : 332; // neck x left
  const neckY = O ? 236 : 232;
  const neckDrop = O ? 312 : 300;
  const sh = sw;
  const nk = nw;
  const sleeveDs = longSleeve
    ? [`M ${sw} 268 L 148 688 Q 180 706 218 704 L 268 392 Z`, `M ${800 - sw} 268 L 652 688 Q 620 706 582 704 L 532 392 Z`]
    : O
      ? [`M ${sw} 270 L 126 548 Q 170 582 234 572 L 262 468 Z`, `M ${800 - sw} 270 L 674 548 Q 630 582 566 572 L 538 468 Z`]
      : [`M ${sw} 268 L 148 430 Q 180 456 222 462 L 268 392 Z`, `M ${800 - sw} 268 L 652 430 Q 620 456 578 462 L 532 392 Z`];
  const sleeve = sleeveDs
    .map((d) => `<path d="${d}" fill="${g}"/>${c.dark ? '' : `<path d="${d}" fill="none" stroke="${c.line}" stroke-width="2.2" opacity="0.45"/>`}`)
    .join('\n');

  const hem = O ? 790 : 768;
  const bodyD = O
    ? `M ${sw} 270 Q 290 250 ${nk} ${neckY} Q 400 ${neckDrop} ${800 - nk} ${neckY} Q 510 250 ${800 - sw} 270 L 538 468 Q 548 630 544 ${hem} Q 400 ${hem + 28} 256 ${hem} Q 252 630 262 468 Z`
    : `M ${sw} 268 Q 300 246 ${nk} ${neckY} Q 400 ${neckDrop} ${800 - nk} ${neckY} Q 500 246 ${800 - sw} 268 L 532 392 Q 540 590 538 ${hem} Q 400 ${hem + 28} 262 ${hem} Q 260 590 268 392 Z`;
  const body = `<path d="${bodyD}" fill="${g}"/>${c.dark ? '' : `<path d="${bodyD}" fill="none" stroke="${c.line}" stroke-width="2.2" opacity="0.45"/>`}`;

  const sleeveStitch = longSleeve
    ? `<path d="M 160 652 Q 186 668 216 670" fill="none" stroke="${c.line}" stroke-width="2.5" stroke-dasharray="7 6" opacity="0.6"/>
       <path d="M 640 652 Q 614 668 584 670" fill="none" stroke="${c.line}" stroke-width="2.5" stroke-dasharray="7 6" opacity="0.6"/>`
    : O
      ? `<path d="M 140 532 Q 178 558 226 552" fill="none" stroke="${c.line}" stroke-width="2.5" stroke-dasharray="7 6" opacity="0.6"/>
         <path d="M 660 532 Q 622 558 574 552" fill="none" stroke="${c.line}" stroke-width="2.5" stroke-dasharray="7 6" opacity="0.6"/>`
      : `<path d="M 162 418 Q 190 440 226 446" fill="none" stroke="${c.line}" stroke-width="2.5" stroke-dasharray="7 6" opacity="0.6"/>
         <path d="M 638 418 Q 610 440 574 446" fill="none" stroke="${c.line}" stroke-width="2.5" stroke-dasharray="7 6" opacity="0.6"/>`;

  const collar = `
    <path d="M ${nk - 6} ${neckY + 4} Q 400 ${neckY - 28} ${800 - nk + 6} ${neckY + 4} L ${800 - nk + 2} ${neckY + 20} Q 400 ${neckY - 8} ${nk - 2} ${neckY + 20} Z" fill="${c.shade}"/>
    <path d="M ${nk} ${neckY} Q ${nk + 34} ${neckY + 16} 398 ${neckDrop - 20} L ${O ? 344 : 352} ${neckDrop + 16} L ${O ? 282 : 292} ${neckDrop - 12} Q ${O ? 294 : 306} ${neckY + 22} ${nk} ${neckY} Z" fill="url(#${id}-cloth-soft)" stroke="${c.line}" stroke-width="2" stroke-linejoin="round"/>
    <path d="M ${800 - nk} ${neckY} Q ${800 - nk - 34} ${neckY + 16} 402 ${neckDrop - 20} L ${O ? 456 : 448} ${neckDrop + 16} L ${O ? 518 : 508} ${neckDrop - 12} Q ${O ? 506 : 494} ${neckY + 22} ${800 - nk} ${neckY} Z" fill="url(#${id}-cloth-soft)" stroke="${c.line}" stroke-width="2" stroke-linejoin="round"/>
    <rect x="386" y="${neckDrop - 22}" width="28" height="96" rx="4" fill="${c.fill}" stroke="${c.line}" stroke-width="1.5" opacity="0.9"/>
    <line x1="400" y1="${neckDrop - 14}" x2="400" y2="${neckDrop + 64}" stroke="${c.line}" stroke-width="1.5" opacity="0.5"/>
    <circle cx="400" cy="${neckDrop + 8}" r="5.5" fill="${c.light}" stroke="${c.line}" stroke-width="1.5"/>
    <circle cx="400" cy="${neckDrop + 46}" r="5.5" fill="${c.light}" stroke="${c.line}" stroke-width="1.5"/>`;

  const chestPocket = pocket
    ? `<g>
        <rect x="444" y="424" width="58" height="62" rx="5" fill="${lighten(c.fill, 0.05)}" opacity="0.85"/>
        <path d="M 444 438 H 502" stroke="${c.line}" stroke-width="2" opacity="0.55"/>
        <path d="M 450 430 H 496 V 480 H 450 Z" fill="none" stroke="${c.stitch}" stroke-width="1.6" stroke-dasharray="5 5" opacity="0.5"/>
      </g>`
    : '';

  const hemY = hem - 18;
  const sideX = O ? 262 : 268;

  const shading = `
    <path d="M ${sideX + 10} 410 Q ${sideX + 26} 590 ${sideX + 12} ${hemY - 10}" fill="none" stroke="${c.deep}" stroke-width="${O ? 22 : 16}" stroke-linecap="round" opacity="0.26" filter="url(#${id}-blur6)"/>
    <path d="M ${800 - sideX - 10} 410 Q ${800 - sideX - 24} 590 ${800 - sideX - 12} ${hemY - 10}" fill="none" stroke="${c.deep}" stroke-width="12" stroke-linecap="round" opacity="0.18" filter="url(#${id}-blur6)"/>
    <path d="M 342 330 Q 328 560 336 750" fill="none" stroke="#ffffff" stroke-width="26" stroke-linecap="round" opacity="${c.dark ? 0.1 : 0.22}" filter="url(#${id}-blur)"/>
    <path d="M 292 404 Q 308 452 300 498" fill="none" stroke="${c.shade}" stroke-width="4" stroke-linecap="round" opacity="0.45"/>
    <path d="M 508 404 Q 492 452 500 498" fill="none" stroke="${c.shade}" stroke-width="4" stroke-linecap="round" opacity="0.45"/>
    <path d="M ${sideX - 2} ${hemY - 22} Q 400 ${hemY + 6} ${800 - sideX + 2} ${hemY - 22}" fill="none" stroke="${c.line}" stroke-width="2.5" stroke-dasharray="7 6" opacity="0.6"/>
    ${longSleeve ? `
    <path d="M 168 640 Q 190 654 216 656" fill="none" stroke="${c.line}" stroke-width="2" opacity="0.45"/>
    <path d="M 632 640 Q 610 654 584 656" fill="none" stroke="${c.line}" stroke-width="2" opacity="0.45"/>` : ''}
  `;

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 1000" width="800" height="1000">
  ${defs(id, c)}
  ${background(id, c, { shadowY: hem + 42, shadowRx: O ? 246 : 232 })}
  <g>
    ${sleeve}
    ${body}
    ${shading}
    ${chestPocket}
    ${collar}
    ${sleeveStitch}
    ${label(id, c, O ? 524 : 520, hemY - 56)}
  </g>
</svg>`;
  return svg;
}

// ---------- PANTS ----------
function pants(id, fill, kind = 'cargo', variant = 'bone') {
  const c = palette(fill, variant);
  const g = `url(#${id}-cloth)`;
  const gs = `url(#${id}-cloth-soft)`;
  const isJogger = kind === 'jogger';
  const isStraight = kind === 'straight';
  const elastic = !isStraight;

  let waist = '';
  if (elastic) {
    const gather = [];
    for (let x = 268; x <= 532; x += 16) {
      gather.push(`<line x1="${x}" y1="256" x2="${x + (x < 400 ? -3 : 3)}" y2="292" stroke="${c.line}" stroke-width="1.6" opacity="0.35"/>`);
    }
    waist = `
      <rect x="250" y="248" width="300" height="52" rx="10" fill="${gs}" stroke="${c.line}" stroke-width="1.5" stroke-opacity="0.5"/>
      ${gather.join('')}
      <path d="M 400 300 C 396 326 386 344 380 366" fill="none" stroke="${c.line}" stroke-width="5" stroke-linecap="round"/>
      <path d="M 400 300 C 404 326 414 344 420 366" fill="none" stroke="${c.line}" stroke-width="5" stroke-linecap="round"/>
      <rect x="374" y="364" width="11" height="20" rx="4" fill="${c.deep}"/>
      <rect x="415" y="364" width="11" height="20" rx="4" fill="${c.deep}"/>
      <path d="M 386 306 Q 400 296 414 306" fill="none" stroke="${c.line}" stroke-width="4" stroke-linecap="round"/>
      <circle cx="400" cy="302" r="6" fill="${c.deep}"/>`;
  } else {
    waist = `
      <rect x="252" y="250" width="296" height="48" rx="5" fill="${gs}" stroke="${c.line}" stroke-width="1.5" stroke-opacity="0.5"/>
      ${[280, 338, 396, 456, 514].map((x) => `<rect x="${x}" y="246" width="13" height="56" rx="3" fill="${c.shade}"/>`).join('')}
      <circle cx="400" cy="288" r="7" fill="${c.light}" stroke="${c.line}" stroke-width="1.8"/>
      <path d="M 400 296 L 400 386 Q 400 404 418 410" fill="none" stroke="${c.line}" stroke-width="2" stroke-dasharray="6 5" opacity="0.65"/>
      <path d="M 400 300 Q 424 330 440 360" fill="none" stroke="${c.line}" stroke-width="2" opacity="0.4"/>`;
  }

  let legs = '';
  if (isJogger) {
    legs = `
      <path d="M 252 300 Q 236 520 268 768 L 262 820 Q 322 838 382 820 L 392 440 Q 398 360 398 300 Z" fill="${g}"/>
      <path d="M 548 300 Q 564 520 532 768 L 538 820 Q 478 838 418 820 L 408 440 Q 402 360 402 300 Z" fill="${g}"/>
      <path d="M 268 768 Q 322 786 382 768 L 384 798 Q 322 816 264 798 Z" fill="${c.shade}"/>
      <path d="M 532 768 Q 478 786 418 768 L 416 798 Q 478 816 536 798 Z" fill="${c.shade}"/>
      ${[284, 300, 316, 332, 348, 364].map((x) => `<line x1="${x}" y1="782" x2="${x}" y2="812" stroke="${c.deep}" stroke-width="2" opacity="0.3"/>`).join('')}
      ${[436, 452, 468, 484, 500, 516].map((x) => `<line x1="${x}" y1="782" x2="${x}" y2="812" stroke="${c.deep}" stroke-width="2" opacity="0.3"/>`).join('')}`;
  } else {
    const spread = isStraight ? 22 : 16;
    legs = `
      <path d="M 252 300 L ${236 - (isStraight ? 8 : 0)} 838 Q 310 852 384 838 L 398 440 Q 398 360 398 300 Z" fill="${g}"/>
      <path d="M 548 300 L ${564 + (isStraight ? 8 : 0)} 838 Q 490 852 416 838 L 402 440 Q 402 360 402 300 Z" fill="${g}"/>`;
  }

  let details = '';
  if (kind === 'cargo') {
    details = `
      <g>
        <path d="M 224 512 L 306 512 L 306 606 Q 265 620 224 606 Z" fill="${lighten(c.fill, 0.04)}" stroke="${c.line}" stroke-width="2" stroke-opacity="0.6"/>
        <path d="M 224 512 L 306 512 L 306 548 L 266 562 L 224 548 Z" fill="${c.light}" stroke="${c.line}" stroke-width="2" stroke-opacity="0.6"/>
        <circle cx="266" cy="544" r="5.5" fill="${c.deep}"/>
        <path d="M 232 572 L 232 598 Q 265 610 298 598 L 298 572" fill="none" stroke="${c.stitch}" stroke-width="1.8" stroke-dasharray="6 5" opacity="0.55"/>
      </g>
      <g>
        <path d="M 576 512 L 494 512 L 494 606 Q 535 620 576 606 Z" fill="${lighten(c.fill, 0.04)}" stroke="${c.line}" stroke-width="2" stroke-opacity="0.6"/>
        <path d="M 576 512 L 494 512 L 494 548 L 534 562 L 576 548 Z" fill="${c.light}" stroke="${c.line}" stroke-width="2" stroke-opacity="0.6"/>
        <circle cx="534" cy="544" r="5.5" fill="${c.deep}"/>
        <path d="M 568 572 L 568 598 Q 535 610 502 598 L 502 572" fill="none" stroke="${c.stitch}" stroke-width="1.8" stroke-dasharray="6 5" opacity="0.55"/>
      </g>
      <path d="M 250 664 Q 316 684 388 664" fill="none" stroke="${c.line}" stroke-width="2" opacity="0.4"/>
      <path d="M 550 664 Q 484 684 412 664" fill="none" stroke="${c.line}" stroke-width="2" opacity="0.4"/>
      <path d="M 240 810 Q 310 824 384 810" fill="none" stroke="${c.line}" stroke-width="2.5" stroke-dasharray="7 6" opacity="0.6"/>
      <path d="M 560 810 Q 490 824 416 810" fill="none" stroke="${c.line}" stroke-width="2.5" stroke-dasharray="7 6" opacity="0.6"/>`;
  } else if (kind === 'jogger') {
    details = `
      <path d="M 262 366 L 296 436" fill="none" stroke="${c.line}" stroke-width="3" stroke-linecap="round"/>
      <rect x="290" y="424" width="10" height="22" rx="3" fill="#1F3CFF" transform="rotate(-24 295 435)"/>
      <path d="M 538 366 L 504 436" fill="none" stroke="${c.line}" stroke-width="3" stroke-linecap="round"/>
      <rect x="500" y="424" width="10" height="22" rx="3" fill="#1F3CFF" transform="rotate(24 505 435)"/>
      <path d="M 260 620 Q 318 646 380 618" fill="none" stroke="${c.line}" stroke-width="2.2" opacity="0.45"/>
      <path d="M 540 620 Q 482 646 420 618" fill="none" stroke="${c.line}" stroke-width="2.2" opacity="0.45"/>
      <path d="M 396 440 Q 400 470 400 498" fill="none" stroke="${c.deep}" stroke-width="3" opacity="0.4"/>`;
  } else {
    details = `
      <path d="M 314 322 L 306 838" fill="none" stroke="${c.line}" stroke-width="2.2" opacity="0.4"/>
      <path d="M 486 322 L 494 838" fill="none" stroke="${c.line}" stroke-width="2.2" opacity="0.4"/>
      <path d="M 244 812 Q 310 826 384 812" fill="none" stroke="${c.line}" stroke-width="2.5" stroke-dasharray="7 6" opacity="0.55"/>
      <path d="M 556 812 Q 490 826 416 812" fill="none" stroke="${c.line}" stroke-width="2.5" stroke-dasharray="7 6" opacity="0.55"/>
      <path d="M 262 392 Q 296 430 300 474" fill="none" stroke="${c.line}" stroke-width="2.2" opacity="0.45"/>
      <path d="M 538 392 Q 504 430 500 474" fill="none" stroke="${c.line}" stroke-width="2.2" opacity="0.45"/>`;
  }

  const shading = `
    <path d="M 402 440 Q 400 610 400 800" fill="none" stroke="${c.deep}" stroke-width="16" stroke-linecap="round" opacity="0.22" filter="url(#${id}-blur6)"/>
    <path d="M 274 320 Q 258 560 272 800" fill="none" stroke="${c.deep}" stroke-width="16" stroke-linecap="round" opacity="0.2" filter="url(#${id}-blur6)"/>
    <path d="M 526 320 Q 542 560 528 800" fill="none" stroke="${c.deep}" stroke-width="16" stroke-linecap="round" opacity="0.2" filter="url(#${id}-blur6)"/>
    <path d="M 326 330 Q 304 560 316 800" fill="none" stroke="#ffffff" stroke-width="22" stroke-linecap="round" opacity="${c.dark ? 0.09 : 0.2}" filter="url(#${id}-blur)"/>
    <path d="M 474 330 Q 496 560 484 800" fill="none" stroke="#ffffff" stroke-width="18" stroke-linecap="round" opacity="${c.dark ? 0.07 : 0.14}" filter="url(#${id}-blur)"/>
  `;

  const labelX = kind === 'jogger' ? 0 : 0;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 1000" width="800" height="1000">
  ${defs(id, c)}
  ${background(id, c, { shadowY: 866, shadowRx: 226 })}
  <g>
    ${legs}
    ${shading}
    ${details}
    ${waist}
    <rect x="520" y="742" width="20" height="34" rx="3" fill="#1F3CFF"/>
    <path d="M 526 751 v 16 M 526 751 h 6 a 4 4 0 0 1 0 8 h -6 M 526 759 h 7 a 4 4 0 0 1 0 8 h -7" fill="none" stroke="#F5F0E7" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>
  </g>
</svg>`;
  return svg;
}

// ---------- CASACA CORTAVIENTO ----------
function windbreaker(id, fill) {
  const c = palette(fill, 'bone');
  const g = `url(#${id}-cloth)`;
  const gs = `url(#${id}-cloth-soft)`;
  const line = c.line;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 1000" width="800" height="1000">
  ${defs(id, c)}
  ${background(id, c, { shadowY: 862, shadowRx: 236 })}
  <g>
    <!-- hood behind -->
    <path d="M 300 262 Q 292 128 400 112 Q 508 128 500 262 Q 400 232 300 262 Z" fill="${c.shade}"/>
    <path d="M 326 250 Q 330 158 400 146 Q 470 158 474 250 Q 400 226 326 250 Z" fill="${c.deep}" opacity="0.8"/>
    <!-- sleeves -->
    <path d="M 242 272 L 140 678 Q 172 698 212 694 L 268 400 Z" fill="${g}"/>
    <path d="M 558 272 L 660 678 Q 628 698 588 694 L 532 400 Z" fill="${g}"/>
    <!-- body -->
    <path d="M 242 272 Q 300 250 332 236 Q 400 262 468 236 Q 500 250 558 272 L 532 400 Q 540 600 544 814 Q 400 840 256 814 Q 260 600 268 400 Z" fill="${g}"/>
    <!-- shading -->
    <path d="M 278 408 Q 292 590 276 802" fill="none" stroke="${c.deep}" stroke-width="18" stroke-linecap="round" opacity="0.4" filter="url(#${id}-blur6)"/>
    <path d="M 522 408 Q 508 590 524 802" fill="none" stroke="${c.deep}" stroke-width="16" stroke-linecap="round" opacity="0.34" filter="url(#${id}-blur6)"/>
    <path d="M 336 320 Q 322 560 334 760" fill="none" stroke="#ffffff" stroke-width="28" stroke-linecap="round" opacity="0.1" filter="url(#${id}-blur)"/>
    <path d="M 470 300 L 430 520" fill="none" stroke="#ffffff" stroke-width="20" stroke-linecap="round" opacity="0.07" filter="url(#${id}-blur)"/>
    <!-- chest seam panels -->
    <path d="M 268 400 Q 330 430 388 420" fill="none" stroke="${line}" stroke-width="2" opacity="0.5"/>
    <path d="M 532 400 Q 470 430 412 420" fill="none" stroke="${line}" stroke-width="2" opacity="0.5"/>
    <path d="M 256 660 Q 400 686 544 660" fill="none" stroke="${line}" stroke-width="2" opacity="0.45"/>
    <!-- zipper -->
    <rect x="392" y="252" width="16" height="574" fill="${c.deep}"/>
    <line x1="400" y1="262" x2="400" y2="822" stroke="${line}" stroke-width="2.5" stroke-dasharray="4 4" opacity="0.75"/>
    <rect x="393" y="270" width="14" height="28" rx="3" fill="#1F3CFF"/>
    <rect x="396" y="298" width="8" height="22" rx="2" fill="${lighten('#1F3CFF', 0.25)}"/>
    <!-- chest zip pocket -->
    <path d="M 436 468 L 506 438" fill="none" stroke="${c.deep}" stroke-width="7" stroke-linecap="round"/>
    <path d="M 436 468 L 506 438" fill="none" stroke="#1F3CFF" stroke-width="3" stroke-linecap="round"/>
    <rect x="500" y="436" width="10" height="18" rx="3" fill="#F5F0E7"/>
    <!-- side pockets -->
    <path d="M 300 610 L 336 700" fill="none" stroke="${c.deep}" stroke-width="7" stroke-linecap="round"/>
    <path d="M 300 610 L 336 700" fill="none" stroke="${line}" stroke-width="2.5" stroke-linecap="round" opacity="0.8"/>
    <rect x="328" y="694" width="10" height="18" rx="3" fill="#F5F0E7" transform="rotate(-22 333 703)"/>
    <path d="M 500 610 L 464 700" fill="none" stroke="${c.deep}" stroke-width="7" stroke-linecap="round"/>
    <path d="M 500 610 L 464 700" fill="none" stroke="${line}" stroke-width="2.5" stroke-linecap="round" opacity="0.8"/>
    <rect x="462" y="694" width="10" height="18" rx="3" fill="#F5F0E7" transform="rotate(22 467 703)"/>
    <!-- collar -->
    <path d="M 326 242 Q 400 214 474 242 L 466 300 Q 400 278 334 300 Z" fill="${gs}" stroke="${line}" stroke-width="2"/>
    <path d="M 334 264 Q 400 244 466 264" fill="none" stroke="${line}" stroke-width="2" opacity="0.5"/>
    <!-- hood drawcords -->
    <path d="M 356 286 Q 350 330 352 360" fill="none" stroke="${c.light}" stroke-width="5" stroke-linecap="round"/>
    <path d="M 444 286 Q 450 330 448 360" fill="none" stroke="${c.light}" stroke-width="5" stroke-linecap="round"/>
    <circle cx="352" cy="362" r="7" fill="#1F3CFF"/>
    <circle cx="448" cy="362" r="7" fill="#1F3CFF"/>
    <!-- hem -->
    <path d="M 260 794 Q 400 820 540 794" fill="none" stroke="${line}" stroke-width="2.5" stroke-dasharray="7 6" opacity="0.55"/>
    <path d="M 160 648 Q 186 666 214 668" fill="none" stroke="${line}" stroke-width="2.5" stroke-dasharray="7 6" opacity="0.55"/>
    <path d="M 640 648 Q 614 666 586 668" fill="none" stroke="${line}" stroke-width="2.5" stroke-dasharray="7 6" opacity="0.55"/>
    ${label(id, c, 518, 742)}
  </g>
</svg>`;
  return svg;
}

// ---------- CASACA DENIM ----------
function denimJacket(id, fill) {
  const c = palette(fill, 'bone');
  const g = `url(#${id}-cloth)`;
  const gs = `url(#${id}-cloth-soft)`;
  const line = c.line;
  const thread = '#E0A45C';
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 1000" width="800" height="1000">
  ${defs(id, c)}
  ${background(id, c, { shadowY: 862, shadowRx: 236 })}
  <g>
    <!-- sleeves -->
    <path d="M 240 272 L 146 682 Q 178 702 216 700 L 268 400 Z" fill="${g}"/>
    <path d="M 560 272 L 654 682 Q 622 702 584 700 L 532 400 Z" fill="${g}"/>
    <!-- body -->
    <path d="M 240 272 Q 300 250 334 238 L 384 256 L 400 268 L 416 256 L 466 238 Q 500 250 560 272 L 532 400 Q 540 600 538 802 Q 400 828 262 802 Q 260 600 268 400 Z" fill="${g}"/>
    <!-- shading -->
    <path d="M 280 410 Q 292 590 278 792" fill="none" stroke="${c.deep}" stroke-width="18" stroke-linecap="round" opacity="0.36" filter="url(#${id}-blur6)"/>
    <path d="M 520 410 Q 508 590 522 792" fill="none" stroke="${c.deep}" stroke-width="16" stroke-linecap="round" opacity="0.3" filter="url(#${id}-blur6)"/>
    <path d="M 338 330 Q 324 560 336 750" fill="none" stroke="#ffffff" stroke-width="26" stroke-linecap="round" opacity="0.13" filter="url(#${id}-blur)"/>
    <!-- denim wash texture -->
    <path d="M 300 440 Q 330 520 310 640" fill="none" stroke="#ffffff" stroke-width="16" stroke-linecap="round" opacity="0.08" filter="url(#${id}-blur)"/>
    <path d="M 480 500 Q 470 600 486 700" fill="none" stroke="#ffffff" stroke-width="14" stroke-linecap="round" opacity="0.07" filter="url(#${id}-blur)"/>
    <!-- yoke seams -->
    <path d="M 262 330 Q 400 356 538 330" fill="none" stroke="${thread}" stroke-width="2" stroke-dasharray="6 5" opacity="0.75"/>
    <path d="M 268 400 Q 400 430 532 400" fill="none" stroke="${c.deep}" stroke-width="2" opacity="0.5"/>
    <!-- center placket -->
    <rect x="386" y="262" width="28" height="548" fill="${gs}" stroke="${c.deep}" stroke-width="1.5" stroke-opacity="0.5"/>
    <line x1="394" y1="268" x2="394" y2="806" stroke="${thread}" stroke-width="2" stroke-dasharray="6 5" opacity="0.8"/>
    <line x1="406" y1="268" x2="406" y2="806" stroke="${thread}" stroke-width="2" stroke-dasharray="6 5" opacity="0.8"/>
    ${[330, 408, 486, 564, 642, 720].map((y) => `<circle cx="400" cy="${y}" r="6.5" fill="${lighten(fill, 0.35)}" stroke="${c.deep}" stroke-width="1.8"/><circle cx="400" cy="${y}" r="2" fill="${c.deep}"/>`).join('')}
    <!-- chest flap pockets -->
    <g>
      <rect x="286" y="440" width="86" height="86" rx="4" fill="${lighten(fill, 0.03)}" stroke="${c.deep}" stroke-width="2" stroke-opacity="0.6"/>
      <path d="M 286 440 H 372 V 472 L 329 488 L 286 472 Z" fill="${lighten(fill, 0.1)}" stroke="${c.deep}" stroke-width="2" stroke-opacity="0.6"/>
      <circle cx="329" cy="470" r="5.5" fill="${lighten(fill, 0.35)}" stroke="${c.deep}" stroke-width="1.5"/>
      <path d="M 292 480 V 518 H 366 V 480" fill="none" stroke="${thread}" stroke-width="1.8" stroke-dasharray="5 5" opacity="0.75"/>
    </g>
    <g>
      <rect x="428" y="440" width="86" height="86" rx="4" fill="${lighten(fill, 0.03)}" stroke="${c.deep}" stroke-width="2" stroke-opacity="0.6"/>
      <path d="M 428 440 H 514 V 472 L 471 488 L 428 472 Z" fill="${lighten(fill, 0.1)}" stroke="${c.deep}" stroke-width="2" stroke-opacity="0.6"/>
      <circle cx="471" cy="470" r="5.5" fill="${lighten(fill, 0.35)}" stroke="${c.deep}" stroke-width="1.5"/>
      <path d="M 434 480 V 518 H 508 V 480" fill="none" stroke="${thread}" stroke-width="1.8" stroke-dasharray="5 5" opacity="0.75"/>
    </g>
    <!-- side seams / hem -->
    <path d="M 272 600 Q 400 626 528 600" fill="none" stroke="${c.deep}" stroke-width="2" opacity="0.4"/>
    <path d="M 262 788 Q 400 812 538 788" fill="none" stroke="${thread}" stroke-width="2.2" stroke-dasharray="6 5" opacity="0.8"/>
    <!-- collar -->
    <path d="M 334 238 L 310 292 L 372 322 L 398 272 Z" fill="${lighten(fill, 0.12)}" stroke="${c.deep}" stroke-width="2" stroke-linejoin="round"/>
    <path d="M 466 238 L 490 292 L 428 322 L 402 272 Z" fill="${lighten(fill, 0.12)}" stroke="${c.deep}" stroke-width="2" stroke-linejoin="round"/>
    <path d="M 336 240 Q 400 220 464 240 L 468 254 Q 400 236 332 254 Z" fill="${c.shade}"/>
    <!-- cuff seams -->
    <path d="M 158 656 Q 186 674 214 676" fill="none" stroke="${thread}" stroke-width="2" stroke-dasharray="6 5" opacity="0.75"/>
    <path d="M 642 656 Q 614 674 586 676" fill="none" stroke="${thread}" stroke-width="2" stroke-dasharray="6 5" opacity="0.75"/>
    <circle cx="202" cy="672" r="5" fill="${lighten(fill, 0.35)}" stroke="${c.deep}" stroke-width="1.5"/>
    <circle cx="598" cy="672" r="5" fill="${lighten(fill, 0.35)}" stroke="${c.deep}" stroke-width="1.5"/>
    ${label(id, c, 520, 742)}
  </g>
</svg>`;
  return svg;
}

// ---------- HOODIE ----------
function hoodie(id, fill, variant = 'bone') {
  const c = palette(fill, variant);
  const g = `url(#${id}-cloth)`;
  const gs = `url(#${id}-cloth-soft)`;
  const line = c.line;
  const ribLines = (x1, x2, y1, y2) => {
    let s = '';
    for (let x = x1; x <= x2; x += 11) {
      s += `<line x1="${x}" y1="${y1}" x2="${x}" y2="${y2}" stroke="${c.shade}" stroke-width="1.8" opacity="0.45"/>`;
    }
    return s;
  };
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 1000" width="800" height="1000">
  ${defs(id, c)}
  ${background(id, c, { shadowY: 858, shadowRx: 236, variant })}
  <g>
    <!-- hood behind -->
    <path d="M 296 276 Q 280 128 400 110 Q 520 128 504 276 Q 400 246 296 276 Z" fill="${c.shade}"/>
    <path d="M 326 264 Q 320 162 400 150 Q 480 162 474 264 Q 400 238 326 264 Z" fill="${c.deep}" opacity="0.78"/>
    <!-- sleeves -->
    <path d="M 238 276 L 140 682 Q 172 702 212 700 L 268 404 Z" fill="${g}"/>
    <path d="M 562 276 L 660 682 Q 628 702 588 700 L 532 404 Z" fill="${g}"/>
    <!-- body -->
    <path d="M 238 276 Q 300 254 334 240 Q 400 268 466 240 Q 500 254 562 276 L 532 404 Q 542 610 540 760 L 260 760 Q 258 610 268 404 Z" fill="${g}" stroke="${line}" stroke-width="2" stroke-opacity="0.35"/>
    <!-- ribbed hem -->
    <path d="M 258 756 L 542 756 L 538 808 Q 400 830 262 808 Z" fill="${gs}" stroke="${line}" stroke-width="1.5" stroke-opacity="0.45"/>
    ${ribLines(272, 528, 762, 808)}
    <!-- ribbed cuffs -->
    <path d="M 146 660 L 140 682 Q 172 702 212 700 L 214 676 Z" fill="${c.shade}"/>
    <path d="M 654 660 L 660 682 Q 628 702 588 700 L 586 676 Z" fill="${c.shade}"/>
    <!-- shading -->
    <path d="M 280 414 Q 292 590 278 750" fill="none" stroke="${c.deep}" stroke-width="18" stroke-linecap="round" opacity="0.24" filter="url(#${id}-blur6)"/>
    <path d="M 520 414 Q 508 590 522 750" fill="none" stroke="${c.deep}" stroke-width="14" stroke-linecap="round" opacity="0.18" filter="url(#${id}-blur6)"/>
    <path d="M 340 330 Q 326 540 338 700" fill="none" stroke="#ffffff" stroke-width="28" stroke-linecap="round" opacity="${c.dark ? 0.1 : 0.24}" filter="url(#${id}-blur)"/>
    <!-- kangaroo pocket -->
    <path d="M 300 596 L 500 596 L 518 724 Q 400 744 282 724 Z" fill="${lighten(fill, c.dark ? 0.06 : 0.04)}" stroke="${c.line}" stroke-width="2" stroke-opacity="0.55"/>
    <path d="M 314 608 L 486 608 L 500 710 Q 400 726 300 710 Z" fill="none" stroke="${c.stitch}" stroke-width="1.8" stroke-dasharray="6 5" opacity="0.5"/>
    <path d="M 300 596 Q 288 640 282 724" fill="none" stroke="${c.deep}" stroke-width="5" stroke-linecap="round" opacity="0.35"/>
    <path d="M 500 596 Q 512 640 518 724" fill="none" stroke="${c.deep}" stroke-width="5" stroke-linecap="round" opacity="0.35"/>
    <!-- hood rim + collar -->
    <path d="M 326 246 Q 310 330 386 352 Q 400 360 414 352 Q 490 330 474 246 Q 400 274 326 246 Z" fill="${gs}" stroke="${line}" stroke-width="2"/>
    <path d="M 342 268 Q 336 322 392 340" fill="none" stroke="${line}" stroke-width="2" opacity="0.45"/>
    <path d="M 458 268 Q 464 322 408 340" fill="none" stroke="${line}" stroke-width="2" opacity="0.45"/>
    <!-- drawstrings -->
    <path d="M 378 344 Q 370 420 376 470" fill="none" stroke="${c.light}" stroke-width="6" stroke-linecap="round"/>
    <path d="M 422 344 Q 430 420 424 470" fill="none" stroke="${c.light}" stroke-width="6" stroke-linecap="round"/>
    <rect x="372" y="468" width="10" height="24" rx="4" fill="#1F3CFF"/>
    <rect x="419" y="468" width="10" height="24" rx="4" fill="#1F3CFF"/>
    <!-- shoulder seam hints -->
    <path d="M 268 404 Q 300 420 332 414" fill="none" stroke="${line}" stroke-width="2" opacity="0.4"/>
    <path d="M 532 404 Q 500 420 468 414" fill="none" stroke="${line}" stroke-width="2" opacity="0.4"/>
    ${label(id, c, 518, 708)}
  </g>
</svg>`;
  return svg;
}

// ---------- CAP ----------
function cap(id, fill) {
  const c = palette(fill, 'bone');
  const g = `url(#${id}-cloth)`;
  const gs = `url(#${id}-cloth-soft)`;
  const bone = '#F5F0E7';
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 1000" width="800" height="1000">
  ${defs(id, c)}
  ${background(id, c, { shadowY: 724, shadowRx: 236 })}
  <g>
    <!-- visor -->
    <path d="M 186 604 Q 400 648 614 604 Q 656 676 400 730 Q 144 676 186 604 Z" fill="${c.shade}"/>
    <path d="M 204 622 Q 400 662 596 622" fill="none" stroke="${c.line}" stroke-width="2.5" stroke-dasharray="7 6" opacity="0.6"/>
    <path d="M 224 646 Q 400 682 576 646" fill="none" stroke="${c.line}" stroke-width="2.2" stroke-dasharray="7 6" opacity="0.45"/>
    <path d="M 262 676 Q 400 702 538 676" fill="none" stroke="${c.line}" stroke-width="2" opacity="0.4"/>
    <path d="M 190 606 Q 400 650 610 606" fill="none" stroke="${lighten(fill, 0.3)}" stroke-width="5" opacity="0.6"/>
    <!-- crown -->
    <path d="M 204 598 Q 196 398 400 344 Q 604 398 596 598 Q 400 636 204 598 Z" fill="${g}"/>
    <!-- panel seams -->
    <path d="M 400 350 Q 342 430 334 610" fill="none" stroke="${c.deep}" stroke-width="3" opacity="0.55"/>
    <path d="M 400 350 Q 458 430 466 610" fill="none" stroke="${c.deep}" stroke-width="3" opacity="0.55"/>
    <path d="M 400 350 Q 300 420 262 582" fill="none" stroke="${c.line}" stroke-width="2" opacity="0.35"/>
    <path d="M 400 350 Q 500 420 538 582" fill="none" stroke="${c.line}" stroke-width="2" opacity="0.35"/>
    <!-- top button -->
    <ellipse cx="400" cy="350" rx="20" ry="10" fill="${c.shade}"/>
    <path d="M 384 348 Q 400 336 416 348" fill="none" stroke="${c.line}" stroke-width="2.5" opacity="0.6"/>
    <!-- eyelets -->
    <circle cx="314" cy="486" r="8" fill="${c.deep}"/>
    <circle cx="314" cy="486" r="4" fill="${c.shade}"/>
    <circle cx="486" cy="486" r="8" fill="${c.deep}"/>
    <circle cx="486" cy="486" r="4" fill="${c.shade}"/>
    <!-- shading -->
    <path d="M 240 560 Q 236 450 300 390" fill="none" stroke="${c.deep}" stroke-width="20" stroke-linecap="round" opacity="0.28" filter="url(#${id}-blur6)"/>
    <path d="M 560 560 Q 564 450 500 390" fill="none" stroke="${c.deep}" stroke-width="18" stroke-linecap="round" opacity="0.24" filter="url(#${id}-blur6)"/>
    <path d="M 340 420 Q 312 490 316 560" fill="none" stroke="#ffffff" stroke-width="22" stroke-linecap="round" opacity="0.16" filter="url(#${id}-blur)"/>
    <!-- embroidery B -->
    <path d="M 378 448 V 530 M 378 450 H 402 C 424 450 424 486 402 486 H 378 M 378 488 H 406 C 430 488 430 530 406 530 H 378" fill="none" stroke="${bone}" stroke-width="13" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M 364 560 Q 400 572 436 560" fill="none" stroke="${bone}" stroke-width="5" stroke-linecap="round" opacity="0.85"/>
    <!-- base sweatband hint -->
    <path d="M 206 592 Q 400 628 594 592" fill="none" stroke="${c.deep}" stroke-width="4" opacity="0.35"/>
  </g>
</svg>`;
  return svg;
}

// ---------- TOTE ----------
function tote(id, fill, variant = 'sand') {
  const c = palette(fill, variant);
  const g = `url(#${id}-cloth)`;
  const gs = `url(#${id}-cloth-soft)`;
  const bone = '#F5F0E7';
  const weave = [];
  for (let i = -20; i < 80; i += 1) {
    const x = i * 16;
    weave.push(`<line x1="${x}" y1="430" x2="${x + 420}" y2="850" stroke="${c.line}" stroke-width="1" opacity="0.12"/>`);
    weave.push(`<line x1="${x + 420}" y1="430" x2="${x}" y2="850" stroke="${c.line}" stroke-width="1" opacity="0.1"/>`);
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 1000" width="800" height="1000">
  ${defs(id, c)}
  <clipPath id="${id}-body"><path d="M 236 430 L 564 430 L 588 820 Q 588 844 564 844 L 236 844 Q 212 844 212 820 Z"/></clipPath>
  ${background(id, c, { shadowY: 862, shadowRx: 226, variant })}
  <g>
    <!-- back handle -->
    <path d="M 338 438 C 338 244 462 244 462 438" fill="none" stroke="${c.shade}" stroke-width="26" stroke-linecap="round"/>
    <path d="M 338 438 C 338 244 462 244 462 438" fill="none" stroke="${lighten(fill, 0.04)}" stroke-width="19" stroke-linecap="round"/>
    <!-- body -->
    <path d="M 236 430 L 564 430 L 588 820 Q 588 844 564 844 L 236 844 Q 212 844 212 820 Z" fill="${g}"/>
    <g clip-path="url(#${id}-body)">${weave.join('')}</g>
    <path d="M 236 430 L 564 430 L 588 820 Q 588 844 564 844 L 236 844 Q 212 844 212 820 Z" fill="none" stroke="${c.line}" stroke-width="2.2" opacity="0.45"/>
    <!-- shading -->
    <path d="M 250 470 Q 238 650 244 830" fill="none" stroke="${c.deep}" stroke-width="24" stroke-linecap="round" opacity="0.24" filter="url(#${id}-blur6)"/>
    <path d="M 556 470 Q 568 650 562 830" fill="none" stroke="${c.deep}" stroke-width="22" stroke-linecap="round" opacity="0.22" filter="url(#${id}-blur6)"/>
    <path d="M 330 480 Q 312 640 324 810" fill="none" stroke="#ffffff" stroke-width="34" stroke-linecap="round" opacity="0.28" filter="url(#${id}-blur)"/>
    <path d="M 300 800 Q 400 830 500 800" fill="none" stroke="${c.deep}" stroke-width="12" stroke-linecap="round" opacity="0.18" filter="url(#${id}-blur6)"/>
    <!-- top hem band -->
    <path d="M 236 430 L 564 430 L 568 476 L 232 476 Z" fill="${gs}" opacity="0.9"/>
    <path d="M 232 476 L 568 476" stroke="${c.line}" stroke-width="2.5" opacity="0.5"/>
    <path d="M 236 462 L 564 462" stroke="${c.line}" stroke-width="2" stroke-dasharray="7 6" opacity="0.55"/>
    <path d="M 216 820 Q 400 846 584 820" fill="none" stroke="${c.line}" stroke-width="2.5" stroke-dasharray="7 6" opacity="0.55"/>
    <!-- front handle -->
    <path d="M 312 438 C 312 216 488 216 488 438" fill="none" stroke="${c.shade}" stroke-width="28" stroke-linecap="round"/>
    <path d="M 312 438 C 312 216 488 216 488 438" fill="none" stroke="${lighten(fill, 0.06)}" stroke-width="21" stroke-linecap="round"/>
    <path d="M 312 438 C 312 216 488 216 488 438" fill="none" stroke="${c.line}" stroke-width="1.5" stroke-dasharray="8 7" opacity="0.45"/>
    <!-- handle anchor patches -->
    <rect x="296" y="424" width="32" height="42" rx="5" fill="${c.shade}" opacity="0.85"/>
    <rect x="472" y="424" width="32" height="42" rx="5" fill="${c.shade}" opacity="0.85"/>
    <path d="M 302 434 V 456 M 322 434 V 456 M 478 434 V 456 M 498 434 V 456" stroke="${c.line}" stroke-width="2" stroke-dasharray="4 4" opacity="0.6"/>
    <!-- front pocket -->
    <rect x="338" y="560" width="140" height="152" rx="9" fill="${lighten(fill, 0.07)}" stroke="${c.line}" stroke-width="2" stroke-opacity="0.55"/>
    <path d="M 350 578 H 466 V 694 H 350 Z" fill="none" stroke="${c.stitch}" stroke-width="1.8" stroke-dasharray="6 5" opacity="0.55"/>
    <path d="M 338 560 H 478" stroke="${c.line}" stroke-width="3" opacity="0.4"/>
    <!-- woven cobalt label -->
    <rect x="360" y="572" width="28" height="36" rx="3" fill="#1F3CFF"/>
    <path d="M 368 581 V 599 M 368 581 H 375 A 4.5 4.5 0 0 1 375 590 H 368 M 368 590 H 376 A 4.5 4.5 0 0 1 376 599 H 368" fill="none" stroke="${bone}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
    <!-- side fold -->
    <path d="M 232 500 Q 250 650 240 810" fill="none" stroke="${c.line}" stroke-width="2" opacity="0.25"/>
  </g>
</svg>`;
  return svg;
}

// ---------- catalog ----------
const catalog = [
  ['polo-pima-hueso', polo('p1', '#EDE6DA', { variant: 'sand' })],
  ['polo-pima-cobalto', polo('p2', '#1D4ED8', { variant: 'bone' })],
  ['polo-oversize-tinta', polo('p3', '#121826', { oversize: true, pocket: true })],
  ['polo-manga-larga-brisa', polo('p4', '#D8C7B2', { longSleeve: true })],
  ['casaca-cortaviento-lima', windbreaker('c1', '#121826')],
  ['casaca-denim-sierra', denimJacket('c2', '#3B5B7E')],
  ['hoodie-felpa-bruma', hoodie('c3', '#EDE6DA', 'sand')],
  ['pantalon-cargo-ruta', pants('n1', '#D8C7B2', 'cargo')],
  ['jogger-tecnico-niebla', pants('n2', '#8A8F98', 'jogger')],
  ['pantalon-recto-andes', pants('n3', '#151515', 'straight')],
  ['gorra-cobalto', cap('a1', '#1D4ED8')],
  ['tote-lona-hueso', tote('a2', '#F3EDE2', 'sand')],
];

const only = process.argv[2];
for (const [slug, svg] of catalog) {
  if (only && slug !== only) continue;
  const svgPath = path.join(OUT_SVG, `${slug}.svg`);
  fs.writeFileSync(svgPath, svg, 'utf8');
  await sharp(Buffer.from(svg), { density: 144 })
    .resize(800, 1000)
    .webp({ quality: 86, effort: 5 })
    .toFile(path.join(OUT_WEBP, `${slug}.webp`));
  await sharp(Buffer.from(svg), { density: 144 })
    .resize(480, 600)
    .png()
    .toFile(path.join(PREVIEW, `${slug}.png`));
  console.log('ok', slug, fs.statSync(path.join(OUT_WEBP, `${slug}.webp`)).size, 'bytes');
}
