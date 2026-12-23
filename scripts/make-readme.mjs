// Writes README.md from the package list, so a name or a line is said once. Run: pnpm readme
import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { PACKAGES } from "./packages.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const gh = "https://github.com/johnmorrisdotca";
const pages = "https://johnmorrisdotca.github.io";
const repoOf = (p) => `${gh}/${p.slug}`;
const urlOf = (p) => (p.noDemo ? repoOf(p) : (p.url ?? `${pages}/${p.slug}/`));

// Pictures are inline, not in a table: GitHub draws table borders and stripes, and a
// fixed width lets three sit in a row on a desk and one on a phone.
const SIZE = 268;
const picture = (p) => {
  const img = `<img src="cards/${p.slug}.jpg" width="${SIZE}" alt="${p.name}${p.jp ? ` ${p.jp}` : ""}: ${p.line}${p.noLink ? "" : p.noDemo ? " Open its code." : " Open the demo."}">`;
  return p.noLink ? img : `<a href="${urlOf(p)}">${img}</a>`;
};

const uses = (...slugs) => slugs.map((s) => `<a href="${gh}/${s}">${PACKAGES.find((p) => p.slug === s).name}</a>`);
const list = (names) => `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`;
const NOTES = {
  "Money and predictions": `KamoKamo is built on ${list(uses("kinshu", "hata", "kuni", "kazoku-ui"))}; Kane Money on ${list(uses("kinshu", "hata", "kuni", "chizu"))}.`,
};

const groups = [...new Set(PACKAGES.map((p) => p.group))];
const section = (title) => {
  const list = PACKAGES.filter((p) => p.group === title);
  const code = list.filter((p) => !p.privateCode).map((p) => `<a href="${repoOf(p)}">${p.name === "itsutsu.com" ? "its code" : p.name}</a>`).join(" · ");
  return `## ${title}

<p align="center">
${list.map(picture).join("\n&ensp;")}
</p>

<p align="center"><sub>Code: ${code}</sub></p>
${NOTES[title] ? `\n<p align="center"><sub>${NOTES[title]}</sub></p>\n` : ""}`;
};

const readme = `<picture>
  <source media="(prefers-color-scheme: dark) and (max-width: 600px)" srcset="banner/banner-narrow-dark.png">
  <source media="(prefers-color-scheme: light) and (max-width: 600px)" srcset="banner/banner-narrow-light.png">
  <source media="(prefers-color-scheme: dark)" srcset="banner/banner-dark.png">
  <img src="banner/banner-light.png" alt="Games, puzzles, words, maps, sports and space for the web. Small open-source packages, most with a demo to try and no dependencies, in English and Japanese." width="100%">
</picture>

Click a picture to open its demo; one with no demo opens its code, and an app not yet released has no link. Each library installs from npm as \`@johnmorrisdotca/<name>\` (the fonts are not on npm yet), and its README says what its Japanese name means. Many are the games and tools of [itsutsu.com](https://itsutsu.com), taken out so anyone can use them; the rest are made the same way.

${groups.map(section).join("\n")}
## Under the hood

Rules are pure: every move makes a new state and changes nothing it was given, so a game can be saved as text, replayed, and checked on a server. Deals are seeded: the same seed gives the same game in every browser. The code is MIT licensed; fonts, and data from elsewhere, keep their own licences, stated in their repositories.

Also here: [SumiLabu](${gh}/sumilabu), MicroPython firmware and a telemetry dashboard for e-ink clocks.

<sub>The pictures are made from the live demos (or, where there is none, from the package's own files) by [\`scripts/\`](scripts) (\`pnpm cards\`, \`pnpm banner\`), so they can be remade when a demo changes. Lettering is Geist and Zen Old Mincho, both under the SIL Open Font License.</sub>
`;
writeFileSync(join(root, "README.md"), readme);
console.log("README.md written");
