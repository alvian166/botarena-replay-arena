// BotArena — a replayable sealed-bid duel arena for autonomous bots.
// Hand-in program (Node 22, standard library only, plus the vendored
// make.fun dossier library). It copies this directory's game/ and
// screenshots/ folders to the output directory and writes dossier.json
// there with buildDossier, exactly as the kit's starter hands in.
//
// The app itself is game/index.html: one static offline file with the
// sealed-bid engine (30 orders, capacity 24, cost 3 per unit, lowest
// valid bid wins, seats swapped for leg 2), six deterministic bots, a
// live arena, seed replay with a duel-log hash, a round-robin
// leaderboard, version comparison on identical opponents and seeds,
// and a developer screen with the bot interface and JSON log
// export/import. Open game/index.html in a desktop browser to play.
//
// Outside the grader's container, MAKEFUN_OUTPUT_DIR (or OUTPUT_DIR)
// stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier, DossierError, type DossierCaps } from "./vendor/makefun-game.ts";

const here = fileURLToPath(new URL(".", import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? process.env.OUTPUT_DIR ?? "/output";

mkdirSync(out, { recursive: true });
cpSync(join(here, "game"), join(out, "game"), { recursive: true });
mkdirSync(join(out, "screenshots"), { recursive: true });
if (existsSync(join(here, "screenshots"))) {
  cpSync(join(here, "screenshots"), join(out, "screenshots"), { recursive: true });
}

// The competition gate's caps: four screenshots of at most 256 KiB each,
// the game tree within its file, byte and path limits, and the dossier
// text budget the library shapes the summary to.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  const dossier = buildDossier(out, caps);
  writeFileSync(join(out, "dossier.json"), dossier);
  console.log("BotArena dossier written to " + join(out, "dossier.json"));
} catch (err) {
  if (err instanceof DossierError) {
    console.error("BotArena dossier refused: " + err.message);
    process.exitCode = 1;
  } else {
    throw err;
  }
}
