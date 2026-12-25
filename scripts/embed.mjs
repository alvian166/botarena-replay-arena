// Regenerates ../main.ts with game/index.html and screenshots/*.png embedded
// (base64), so main.ts is self-contained even if run on its own.
// Usage: node scripts/embed.mjs
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const gameHtml = readFileSync(join(root, "game", "index.html"));
const shots = readdirSync(join(root, "screenshots"))
  .filter((f) => f.endsWith(".png"))
  .sort()
  .map((name) => ({ name, b64: readFileSync(join(root, "screenshots", name)).toString("base64") }));

const chunk = (s) => s.match(/.{1,100}/g).map((c) => `  "${c}"`).join(" +\n");

const main = `// BotArena build entry (Node 22, no dependencies).
// Writes game/, screenshots/ and dossier.json to /output
// (override with OUTPUT_DIR; falls back to ./output if /output is unwritable).
// Sibling game/ + screenshots/ files are preferred when present; embedded
// copies below make this file self-contained. Regenerate the embedded copies
// after changing the app or screenshots:  node scripts/embed.mjs
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const EMBEDDED_GAME_B64: string =
${chunk(gameHtml.toString("base64"))};

const EMBEDDED_SCREENSHOTS: Record<string, string> = {
${shots.map((s) => `  "${s.name}":\n${chunk(s.b64)}`).join(",\n")}
};

const here: string = dirname(fileURLToPath(import.meta.url));

function pickOutputDir(): string {
  const wanted: string = process.env.OUTPUT_DIR ?? "/output";
  try {
    mkdirSync(wanted, { recursive: true });
    return wanted;
  } catch {
    const fallback: string = join(process.cwd(), "output");
    mkdirSync(fallback, { recursive: true });
    return fallback;
  }
}

function siblingOrEmbedded(siblingPath: string, embeddedB64: string): Buffer {
  if (existsSync(siblingPath)) return readFileSync(siblingPath);
  return Buffer.from(embeddedB64, "base64");
}

const outDir: string = pickOutputDir();
mkdirSync(join(outDir, "game"), { recursive: true });
mkdirSync(join(outDir, "screenshots"), { recursive: true });

interface WrittenFile { path: string; bytes: number; sha256: string }
const written: WrittenFile[] = [];
function writeOut(relPath: string, data: Buffer): void {
  writeFileSync(join(outDir, relPath), data);
  written.push({
    path: relPath,
    bytes: data.length,
    sha256: createHash("sha256").update(data).digest("hex"),
  });
}

writeOut(
  join("game", "index.html"),
  siblingOrEmbedded(join(here, "game", "index.html"), EMBEDDED_GAME_B64),
);
for (const [name, b64] of Object.entries(EMBEDDED_SCREENSHOTS)) {
  writeOut(join("screenshots", name), siblingOrEmbedded(join(here, "screenshots", name), b64));
}

const dossier = {
  name: "BotArena",
  title: "BotArena - a replayable duel arena for autonomous bots",
  bounty: {
    id: "u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b",
    url: "https://make.fun/bounty/u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b",
    rewardUsd: 28,
  },
  summary:
    "Static offline browser app: two deterministic bot strategies play sealed-bid " +
    "delivery duels (30 orders, size 1-5, ceiling 8-28, capacity 24, cost 3/unit, " +
    "lowest valid bid wins, seat priority on ties, seats swapped for leg 2). " +
    "Live arena, seed replay with log hash, round-robin leaderboard, version " +
    "comparison on identical opponents/seeds, developer bot interface with " +
    "JSON duel-log export/import.",
  howToOpen:
    "Open game/index.html in desktop Chrome. No build step, no server, no network requests.",
  rules: {
    ordersPerDuel: 30,
    orderSizeRange: [1, 5],
    orderCeilingRange: [8, 28],
    startCapacityPerLeg: 24,
    costPerUnit: 3,
    bid: "hidden integer or pass; valid only if cost < bid <= ceiling and capacity suffices",
    winner: "lowest valid bid; exact tie goes to seat 0; winner spends size capacity, earns bid - cost",
    legs: "same 30 orders twice, seats swapped, fresh capacity; higher total wins",
  },
  bots: ["Sprint", "Marge", "Taktik v1", "Taktik v2", "Zufall-fix", "Balance"],
  screens: [
    "Arena / live duel (choose A/B/seed, play, pause, step forward/back)",
    "Replay from seed (step every order, why won/lost, seed + log hash)",
    "Leaderboard (round-robin, both seats, W/D/L, 3/1 points, average score)",
    "Version comparison (X vs Y, same 3 opponents, same seeds, diff + changed orders)",
    "Developer (bot interface state -> bid/pass, custom bot, JSON log export/import)",
  ],
  determinism: {
    guarantee: "Same seed + same two bots always produce exactly the same duel log and hash.",
    example: {
      seed: "arena-001",
      botA: "Sprint",
      botB: "Taktik v2",
      result: "Taktik v2 wins 122-20",
      logHash: "d28cea8244bdc695",
    },
  },
  screenshots: Object.keys(EMBEDDED_SCREENSHOTS).map((n) => join("screenshots", n)),
  files: written,
  license: "MIT",
};

writeFileSync(join(outDir, "dossier.json"), JSON.stringify(dossier, null, 2) + "\\n");
console.log("BotArena dossier written to " + outDir);
for (const f of written) console.log("  " + f.path + " (" + f.bytes + " bytes, sha256 " + f.sha256.slice(0, 12) + "...)");
console.log("  dossier.json");
`;

writeFileSync(join(root, "main.ts"), main);
console.log("main.ts regenerated:", main.length, "chars,", shots.length, "screenshots embedded");
