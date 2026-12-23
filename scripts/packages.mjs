// Each package: its name, its Japanese name, and which part of its live demo is the play surface.
// `selector` is the element to photograph; `prep` gets the demo into a state worth showing.
import { readFileSync } from "node:fs";
import { TOKENS } from "./look.mjs";

// For a repository with no live demo: part of a picture it has committed, as [left, top, width, height].
const raw = "https://raw.githubusercontent.com/johnmorrisdotca";
const picture = (path, x, y, w, h) =>
  `<style>body { margin: 0; } #s { width: ${w}px; height: ${h}px; overflow: hidden; border-radius: 14px; } img { display: block; margin: -${y}px 0 0 -${x}px; }</style><div id="s"><img src="${raw}/${path}"></div>`;

const click = (page, text) => page.getByRole("button", { name: text, exact: true }).first().click();

// Click the points of a grid drawn in SVG, given the box and fractions along each side.
async function tapAt(page, box, points) {
  for (const [fx, fy] of points) {
    await page.mouse.click(box.x + box.width * fx, box.y + box.height * fy);
    await page.waitForTimeout(120);
  }
}

async function drag(page, pts) {
  await page.mouse.move(...pts[0]);
  await page.mouse.down();
  for (const pt of pts.slice(1)) await page.mouse.move(...pt, { steps: 8 });
  await page.mouse.up();
  await page.waitForTimeout(150);
}

// the centre of each marble of one colour, as [x, y] pairs
async function marbles(page) {
  return page.evaluate(() => {
    const by = {};
    for (const c of document.querySelectorAll("svg.tsunagi circle")) {
      const f = c.getAttribute("fill") || "";
      if (!f.startsWith("url(")) continue;
      const r = c.getBoundingClientRect();
      (by[f] ||= []).push([r.x + r.width / 2, r.y + r.height / 2]);
    }
    return Object.values(by);
  });
}

