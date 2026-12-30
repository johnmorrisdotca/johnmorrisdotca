// Each package: its name, its Japanese name, and which part of its live demo is the play surface.
// `selector` is the element to photograph; `prep` gets the demo into a state worth showing.
import { readFileSync } from "node:fs";
import { TOKENS } from "./look.mjs";
import { breakdown } from "@johnmorrisdotca/kinshu/breakdown";
import { cad } from "@johnmorrisdotca/kinshu/cash/cad";

// For a repository with no live demo: part of a picture it has committed, as [left, top, width, height].
const raw = "https://raw.githubusercontent.com/johnmorrisdotca";
const picture = (path, x, y, w, h) =>
  `<style>body { margin: 0; } #s { width: ${w}px; height: ${h}px; overflow: hidden; border-radius: 14px; } img { display: block; margin: -${y}px 0 0 -${x}px; }</style><div id="s"><img src="${raw}/${path}"></div>`;

// Several pieces of one committed picture, side by side: the top left corner of each, then their size.
const tiles = (path, corners, w, h, columns, scale = 1) =>
  `<style>body { margin: 0; } #s { display: inline-grid; grid-template-columns: repeat(${columns}, ${w * scale}px); gap: 6px; padding: 8px; background: ${TOKENS.ivory}; border-radius: 14px; }
   .t { width: ${w}px; height: ${h}px; overflow: hidden; zoom: ${scale}; } img { display: block; }</style><div id="s">${corners.map(([x, y]) => `<div class="t"><img src="${raw}/${path}" style="margin: -${y}px 0 0 -${x}px"></div>`).join("")}</div>`;

// An amount of Canadian cash as the notes and coins that the package's breakdown gives for it.
const INK = { 10000: "#8a6a45", 5000: "#b2474a", 2000: "#3f7a58", 1000: "#6d568c", 500: "#3f6f9c" };
function cashHtml(cents) {
  const pieces = [...cad.notes.map((minor) => ({ minor, kind: "note" })), ...cad.coins.map((minor) => ({ minor, kind: "coin" }))];
  const drawn = breakdown(cents, pieces).flatMap((p) => Array(p.count).fill(p));
  return `<style>body { margin: 0; font-family: system-ui; } #s { width: 520px; padding: 4px; display: flex; flex-wrap: wrap; gap: 14px; justify-content: center; align-items: center; color: ${TOKENS.ivory}; }
    h2 { width: 100%; margin: 0; text-align: center; font-size: 46px; }
    .note { width: 156px; height: 76px; border-radius: 8px; border: 3px solid rgba(255,255,255,.65); display: flex; align-items: center; justify-content: center; font-size: 34px; font-weight: 700; }
    .coin { width: 76px; height: 76px; border-radius: 50%; background: #c9ccd0; border: 4px solid #e8eaec; box-sizing: border-box; display: flex; align-items: center; justify-content: center; font-size: 26px; font-weight: 700; color: ${TOKENS.ink}; }</style>
    <div id="s"><h2>$${(cents / 100).toFixed(2)}</h2>${drawn.map((p) => (p.kind === "note" ? `<div class="note" style="background:${INK[p.minor]}">$${p.minor / 100}</div>` : `<div class="coin">${p.minor}¢</div>`)).join("")}</div>`;
}

