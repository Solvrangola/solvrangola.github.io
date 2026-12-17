type ArtOptions = {
  label: string;
  kicker?: string;
  from: string;
  to: string;
  variant?: number;
};

const W = 1200;
const H = 675;

function uiPanel(x: number, y: number, w: number, h: number, accent: string, variant: number) {
  const barHeights = [46, 78, 58, 104, 72, 126, 88, 142];
  const bars = barHeights
    .slice(0, 7)
    .map((value, index) => {
      const bh = (value * (variant % 2 === 0 ? 1 : 0.78)) | 0;
      return `<rect x="${x + 42 + index * 42}" y="${y + h - 46 - bh}" width="20" height="${bh}" rx="10" fill="${accent}" opacity="${0.35 + index * 0.08}"/>`;
    })
    .join("");

  return `
  <g>
    <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="22" fill="#0A1735" opacity="0.72"/>
    <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="22" fill="none" stroke="#FFFFFF" stroke-opacity="0.16"/>
    <rect x="${x}" y="${y}" width="${w}" height="46" rx="22" fill="#FFFFFF" fill-opacity="0.06"/>
    <circle cx="${x + 26}" cy="${y + 23}" r="5" fill="#FF5F57"/>
    <circle cx="${x + 44}" cy="${y + 23}" r="5" fill="#FEBC2E"/>
    <circle cx="${x + 62}" cy="${y + 23}" r="5" fill="#28C840"/>
    <rect x="${x + 88}" y="${y + 16}" width="${w - 130}" height="14" rx="7" fill="#FFFFFF" fill-opacity="0.12"/>
    <rect x="${x + 24}" y="${y + 68}" width="${w * 0.28}" height="12" rx="6" fill="#FFFFFF" fill-opacity="0.2"/>
    <rect x="${x + 24}" y="${y + 92}" width="${w * 0.2}" height="10" rx="5" fill="#FFFFFF" fill-opacity="0.1"/>
    <rect x="${x + 24}" y="${y + 112}" width="${w * 0.24}" height="10" rx="5" fill="#FFFFFF" fill-opacity="0.1"/>
    <rect x="${x + 24}" y="${y + 132}" width="${w * 0.16}" height="10" rx="5" fill="#FFFFFF" fill-opacity="0.1"/>
    <rect x="${x + 24}" y="${y + 152}" width="${w * 0.22}" height="10" rx="5" fill="#FFFFFF" fill-opacity="0.1"/>
    ${bars}
    <line x1="${x + 30}" y1="${y + h - 46}" x2="${x + w - 26}" y2="${y + h - 46}" stroke="#FFFFFF" stroke-opacity="0.14"/>
    <rect x="${x + w - 132}" y="${y + h - 34}" width="96" height="18" rx="9" fill="${accent}" opacity="0.8"/>
  </g>`;
}

function textWidth(text: string, size: number) {
  return Array.from(text).reduce((total, char) => {
    if (char === " ") return total + 0.3 * size;
    if (/[A-ZÀ-Ý0-9]/.test(char)) return total + 0.75 * size;
    return total + 0.62 * size;
  }, 0);
}

function layoutLabel(label: string) {
  const max = 420;
  for (const size of [62, 54, 46, 40, 34]) {
    if (textWidth(label, size) <= max) return { size, lines: [label] };
  }
  const words = label.split(/\s+/).filter(Boolean);
  if (words.length < 2) return { size: 32, lines: [label] };
  let best = { a: words[0], b: words.slice(1).join(" "), diff: Infinity };
  for (let i = 1; i < words.length; i += 1) {
    const a = words.slice(0, i).join(" ");
    const b = words.slice(i).join(" ");
    const diff = Math.abs(a.length - b.length);
    if (diff < best.diff) best = { a, b, diff };
  }
  return { size: 44, lines: [best.a, best.b] };
}