export const PACKAGES = [
  {
    slug: "itsutsu", group: "The site", line: "Board games, puzzles and cards at your own pace. By invitation.", name: "itsutsu.com", jp: "五つ", url: "https://itsutsu.com/",
    surface: {
      width: 560, height: 1000, opaque: true,
      // the first two families on the home page
      async clip(page) {
        const a = await page.locator('a:has-text("Five in a row")').first().boundingBox();
        const b = await page.locator('a:has-text("Drops")').first().boundingBox();
        return { x: a.x, y: a.y, width: a.width, height: b.y + b.height - a.y };
      },
    },
  },
  { slug: "toranpu", group: "Games", line: "Card games with computer players.", name: "Toranpu", jp: "トランプ", surface: { width: 620, selector: ".table", css: "#seats, #piles, .moves { display: none !important; }" } },
  { slug: "hitotsu", group: "Games", line: "The colour-card shedding game, for two to eight.", name: "Hitotsu", jp: "一つ", surface: { width: 620, selector: "#table" } },
  {
    slug: "narabe", group: "Games", line: "One rules engine for many board games.", name: "Narabe", jp: "並べ",
    surface: {
      selector: "#board svg",
      async prep(page) {
        const box = await page.locator("#board svg").boundingBox();
        // a 9x9 board: grid from 9% to 91% of the tile
        const at = (i, j) => [0.09 + 0.82 * (i / 8), 0.09 + 0.82 * (j / 8)];
        await tapAt(page, box, [at(4, 4), at(3, 3), at(5, 4), at(3, 4), at(6, 4), at(4, 5), at(2, 4), at(4, 3), at(7, 4)]);
      },
    },
  },
  { slug: "sugoroku", group: "Games", line: "Backgammon and its relatives, with the doubling cube.", name: "Sugoroku", jp: "双六", surface: { selector: ".sgp-board" } },
  { slug: "domino", group: "Games", line: "Dominoes, and Mexican Train for two to eight.", name: "Domino", jp: "ドミノ", surface: { width: 620, selector: ".table", css: ".train:nth-child(2), .train:nth-child(3), .train:nth-child(4), .table-top, .news, .moves { display: none !important; }" } },
  { slug: "jarajara", group: "Games", line: "Mahjong tiles, and the matching solitaire Awase.", name: "Jarajara", jp: "ジャラジャラ", surface: { selector: "#game" } },
  {
    slug: "gunjin", group: "Games", line: "Hidden-rank games for one device.", name: "Gunjin", jp: "軍人",
    surface: {
      width: 620, selector: ".gj-board",
      async prep(page) {
        // lay the nine pieces of the setup along the home row
        for (let x = 1; x <= 9; x++) await page.locator(`.gj-cell[aria-label="${x}, 9"]`).click();
      },
    },
  },
  { slug: "tenka", group: "Games", line: "World conquest on a map of the real world.", name: "Tenka", jp: "天下", surface: { selector: ".tk-board" } },
  {
    slug: "tsunagi", group: "Puzzles", line: "Join the pairs with lines. Every level has one answer.", name: "Tsunagi", jp: "繋ぎ",
    surface: {
      selector: ".tsp-box",
      async prep(page) {
        const sets = await marbles(page);
        // join the pairs that sit in a straight line, and the others by an L
        for (const [a, b] of sets.slice(0, 4)) {
          const straight = Math.abs(a[0] - b[0]) < 5 || Math.abs(a[1] - b[1]) < 5;
          await drag(page, straight ? [a, b] : [a, [a[0], b[1]], b]);
        }
      },
    },
  },
  { slug: "suido", group: "Puzzles", line: "Turn the pipes until the water reaches every drain.", name: "Suido", jp: "水道", surface: { selector: "#board svg" } },
  { slug: "kazu", group: "Puzzles", line: "Sudoku and other number puzzles.", name: "Kazu", jp: "数", surface: { selector: ".kzp-box" } },
  {
    slug: "meikyuu", group: "Puzzles", line: "Mazes in every shape.", name: "Meikyuu", jp: "迷宮",
    surface: {
      selector: ".mk-box",
      async prep(page) {
        await click(page, "Hexagons");
        await click(page, "Small");
        await page.waitForTimeout(400);
      },
    },
  },
  {
    slug: "jirai", group: "Puzzles", line: "Minesweeper that never makes you guess.", name: "Jirai", jp: "地雷",
    surface: {
      selector: ".jr-board",
      async prep(page) {
        // open the middle of the field: the first reveal deals it
        await page.locator('.jr-cell[data-cell="40"]').click();
        await page.waitForTimeout(800);
      },
    },
  },
  { slug: "tobiishi", group: "Puzzles", line: "Peg solitaire, on classic and shaped boards.", name: "Tobiishi", jp: "飛び石", surface: { width: 620, selector: ".tobiishi .board" } },
  {
    slug: "karakuri", group: "Puzzles", line: "Small puzzle games, by finger or mouse.", name: "Karakuri", jp: "からくり",
    surface: {
      width: 620, selector: "#board", css: ".kk-keyboard-help { display: none !important; }",
      async prep(page) {
        await click(page, "Tube Sort");
        await page.waitForTimeout(500);
      },
    },
  },
  { slug: "houseki", group: "Puzzles", line: "Gem and stone matching puzzles.", name: "Houseki", jp: "宝石", surface: { width: 620, selector: ".game-screen" } },
  { slug: "kyuubu", group: "Puzzles", line: "A turning cube from 2×2 to 7×7.", name: "Kyuubu", jp: "キューブ", surface: { selector: "#stage" } },
  {
    slug: "kotoba", group: "Words and Japanese", line: "Word lists in English, French, German and Japanese.", name: "Kotoba", jp: "言葉",
    surface: {
      width: 560,
      // just the grid of guesses, a little loose
      async clip(page) {
        const b = await page.locator(".kt-grid").boundingBox();
        return { x: b.x - 16, y: b.y - 16, width: b.width + 32, height: b.height + 14 };
      },
      async prep(page) {
        for (const w of ["crane", "stole", "point"]) {
          await page.keyboard.type(w, { delay: 40 });
          await page.keyboard.press("Enter");
          await page.waitForTimeout(500);
        }
      },
    },
  },
  { slug: "bushu", group: "Words and Japanese", line: "Find a kanji by the parts it is made of.", name: "Bushu", jp: "部首", surface: {
      width: 1000, opaque: true,
      // the grid of parts, with two chosen: the rest are dimmed, and what still fits stays lit
      async clip(page) {
        const grid = await page.locator(".bp-grid:visible").first().boundingBox();
        return { x: grid.x - 6, y: grid.y + 2, width: grid.width + 12, height: 262 };
      },
      async prep(page) {
        await page.locator(".bp-tile", { hasText: /^氵$/ }).first().click();
        await page.locator(".bp-tile", { hasText: /^口$/ }).first().click();
        await page.waitForTimeout(400);
      },
    } },
  { slug: "hikidashi", group: "Words and Japanese", line: "A drawer of small Japanese text tools.", name: "Hikidashi", jp: "引き出し", surface: { width: 620, selector: "#wareki", opaque: true } },
  {
    slug: "kumimoji", group: "Words and Japanese", line: "The crossword tile race, in English and Japanese kana.", name: "Kumimoji", jp: "組み文字",
    surface: {
      width: 620, selector: "#table", css: ".km-status, .km-notes, .km-keep, details { display: none !important; }",
      async prep(page) {
        await click(page, "Kana");
        await page.locator("#new").click();
        await page.waitForTimeout(500);
        // lay six tiles along the middle row
        for (let col = 0; col < 6; col++) {
          await page.locator(".km-in-hand").first().click();
          await page.locator(".km-square").nth(3 * 7 + col).click();
          await page.waitForTimeout(100);
        }
      },
    },
  },
  { slug: "jisho", group: "Words and Japanese", line: "Japanese words and kanji, fetched as needed.", name: "Jisho", jp: "辞書", surface: { selector: "#grid", opaque: true } },
  { slug: "nanori", group: "Words and Japanese", line: "Japanese names for test data and stories.", name: "Nanori", jp: "名乗り", surface: { width: 620, opaque: true, async clip(page) {
        const b = await page.locator("#results").boundingBox();
        return { x: b.x, y: b.y, width: b.width, height: 420 };
      } } },
  { slug: "kamon-crests", group: "Words and Japanese", line: "Japanese family crests, drawn step by step.", name: "Kamon Crests", jp: "家紋", surface: { selector: "ul.grid", opaque: true, css: "ul.grid { width: 560px; grid-template-columns: repeat(4, 1fr) !important; padding: 10px !important; background: #f7f5f1; } ul.grid li:nth-child(n+13), .tile > :not(.pic) { display: none !important; }" } },
  {
    slug: "hyakumon", group: "Words and Japanese", line: "A gallery of Japanese family crests.", name: "Hyakumon", jp: "百紋", url: "https://hyakumon.com/",
    surface: { opaque: true, clip: () => ({ x: 0, y: 140, width: 1280, height: 620 }) },
  },
  { slug: "chizu", group: "Maps, dice and seeds", line: "Maps of the world and its countries.", name: "Chizu", jp: "地図", surface: { width: 620, selector: "#board" } },
  {
    slug: "hata", group: "Maps, dice and seeds", line: "The flags of every country and many regions.", name: "Hata", jp: "旗",
    surface: {
      selector: "#grid",
      // twelve flags without their captions, chosen so the card is not the start of the alphabet
      css: `#grid li:not(:has(${["JP", "CA", "BR", "GB", "DE", "KR", "ZA", "SE", "CH", "US", "IN", "NO"].map((c) => `[data-code="${c}"]`).join(",")})) { display: none !important; }
        #grid { grid-template-columns: repeat(4, 1fr) !important; } #grid .label { display: none !important; }
        #grid .tile, .fam-panel, .fam-panels { background: none !important; border: 0 !important; box-shadow: none !important; }`,
    },
  },
  { slug: "kuni", group: "Maps, dice and seeds", line: "Every country and region, by code or by name.", name: "Kuni", jp: "国", surface: { selector: "#find-answer", opaque: true } },
  { slug: "address-plus", group: "Maps, dice and seeds", line: "Parse, check and compare postal addresses.", name: "address-plus", jp: "アドレスプラス", surface: { selector: "#parse-answer", opaque: true } },
  {
    slug: "kamokamo", group: "Money and predictions", line: "Play-money prediction markets and stocks. Private beta.", name: "KamoKamo", jp: "カモカモ", url: "https://kamokamo.app/", privateCode: true,
    surface: { width: 1100, height: 750, opaque: true, clip: () => ({ x: 0, y: 0, width: 1100, height: 750 }) },
  },
  {
    slug: "kinshu", group: "Money and predictions", line: "Currencies, cash and where each is used.", name: "Kinshu", jp: "金種", noDemo: true,
    surface: { selector: "#s", html: picture("kinshu/main/tests/browser/demo.spec.ts-snapshots/cash-chromium-linux.png", 133, 319, 854, 418) },
  },
  {
    slug: "kane-money", group: "Money and predictions", line: "A currency converter for Mac, not yet released.", name: "Kane Money", jp: "カネマネー", privateCode: true, noLink: true,
    // a copy of the app's own screenshot, since its repository is private
    surface: { width: 1100, height: 800, opaque: true, selector: "#s", html: `<style>body { margin: 0; } img { display: block; }</style><img id="s" src="data:image/png;base64,${readFileSync(new URL("../assets/kane-money.png", import.meta.url), "base64")}">` },
  },
  { slug: "chikyu-earth", group: "Space", line: "A line-drawn globe that turns like the Earth.", name: "Chikyu Earth", jp: "地球", surface: { selector: "#earth" } },
  { slug: "wakusei-planets", group: "Space", line: "The Sun, planets and moons, drawn or mapped.", name: "Wakusei Planets", jp: "惑星", surface: { opaque: true, async clip(page) {
        const b = await page.locator("#main").boundingBox();
        return { x: b.x + b.width / 2 - 260, y: b.y + 60, width: 520, height: b.height - 120 };
      } } },
  { slug: "hoshi-stars", group: "Space", line: "Stars you can see, as data and sky charts.", name: "Hoshi Stars", jp: "星", surface: { selector: "svg#chart", opaque: true } },
  { slug: "uchusen-rockets", group: "Space", line: "Rockets as line drawings and in 3D.", name: "Uchusen Rockets", jp: "宇宙船", surface: { selector: "#hero", css: "kazoku-options-window { display: none !important; }" } },
  { slug: "taisen-brackets", group: "Sports", line: "Knockout brackets for any sport, as SVG.", name: "Taisen Brackets", jp: "対戦", surface: { selector: "#stage" } },
  { slug: "kyogijo-stadiums", group: "Sports", line: "Every sport's surface, drawn to scale.", name: "Kyogijo Stadiums", jp: "競技場", surface: { selector: "#felt" } },
  { slug: "dougu-sports", group: "Sports", line: "Balls, gear, trophies and crests, as SVG.", name: "Dougu Sports", jp: "道具", surface: { selector: "#case", css: "#case { display: flex !important; gap: 0 !important; width: max-content; } #case .case-play { display: none !important; } #case li, #case .case-stage { background: none !important; border: 0 !important; box-shadow: none !important; } #case .case-stage svg { width: 170px !important; height: 170px !important; } #case li { width: 170px !important; }" } },
  { slug: "senshu-jerseys", group: "Sports", line: "Jerseys, caps and helmets, front and back.", name: "Senshu Jerseys", jp: "選手", surface: { selector: "#stage", css: "#stage { background: none !important; border: 0 !important; box-shadow: none !important; }" } },
  { slug: "meigen-sports", group: "Sports", line: "Sports quotes and dates, checked to source.", name: "Meigen Sports", jp: "名言", surface: { width: 520, selector: ".today-panel", opaque: true, css: ".today-options, .today-main > :not(#today-facts):not(:first-child), #today-facts .tags { display: none !important; }" } },
  { slug: "korokoro", group: "Maps, dice and seeds", line: "Dice, with the exact odds of every throw.", name: "Korokoro", jp: "コロコロ", surface: { width: 620, selector: ".kk-felt", css: ".kk-mute, .kk-felt::before, .kk-felt::after, .kk-tray::before, .kk-tray::after { display: none !important; }" } },
  { slug: "tane", group: "Maps, dice and seeds", line: "Seeded random numbers: the same on every device.", name: "Tane", jp: "種", surface: { width: 620, selector: ".seed-box" } },
  { slug: "koyomi-calendars", group: "Pictures and UI", line: "Calendar pages, drawn as SVG.", name: "Koyomi Calendars", jp: "暦", surface: { opaque: true, async clip(page) {
        const b = await page.locator("#gallery").boundingBox();
        return { x: b.x, y: b.y, width: 560, height: 340 };
      } } },
  { slug: "hako-devices", group: "Pictures and UI", line: "Devices as line drawings and in 3D.", name: "Hako Devices", jp: "箱", surface: { selector: "#hero" } },
  { slug: "fuda-cards", group: "Pictures and UI", line: "Card frames with foil, stacks and wear.", name: "Fuda Cards", jp: "札", surface: { selector: "#card" } },
  { slug: "kazoku-ui", group: "Pictures and UI", line: "The interface parts these packages share.", name: "Kazoku UI", jp: "家族", surface: { selector: "#scene", opaque: true } },
  {
    slug: "michroma-jp", group: "Fonts", line: "A wide display font with Latin and kana.", name: "Microma JP", noDemo: true,
    surface: { selector: "#s", html: `<style>
      @font-face { font-family: M; src: url(${raw}/michroma-jp/main/fonts/MicromaJP-Regular.woff2); }
      body { margin: 0; } #s { display: inline-block; padding: 12px; font: 62px/1.5 M; color: ${TOKENS.ivory}; text-align: center; white-space: nowrap; }
    </style><div id="s">HORIZON<br>ホライズン<br>わくせい 0123</div>` },
  },
  {
    slug: "kamon-font", group: "Fonts", line: "Japanese family crests as a font.", name: "Kamon Font", jp: "家紋フォント", noDemo: true,
    surface: { selector: "#s", html: picture("kamon-font/main/e2e/demo.spec.ts-snapshots/crest-grid-chromium-linux.png", 25, 183, 696, 288) },
  },
];
