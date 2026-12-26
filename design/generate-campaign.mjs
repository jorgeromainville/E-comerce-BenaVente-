import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import os from 'node:os';

const require = createRequire(import.meta.url);
const sharp = require('sharp');
const opentype = require('opentype.js');

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(REPO, 'web/public/images');
const PUBLIC = path.join(REPO, 'web/public');
const TMP = path.join(REPO, 'design');
const PREVIEW = process.env.PREVIEW_DIR ?? path.join(os.tmpdir(), 'benavente-assets-preview');
const FONTS = path.join(TMP, 'fonts');
for (const d of [OUT, PUBLIC, PREVIEW]) fs.mkdirSync(d, { recursive: true });

const BONE = '#F3EEE4';
const INK = '#121826';
const COBALT = '#1F3CFF';

// ============================================================
// HERO 1920x1080 — Azotea limeña al atardecer
// ============================================================
function heroSvg() {
  // skyline
  const buildings = [
    [858, 56, 96, '#C2936A'], [920, 44, 138, '#B6865E'], [970, 68, 78, '#CDA077'],
    [1044, 52, 156, '#B6865E'], [1102, 78, 104, '#C6976E'], [1186, 56, 176, '#B0805A'],
    [1248, 72, 88, '#CC9E75'], [1326, 62, 140, '#BB8B63'], [1394, 88, 112, '#C5966D'],
    [1488, 68, 164, '#B2825B'], [1562, 52, 94, '#CC9E75'], [1620, 84, 128, '#BC8C64'],
    [1710, 60, 102, '#C89970'], [1776, 70, 152, '#B4845C'], [1852, 68, 112, '#C3946B'],
  ];
  const skyline = buildings
    .map(([x, w, h, fill], idx) => {
      const top = 878 - h;
      let win = '';
      for (let wy = top + 14; wy < 862; wy += 22) {
        for (let wx = x + 10; wx < x + w - 12; wx += 18) {
          win += `<rect x="${wx}" y="${wy}" width="9" height="11" rx="1" fill="#F7DDB4" opacity="${0.22 + ((idx + wx + wy) % 3) * 0.08}"/>`;
        }
      }
      const antenna = h > 140 ? `<line x1="${x + w / 2}" y1="${top}" x2="${x + w / 2}" y2="${top - 22}" stroke="${fill}" stroke-width="3"/>` : '';
      return `<rect x="${x}" y="${top}" width="${w}" height="${h + 4}" fill="${fill}"/>${win}${antenna}`;
    })
    .join('\n');

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1920 1080" width="1920" height="1080">
  <defs>
    <linearGradient id="h-sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#F8E9D1"/>
      <stop offset="0.55" stop-color="#F5DCB8"/>
      <stop offset="1" stop-color="#EFC694"/>
    </linearGradient>
    <linearGradient id="h-floor" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#DCC3A2"/>
      <stop offset="1" stop-color="#C29E77"/>
    </linearGradient>
    <linearGradient id="h-sun" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#F9C97F"/>
      <stop offset="1" stop-color="#F2AE5A"/>
    </linearGradient>
    <linearGradient id="h-arena" x1="0" y1="0" x2="0.4" y2="1">
      <stop offset="0" stop-color="#E2D2BD"/>
      <stop offset="1" stop-color="#C4B199"/>
    </linearGradient>
    <linearGradient id="h-bone" x1="0" y1="0" x2="0.3" y2="1">
      <stop offset="0" stop-color="#FAF6EE"/>
      <stop offset="1" stop-color="#E2D8C7"/>
    </linearGradient>
    <linearGradient id="h-ink" x1="0" y1="0" x2="0.4" y2="1">
      <stop offset="0" stop-color="#232F47"/>
      <stop offset="1" stop-color="#101724"/>
    </linearGradient>
    <linearGradient id="h-grey" x1="0" y1="0" x2="0.4" y2="1">
      <stop offset="0" stop-color="#9AA0A9"/>
      <stop offset="1" stop-color="#767B84"/>
    </linearGradient>
    <linearGradient id="h-blue" x1="0" y1="0" x2="0.4" y2="1">
      <stop offset="0" stop-color="#3560F5"/>
      <stop offset="1" stop-color="#1738C9"/>
    </linearGradient>
    <filter id="h-blur" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="26"/></filter>
    <filter id="h-blur6" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="7"/></filter>
  </defs>

  <!-- sky -->
  <rect width="1920" height="1080" fill="url(#h-sky)"/>
  <circle cx="1424" cy="556" r="356" fill="#F9D08D" opacity="0.35" filter="url(#h-blur)"/>
  <circle cx="1424" cy="556" r="292" fill="url(#h-sun)"/>
  <circle cx="1424" cy="556" r="214" fill="#FBD79A" opacity="0.5"/>
  <circle cx="1792" cy="138" r="36" fill="${COBALT}"/>

  <!-- clouds -->
  <g fill="#FCF4E4" opacity="0.6">
    <ellipse cx="250" cy="214" rx="190" ry="26"/>
    <ellipse cx="356" cy="192" rx="118" ry="22"/>
    <ellipse cx="150" cy="236" rx="90" ry="16"/>
    <ellipse cx="860" cy="156" rx="150" ry="20" opacity="0.7"/>
    <ellipse cx="940" cy="138" rx="86" ry="16" opacity="0.7"/>
    <ellipse cx="1100" cy="268" rx="120" ry="16" opacity="0.55"/>
  </g>
  <!-- birds -->
  <g fill="none" stroke="#2B2118" stroke-width="3.5" stroke-linecap="round" opacity="0.55">
    <path d="M 1010 244 Q 1022 232 1034 244 Q 1046 232 1058 244"/>
    <path d="M 1078 210 Q 1087 201 1096 210 Q 1105 201 1114 210"/>
    <path d="M 1128 258 Q 1135 251 1142 258 Q 1149 251 1156 258"/>
  </g>

  <!-- hills -->
  <path d="M 0 812 Q 260 716 520 778 T 1040 768 Q 1320 700 1640 764 T 1920 742 L 1920 900 L 0 900 Z" fill="#E0BC93"/>
  <path d="M 0 846 Q 320 792 640 836 T 1240 822 L 1240 900 L 0 900 Z" fill="#D2A87E" opacity="0.85"/>
  <path d="M 1160 868 Q 1400 772 1660 806 T 1920 792 L 1920 900 L 1160 900 Z" fill="#C79A70"/>

  <!-- skyline -->
  ${skyline}

  <!-- rooftop -->
  <rect x="0" y="870" width="1920" height="32" fill="#E9D2B2"/>
  <rect x="0" y="900" width="1920" height="34" fill="#C9A47E"/>
  <rect x="0" y="932" width="1920" height="148" fill="url(#h-floor)"/>
  <rect x="0" y="932" width="1920" height="14" fill="#A98460" opacity="0.35"/>
  <g stroke="#B08C66" stroke-width="2" opacity="0.25">
    <line x1="0" y1="1000" x2="1920" y2="1000"/>
    <line x1="0" y1="1046" x2="1920" y2="1046"/>
    <line x1="640" y1="946" x2="480" y2="1080"/>
    <line x1="1280" y1="946" x2="1440" y2="1080"/>
  </g>

  <!-- long shadows -->
  <ellipse cx="1218" cy="968" rx="190" ry="22" fill="#6B4D34" opacity="0.32"/>
  <ellipse cx="1476" cy="972" rx="196" ry="22" fill="#6B4D34" opacity="0.32"/>
  <path d="M 1190 962 L 900 1010 L 960 1034 L 1330 978 Z" fill="#6B4D34" opacity="0.14"/>
  <path d="M 1450 966 L 1150 1020 L 1214 1044 L 1600 982 Z" fill="#6B4D34" opacity="0.12"/>

  <!-- pampas vase -->
  <g>
    <g fill="none" stroke="#C7A577" stroke-width="3.5" stroke-linecap="round">
      <path d="M 1840 878 Q 1818 760 1772 596"/>
      <path d="M 1842 878 Q 1832 740 1812 540"/>
      <path d="M 1846 878 Q 1848 730 1850 512"/>
      <path d="M 1850 878 Q 1866 760 1894 574"/>
      <path d="M 1852 878 Q 1876 800 1912 664"/>
    </g>
    <g fill="#EBD6B2">
      <ellipse cx="1768" cy="580" rx="22" ry="54" transform="rotate(-18 1768 580)"/>
      <ellipse cx="1808" cy="520" rx="24" ry="62" transform="rotate(-8 1808 520)"/>
      <ellipse cx="1852" cy="492" rx="24" ry="64" transform="rotate(2 1852 492)"/>
      <ellipse cx="1898" cy="552" rx="22" ry="56" transform="rotate(14 1898 552)"/>
      <ellipse cx="1916" cy="644" rx="18" ry="46" transform="rotate(24 1916 644)"/>
    </g>
    <g fill="none" stroke="#F7EAD2" stroke-width="2" opacity="0.8">
      <path d="M 1760 548 Q 1766 580 1778 606"/><path d="M 1798 482 Q 1806 520 1814 558"/>
      <path d="M 1842 452 Q 1848 494 1852 532"/><path d="M 1890 516 Q 1894 548 1894 580"/>
    </g>
    <path d="M 1802 878 Q 1782 902 1786 956 Q 1790 1000 1822 1004 L 1862 1004 Q 1894 1000 1898 956 Q 1902 902 1882 878 Z" fill="#B9744E"/>
    <path d="M 1812 892 Q 1800 934 1808 978" fill="none" stroke="#D08C64" stroke-width="10" stroke-linecap="round" opacity="0.6"/>
    <ellipse cx="1842" cy="878" rx="40" ry="10" fill="#9E5D3C"/>
  </g>

  <!-- ================= WOMAN ================= -->
  <g>
    <!-- tote bag -->
    <g>
      <path d="M 1134 650 C 1130 560 1196 552 1198 650" fill="none" stroke="#C9B9A2" stroke-width="9" stroke-linecap="round"/>
      <path d="M 1120 650 L 1210 650 L 1218 808 Q 1218 822 1204 822 L 1128 822 Q 1114 822 1114 808 Z" fill="#F1EBDF" stroke="#CBBBA4" stroke-width="2.5"/>
      <path d="M 1120 650 L 1210 650 L 1212 676 L 1118 676 Z" fill="#E3D9C8"/>
      <rect x="1142" y="700" width="34" height="46" rx="5" fill="none" stroke="#C6B59D" stroke-width="2" stroke-dasharray="5 4"/>
      <rect x="1176" y="654" width="15" height="24" rx="2" fill="${COBALT}"/>
      <path d="M 1114 650 C 1110 584 1188 574 1190 650" fill="none" stroke="#D8CAB5" stroke-width="9" stroke-linecap="round"/>
    </g>

    <!-- sneakers -->
    <g>
      <path d="M 1206 906 L 1274 906 L 1290 936 Q 1294 954 1272 956 L 1186 956 Q 1166 956 1172 938 Z" fill="${BONE}" stroke="#C6B7A0" stroke-width="2.5"/>
      <path d="M 1174 942 L 1288 942" stroke="${COBALT}" stroke-width="5"/>
      <path d="M 1196 918 L 1226 922 M 1192 928 L 1224 932" stroke="#B9A88F" stroke-width="2.5" stroke-linecap="round"/>
      <path d="M 1312 906 L 1380 906 L 1404 938 Q 1410 956 1388 956 L 1302 956 Q 1282 956 1288 938 Z" fill="${BONE}" stroke="#C6B7A0" stroke-width="2.5"/>
      <path d="M 1290 942 L 1404 942" stroke="${COBALT}" stroke-width="5"/>
      <path d="M 1332 918 L 1362 922 M 1334 928 L 1366 932" stroke="#B9A88F" stroke-width="2.5" stroke-linecap="round"/>
    </g>

    <!-- cargo pants -->
    <g>
      <path d="M 1224 690 L 1204 912 L 1272 912 L 1288 742 L 1290 690 Z" fill="url(#h-arena)" stroke="#B3A088" stroke-width="2"/>
      <path d="M 1356 690 L 1376 912 L 1308 912 L 1292 742 L 1290 690 Z" fill="url(#h-arena)" stroke="#B3A088" stroke-width="2"/>
      <path d="M 1238 606 L 1342 606 L 1356 690 L 1224 690 Z" fill="url(#h-arena)" stroke="#B3A088" stroke-width="2"/>
      <path d="M 1290 624 L 1290 742" stroke="#AD9980" stroke-width="2.5" opacity="0.7"/>
      <path d="M 1262 690 Q 1256 800 1250 908" fill="none" stroke="#B7A48B" stroke-width="6" opacity="0.45" filter="url(#h-blur6)"/>
      <path d="M 1320 690 Q 1330 800 1334 908" fill="none" stroke="#B7A48B" stroke-width="6" opacity="0.4" filter="url(#h-blur6)"/>
      <!-- cargo pockets -->
      <path d="M 1198 770 L 1248 770 L 1248 836 L 1198 836 Z" fill="#E0D0BB" stroke="#AE9B82" stroke-width="2"/>
      <path d="M 1198 770 L 1248 770 L 1248 792 L 1223 802 L 1198 792 Z" fill="#EADDC9" stroke="#AE9B82" stroke-width="2"/>
      <circle cx="1223" cy="790" r="4" fill="#8E7B63"/>
      <path d="M 1344 770 L 1394 770 L 1394 836 L 1344 836 Z" fill="#E0D0BB" stroke="#AE9B82" stroke-width="2"/>
      <path d="M 1344 770 L 1394 770 L 1394 792 L 1369 802 L 1344 792 Z" fill="#EADDC9" stroke="#AE9B82" stroke-width="2"/>
      <circle cx="1369" cy="790" r="4" fill="#8E7B63"/>
      <path d="M 1206 900 L 1270 900 M 1310 900 L 1374 900" stroke="#AD9980" stroke-width="2" stroke-dasharray="6 5"/>
      <path d="M 1240 612 L 1340 612" stroke="#AD9980" stroke-width="2.5" opacity="0.8"/>
    </g>

    <!-- arms behind torso -->
    <path d="M 1214 546 L 1244 552 L 1242 612 L 1234 674 L 1206 672 L 1212 608 Z" fill="#C98E62"/>
    <ellipse cx="1220" cy="686" rx="16" ry="20" fill="#D49A70"/>
    <rect x="1208" y="658" width="26" height="8" rx="4" fill="${COBALT}"/>
    <path d="M 1360 546 L 1338 552 L 1332 612 L 1344 668 L 1372 664 L 1360 610 Z" fill="#C98E62"/>
    <ellipse cx="1358" cy="680" rx="15" ry="19" fill="#D49A70"/>

    <!-- polo hueso -->
    <g>
      <path d="M 1244 464 L 1208 540 Q 1224 558 1250 552 L 1264 502 Z" fill="#EDE6DA" stroke="#C6B7A1" stroke-width="2.5"/>
      <path d="M 1340 464 L 1376 540 Q 1360 558 1334 552 L 1320 502 Z" fill="#EDE6DA" stroke="#C6B7A1" stroke-width="2.5"/>
      <path d="M 1244 464 Q 1270 452 1292 450 Q 1314 452 1340 464 L 1348 560 L 1342 610 L 1238 610 L 1232 560 Z" fill="url(#h-bone)" stroke="#C6B7A1" stroke-width="2.5"/>
      <path d="M 1246 490 Q 1238 560 1244 604" fill="none" stroke="#C9BAA4" stroke-width="8" opacity="0.5" filter="url(#h-blur6)"/>
      <path d="M 1272 452 Q 1284 478 1292 486 L 1274 502 L 1256 480 Z" fill="#FAF6EE" stroke="#C6B7A1" stroke-width="2.2" stroke-linejoin="round"/>
      <path d="M 1312 452 Q 1300 478 1292 486 L 1310 502 L 1328 480 Z" fill="#FAF6EE" stroke="#C6B7A1" stroke-width="2.2" stroke-linejoin="round"/>
      <rect x="1286" y="484" width="12" height="40" rx="2" fill="#EFE9DD" stroke="#C6B7A1" stroke-width="1.5"/>
      <circle cx="1292" cy="498" r="2.6" fill="#A8977F"/>
      <circle cx="1292" cy="512" r="2.6" fill="#A8977F"/>
      <rect x="1330" y="584" width="9" height="17" rx="2" fill="${COBALT}"/>
    </g>

    <!-- neck + head -->
    <rect x="1278" y="416" width="30" height="48" rx="11" fill="#C98E62"/>
    <ellipse cx="1292" cy="386" rx="36" ry="44" fill="#D49A70"/>
    <path d="M 1258 386 Q 1252 324 1292 320 Q 1336 320 1334 384 Q 1326 354 1298 350 Q 1272 354 1262 392 Z" fill="#1B1410"/>
    <circle cx="1332" cy="350" r="21" fill="#1B1410"/>
    <path d="M 1318 336 Q 1338 344 1344 362" fill="none" stroke="#3A2A1E" stroke-width="3" stroke-linecap="round"/>
    <circle cx="1258" cy="394" r="8" fill="#C98E62"/>
    <circle cx="1262" cy="406" r="4.5" fill="none" stroke="#E8B95B" stroke-width="2.5"/>
    <!-- sunglasses -->
    <rect x="1266" y="372" width="24" height="16" rx="7" fill="${INK}"/>
    <rect x="1296" y="372" width="24" height="16" rx="7" fill="${INK}"/>
    <path d="M 1290 378 Q 1293 375 1296 378" fill="none" stroke="${INK}" stroke-width="3"/>
    <path d="M 1266 377 L 1258 380" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>
    <ellipse cx="1292" cy="408" rx="8" ry="3.2" fill="#A9604D"/>
  </g>

  <!-- ================= MAN ================= -->
  <g>
    <!-- sneakers -->
    <g>
      <path d="M 1500 904 L 1560 904 L 1584 934 Q 1592 956 1566 958 L 1480 958 Q 1460 956 1468 938 Z" fill="${INK}" stroke="#0A0F18" stroke-width="2.5"/>
      <path d="M 1468 944 L 1584 944 L 1580 958 L 1470 958 Z" fill="${BONE}"/>
      <path d="M 1484 942 L 1540 942" stroke="${COBALT}" stroke-width="4"/>
      <path d="M 1496 918 L 1526 922" stroke="#3A4762" stroke-width="2.5" stroke-linecap="round"/>
      <path d="M 1600 904 L 1540 904 L 1516 934 Q 1508 956 1534 958 L 1620 958 Q 1640 956 1632 938 Z" fill="${INK}" stroke="#0A0F18" stroke-width="2.5"/>
      <path d="M 1516 944 L 1632 944 L 1628 958 L 1520 958 Z" fill="${BONE}"/>
      <path d="M 1560 942 L 1616 942" stroke="${COBALT}" stroke-width="4"/>
      <path d="M 1564 918 L 1594 922" stroke="#3A4762" stroke-width="2.5" stroke-linecap="round"/>
    </g>

    <!-- jogger gris -->
    <g>
      <path d="M 1486 716 L 1498 888 L 1500 924 L 1558 924 L 1554 888 L 1546 740 L 1548 716 Z" fill="url(#h-grey)" stroke="#646A73" stroke-width="2"/>
      <path d="M 1618 716 L 1606 888 L 1604 924 L 1546 924 L 1550 888 L 1558 740 L 1556 716 Z" fill="url(#h-grey)" stroke="#646A73" stroke-width="2"/>
      <path d="M 1498 640 L 1606 640 L 1618 716 L 1486 716 Z" fill="url(#h-grey)" stroke="#646A73" stroke-width="2"/>
      <path d="M 1498 888 L 1558 888 L 1558 924 L 1500 924 Z" fill="#737881"/>
      <path d="M 1546 888 L 1606 888 L 1604 924 L 1546 924 Z" fill="#737881"/>
      <g stroke="#565B64" stroke-width="2" opacity="0.6">
        <line x1="1508" y1="890" x2="1508" y2="922"/><line x1="1520" y1="890" x2="1520" y2="922"/>
        <line x1="1532" y1="890" x2="1532" y2="922"/><line x1="1544" y1="890" x2="1544" y2="922"/>
        <line x1="1560" y1="890" x2="1560" y2="922"/><line x1="1572" y1="890" x2="1572" y2="922"/>
        <line x1="1584" y1="890" x2="1584" y2="922"/><line x1="1596" y1="890" x2="1596" y2="922"/>
      </g>
      <path d="M 1552 646 Q 1546 672 1540 690" fill="none" stroke="#F1EBDF" stroke-width="4" stroke-linecap="round"/>
      <path d="M 1552 646 Q 1560 672 1566 690" fill="none" stroke="#F1EBDF" stroke-width="4" stroke-linecap="round"/>
      <rect x="1536" y="688" width="8" height="15" rx="3" fill="${COBALT}"/>
      <rect x="1563" y="688" width="8" height="15" rx="3" fill="${COBALT}"/>
      <path d="M 1500 746 L 1522 790" fill="none" stroke="#5B6069" stroke-width="4" stroke-linecap="round"/>
      <rect x="1518" y="784" width="7" height="16" rx="2.5" fill="${COBALT}" transform="rotate(-28 1521 792)"/>
      <path d="M 1604 746 L 1582 790" fill="none" stroke="#5B6069" stroke-width="4" stroke-linecap="round"/>
      <rect x="1579" y="784" width="7" height="16" rx="2.5" fill="${COBALT}" transform="rotate(28 1582 792)"/>
      <path d="M 1494 812 Q 1522 826 1550 810 M 1556 810 Q 1584 826 1612 812" fill="none" stroke="#5F656E" stroke-width="2.5" opacity="0.55"/>
    </g>

    <!-- jacket sleeves -->
    <path d="M 1498 434 Q 1464 468 1460 548 L 1456 636 L 1492 640 L 1498 550 L 1520 470 Z" fill="url(#h-ink)" stroke="#0C121E" stroke-width="2.5"/>
    <path d="M 1456 630 L 1492 634 L 1492 652 L 1458 650 Z" fill="#0C121E"/>
    <ellipse cx="1472" cy="668" rx="15" ry="19" fill="#B87C52"/>
    <path d="M 1608 434 Q 1646 468 1650 536 Q 1652 586 1628 622 L 1604 606 Q 1624 574 1622 540 Q 1616 490 1590 462 Z" fill="url(#h-ink)" stroke="#0C121E" stroke-width="2.5"/>
    <path d="M 1608 600 L 1628 616 L 1618 630 L 1600 614 Z" fill="#0C121E"/>

    <!-- hood behind -->
    <path d="M 1510 426 Q 1514 358 1552 350 Q 1590 358 1594 426 Q 1552 408 1510 426 Z" fill="#1B2438" stroke="#0C121E" stroke-width="2.5"/>
    <path d="M 1528 412 Q 1532 370 1552 364 Q 1572 370 1576 412 Q 1552 400 1528 412 Z" fill="#0E1522"/>

    <!-- jacket body -->
    <g>
      <path d="M 1494 432 Q 1552 412 1610 432 L 1626 524 L 1630 672 L 1474 672 L 1478 524 Z" fill="url(#h-ink)" stroke="#0C121E" stroke-width="2.5"/>
      <path d="M 1490 520 Q 1484 600 1488 664" fill="none" stroke="#0A101B" stroke-width="10" opacity="0.55" filter="url(#h-blur6)"/>
      <path d="M 1508 470 Q 1502 560 1512 640" fill="none" stroke="#FFFFFF" stroke-width="12" opacity="0.08" filter="url(#h-blur6)"/>
      <!-- zipper -->
      <rect x="1546" y="426" width="12" height="248" fill="${COBALT}"/>
      <line x1="1552" y1="430" x2="1552" y2="672" stroke="#0E2AB8" stroke-width="2.5" stroke-dasharray="4 4"/>
      <rect x="1547" y="436" width="10" height="24" rx="2" fill="${BONE}"/>
      <!-- chest pocket zip -->
      <path d="M 1580 520 L 1614 504" stroke="#3A4A6A" stroke-width="6" stroke-linecap="round"/>
      <path d="M 1580 520 L 1614 504" stroke="${COBALT}" stroke-width="2.5" stroke-linecap="round"/>
      <rect x="1610" y="502" width="8" height="15" rx="2" fill="${BONE}" transform="rotate(-24 1614 509)"/>
      <!-- side pockets -->
      <path d="M 1500 590 L 1522 642" stroke="#3A4A6A" stroke-width="6" stroke-linecap="round"/>
      <rect x="1518" y="636" width="8" height="15" rx="2" fill="${BONE}" transform="rotate(-26 1522 643)"/>
      <path d="M 1604 590 L 1582 642" stroke="#3A4A6A" stroke-width="6" stroke-linecap="round"/>
      <rect x="1578" y="636" width="8" height="15" rx="2" fill="${BONE}" transform="rotate(26 1582 643)"/>
      <!-- seams -->
      <path d="M 1478 540 Q 1552 560 1626 540" fill="none" stroke="#2C3A55" stroke-width="2" opacity="0.6"/>
      <path d="M 1480 656 Q 1552 672 1624 656" fill="none" stroke="#2C3A55" stroke-width="2" stroke-dasharray="6 5" opacity="0.7"/>
      <!-- collar -->
      <path d="M 1510 426 Q 1552 402 1594 426 L 1586 464 Q 1552 450 1518 464 Z" fill="#24314B" stroke="#0C121E" stroke-width="2.5"/>
      <path d="M 1538 462 Q 1534 490 1536 510" fill="none" stroke="#DDE3EE" stroke-width="4" stroke-linecap="round"/>
      <path d="M 1566 462 Q 1570 490 1568 510" fill="none" stroke="#DDE3EE" stroke-width="4" stroke-linecap="round"/>
      <circle cx="1536" cy="512" r="6" fill="${COBALT}"/>
      <circle cx="1568" cy="512" r="6" fill="${COBALT}"/>
      <rect x="1614" y="644" width="9" height="17" rx="2" fill="${COBALT}"/>
    </g>

    <!-- neck + head -->
    <rect x="1537" y="386" width="30" height="46" rx="11" fill="#A9714B"/>
    <ellipse cx="1552" cy="358" rx="34" ry="42" fill="#B87C52"/>
    <path d="M 1520 358 Q 1518 388 1526 394 L 1526 366 Z" fill="#1A120D"/>
    <path d="M 1584 358 Q 1586 388 1578 394 L 1578 366 Z" fill="#1A120D"/>
    <ellipse cx="1586" cy="364" rx="8" ry="10" fill="#A9714B"/>
    <!-- cap cobalto -->
    <path d="M 1514 356 Q 1510 304 1552 298 Q 1594 304 1590 356 Q 1552 342 1514 356 Z" fill="url(#h-blue)" stroke="#1230AE" stroke-width="2.5"/>
    <path d="M 1552 300 Q 1534 330 1532 352" fill="none" stroke="#1230AE" stroke-width="2" opacity="0.55"/>
    <path d="M 1552 300 Q 1570 330 1572 352" fill="none" stroke="#1230AE" stroke-width="2" opacity="0.55"/>
    <ellipse cx="1552" cy="300" rx="9" ry="5" fill="#1230AE"/>
    <path d="M 1516 350 Q 1476 354 1452 374 Q 1490 384 1528 368 Z" fill="#1738C9" stroke="#1230AE" stroke-width="2.5"/>
    <path d="M 1516 350 Q 1552 364 1590 350" fill="none" stroke="#5E82FF" stroke-width="3" opacity="0.7"/>
    <!-- B embroidery -->
    <path d="M 1544 320 V 344 M 1544 321 H 1552 C 1558 321 1558 331 1552 331 H 1544 M 1544 332 H 1554 C 1561 332 1561 343 1554 343 H 1544" fill="none" stroke="${BONE}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
    <ellipse cx="1552" cy="382" rx="8" ry="3.2" fill="#8E5A3E"/>
  </g>
</svg>`;
}

// ============================================================
// EDITORIAL 1600x1067 — Taller de confección
// ============================================================
function editorialSvg() {
  const rolls = [
    [904, 124, 252, COBALT, '#1638D6'],
    [1012, 150, 226, BONE, '#D9CFBD'],
    [1120, 112, 264, INK, '#0A0F18'],
    [1228, 138, 238, '#D8C7B2', '#B7A48B'],
    [1336, 160, 216, '#3B5B7E', '#2C4763'],
  ];
  const rollSvg = rolls
    .map(([x, y, h, fill, shade]) => `<g>
      <line x1="${x + 42}" y1="60" x2="${x + 42}" y2="${y + 8}" stroke="#8C6A45" stroke-width="5" stroke-linecap="round"/>
      <rect x="${x}" y="${y}" width="84" height="${h}" rx="10" fill="${fill}" stroke="${shade}" stroke-width="2.5"/>
      <rect x="${x + 10}" y="${y + 12}" width="12" height="${h - 26}" rx="6" fill="#ffffff" opacity="${fill === BONE || fill === '#D8C7B2' ? 0.35 : 0.12}"/>
      <path d="M ${x + 6} ${y + h - 16} Q ${x + 42} ${y + h - 6} ${x + 78} ${y + h - 16}" fill="none" stroke="${shade}" stroke-width="2.5" opacity="0.6"/>
    </g>`)
    .join('\n');

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1067" width="1600" height="1067">
  <defs>
    <linearGradient id="e-wall" x1="0" y1="0" x2="0.6" y2="1">
      <stop offset="0" stop-color="#F2E8D6"/>
      <stop offset="1" stop-color="#E2D1B7"/>
    </linearGradient>
    <linearGradient id="e-sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#FCF3E1"/>
      <stop offset="1" stop-color="#F3D5A8"/>
    </linearGradient>
    <linearGradient id="e-table" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#D2A577"/>
      <stop offset="1" stop-color="#BF9062"/>
    </linearGradient>
    <linearGradient id="e-bone" x1="0" y1="0" x2="0.4" y2="1">
      <stop offset="0" stop-color="#FAF6EE"/>
      <stop offset="1" stop-color="#E4DACA"/>
    </linearGradient>
    <linearGradient id="e-ink" x1="0" y1="0" x2="0.4" y2="1">
      <stop offset="0" stop-color="#28344C"/>
      <stop offset="1" stop-color="#121826"/>
    </linearGradient>
    <filter id="e-blur" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="18"/></filter>
    <filter id="e-blur6" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="7"/></filter>
  </defs>

  <rect width="1600" height="1067" fill="url(#e-wall)"/>
  <!-- wall texture hints -->
  <path d="M 0 0 L 1600 0 L 1600 120 Q 800 60 0 140 Z" fill="#E6D6BD" opacity="0.6"/>
  <rect x="0" y="690" width="1600" height="377" fill="#D8C4A6" opacity="0.45"/>

  <!-- window -->
  <g>
    <rect x="92" y="96" width="484" height="560" rx="10" fill="#C7A079"/>
    <rect x="112" y="116" width="444" height="520" fill="url(#e-sky)"/>
    <circle cx="430" cy="252" r="62" fill="#F6C37A"/>
    <path d="M 112 536 Q 240 470 356 516 T 556 500 L 556 636 L 112 636 Z" fill="#E7C193"/>
    <path d="M 112 574 Q 260 532 400 566 T 556 552 L 556 636 L 112 636 Z" fill="#D9AE80"/>
    <path d="M 112 588 L 260 500 M 300 590 L 420 524 M 460 590 L 540 546" stroke="#C99A6C" stroke-width="3" opacity="0.5"/>
    <rect x="326" y="116" width="16" height="520" fill="#C7A079"/>
    <rect x="112" y="364" width="444" height="16" fill="#C7A079"/>
    <rect x="86" y="648" width="496" height="22" rx="6" fill="#B58C64"/>
    <rect x="112" y="116" width="444" height="520" fill="none" stroke="#8F6A46" stroke-width="3" opacity="0.4"/>
  </g>
  <!-- light beam -->
  <path d="M 112 636 L 556 636 L 1010 1067 L 300 1067 Z" fill="#FFF8E8" opacity="0.34"/>

  <!-- framed pattern on wall -->
  <g>
    <rect x="628" y="132" width="168" height="214" rx="6" fill="#F7F0E3" stroke="#B58C64" stroke-width="14"/>
    <g fill="none" stroke="${COBALT}" stroke-width="3" opacity="0.85">
      <circle cx="712" cy="212" r="34"/>
      <path d="M 712 160 V 264 M 660 212 H 764"/>
      <rect x="672" y="172" width="80" height="80" transform="rotate(45 712 212)"/>
    </g>
    <g fill="none" stroke="#B58C64" stroke-width="2.5" opacity="0.7">
      <path d="M 652 306 H 772 M 652 320 H 740"/>
    </g>
  </g>

  <!-- shelf + fabric rolls -->
  <g>
    <rect x="858" y="258" width="700" height="18" rx="6" fill="#B08258"/>
    <rect x="858" y="276" width="700" height="10" fill="#8F6843" opacity="0.5"/>
    <rect x="900" y="286" width="14" height="34" fill="#9C734C"/>
    <rect x="1500" y="286" width="14" height="34" fill="#9C734C"/>
    ${rollSvg}
    <!-- folded stack -->
    <g>
      <rect x="1420" y="220" width="120" height="38" rx="8" fill="#E9DFCF" stroke="#BFAE96" stroke-width="2"/>
      <rect x="1424" y="184" width="112" height="36" rx="8" fill="#D8C7B2" stroke="#B7A48B" stroke-width="2"/>
      <rect x="1430" y="150" width="100" height="34" rx="8" fill="${COBALT}" stroke="#1638D6" stroke-width="2"/>
      <path d="M 1436 158 H 1524 M 1430 192 H 1530" stroke="#ffffff" stroke-width="2" opacity="0.18"/>
    </g>
  </g>

  <!-- seamstress -->
  <g>
    <!-- hair bun -->
    <circle cx="884" cy="330" r="34" fill="#231811"/>
    <!-- neck -->
    <rect x="844" y="440" width="40" height="52" rx="14" fill="#B77D55"/>
    <!-- head -->
    <ellipse cx="864" cy="404" rx="52" ry="60" fill="#C98E62"/>
    <path d="M 812 404 Q 806 330 864 326 Q 924 328 918 400 Q 908 366 872 362 Q 836 366 824 414 Z" fill="#231811"/>
    <path d="M 812 396 Q 798 408 806 432 Q 814 446 826 442" fill="#231811"/>
    <circle cx="810" cy="416" r="10" fill="#C98E62"/>
    <circle cx="814" cy="432" r="6" fill="none" stroke="#E8B95B" stroke-width="3"/>
    <!-- subtle features -->
    <path d="M 836 400 Q 846 394 856 400 M 878 400 Q 888 394 898 400" fill="none" stroke="#2A1C12" stroke-width="3" stroke-linecap="round"/>
    <ellipse cx="866" cy="442" rx="10" ry="4" fill="#A9604D"/>
    <!-- shirt -->
    <path d="M 780 500 Q 820 476 864 474 Q 912 476 952 500 L 976 690 L 1000 1067 L 730 1067 L 754 690 Z" fill="url(#e-bone)" stroke="#C6B7A1" stroke-width="2.5"/>
    <!-- apron -->
    <path d="M 812 492 Q 864 478 916 492 L 940 640 L 948 1067 L 780 1067 L 788 640 Z" fill="${COBALT}"/>
    <path d="M 812 492 Q 864 478 916 492 L 922 524 Q 864 508 806 524 Z" fill="#1638D6"/>
    <path d="M 812 492 L 776 476 M 916 492 L 952 476" stroke="#1638D6" stroke-width="10" stroke-linecap="round"/>
    <path d="M 806 700 Q 800 820 806 940" fill="none" stroke="#122FBF" stroke-width="16" opacity="0.5" filter="url(#e-blur6)"/>
    <rect x="880" y="600" width="46" height="56" rx="6" fill="#1638D6" stroke="#122FBF" stroke-width="2"/>
    <path d="M 890 618 H 916 M 890 632 H 908" stroke="#F3EEE4" stroke-width="3" stroke-linecap="round" opacity="0.85"/>
    <!-- left arm (viewer left) reaching to fabric -->
    <path d="M 790 508 Q 744 560 706 640 Q 682 700 664 762 L 700 776 Q 728 712 754 656 Q 786 586 822 544 Z" fill="#F3EEE4" stroke="#C6B7A1" stroke-width="2.5"/>
    <path d="M 656 754 Q 644 782 652 806 Q 668 820 692 806 Q 704 786 698 764 Z" fill="#C98E62"/>
    <!-- right arm -->
    <path d="M 944 508 Q 992 560 1004 634 Q 1012 692 988 752 L 950 744 Q 968 696 962 644 Q 954 586 916 548 Z" fill="#F3EEE4" stroke="#C6B7A1" stroke-width="2.5"/>
    <path d="M 946 742 Q 932 770 942 794 Q 962 806 986 790 Q 994 768 984 748 Z" fill="#C98E62"/>
  </g>

  <!-- table -->
  <g>
    <rect x="0" y="772" width="1600" height="98" fill="url(#e-table)"/>
    <rect x="0" y="870" width="1600" height="197" fill="#AC8157"/>
    <rect x="0" y="870" width="1600" height="14" fill="#8F6843" opacity="0.55"/>
    <path d="M 0 772 L 1600 772 L 1600 786 L 0 786 Z" fill="#E2BC91" opacity="0.5"/>
    <g stroke="#A67A4E" stroke-width="2" opacity="0.35">
      <path d="M 0 812 Q 400 800 800 814 T 1600 806"/>
      <path d="M 0 844 Q 420 834 860 846 T 1600 840"/>
      <path d="M 120 892 Q 180 960 140 1067 M 1480 892 Q 1440 960 1470 1067" stroke-width="3"/>
    </g>
  </g>

  <!-- sewing machine -->
  <g>
    <ellipse cx="590" cy="788" rx="230" ry="18" fill="#5B3E25" opacity="0.3" filter="url(#e-blur6)"/>
    <!-- bed -->
    <rect x="388" y="742" width="420" height="42" rx="10" fill="url(#e-ink)" stroke="#0A0F18" stroke-width="2.5"/>
    <rect x="388" y="742" width="420" height="10" rx="5" fill="#3A4863" opacity="0.7"/>
    <!-- body column -->
    <path d="M 680 742 L 680 596 Q 680 560 716 560 L 760 560 Q 796 560 796 596 L 796 742 Z" fill="url(#e-ink)" stroke="#0A0F18" stroke-width="2.5"/>
    <!-- top arm -->
    <path d="M 450 560 L 760 560 Q 796 560 796 596 L 796 640 L 740 640 L 740 618 Q 740 606 726 606 L 520 606 Q 500 606 488 626 L 460 676 L 430 660 Z" fill="url(#e-ink)" stroke="#0A0F18" stroke-width="2.5"/>
    <!-- head -->
    <path d="M 430 610 Q 450 590 486 606 L 516 626 L 516 726 L 452 726 Q 426 726 426 700 Z" fill="url(#e-ink)" stroke="#0A0F18" stroke-width="2.5"/>
    <!-- needle assembly -->
    <rect x="458" y="726" width="16" height="42" fill="#C8CFDB"/>
    <rect x="452" y="764" width="28" height="10" rx="3" fill="#8F9AAE"/>
    <line x1="466" y1="726" x2="466" y2="790" stroke="#E8EDF5" stroke-width="3"/>
    <!-- presser foot -->
    <path d="M 450 786 L 486 786 L 486 796 L 450 796 Z" fill="#C8CFDB"/>
    <!-- handwheel -->
    <circle cx="770" cy="606" r="36" fill="#0E1522" stroke="${COBALT}" stroke-width="10"/>
    <circle cx="770" cy="606" r="12" fill="#3A4863"/>
    <!-- spool + thread -->
    <rect x="612" y="520" width="34" height="44" rx="8" fill="${COBALT}"/>
    <rect x="606" y="514" width="46" height="10" rx="5" fill="#0E1522"/>
    <rect x="606" y="558" width="46" height="10" rx="5" fill="#0E1522"/>
    <path d="M 612 534 Q 556 540 540 584 Q 512 610 474 642 Q 462 664 466 706" fill="none" stroke="#E8EDF5" stroke-width="3" opacity="0.85"/>
    <!-- stitches detail -->
    <path d="M 498 700 L 560 700 M 506 684 L 560 684" stroke="#3A4863" stroke-width="3" stroke-linecap="round"/>
    <circle cx="540" cy="666" r="7" fill="${COBALT}"/>
  </g>

  <!-- fabric under needle -->
  <g>
    <path d="M 330 792 Q 420 758 500 782 Q 580 806 680 780 Q 740 766 780 792 L 760 870 Q 660 890 560 858 Q 470 830 380 862 Q 320 880 260 862 Z" fill="url(#e-bone)" stroke="#C6B7A1" stroke-width="2.5"/>
    <path d="M 340 812 Q 440 786 530 808 Q 620 830 720 802" fill="none" stroke="#C6B7A1" stroke-width="3" stroke-dasharray="9 7" opacity="0.8"/>
    <path d="M 380 846 Q 470 820 560 842 Q 640 860 700 840" fill="none" stroke="#D6C9B6" stroke-width="5" opacity="0.8"/>
    <path d="M 486 796 Q 492 822 480 850" fill="none" stroke="#B7A48B" stroke-width="3" opacity="0.5"/>
  </g>

  <!-- pattern paper + tools on table right -->
  <g>
    <path d="M 1030 782 L 1240 768 L 1292 862 L 1056 880 Z" fill="#FBF6EB" stroke="#C9B99F" stroke-width="2.5"/>
    <g fill="none" stroke="${COBALT}" stroke-width="2.5" opacity="0.75">
      <path d="M 1070 800 L 1120 794 L 1146 830 L 1096 840 Z"/>
      <path d="M 1160 792 L 1222 786 L 1244 824 L 1184 832 Z"/>
      <path d="M 1080 806 L 1114 802 M 1180 800 L 1214 796" stroke-dasharray="5 4"/>
    </g>
    <!-- thread spools -->
    <g>
      <rect x="1330" y="806" width="44" height="58" rx="9" fill="${COBALT}"/>
      <rect x="1324" y="798" width="56" height="12" rx="6" fill="#9C734C"/>
      <rect x="1324" y="860" width="56" height="12" rx="6" fill="#9C734C"/>
      <rect x="1388" y="820" width="44" height="48" rx="9" fill="#E9DFCF"/>
      <rect x="1382" y="812" width="56" height="12" rx="6" fill="#9C734C"/>
      <rect x="1382" y="864" width="56" height="12" rx="6" fill="#9C734C"/>
      <rect x="1446" y="800" width="44" height="62" rx="9" fill="${INK}"/>
      <rect x="1440" y="792" width="56" height="12" rx="6" fill="#9C734C"/>
      <rect x="1440" y="858" width="56" height="12" rx="6" fill="#9C734C"/>
    </g>
    <!-- measuring tape -->
    <path d="M 1020 906 Q 1120 866 1220 900 Q 1320 934 1420 896 Q 1480 876 1530 902" fill="none" stroke="#F4E4B8" stroke-width="20" stroke-linecap="round"/>
    <path d="M 1020 906 Q 1120 866 1220 900 Q 1320 934 1420 896 Q 1480 876 1530 902" fill="none" stroke="#D9B97C" stroke-width="20" stroke-dasharray="3 15" opacity="0.8"/>
    <!-- scissors -->
    <g transform="rotate(-16 1180 980)">
      <path d="M 1080 980 L 1210 968 L 1212 976 L 1082 990 Z" fill="#C8CFDB" stroke="#7D8799" stroke-width="2"/>
      <path d="M 1080 986 L 1210 978 L 1212 986 L 1082 996 Z" fill="#AEB7C7" stroke="#7D8799" stroke-width="2"/>
      <circle cx="1232" cy="958" r="16" fill="none" stroke="${INK}" stroke-width="8"/>
      <circle cx="1234" cy="990" r="16" fill="none" stroke="${INK}" stroke-width="8"/>
    </g>
    <!-- pincushion -->
    <g>
      <ellipse cx="880" cy="918" rx="46" ry="34" fill="#D2553D"/>
      <path d="M 850 900 Q 880 884 910 900" fill="none" stroke="#E87A5F" stroke-width="4" opacity="0.7"/>
      <g stroke="#C8CFDB" stroke-width="3" stroke-linecap="round">
        <line x1="864" y1="898" x2="854" y2="878"/><line x1="886" y1="890" x2="890" y2="868"/>
        <line x1="904" y1="902" x2="918" y2="886"/>
      </g>
      <circle cx="854" cy="878" r="5" fill="${COBALT}"/><circle cx="890" cy="868" r="5" fill="${BONE}"/><circle cx="918" cy="886" r="5" fill="${COBALT}"/>
    </g>
  </g>

  <!-- basket with fabric rolls bottom-left -->
  <g>
    <ellipse cx="130" cy="980" rx="150" ry="24" fill="#5B3E25" opacity="0.28" filter="url(#e-blur6)"/>
    <g>
      <rect x="34" y="806" width="62" height="240" rx="14" fill="${COBALT}" stroke="#1638D6" stroke-width="2.5" transform="rotate(-14 65 926)"/>
      <rect x="104" y="786" width="62" height="260" rx="14" fill="#E9DFCF" stroke="#C6B7A1" stroke-width="2.5" transform="rotate(-2 135 916)"/>
      <rect x="168" y="812" width="62" height="234" rx="14" fill="#D8C7B2" stroke="#B7A48B" stroke-width="2.5" transform="rotate(12 199 929)"/>
    </g>
    <path d="M 22 900 L 248 900 L 222 1067 L 48 1067 Z" fill="#B98A5E"/>
    <path d="M 22 900 L 248 900 L 244 930 L 26 930 Z" fill="#9C734C"/>
    <g stroke="#96704A" stroke-width="3" opacity="0.6">
      <path d="M 34 952 H 238 M 40 988 H 232 M 44 1024 H 226"/>
      <path d="M 78 930 L 86 1067 M 136 930 L 136 1067 M 192 930 L 184 1067"/>
    </g>
    <path d="M 62 906 Q 134 952 208 906" fill="none" stroke="#8A643F" stroke-width="8" stroke-linecap="round" opacity="0.7"/>
  </g>

  <!-- light particles -->
  <g fill="#FFF6E2" opacity="0.65">
    <circle cx="430" cy="720" r="5"/><circle cx="520" cy="820" r="4"/><circle cx="360" cy="880" r="6"/>
    <circle cx="640" cy="900" r="4"/><circle cx="300" cy="980" r="5"/><circle cx="590" cy="1000" r="4"/>
  </g>
</svg>`;
}