export function buildCoverSvg({ label, kicker, from, to, variant = 1 }: ArtOptions) {
  const accent = to;
  const layout = layoutLabel(label || "");
  const panel = variant % 2 === 0 ? uiPanel(618, 150, 500, 400, accent, variant) : uiPanel(640, 128, 470, 380, accent, variant);

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${label}">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#061128"/>
      <stop offset="0.55" stop-color="#0A1E44"/>
      <stop offset="1" stop-color="#071330"/>
    </linearGradient>
    <linearGradient id="beam" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="${from}" stop-opacity="0.9"/>
      <stop offset="1" stop-color="${to}" stop-opacity="0.15"/>
    </linearGradient>
    <radialGradient id="glowA" cx="50%" cy="50%" r="50%">
      <stop offset="0" stop-color="${from}" stop-opacity="0.55"/>
      <stop offset="1" stop-color="${from}" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="glowB" cx="50%" cy="50%" r="50%">
      <stop offset="0" stop-color="${to}" stop-opacity="0.5"/>
      <stop offset="1" stop-color="${to}" stop-opacity="0"/>
    </radialGradient>
    <pattern id="dots" width="22" height="22" patternUnits="userSpaceOnUse">
      <circle cx="2" cy="2" r="1.6" fill="#FFFFFF" fill-opacity="0.16"/>
    </pattern>
    <linearGradient id="fade" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0.45" stop-color="#04102A" stop-opacity="0"/>
      <stop offset="1" stop-color="#04102A" stop-opacity="0.92"/>
    </linearGradient>
  </defs>
  <rect width="${W}" height="${H}" fill="url(#bg)"/>
  <rect width="${W}" height="${H}" fill="url(#dots)" opacity="0.55"/>
  <ellipse cx="${variant % 2 === 0 ? 940 : 200}" cy="120" rx="520" ry="360" fill="url(#glowA)"/>
  <ellipse cx="${variant % 2 === 0 ? 180 : 980}" cy="600" rx="480" ry="320" fill="url(#glowB)"/>
  <g stroke="#FFFFFF" stroke-opacity="0.07" stroke-width="1">
    ${Array.from({ length: 9 })
      .map((_, i) => `<path d="M${-200 + i * 190} ${H} L${180 + i * 190} 0"/>`)
      .join("")}
  </g>
  <rect x="0" y="0" width="${W}" height="6" fill="url(#beam)"/>
  ${panel}
  <rect x="0" y="${H - 300}" width="${W}" height="300" fill="url(#fade)"/>
  <g font-family="Arial, Helvetica, sans-serif">
    ${
      label
        ? layout.lines.length === 1
          ? `<text x="72" y="470" font-size="${layout.size}" font-weight="bold" fill="#FFFFFF" letter-spacing="-1">${layout.lines[0]}</text>
    <rect x="72" y="500" width="96" height="5" rx="2.5" fill="${to}"/>`
          : `<text x="72" y="416" font-size="${layout.size}" font-weight="bold" fill="#FFFFFF" letter-spacing="-1">${layout.lines[0]}</text>
    <text x="72" y="472" font-size="${layout.size}" font-weight="bold" fill="#FFFFFF" letter-spacing="-1">${layout.lines[1]}</text>
    <rect x="72" y="502" width="96" height="5" rx="2.5" fill="${to}"/>`
        : ""
    }
  </g>
</svg>`;
}

export function buildIconSvg(letter: string, from: string, to: string) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256" width="256" height="256">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${from}"/>
      <stop offset="1" stop-color="${to}"/>
    </linearGradient>
  </defs>
  <rect width="256" height="256" rx="56" fill="url(#g)"/>
  <rect x="10" y="10" width="236" height="236" rx="48" fill="none" stroke="#FFFFFF" stroke-opacity="0.18"/>
  <circle cx="196" cy="56" r="86" fill="#FFFFFF" fill-opacity="0.1"/>
  <text x="128" y="168" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="112" font-weight="bold" fill="#FFFFFF">${letter}</text>
</svg>`;
}




export type MascotStyle = {
  base: string;
  light: string;
  deep: string;
  accent: string;
  accessory: "glasses" | "headset" | "beret";
  outfit: "suit" | "hoodie" | "vest";
  gesture: "crossed" | "forward" | "thumbs" | "sides";
};

const HEAD = { cx: 320, cy: 300, w: 254, h: 240 };
const HEAD_X = HEAD.cx - HEAD.w / 2;
const HEAD_Y = HEAD.cy - HEAD.h / 2;
const EYE_Y = 282;
const EYE_W = 58;
const EYE_H = 72;
const EYE_L = 250;
const EYE_R = 332;
const BODY_TOP = 466;

