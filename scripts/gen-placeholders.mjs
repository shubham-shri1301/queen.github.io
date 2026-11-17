// Generates elegant jewellery placeholder illustrations (SVG) into /public/placeholders.
// Run: npm run placeholders   (already run once; files are committed to the ZIP)
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const out = join(process.cwd(), 'public', 'placeholders');
mkdirSync(out, { recursive: true });

const THEMES = {
  gold: { bg1: '#FBF7EE', bg2: '#EFE3C8', metal: '#C2A26A', metal2: '#E4CF9F', dark: '#8A6A30', gem: '#B03A48' },
  rose: { bg1: '#FBF3EE', bg2: '#F0D9CC', metal: '#C98F7A', metal2: '#EBC3B1', dark: '#8F5A48', gem: '#7A3E5C' },
  silver: { bg1: '#F5F4F1', bg2: '#E0DDD5', metal: '#8F8C86', metal2: '#C9C6BF', dark: '#4A4843', gem: '#2F6F6A' },
  night: { bg1: '#2B2925', bg2: '#1A1917', metal: '#CDB07B', metal2: '#EBD9AE', dark: '#8A6A30', gem: '#C94F5E' },
};

const svg = (w, h, t, body, extra = '') => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img">
<defs>
<radialGradient id="bg" cx="50%" cy="38%" r="75%"><stop offset="0" stop-color="${t.bg1}"/><stop offset="1" stop-color="${t.bg2}"/></radialGradient>
<linearGradient id="m" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${t.metal2}"/><stop offset=".5" stop-color="${t.metal}"/><stop offset="1" stop-color="${t.dark}"/></linearGradient>
<radialGradient id="g" cx="35%" cy="30%" r="80%"><stop offset="0" stop-color="#ffffff" stop-opacity=".85"/><stop offset=".25" stop-color="${t.gem}"/><stop offset="1" stop-color="${t.dark}"/></radialGradient>
<filter id="sh" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur in="SourceAlpha" stdDeviation="${Math.round(w / 90)}"/><feOffset dy="${Math.round(w / 110)}"/><feComponentTransfer><feFuncA type="linear" slope=".28"/></feComponentTransfer><feMerge><feMergeNode/><feMergeNode in="SourceGraphic"/></feMerge></filter>
</defs>
<rect width="${w}" height="${h}" fill="url(#bg)"/>
${extra}
<g filter="url(#sh)">${body}</g>
</svg>`;

const gem = (cx, cy, r) => `<g><polygon points="${cx},${cy - r} ${cx + r},${cy} ${cx},${cy + r} ${cx - r},${cy}" fill="url(#g)" stroke="url(#m)" stroke-width="${r * 0.18}"/><polygon points="${cx},${cy - r * 0.55} ${cx + r * 0.55},${cy} ${cx},${cy + r * 0.55} ${cx - r * 0.55},${cy}" fill="#fff" opacity=".18"/></g>`;
const bead = (cx, cy, r, fill = 'url(#m)') => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}"/><circle cx="${cx - r * 0.3}" cy="${cy - r * 0.35}" r="${r * 0.28}" fill="#fff" opacity=".45"/>`;