// ============================================================
// OG 1200x630 + favicon + icons
// ============================================================
function fontPath(fontFile, text, x, y, size, opts = {}) {
  const buf = fs.readFileSync(path.join(FONTS, fontFile));
  const ab = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
  const font = opentype.parse(ab);
  const p = font.getPath(text, x, y, size, opts);
  return p.toPathData(2);
}

async function buildOg() {
  const productPng = async (slug, w, h) => {
    const svg = fs.readFileSync(path.join(TMP, 'svg/products', `${slug}.svg`));
    const buf = await sharp(svg, { density: 144 }).resize(w, h).png().toBuffer();
    return `data:image/png;base64,${buf.toString('base64')}`;
  };
  const imgPolo = await productPng('polo-pima-cobalto', 384, 480);
  const imgJacket = await productPng('casaca-cortaviento-lima', 416, 520);
  const imgTote = await productPng('tote-lona-hueso', 312, 390);

  const widthOf = (fontFile, text, size) => {
    const buf = fs.readFileSync(path.join(FONTS, fontFile));
    const ab = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
    return opentype.parse(ab).getAdvanceWidth(text, size);
  };
  const fitSize = (fontFile, text, base, maxW) => Math.min(base, Math.floor((base * maxW) / widthOf(fontFile, text, base)));

  const wordSize = fitSize('BricolageGrotesque-800.ttf', 'BenaVente', 76, 468);
  const tagSize = fitSize('DMSans-700.ttf', 'Ropa funcional hecha en Perú', 34, 520);
  const subSize = fitSize('DMSans-500.ttf', 'Polos · Casacas · Pantalones · Accesorios', 23, 520);
  const dWord = fontPath('BricolageGrotesque-800.ttf', 'BenaVente', 196, 200, wordSize);
  const dTag = fontPath('DMSans-700.ttf', 'Ropa funcional hecha en Perú', 112, 294, tagSize);
  const dSub = fontPath('DMSans-500.ttf', 'Polos · Casacas · Pantalones · Accesorios', 112, 342, subSize);

  const chipText1 = 'PEN / USD';
  const chipText2 = 'Envíos a todo el Perú';
  const c1w = Math.round(widthOf('DMSans-700.ttf', chipText1, 24) + 52);
  const c2w = Math.round(widthOf('DMSans-700.ttf', chipText2, 24) + 52);
  const chipY = 408;
  const chipH = 54;
  const dChip1 = fontPath('DMSans-700.ttf', chipText1, 112 + 26, chipY + 35, 24);
  const dChip2 = fontPath('DMSans-700.ttf', chipText2, 112 + c1w + 18 + 26, chipY + 35, 24);
  const dUrl = fontPath('DMSans-700.ttf', 'benavente-pe.vercel.app', 112, 568, 28);

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 1200 630" width="1200" height="630">
  <defs>
    <linearGradient id="og-bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#F6F1E8"/>
      <stop offset="1" stop-color="#E8DFCE"/>
    </linearGradient>
    <linearGradient id="og-arch" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#FCF9F3"/>
      <stop offset="1" stop-color="#EFE7D8"/>
    </linearGradient>
    <filter id="og-shadow" x="-30%" y="-30%" width="160%" height="160%">
      <feDropShadow dx="0" dy="14" stdDeviation="16" flood-color="#3A2A18" flood-opacity="0.22"/>
    </filter>
    <filter id="og-blur" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="16"/></filter>
    <clipPath id="og-clip"><rect width="1200" height="630"/></clipPath>
  </defs>
  <g clip-path="url(#og-clip)">
    <rect width="1200" height="630" fill="url(#og-bg)"/>
    <path d="M 650 630 L 650 300 A 290 290 0 0 1 1230 300 L 1230 630 Z" fill="url(#og-arch)" opacity="0.9"/>
    <circle cx="1112" cy="118" r="34" fill="${COBALT}"/>
    <rect x="112" y="72" width="52" height="5" rx="2.5" fill="${COBALT}"/>
    <rect x="172" y="72" width="16" height="5" rx="2.5" fill="#3A2A18" opacity="0.35"/>
    <ellipse cx="935" cy="592" rx="215" ry="18" fill="#3A2A18" opacity="0.16" filter="url(#og-blur)"/>

    <!-- brand mark -->
    <rect x="112" y="134" width="64" height="64" rx="16" fill="${COBALT}"/>
    <path d="M 132 150 V 182 M 132 151 H 146 C 155 151 155 166 146 166 H 132 M 132 167 H 148 C 158 167 158 182 148 182 H 132" fill="none" stroke="${BONE}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>

    <!-- texts -->
    <path d="${dWord}" fill="${INK}"/>
    <path d="${dTag}" fill="${INK}"/>
    <path d="${dSub}" fill="${INK}" opacity="0.62"/>

    <!-- chips -->
    <rect x="112" y="${chipY}" width="${c1w}" height="${chipH}" rx="27" fill="${COBALT}"/>
    <path d="${dChip1}" fill="${BONE}"/>
    <rect x="${112 + c1w + 18}" y="${chipY}" width="${c2w}" height="${chipH}" rx="27" fill="none" stroke="${INK}" stroke-width="2.5" opacity="0.7"/>
    <path d="${dChip2}" fill="${INK}"/>
    <path d="${dUrl}" fill="${COBALT}"/>

    <!-- product cards -->
    <g filter="url(#og-shadow)">
      <g transform="rotate(-7 800 330)">
        <rect x="694" y="158" width="212" height="344" rx="22" fill="#FBF7F0"/>
        <image x="704" y="168" width="192" height="324" xlink:href="${imgPolo}"/>
      </g>
      <g transform="rotate(0 952 300)">
        <rect x="838" y="108" width="228" height="384" rx="24" fill="#FBF7F0"/>
        <image x="848" y="118" width="208" height="364" xlink:href="${imgJacket}"/>
      </g>
      <g transform="rotate(7 1092 360)">
        <rect x="1004" y="204" width="176" height="312" rx="22" fill="#FBF7F0"/>
        <image x="1014" y="214" width="156" height="292" xlink:href="${imgTote}"/>
      </g>
    </g>
  </g>
</svg>`;

  fs.writeFileSync(path.join(TMP, 'svg/og-benavente.svg'), svg, 'utf8');
  await sharp(Buffer.from(svg), { density: 144 }).resize(1200, 630).png().toFile(path.join(OUT, 'og-benavente.png'));
  await sharp(Buffer.from(svg), { density: 144 }).resize(1200, 630).webp({ quality: 88 }).toFile(path.join(OUT, 'og-benavente.webp'));
  await sharp(Buffer.from(svg), { density: 144 }).resize(900, 472).png().toFile(path.join(PREVIEW, 'og-benavente.png'));
  console.log('ok og-benavente');
}

function faviconSvg() {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64">
  <rect width="64" height="64" rx="15" fill="${COBALT}"/>
  <path d="M 21 15 V 49 M 21 16 H 34 C 43 16 43 31 34 31 H 21 M 21 32 H 36 C 46 32 46 48 36 48 H 21" fill="none" stroke="${BONE}" stroke-width="6.5" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`;
}

