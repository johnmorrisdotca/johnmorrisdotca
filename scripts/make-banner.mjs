// Makes the banner at the top of the profile, in a light and a dark version.
// Run: pnpm banner
import { chromium } from "playwright";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { FONTS_LINK, TOKENS as t } from "./look.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const W = 1200, H = 300;
const THEMES = {
  light: { bg: t.paper, ink: t.ink, muted: t.muted },
  dark: { bg: t.ink, ink: t.ivory, muted: "#b4aea3" },
};

// one mark from each of several sections: a die, a card, a crest, a planet, a flag and lettering
const picture = (path) => "data:image/" + (path.endsWith("jpg") ? "jpeg" : "webp") + ";base64," + readFileSync(join(root, path)).toString("base64");
const raw = "https://raw.githubusercontent.com/johnmorrisdotca";
const pips = (pts, r) => pts.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#22231f"/>`).join("");
const DIE = `<svg viewBox="0 0 80 80" width="78" height="78"><rect width="80" height="80" rx="16" fill="#fffef9"/>${pips([[20,20],[60,20],[40,40],[20,60],[60,60]], 7.5)}</svg>`;
const CARD = `<svg viewBox="0 0 66 92" width="66" height="92"><rect width="66" height="92" rx="9" fill="#fffef9"/><path d="M33 66 C10 50 13 31 24 31 C29 31 33 35 33 38 C33 35 37 31 42 31 C53 31 56 50 33 66Z" fill="#b2302f"/><text x="9" y="22" font-family="Geist, sans-serif" font-weight="600" font-size="17" fill="#b2302f">A</text></svg>`;
// a rectangle cut from a picture, given in the picture's own pixels, drawn so many pixels wide
const cut = (src, natural, [x, y, w, h], width, radius) => {
  const k = width / w;
  return `<div style="width:${width}px;height:${h * k}px;overflow:hidden;border-radius:${radius}"><img src="${src}" style="display:block;width:${natural * k}px;margin:${-y * k}px 0 0 ${-x * k}px"></div>`;
};
const marks = () => [
  DIE,
  `<div style="background:#fffef9;border-radius:50%;padding:5px">${cut(`${raw}/kamon-crests/main/docs/images/large-desk-light.webp`, 1100, [825, 23, 246, 246], 82, "50%")}</div>`,
  cut(picture("cards/wakusei-planets.jpg"), 1200, WAKUSEI, 90, "50%"),
  cut(picture("cards/hata.jpg"), 1200, FLAG, 86, "6px"),
  CARD,
  `<div style="font:40px/78px Microma, sans-serif;width:92px;text-align:center;background:#fffef9;color:#22231f;border-radius:14px">Aあ</div>`,
];
// where the planet and the Canadian flag sit on their cards
const WAKUSEI = [458, 273, 284, 284];
const FLAG = [358, 221, 184, 94];

const head = `<meta charset="utf-8">${FONTS_LINK}<style>
  @font-face { font-family: Microma; src: url(${raw}/michroma-jp/main/fonts/MicromaJP-Regular.woff2); }
  * { box-sizing: border-box; margin: 0; }`;
const TITLE = "Open-source packages for the web";
const UNDER = "Games, Japanese, maps, space, sports, money and fonts.";
const FELT = "radial-gradient(120% 100% at 40% 40%, #376b55 0%, #2d5a47 55%, #234a3a 100%)";

function narrow(th) {
  return `<!doctype html><html><head>${head}
  body { width: 600px; height: 380px; background: ${th.bg}; position: relative; overflow: hidden; font-family: "Geist", system-ui, sans-serif; }
  h1 { position: absolute; left: 30px; right: 30px; top: 40px; font-size: 46px; line-height: 1.12; font-weight: 600; letter-spacing: -0.8px; color: ${th.ink}; }
  p { position: absolute; left: 30px; right: 30px; top: 175px; font-size: 19px; line-height: 1.4; color: ${th.muted}; }
  .felt { position: absolute; left: 0; right: 0; bottom: 0; height: 128px; background: ${FELT}; display: flex; align-items: center; justify-content: space-evenly; }
  .felt > * { filter: drop-shadow(0 5px 6px rgba(0,0,0,.35)); }
</style></head><body>
<h1>${TITLE}</h1>
<p>${UNDER}</p>
<div class="felt">${marks().join("")}</div>
</body></html>`;
}

function html(th) {
  return `<!doctype html><html><head>${head}
  body { width: ${W}px; height: ${H}px; background: ${th.bg}; position: relative; overflow: hidden; font-family: "Geist", system-ui, sans-serif; }
  .text { position: absolute; left: 60px; top: 0; bottom: 0; width: 770px; display: flex; flex-direction: column; justify-content: center; }
  h1 { font-size: 42px; line-height: 1.1; font-weight: 600; letter-spacing: -0.8px; color: ${th.ink}; }
  p { margin-top: 16px; font-size: 22px; line-height: 1.45; color: ${th.muted}; font-weight: 400; }
  .felt { position: absolute; right: 0; top: 0; bottom: 0; width: 330px; background: ${FELT}; display: grid; grid-template-columns: repeat(3, 1fr); place-items: center; padding: 40px 10px; }
  .felt > * { filter: drop-shadow(0 5px 6px rgba(0,0,0,.35)); }
</style></head><body>
<div class="text"><h1>${TITLE}</h1>
<p>${UNDER}</p></div>
<div class="felt">${marks().join("")}</div>
</body></html>`;
}

const browser = await chromium.launch();
for (const [name, th] of Object.entries(THEMES)) {
  const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 2 });
  await page.setContent(html(th));
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(400);
  await page.screenshot({ path: join(root, "banner", `banner-${name}.png`) });
  await page.setViewportSize({ width: 600, height: 380 });
  await page.setContent(narrow(th));
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(400);
  await page.screenshot({ path: join(root, "banner", `banner-narrow-${name}.png`) });
  await page.close();
  console.log("banner", name);
}
await browser.close();