function mascotAccessory(style: MascotStyle) {
  if (style.accessory === "glasses") {
    return `<g>
      <rect x="${EYE_L - 13}" y="${EYE_Y - 13}" width="${EYE_W + 26}" height="${EYE_H + 26}" rx="${(EYE_W + 26) / 2}" fill="url(#lens)" stroke="#0a1526" stroke-width="8"/>
      <rect x="${EYE_R - 13}" y="${EYE_Y - 13}" width="${EYE_W + 26}" height="${EYE_H + 26}" rx="${(EYE_W + 26) / 2}" fill="url(#lens)" stroke="#0a1526" stroke-width="8"/>
      <path d="M${EYE_L + EYE_W + 13} ${EYE_Y + EYE_H / 2}h${EYE_R - EYE_L - EYE_W - 26}" stroke="#0a1526" stroke-width="8"/>
      <path d="M${EYE_L - 15} ${EYE_Y + 24}l-20 -12" stroke="#0a1526" stroke-width="8" stroke-linecap="round"/>
      <path d="M${EYE_R + EYE_W + 15} ${EYE_Y + 24}l20 -12" stroke="#0a1526" stroke-width="8" stroke-linecap="round"/>
    </g>`;
  }
  if (style.accessory === "beret") {
    return `<g transform="rotate(-8 ${HEAD.cx + 20} ${HEAD_Y + 26})">
      <ellipse cx="${HEAD.cx + 20}" cy="${HEAD_Y + 26}" rx="118" ry="40" fill="${style.deep}"/>
      <ellipse cx="${HEAD.cx + 20}" cy="${HEAD_Y + 26}" rx="118" ry="40" fill="none" stroke="${style.accent}" stroke-width="4" opacity="0.5"/>
      <circle cx="${HEAD.cx + 104}" cy="${HEAD_Y + 6}" r="8" fill="${style.accent}"/>
    </g>`;
  }
  return "";
}

function mascotHeadset(style: MascotStyle) {
  return `<g>
    <path d="M${HEAD_X + 16} ${HEAD_Y + 44}q${HEAD.w / 2 - 16} -${74} ${HEAD.w - 32} 0" fill="none" stroke="#0e1a2b" stroke-width="16" stroke-linecap="round"/>
    <path d="M${HEAD_X + 16} ${HEAD_Y + 44}q${HEAD.w / 2 - 16} -${74} ${HEAD.w - 32} 0" fill="none" stroke="${style.accent}" stroke-width="2.5" opacity="0.45" stroke-linecap="round"/>
    <rect x="${HEAD_X - 15}" y="${HEAD.cy - 16}" width="34" height="72" rx="17" fill="#101d31" stroke="${style.accent}" stroke-width="4"/>
    <rect x="${HEAD_X + HEAD.w - 19}" y="${HEAD.cy - 16}" width="34" height="72" rx="17" fill="#101d31" stroke="${style.accent}" stroke-width="4"/>
  </g>`;
}

function mascotFace(style: MascotStyle) {
  return `<ellipse cx="${HEAD.cx - 46}" cy="${HEAD_Y + 58}" rx="56" ry="34" fill="#FFFFFF" opacity="0.2"/>
    <path d="M${EYE_L} ${EYE_Y - 26}q${EYE_W / 2} -16 ${EYE_W} 0" fill="none" stroke="#0a1526" stroke-width="13" stroke-linecap="round"/>
    <path d="M${EYE_R} ${EYE_Y - 26}q${EYE_W / 2} -16 ${EYE_W} 0" fill="none" stroke="#0a1526" stroke-width="13" stroke-linecap="round"/>
    <rect x="${EYE_L}" y="${EYE_Y}" width="${EYE_W}" height="${EYE_H}" rx="${EYE_W / 2}" fill="#08101f"/>
    <rect x="${EYE_R}" y="${EYE_Y}" width="${EYE_W}" height="${EYE_H}" rx="${EYE_W / 2}" fill="#08101f"/>
    <circle cx="${EYE_L + 19}" cy="${EYE_Y + 23}" r="9" fill="#FFFFFF" opacity="0.95"/>
    <circle cx="${EYE_R + 19}" cy="${EYE_Y + 23}" r="9" fill="#FFFFFF" opacity="0.95"/>
    <circle cx="${EYE_L + 38}" cy="${EYE_Y + 49}" r="5" fill="${style.accent}" opacity="0.9"/>
    <circle cx="${EYE_R + 38}" cy="${EYE_Y + 49}" r="5" fill="${style.accent}" opacity="0.9"/>
    ${mascotAccessory(style)}
    <path d="M294 382q26 24 52 0" fill="none" stroke="#FFFFFF" stroke-width="9" stroke-linecap="round" opacity="0.95"/>`;
}

