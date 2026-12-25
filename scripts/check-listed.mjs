// Stops the README being written while a public repository or a published package has no card.
// Needs the GitHub CLI, signed in, and the network.
import { execFileSync } from "node:child_process";
import { PACKAGES } from "./packages.mjs";

// Public, and on purpose not on the page: name, then why.
const LEFT_OUT = {
  ".github": "the community files the packages share",
  johnmorrisdotca: "this page",
  "johnmorrisdotca.github.io": "the front page of the package sites",
  "hotaru-releases": "downloads only, no code",
  "moji-editor": "only a licence in it so far",
  "spx-stats": "an app, not a package",
  "spxis.github.io": "a web address, not a package",
  inkyframe: "a program for one device, not a package",
  "droid-factory": "an old exercise",
  rpi: "an old exercise",
  "xui-bootstrap": "an old style guide",
  battleship: "an old exercise",
  jsjudo: "an old exercise",
  "alpine-node-beanstack": "an old exercise",
  beanstack: "an old exercise",
};

// forks are not ours, so --source leaves them out
const repos = ["johnmorrisdotca", "spxis"].flatMap((owner) =>
  JSON.parse(execFileSync("gh", ["repo", "list", owner, "--visibility", "public", "--source", "--limit", "500", "--json", "name"], { encoding: "utf8" })),
);
const found = await (await fetch("https://registry.npmjs.org/-/v1/search?text=@johnmorrisdotca&size=250")).json();
const published = found.objects.map((o) => o.package.name).filter((name) => name.startsWith("@johnmorrisdotca/"));
if (!repos.length || !published.length) throw new Error("The list of repositories or of npm packages came back empty.");

const listed = new Set([...PACKAGES.map((p) => p.slug), ...Object.keys(LEFT_OUT)]);
const missing = [...new Set([...repos.map((r) => r.name), ...published.map((name) => name.split("/")[1])])].filter((name) => !listed.has(name));
if (missing.length) throw new Error(`No card, and not in the left-out list of scripts/check-listed.mjs: ${missing.join(", ")}`);
console.log(`${repos.length} public repositories and ${published.length} npm packages are all accounted for`);