async function buildIcons() {
  const fav = faviconSvg();
  fs.writeFileSync(path.join(PUBLIC, 'favicon.svg'), fav, 'utf8');
  for (const [name, size] of [['apple-touch-icon.png', 180], ['icon-192.png', 192], ['icon-512.png', 512]]) {
    await sharp(Buffer.from(fav), { density: 300 }).resize(size, size).png().toFile(path.join(PUBLIC, name));
  }
  // favicon.ico (png-embedded ico: 32x32 png buffer is accepted by browsers? build real ico via sharp png + ico container)
  const png32 = await sharp(Buffer.from(fav), { density: 300 }).resize(32, 32).png().toBuffer();
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0); header.writeUInt16LE(1, 2); header.writeUInt16LE(1, 4);
  const entry = Buffer.alloc(16);
  entry[0] = 32; entry[1] = 32; entry[2] = 0; entry[3] = 0;
  entry.writeUInt16LE(1, 4); entry.writeUInt16LE(32, 6); entry.writeUInt32LE(png32.length, 8); entry.writeUInt32LE(22, 12);
  fs.writeFileSync(path.join(PUBLIC, 'favicon.ico'), Buffer.concat([header, entry, png32]));
  console.log('ok icons');
}

// ---------- run ----------
const hero = heroSvg();
fs.writeFileSync(path.join(TMP, 'svg/hero-benavente.svg'), hero, 'utf8');
await sharp(Buffer.from(hero), { density: 96 }).resize(1920, 1080).webp({ quality: 84, effort: 5 }).toFile(path.join(OUT, 'hero-benavente.webp'));
await sharp(Buffer.from(hero), { density: 96 }).resize(1920, 1080).png().toFile(path.join(PREVIEW, 'hero-benavente.png'));
console.log('ok hero');

const editorial = editorialSvg();
fs.writeFileSync(path.join(TMP, 'svg/editorial-taller.svg'), editorial, 'utf8');
await sharp(Buffer.from(editorial), { density: 96 }).resize(1600, 1067).webp({ quality: 84, effort: 5 }).toFile(path.join(OUT, 'editorial-taller.webp'));
await sharp(Buffer.from(editorial), { density: 96 }).resize(1600, 1067).png().toFile(path.join(PREVIEW, 'editorial-taller.png'));
console.log('ok editorial');

await buildOg();
await buildIcons();