function mascotOutfit(style: MascotStyle) {
  if (style.outfit === "suit") {
    return `<g>
      <path d="M320 ${BODY_TOP}l-46 44 46 116 46-116z" fill="${style.accent}" opacity="0.92"/>
      <path d="M320 ${BODY_TOP}l-46 44 46 116z" fill="#0a1424" opacity="0.22"/>
      <path d="M274 ${BODY_TOP + 44}l-40 24 84 176" fill="#0c1828" opacity="0.95"/>
      <path d="M366 ${BODY_TOP + 44}l40 24-84 176" fill="#0c1828" opacity="0.95"/>
    </g>`;
  }
  if (style.outfit === "vest") {
    return `<g>
      <rect x="244" y="${BODY_TOP + 62}" width="24" height="250" fill="#0c1828"/>
      <rect x="372" y="${BODY_TOP + 62}" width="24" height="250" fill="#0c1828"/>
      <rect x="240" y="${BODY_TOP + 130}" width="32" height="12" rx="5" fill="${style.accent}" opacity="0.9"/>
      <rect x="368" y="${BODY_TOP + 130}" width="32" height="12" rx="5" fill="${style.accent}" opacity="0.9"/>
      <rect x="240" y="${BODY_TOP + 206}" width="32" height="12" rx="5" fill="${style.accent}" opacity="0.9"/>
      <rect x="368" y="${BODY_TOP + 206}" width="32" height="12" rx="5" fill="${style.accent}" opacity="0.9"/>
    </g>`;
  }
  return `<g>
    <path d="M256 ${BODY_TOP + 2}l64 54 64-54" fill="none" stroke="#0c1828" stroke-width="16" stroke-linejoin="round"/>
    <path d="M320 ${BODY_TOP + 56}v286" stroke="${style.accent}" stroke-width="5" opacity="0.8"/>
    <circle cx="320" cy="${BODY_TOP + 108}" r="8" fill="${style.accent}" opacity="0.9"/>
  </g>`;
}

function mascotArm(fromX: number, fromY: number, toX: number, toY: number, style: MascotStyle, handR = 22) {
  return `<path d="M${fromX} ${fromY}L${toX} ${toY}" fill="none" stroke="#1b2c46" stroke-width="54" stroke-linecap="round"/>
    <path d="M${fromX} ${fromY}L${toX} ${toY}" fill="none" stroke="${style.accent}" stroke-width="2.5" opacity="0.45" stroke-linecap="round"/>
    <circle cx="${toX}" cy="${toY}" r="${handR}" fill="${style.base}"/>
    <circle cx="${toX}" cy="${toY}" r="${handR}" fill="none" stroke="${style.accent}" stroke-width="3" opacity="0.6"/>
    <circle cx="${toX - handR * 0.3}" cy="${toY - handR * 0.35}" r="${handR * 0.38}" fill="#FFFFFF" opacity="0.2"/>`;
}

function mascotArms(style: MascotStyle) {
  if (style.gesture === "forward") {
    return `<g>
      ${mascotArm(430, BODY_TOP + 96, 512, BODY_TOP + 214, style, 34)}
      ${mascotArm(206, BODY_TOP + 96, 190, BODY_TOP + 224, style)}
    </g>`;
  }
  if (style.gesture === "thumbs") {
    return `<g>
      ${mascotArm(206, BODY_TOP + 92, 190, BODY_TOP + 220, style)}
      <path d="M436 ${BODY_TOP + 92}L470 ${BODY_TOP + 190}" fill="none" stroke="#101d31" stroke-width="56" stroke-linecap="round"/>
      <g>
        <rect x="446" y="${BODY_TOP + 190}" width="66" height="64" rx="26" fill="${style.base}"/>
        <rect x="462" y="${BODY_TOP + 140}" width="34" height="58" rx="17" fill="${style.base}"/>
        <rect x="467" y="${BODY_TOP + 145}" width="12" height="42" rx="6" fill="#FFFFFF" opacity="0.22"/>
      </g>
    </g>`;
  }
  if (style.gesture === "crossed") {
    return `<g>
      ${mascotArm(206, BODY_TOP + 104, 312, BODY_TOP + 158, style, 26)}
      ${mascotArm(434, BODY_TOP + 104, 328, BODY_TOP + 158, style, 26)}
    </g>`;
  }
  return `<g>
    ${mascotArm(208, BODY_TOP + 90, 186, BODY_TOP + 226, style)}
    ${mascotArm(432, BODY_TOP + 90, 454, BODY_TOP + 226, style)}
  </g>`;
}