// 800x1000 portrait product shots ------------------------------------------------
const W = 800, H = 1000;
const shots = {
  necklace: (t, v) => `<path d="M170 250 C 250 760, 550 760, 630 250" fill="none" stroke="url(#m)" stroke-width="${v ? 10 : 7}" stroke-linecap="round" ${v ? 'stroke-dasharray="2 14"' : ''}/>
${v ? `<path d="M170 250 C 250 760, 550 760, 630 250" fill="none" stroke="url(#m)" stroke-width="5" stroke-linecap="round" opacity=".55"/>` : ''}
<line x1="400" y1="635" x2="400" y2="672" stroke="url(#m)" stroke-width="6"/>${gem(400, 735, v ? 56 : 70)}${bead(400, 672, 9)}`,
  bracelets: (t, v) => `<ellipse cx="400" cy="520" rx="250" ry="290" fill="none" stroke="url(#m)" stroke-width="${v ? 26 : 18}"/><ellipse cx="400" cy="520" rx="250" ry="290" fill="none" stroke="#fff" stroke-width="3" opacity=".4" transform="translate(-6 -6)"/>${v ? gem(400, 235, 36) + gem(250, 296, 22) + gem(550, 296, 22) : [...Array(9)].map((_, i) => bead(400 + 250 * Math.cos((i / 8) * Math.PI + Math.PI), 520 + 290 * Math.sin((i / 8) * Math.PI + Math.PI), 14)).join('')}`,
  earrings: (t, v) => [250, 550].map((x) => `<circle cx="${x}" cy="250" r="14" fill="url(#m)"/><path d="M${x} 264 L${x} 340" stroke="url(#m)" stroke-width="6"/>${v ? `<path d="M${x} 340 C ${x - 80} 420, ${x - 70} 600, ${x} 700 C ${x + 70} 600, ${x + 80} 420, ${x} 340 Z" fill="url(#m)"/>${gem(x, 520, 34)}` : `<circle cx="${x}" cy="440" r="86" fill="none" stroke="url(#m)" stroke-width="16"/>${gem(x, 440, 28)}`}`).join(''),
  rings: (t, v) => `<ellipse cx="400" cy="590" rx="190" ry="205" fill="none" stroke="url(#m)" stroke-width="${v ? 38 : 28}"/><ellipse cx="400" cy="590" rx="190" ry="205" fill="none" stroke="#fff" stroke-width="3" opacity=".35" transform="translate(-7 -7)"/><path d="M340 392 L460 392 L490 330 L310 330 Z" fill="url(#m)"/>${gem(400, 290, v ? 72 : 58)}`,
  men: (t) => [...Array(7)].map((_, i) => `<rect x="${120 + i * 92}" y="${420 + Math.sin(i / 1.2) * 34}" width="86" height="130" rx="42" fill="none" stroke="url(#m)" stroke-width="18" transform="rotate(${i % 2 ? 0 : 90} ${163 + i * 92} ${485 + Math.sin(i / 1.2) * 34})"/>`).join('') + `<rect x="330" y="640" width="140" height="200" rx="20" fill="url(#m)"/><circle cx="400" cy="700" r="8" fill="${t.dark}"/>`,
  mangalsutra: (t) => `<path d="M175 200 C 240 830, 560 830, 625 200" fill="none" stroke="#1d1a17" stroke-width="12" stroke-dasharray="1 16" stroke-linecap="round"/><path d="M175 200 C 240 830, 560 830, 625 200" fill="none" stroke="url(#m)" stroke-width="4" opacity=".9"/>${bead(400, 676, 12)}${bead(400, 700, 12)}<circle cx="400" cy="776" r="64" fill="none" stroke="url(#m)" stroke-width="12"/>${gem(400, 776, 34)}`,
  bugadi: (t) => [...Array(9)].map((_, i) => { const a = Math.PI * (0.2 + 0.075 * i * 2); const x = 400 + 270 * Math.cos(a + 3.1); const y = 330 + 420 * Math.sin(a); return bead(x, y, 14 + (i % 3) * 5) }).join('') + `<path d="M180 260 C 90 560, 330 880, 560 760 C 700 680, 690 380, 560 270" fill="none" stroke="url(#m)" stroke-width="4" opacity=".5"/>`,
  anklet: (t) => `<path d="M90 400 C 250 700, 550 700, 710 400" fill="none" stroke="url(#m)" stroke-width="6"/>${[...Array(7)].map((_, i) => { const tt = (i + 1) / 8; const x = 90 + 620 * tt; const y = 400 + 4 * 150 * tt * (1 - tt) * 1.55; return `<line x1="${x}" y1="${y}" x2="${x}" y2="${y + 40}" stroke="url(#m)" stroke-width="4"/>${bead(x, y + 56, 15)}` }).join('')}`,
  oxidised: (t) => `<path d="M170 240 C 250 770, 550 770, 630 240" fill="none" stroke="url(#m)" stroke-width="12"/>${[...Array(11)].map((_, i) => { const tt = (i + 1) / 12; const x = 170 + 460 * tt; const y = 240 + 4 * 150 * tt * (1 - tt) * 3.1; return bead(x, y, 14 + (i === 5 ? 14 : 0)) }).join('')}<circle cx="400" cy="705" r="54" fill="none" stroke="url(#m)" stroke-width="10"/><circle cx="400" cy="705" r="24" fill="url(#m)"/>`,
  studs: (t, v) => [250, 550].map((x) => `<circle cx="${x}" cy="500" r="${v ? 96 : 82}" fill="url(#m)"/><circle cx="${x}" cy="500" r="${v ? 74 : 60}" fill="none" stroke="#fff" stroke-width="3" opacity=".45"/>${gem(x, 500, v ? 48 : 40)}`).join(''),
};