// The smallest rectangle around two elements of the page.
async function around(page, first, last) {
  await page.evaluate(() => scrollTo(0, 0));
  const a = await page.locator(first).boundingBox();
  const b = await page.locator(last).boundingBox();
  return { x: a.x, y: a.y, width: b.x + b.width - a.x, height: b.y + b.height - a.y };
}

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
    slug: "itsutsu", group: "Games", line: "Board games, puzzles and cards at your own pace. By invitation.", name: "Itsutsu", jp: "五つ", url: "https://itsutsu.com/",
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
  { slug: "hitotsu", group: "Games", line: "The colour-card shedding game, for two to eight.", name: "Hitotsu", jp: "一つ", surface: { width: 620, clip: (page) => around(page, "#table .ht-felt", "#table .ht-hand") } },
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
      width: 620, opaque: true,
      // the near corner of the board, so the pieces can be read
      clip: (page) => around(page, '.gj-cell[aria-label="1, 7"]', '.gj-cell[aria-label="5, 9"]'),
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
  { slug: "kazu", group: "Puzzles", line: "Sudoku and other grid logic puzzles.", name: "Kazu", jp: "数", surface: { selector: ".kzp-box" } },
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
    slug: "jirai", group: "Puzzles", line: "Minesweeper with no-guess boards.", name: "Jirai", jp: "地雷",
    surface: {
      opaque: true,
      clip: (page) => around(page, '.jr-cell[data-cell="20"]', '.jr-cell[data-cell="70"]'),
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
      width: 620, opaque: true,
      async clip(page) {
        const b = await page.locator("#board .kk-canvas").boundingBox();
        return { x: b.x + b.width * 0.14, y: b.y + b.height * 0.22, width: b.width * 0.72, height: b.height * 0.5 };
      },
      async prep(page) {
        await click(page, "Tube Sort");
        await page.waitForTimeout(500);
      },
    },
  },
  { slug: "houseki", group: "Puzzles", line: "Gem and stone matching puzzles.", name: "Houseki", jp: "宝石", surface: { width: 620, selector: ".full-board", async prep(page) {
        await page.getByRole("link", { name: /Gem Swap/ }).or(page.getByRole("button", { name: /Gem Swap/ })).first().click();
        await page.waitForTimeout(800);
      } } },
  { slug: "kyuubu", group: "Puzzles", line: "A turning cube from 2×2 to 7×7.", name: "Kyuubu", jp: "キューブ", surface: { selector: "#stage" } },
  {
    slug: "kumimoji", group: "Games", line: "The crossword tile race, in English and Japanese kana.", name: "Kumimoji", jp: "組み文字",
    surface: {
      width: 620, async clip(page) {
        await page.evaluate(() => scrollTo(0, 0));
        const board = await page.locator(".km-board").first().boundingBox();
        const hand = await page.locator(".km-hand").first().boundingBox();
        const top = board.y + board.height * 0.3;
        return { x: board.x + board.width * 0.18, y: top, width: board.width * 0.64, height: hand.y + hand.height - top };
      }, css: ".km-status, .km-notes, .km-keep, .km-controls, details { display: none !important; }",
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
  { slug: "jisho", group: "Japanese utilities", line: "Japanese words and kanji, fetched as needed.", name: "Jisho", jp: "辞書", surface: { selector: "#grid", opaque: true } },
  { slug: "bushu", group: "Japanese utilities", line: "Find a kanji by the parts it is made of.", name: "Bushu", jp: "部首", surface: {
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
  { slug: "hikidashi", group: "Japanese utilities", line: "A drawer of small Japanese text tools.", name: "Hikidashi", jp: "引き出し", surface: { width: 420, selector: "#wareki-answer", opaque: true } },
  { slug: "nanori", group: "Japanese utilities", line: "Japanese names for test data and stories.", name: "Nanori", jp: "名乗り", surface: { width: 620, opaque: true, async clip(page) {
        const b = await page.locator("#results").boundingBox();
        return { x: b.x, y: b.y, width: (b.width * 2) / 3, height: 205 };
      } } },
  {
    slug: "kirimoji", group: "Japanese utilities", line: "Japanese text split into words, with readings.", name: "Kirimoji", jp: "切り文字",
    // the example sentence, cut into words with furigana
    surface: { width: 760, opaque: true, async clip(page) {
      const b = await page.locator("#result").boundingBox();
      return { x: b.x - 14, y: b.y - 8, width: b.width + 26, height: b.height + 16 };
    } },
  },
  {
    slug: "darekana", group: "Japanese utilities", line: "Japanese family names looked up.", name: "Darekana", jp: "誰かな",
    // one name with its reading
    url: "https://johnmorrisdotca.github.io/darekana/?name=%E5%BE%B3%E5%B7%9D", home: "https://johnmorrisdotca.github.io/darekana/",
    surface: { width: 900, selector: "#facts > section, #facts > * > section", opaque: true, css: "#facts section { border: 0 !important; border-radius: 0 !important; }" },
  },
  {
    slug: "dokokana", group: "Japanese utilities", line: "A name found however it is typed.", name: "Dokokana", jp: "どこかな",
    // the search box with a slip in it, and the people it finds
    surface: { width: 620, opaque: true, css: "#examples, #examples ~ *:not(:has(#ours)) { display: none !important; }", async clip(page) {
      const box = await page.locator("#q").boundingBox();
      return { x: box.x - 8, y: box.y - 8, width: box.width + 16, height: 281 };
    } },
  },
  {
    slug: "kotoba", group: "Games", line: "Word games in English, French, German and Japanese.", name: "Kotoba", jp: "言葉",
    surface: {
      width: 560,
      // just the grid of guesses, a little loose
      async clip(page) {
        const b = await page.locator(".kt-grid").first().boundingBox();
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
  { slug: "kamon-crests", group: "Japanese design and crests", line: "Japanese family crests, drawn step by step.", name: "Kamon Crests", jp: "家紋", surface: { selector: "#s", html: tiles("kamon-crests/main/docs/images/construction-desk-light.webp", [[386, 12], [550, 12], [714, 12], [878, 12]], 164, 164, 2) } },
  {
    slug: "hyakumon", group: "Japanese design and crests", line: "A gallery of Japanese family crests.", name: "Hyakumon", jp: "百紋", url: "https://hyakumon.com/",
    surface: { opaque: true, clip: () => ({ x: 0, y: 140, width: 1280, height: 620 }) },
  },
  { slug: "chizu", group: "World and maps", line: "Countries with their provinces, states and regions.", name: "Chizu", jp: "地図", surface: { width: 900, selector: "#board svg.chizu", opaque: true, css: "#board svg.chizu .cz-land { stroke: #4b4a44 !important; stroke-width: 2px !important; } #board .czm-stage > :not(svg) { display: none !important; }", async prep(page) {
        await page.locator("select#map").selectOption("divisions:ca");
        await page.waitForTimeout(1500);
      } } },
  {
    slug: "hata", group: "World and maps", line: "The flags of every country and many regions.", name: "Hata", jp: "旗",
    surface: {
      selector: "#grid",
      // twelve flags without their captions, chosen so the card is not the start of the alphabet
      css: `#grid li:not(:has(${["JP", "CA", "BR", "GB", "DE", "KR", "ZA", "SE", "CH", "US", "IN", "NO"].map((c) => `[data-code="${c}"]`).join(",")})) { display: none !important; }
        #grid { grid-template-columns: repeat(4, 1fr) !important; } #grid .label { display: none !important; }
        #grid .tile, .fam-panel, .fam-panels { background: none !important; border: 0 !important; box-shadow: none !important; }`,
    },
  },
  { slug: "kuni", group: "World and maps", line: "Every country and region, by code or by name.", name: "Kuni", jp: "国", surface: {
      selector: "#card", opaque: true,
      // one country's codes and names, lettered large
      async prep(page) {
        await page.evaluate(() => {
          const [codes, english, japanese, own] = [...document.querySelectorAll("#find-answer dd")].map((dd) => dd.textContent);
          const [flag, ...code] = codes.split(" ");
          document.body.insertAdjacentHTML("afterbegin", `<div id="card" style="width:520px;padding:22px;background:#fffef9;color:#22231f;text-align:center;font-family:system-ui">
            <div style="font-size:74px;line-height:1.1">${flag}</div>
            <div style="font:700 40px/1.4 ui-monospace,monospace;color:#b2302f">${code.join(" ")}</div>
            <div style="font:600 36px/1.35 system-ui">${english} \u00b7 ${japanese}</div>
            <div style="font:500 24px/1.4 system-ui;color:#6f6a62">${own}</div></div>`);
        });
      },
    } },
  { slug: "address-plus", group: "World and maps", line: "Parse, check and compare postal addresses.", name: "Address Plus", jp: "アドレスプラス", surface: {
      selector: "#card", opaque: true,
      // the address as typed, then the parts the demo read out of it
      async prep(page) {
        await page.evaluate(() => {
          const part = Object.fromEntries([...document.querySelectorAll("#parse-answer dt")].map((dt) => [dt.querySelector("code").textContent, dt.nextElementSibling.textContent]));
          document.body.insertAdjacentHTML("afterbegin", `<div id="card" style="width:520px;padding:22px;background:#fffef9;color:#22231f;font:600 24px/1.35 system-ui">
            <div style="border:2px solid #b2302f;border-radius:10px;padding:12px 16px">1600 Pennsylvania Ave NW, Washington, DC 20500</div>
            <div style="text-align:center;font-size:30px;color:#b2302f">\u2193</div>
            <div style="display:flex;flex-wrap:wrap;gap:10px;justify-content:center">${["number", "street", "type", "suffix", "city", "state", "zip"].map((k) => `<span style="background:#ece7dc;border-radius:8px;padding:6px 12px;text-align:center"><small style="display:block;font:500 14px system-ui;color:#6f6a62">${k}</small>${part[k]}</span>`).join("")}</div></div>`);
        });
      },
    } },
  {
    slug: "kamokamo", group: "Money and predictions", line: "Play-money prediction markets and stocks. Private beta.", name: "KamoKamo", jp: "カモカモ", url: "https://kamokamo.app/", privateCode: true,
    surface: { width: 1100, height: 750, opaque: true, clip: () => ({ x: 0, y: 0, width: 1100, height: 695 }) },
  },
  {
    slug: "kinshu", group: "Money and predictions", line: "Currencies, cash and where each is used.", name: "Kinshu", jp: "金種", noDemo: true,
    surface: { selector: "#s", html: cashHtml(18505) } },
  {
    slug: "kane-money", group: "Money and predictions", line: "A currency converter for Mac, not yet released.", name: "Kane Money", jp: "金", privateCode: true, noLink: true,
    // a copy of the app's own screenshot, since its repository is private
    surface: { width: 1100, height: 800, opaque: true, selector: "#s", html: `<style>body { margin: 0; } img { display: block; }</style><img id="s" src="data:image/png;base64,${readFileSync(new URL("../assets/kane-money.png", import.meta.url), "base64")}">` },
  },
  { slug: "chikyu-earth", group: "Space", line: "A globe that turns like the Earth.", name: "Chikyu Earth", jp: "地球", surface: { selector: "#earth" } },
  { slug: "wakusei-planets", group: "Space", line: "The Sun, planets and moons, drawn or mapped.", name: "Wakusei Planets", jp: "惑星", surface: { selector: "#main", async prep(page) {
        await page.getByRole("button", { name: "Line", exact: true }).first().click();
        await page.waitForTimeout(1500);
      } } },
  { slug: "hoshi-stars", group: "Space", line: "Stars you can see, as data and sky charts.", name: "Hoshi Stars", jp: "星", surface: { selector: "svg#chart", opaque: true } },
  { slug: "uchusen-rockets", group: "Space", line: "Rockets as line drawings and in 3D.", name: "Uchusen Rockets", jp: "宇宙船", surface: { selector: "#hero", css: "kazoku-options-window { display: none !important; }", async prep(page) {
        await page.getByRole("button", { name: "Falcon Heavy", exact: true }).first().click();
        await page.waitForTimeout(2000);
      } } },
  { slug: "taisen-brackets", group: "Sports", line: "Knockout brackets for any sport, as SVG.", name: "Taisen Brackets", jp: "対戦", url: "https://johnmorrisdotca.github.io/taisen-brackets/?ex=poster", surface: { selector: "#stage" } },
  { slug: "kyogijo-stadiums", group: "Sports", line: "Fields, rinks, courts and ballparks, to scale.", name: "Kyogijo Stadiums", jp: "競技場", surface: { selector: "#felt" } },
  { slug: "dougu-sports", group: "Sports", line: "Balls, gear, trophies and crests, as SVG.", name: "Dougu Sports", jp: "道具", surface: { selector: "#case", css: "#case { display: flex !important; gap: 0 !important; width: max-content; } #case .case-play { display: none !important; } #case li, #case .case-stage { background: none !important; border: 0 !important; box-shadow: none !important; } #case .case-stage svg { width: 170px !important; height: 170px !important; } #case li { width: 170px !important; }" } },
  { slug: "senshu-jerseys", group: "Sports", line: "Jerseys, caps and helmets, front and back.", name: "Senshu Jerseys", jp: "選手", surface: { selector: "#stage", css: "#stage { background: none !important; border: 0 !important; box-shadow: none !important; }" } },
  { slug: "meigen-sports", group: "Sports", line: "Sports quotes and on-this-day history, sourced.", name: "Meigen Sports", jp: "名言", surface: { width: 520, selector: ".today-panel", opaque: true, css: ".today-options, .today-main > :not(#today-facts):not(:first-child), #today-facts .tags { display: none !important; }" } },
  { slug: "korokoro", group: "Dice and seeds", line: "Dice, with the exact odds of every throw.", name: "Korokoro", jp: "コロコロ", surface: { width: 620, selector: ".kk-felt", css: ".kk-mute, .kk-felt::before, .kk-felt::after, .kk-tray::before, .kk-tray::after { display: none !important; }" } },
  { slug: "tane", group: "Dice and seeds", line: "Seeded random numbers: the same on every device.", name: "Tane", jp: "種", surface: { width: 620, selector: ".seed-box" } },
  { slug: "koyomi-calendars", group: "Pictures and UI", line: "Calendar pages, drawn as SVG.", name: "Koyomi Calendars", jp: "暦", surface: { opaque: true, async clip(page) {
        const b = await page.locator("#gallery").boundingBox();
        return { x: b.x, y: b.y, width: 560, height: 305 };
      } } },
  { slug: "hako-devices", group: "Pictures and UI", line: "Devices as line drawings and in 3D.", name: "Hako Devices", jp: "箱", surface: { selector: "#hero" } },
  { slug: "tatemono-towers", group: "Pictures and UI", line: "Real towers and buildings, to scale.", name: "Tatemono Towers", jp: "建物", surface: { width: 1280, height: 900, opaque: true, async clip(page) {
        await page.locator("#tab-line-up").click();
        await page.waitForTimeout(1000);
        return { x: 300, y: 372, width: 812, height: 403 };
      } } },
  { slug: "fuda-cards", group: "Pictures and UI", line: "Card frames with foil, stacks and wear.", name: "Fuda Cards", jp: "札", surface: { selector: "#card" } },
  { slug: "kazoku-ui", group: "Pictures and UI", line: "The interface parts these packages share.", name: "Kazoku UI", jp: "家族", surface: { width: 440, selector: "#controls", opaque: true } },
  {
    slug: "sumilabu-client", group: "Developer tools", line: "A typed client for the SumiLabu ticket board.", name: "SumiLabu Client", jp: "スミラブ・クライアント", jpSize: 19,
    // the README's own example: a claim the board refuses, and the reason it gives
    surface: { selector: "#s", html: `<style>body { margin: 0; } #s { display: inline-block; padding: 26px 28px; border-radius: 14px; background: ${TOKENS.ink}; color: ${TOKENS.ivory}; font: 24px/1.9 ui-monospace, Menlo, monospace; white-space: pre; } b { color: #e8a15c; } i { font-style: normal; color: #9ccfae; }</style><div id="s">await board.<i>claim</i>("MY-APP-12", "Ann")
{ ok: <b>false</b>, reason: <b>"held"</b> }
<b>MY-APP-12 is held by Ben.</b></div>` },
  },
  {
    slug: "rest-in-pieces", group: "Developer tools", line: "Fake REST API data, real places, error drills.", name: "REST in Pieces",
    repo: "https://github.com/spxis/rest-in-pieces", url: "https://spxis.github.io/rest-in-pieces/",
    // the people in the package's own thumbnail
    surface: { opaque: true, selector: "#s", html: `<style>body { margin: 0; } #s { width: 440px; height: 248px; overflow: hidden; border-radius: 14px; } img { display: block; margin: -50px 0 0 -228px; }</style><div id="s"><img src="https://raw.githubusercontent.com/spxis/rest-in-pieces/main/docs/images/thumbnail.png"></div>` },
  },
  {
    slug: "ludishtein", group: "Developer tools", line: "Did you mean? The closest word in a long list.", name: "Ludishtein", jp: "ルーディシュタイン", jpSize: 19,
    // the search field and its answer, without the timing under it
    surface: { width: 760, opaque: true, async clip(page) {
      const field = await page.locator("#marks").boundingBox();
      const words = await page.locator("#suggestions").boundingBox();
      return { x: field.x - 14, y: field.y - 14, width: field.width + 28, height: words.y + words.height - field.y + 28 };
    } },
  },
  {
    slug: "korasiku", group: "Developer tools", line: "Many names found in one text, typos too.", name: "Korasiku", jp: "コラシック",
    surface: { width: 760, selector: "#marks", opaque: true },
  },
  {
    slug: "michroma-jp", group: "Fonts", line: "A wide display font with Latin and kana.", name: "Microma JP", jp: "ミクロマ",
    surface: { selector: "#s", html: `<style>
      @font-face { font-family: M; src: url(${raw}/michroma-jp/main/fonts/MicromaJP-Regular.woff2); }
      body { margin: 0; } #s { display: inline-block; padding: 12px; font: 62px/1.5 M; color: ${TOKENS.ivory}; text-align: center; white-space: nowrap; }
    </style><div id="s">HORIZON<br>ホライズン<br>わくせい 0123</div>` },
  },
  {
    slug: "asanova", group: "Fonts", line: "Single-case display lettering, Latin and kana.", name: "Asanova", jp: "アサノヴァ",
    // the Regular block of the package's own weight specimen
    surface: { opaque: true, selector: "#s", html: `<style>body { margin: 0; } #s { width: 712px; height: 264px; overflow: hidden; border-radius: 14px; } img { display: block; width: 1200px; margin: -142px 0 0 -44px; }</style><div id="s"><img src="${raw}/asanova/v1.1.0/specimens/Asanova-Weights.png"></div>` },
  },
  {
    slug: "dotastra", group: "Fonts", line: "An alphabet of bars and round dots.", name: "Dotastra", jp: "ドタストラ",
    surface: { opaque: true, selector: "#s", html: `<style>body { margin: 0; } #s { width: 712px; height: 290px; overflow: hidden; border-radius: 14px; } img { display: block; width: 712px; }</style><div id="s"><img src="${raw}/dotastra/main/docs/images/thumbnail.png"></div>` },
  },
  {
    slug: "kamon-font", group: "Fonts", line: "Japanese family crests as a font.", name: "Kamon Font", jp: "家紋フォント",
    surface: { selector: "#s", html: tiles("kamon-font/main/e2e/demo.spec.ts-snapshots/crest-grid-chromium-linux.png", [[78, 198], [255, 198], [431, 198], [607, 198], [78, 346], [255, 346], [431, 346], [607, 346]], 62, 60, 4, 2) } },
  {
    slug: "moji-editor", group: "Fonts", line: "A glyph editor for fonts drawn from code.", name: "Moji Editor", jp: "文字エディター",
    // the canvas in the editor's own README picture
    surface: { opaque: true, selector: "#s", html: `<style>body { margin: 0; } #s { width: 848px; height: 460px; overflow: hidden; border-radius: 14px; } img { display: block; width: 1440px; margin: -165px 0 0 -262px; }</style><div id="s"><img src="${raw}/moji-editor/main/docs/images/editor.png"></div>` },
  },
];
