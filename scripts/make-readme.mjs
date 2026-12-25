// Writes README.md from the package list, so a name or a line is said once. Run: pnpm readme
import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { PACKAGES } from "./packages.mjs";
import "./check-listed.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const gh = "https://github.com/johnmorrisdotca";
const pages = "https://johnmorrisdotca.github.io";
const repoOf = (p) => p.repo ?? `${gh}/${p.slug}`;
const urlOf = (p) => (p.noDemo ? repoOf(p) : (p.url ?? `${pages}/${p.slug}/`));

// Pictures are inline, not in a table: GitHub draws table borders and stripes, and a
// fixed width lets three sit in a row on a desk and one on a phone.
const SIZE = 268;
const picture = (p) => {
  const img = `<img src="cards/${p.slug}.jpg" width="${SIZE}" alt="${p.name}${p.jp ? ` ${p.jp}` : ""}: ${p.line}${p.noLink ? "" : p.noDemo ? " Open its code." : p.url && !p.repo ? " Open the site." : " Open the demo."}">`;
  return p.noLink ? img : `<a href="${urlOf(p)}">${img}</a>`;
};

const uses = (...slugs) => slugs.map((s) => `<a href="${gh}/${s}">${PACKAGES.find((p) => p.slug === s).name}</a>`);
const list = (names) => `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`;
const NOTES = {
  "Japanese design and crests": `The crests are also a font: <a href="${gh}/kamon-font">Kamon Font</a>, under <a href="#fonts">Fonts</a>.`,
  "Money and predictions": `KamoKamo is built on ${list(uses("kinshu", "hata", "kuni", "kazoku-ui"))}; Kane Money on ${list(uses("kinshu", "hata", "kuni", "chizu"))}.`,
};

const GROUPS = ["Games", "Puzzles", "Dice and seeds", "Japanese utilities", "Japanese design and crests", "World and maps", "Money and predictions", "Space", "Sports", "Pictures and UI", "Developer tools", "Fonts"];
const stray = PACKAGES.find((p) => !GROUPS.includes(p.group));
if (stray) throw new Error(`${stray.slug} is in no section`);

// Three to a row, and two and two at the end where one card would be left alone.
const rows = (items) => {
  const out = [];
  for (let i = 0; i < items.length; ) {
    const n = items.length - i === 4 ? 2 : 3;
    out.push(items.slice(i, (i += n)));
  }
  return out;
};
const section = (title) => {
  const list = PACKAGES.filter((p) => p.group === title);
  const code = list.filter((p) => !p.privateCode).map((p) => `<a href="${repoOf(p)}">${p.name}</a>`).join(" · ");
  return `## ${title}

${rows(list).map((row) => `<p align="center">\n${row.map(picture).join("&ensp;\n")}\n</p>`).join("\n")}

<p align="center"><sub>Code: ${code}</sub></p>
${NOTES[title] ? `\n<p align="center"><sub>${NOTES[title]}</sub></p>\n` : ""}`;
};

const readme = `<picture>
  <source media="(prefers-color-scheme: dark) and (max-width: 600px)" srcset="banner/banner-narrow-dark.png">
  <source media="(prefers-color-scheme: light) and (max-width: 600px)" srcset="banner/banner-narrow-light.png">
  <source media="(prefers-color-scheme: dark)" srcset="banner/banner-dark.png">
  <img src="banner/banner-light.png" alt="Open-source packages for the web. Games, Japanese, maps, space, sports, money and fonts." width="100%">
</picture>

Small open-source packages for the web: games and puzzles, Japanese language tools and family crests, maps, space, sports, money, pictures, developer tools and fonts. Click a picture to open its demo or site; one with no demo opens its code, and an app not yet released has no link. Most packages install from npm as \`@johnmorrisdotca/<name>\` (a few of the newest are not there yet). Many have Japanese names, and each README says what its name means. Some of the games are played on [itsutsu.com](https://itsutsu.com).

${GROUPS.map(section).join("\n")}
## Under the hood

Most packages are small, with few or no runtime dependencies, tests, a demo to try, and both English and Japanese. Where there are rules to run, as in the games, they are pure: every move makes a new state, so a game can be saved as text, replayed, and checked on a server. The code is MIT licensed; fonts, and data from elsewhere, keep their own licences, stated in their repositories.

<sub>The pictures are made from the live demos (or, where there is none, from the package's own files) by [\`scripts/\`](scripts) (\`pnpm cards\`, \`pnpm banner\`), so they can be remade when a demo changes. Lettering is Geist and Zen Old Mincho, both under the SIL Open Font License.</sub>
`;
writeFileSync(join(root, "README.md"), readme);
console.log("README.md written");