const themeFor = { necklace: 'gold', bracelets: 'rose', earrings: 'gold', rings: 'gold', men: 'silver', mangalsutra: 'gold', bugadi: 'gold', anklet: 'silver', oxidised: 'silver', studs: 'rose' };
const tint = (t) => `<circle cx="${W * 0.82}" cy="${H * 0.14}" r="190" fill="${t.metal2}" opacity=".18"/><circle cx="${W * 0.12}" cy="${H * 0.9}" r="240" fill="${t.metal}" opacity=".10"/>`;
for (const [k, fn] of Object.entries(shots)) {
  for (const v of [0, 1]) {
    const t = THEMES[themeFor[k]];
    writeFileSync(join(out, `${k}-${v + 1}.svg`), svg(W, H, t, fn(t, v), tint(t)));
  }
}

// Wide editorial scenes --------------------------------------------------------
const scene = (w, h, t, label) => {
  const cx = w * 0.62, cy = h * 0.52;
  const body = `<ellipse cx="${cx}" cy="${cy}" rx="${h * 0.30}" ry="${h * 0.34}" fill="none" stroke="url(#m)" stroke-width="${h * 0.03}"/>
<ellipse cx="${cx - h * 0.02}" cy="${cy}" rx="${h * 0.30}" ry="${h * 0.34}" fill="none" stroke="#fff" stroke-width="2" opacity=".35"/>
${gem(cx, cy - h * 0.34, h * 0.07)}
<path d="M${w * 0.1} ${h * 0.18} C ${w * 0.25} ${h * 0.95}, ${w * 0.45} ${h * 0.95}, ${w * 0.5} ${h * 0.3}" fill="none" stroke="url(#m)" stroke-width="${h * 0.008}" opacity=".8"/>
${[...Array(5)].map((_, i) => bead(w * (0.15 + i * 0.07), h * (0.74 - Math.sin(i * 0.7) * 0.06), h * 0.018)).join('')}`;
  const extra = `<circle cx="${w * 0.78}" cy="${h * 0.2}" r="${h * 0.34}" fill="${t.metal2}" opacity=".16"/><circle cx="${w * 0.2}" cy="${h * 0.85}" r="${h * 0.4}" fill="${t.metal}" opacity=".10"/>`;
  return svg(w, h, t, body, extra);
};
writeFileSync(join(out, 'hero.svg'), scene(1920, 1080, THEMES.gold));
writeFileSync(join(out, 'feature.svg'), scene(1200, 1400, THEMES.rose));
writeFileSync(join(out, 'banner.svg'), scene(1920, 640, THEMES.night));
writeFileSync(join(out, 'about.svg'), scene(1200, 1400, THEMES.gold));

// Style collections (square-ish 900x1100)
const styles = { 'everyday-elegance': ['necklace', 'gold'], 'festive-edit': ['earrings', 'gold'], 'minimal-modern': ['rings', 'silver'], traditional: ['mangalsutra', 'gold'], 'oxidised-edit': ['oxidised', 'silver'], 'mens-collection': ['men', 'night'], 'bridal-edit': ['necklace', 'rose'] };
for (const [name, [shot, th]] of Object.entries(styles)) {
  const t = THEMES[th];
  writeFileSync(join(out, `style-${name}.svg`), svg(W, H, t, shots[shot](t, 1), tint(t)));
}

// Instagram squares + avatars
const instaShots = ['necklace', 'earrings', 'rings', 'bracelets', 'studs', 'oxidised', 'mangalsutra', 'anklet'];
instaShots.forEach((k, i) => {
  const t = THEMES[['gold', 'rose', 'silver', 'night'][i % 4]];
  writeFileSync(join(out, `insta-${i + 1}.svg`), svg(W, H, t, shots[k](t, i % 2), tint(t)));
});
['A', 'R', 'S', 'P', 'M', 'K'].forEach((ch, i) => {
  const t = THEMES[['gold', 'rose', 'silver', 'gold', 'rose', 'silver'][i]];
  writeFileSync(join(out, `avatar-${i + 1}.svg`), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120"><defs><linearGradient id="a" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${t.metal2}"/><stop offset="1" stop-color="${t.metal}"/></linearGradient></defs><rect width="120" height="120" fill="url(#a)"/><text x="60" y="76" font-family="Georgia,serif" font-size="52" fill="#fff" text-anchor="middle">${ch}</text></svg>`);
});

// Generic fallback + logo
writeFileSync(join(out, 'fallback.svg'), svg(800, 1000, THEMES.gold, `<g transform="translate(400 500)">${gem(0, 0, 70)}</g>`, tint(THEMES.gold)));
console.log('placeholders written to', out);