export function buildMascotPortrait(style: MascotStyle) {
  const skyline = Array.from({ length: 16 }, (_, index) => {
    const width = 24 + ((index * 29) % 30);
    const height = 80 + ((index * 61) % 190);
    return `<rect x="${index * 42 - 12}" y="${800 - height}" width="${width}" height="${height}" rx="3" fill="#0c2a4c" opacity="${0.38 + ((index % 3) * 0.1)}"/>`;
  }).join("");

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 800" width="640" height="800">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="0.5" y2="1">
      <stop offset="0" stop-color="#061227"/>
      <stop offset="0.6" stop-color="#08182e"/>
      <stop offset="1" stop-color="#02080f"/>
    </linearGradient>
    <radialGradient id="halo" cx="0.5" cy="0.38" r="0.6">
      <stop offset="0" stop-color="${style.base}" stop-opacity="0.45"/>
      <stop offset="1" stop-color="${style.base}" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="head" x1="0.25" y1="0" x2="0.75" y2="1">
      <stop offset="0" stop-color="${style.light}"/>
      <stop offset="0.5" stop-color="${style.base}"/>
      <stop offset="1" stop-color="${style.deep}"/>
    </linearGradient>
    <linearGradient id="jacket" x1="0.2" y1="0" x2="0.8" y2="1">
      <stop offset="0" stop-color="#17263d"/>
      <stop offset="1" stop-color="#050c17"/>
    </linearGradient>
    <linearGradient id="lens" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${style.accent}" stop-opacity="0.5"/>
      <stop offset="1" stop-color="#FFFFFF" stop-opacity="0.1"/>
    </linearGradient>
    <radialGradient id="globe" cx="0.4" cy="0.35" r="0.72">
      <stop offset="0" stop-color="#1c4f92" stop-opacity="0.9"/>
      <stop offset="1" stop-color="#061428" stop-opacity="0.05"/>
    </radialGradient>
    <filter id="blur"><feGaussianBlur stdDeviation="24"/></filter>
  </defs>
  <rect width="640" height="800" fill="url(#bg)"/>
  <circle cx="472" cy="200" r="194" fill="url(#globe)"/>
  <circle cx="472" cy="200" r="194" fill="none" stroke="${style.accent}" stroke-width="2" opacity="0.28"/>
  <ellipse cx="472" cy="200" rx="116" ry="194" fill="none" stroke="${style.accent}" stroke-width="1.4" opacity="0.2"/>
  <ellipse cx="472" cy="200" rx="194" ry="74" fill="none" stroke="${style.accent}" stroke-width="1.4" opacity="0.16"/>
  ${skyline}
  <rect width="640" height="800" fill="url(#halo)"/>
  <path d="M-20 700q180-84 360-16t320-38" fill="none" stroke="${style.accent}" stroke-width="3" opacity="0.32"/>
  <path d="M-20 754q180-84 360-16t320-38" fill="none" stroke="${style.accent}" stroke-width="2" opacity="0.18"/>
  <g opacity="0.4" filter="url(#blur)">
    <ellipse cx="320" cy="310" rx="150" ry="150" fill="${style.base}"/>
  </g>
  <rect x="${HEAD.cx - 30}" y="${HEAD_Y + HEAD.h - 34}" width="60" height="110" rx="24" fill="#16243a"/>
  <path d="M170 800c2-128 26-206 74-250 24-22 52-34 76-34s52 12 76 34c48 44 72 122 74 250z" fill="url(#jacket)"/>
  <path d="M170 800c2-128 26-206 74-250 24-22 52-34 76-34s52 12 76 34c48 44 72 122 74 250" fill="none" stroke="${style.accent}" stroke-width="3.5" opacity="0.55"/>
  ${mascotOutfit(style)}
  ${mascotArms(style)}
  <rect x="${HEAD_X}" y="${HEAD_Y}" width="${HEAD.w}" height="${HEAD.h}" rx="102" fill="url(#head)"/>
  <rect x="${HEAD_X}" y="${HEAD_Y}" width="${HEAD.w}" height="${HEAD.h}" rx="102" fill="none" stroke="${style.accent}" stroke-width="4.5" opacity="0.8"/>
  ${mascotFace(style)}
  ${style.accessory === "headset" ? mascotHeadset(style) : ""}
</svg>`;
}
