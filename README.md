# BotArena — a replayable duel arena for autonomous bots

[![make.fun · u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b](https://make.fun/badge/u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b.svg)](https://make.fun/bounty/u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b?utm_source=github&utm_medium=readme&utm_campaign=u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b)
[![rank](https://make.fun/badge/u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b/alvian166/botarena-replay-arena/rank.svg)](https://make.fun/bounty/u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b)
[![reward](https://make.fun/badge/u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b/alvian166/botarena-replay-arena/reward.svg)](https://make.fun/bounty/u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b?utm_source=github&utm_medium=readme&utm_campaign=u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b)

Two bot strategies bid on delivery orders in sealed-bid duels. Watch a duel
live, replay any loss order by order to see exactly why each bid won or lost,
run a round-robin leaderboard, and compare two versions of your own bot on
identical tasks. Everything is deterministic: the same seed and the same two
bots always produce exactly the same duel log, verified by a short log hash
shown on screen.

Built for the make.fun bounty
[Build BotArena: a replayable duel arena for autonomous bots](https://make.fun/bounty/u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b)
($28).

## How to open

No build step, no server, no network. Open **`game/index.html`** in desktop
Chrome (double-click it, or `File → Open`). The whole app — engine, bots,
screens — is that one static file; it makes zero network requests and works
fully offline.

## The discipline: sealed-bid delivery orders

- A duel has exactly **30 delivery orders**. Each needs **1–5 capacity units**
  and pays at most **8–28 points** (its ceiling).
- Both bots start each leg with **24 capacity**. Carrying an order costs
  **3 points per unit** (`cost = 3 × size`).
- For every order, both bots submit a **hidden integer bid** or **pass**,
  simultaneously — neither sees the other's bid.
- A bid is valid only if it is **above cost**, **at or below the ceiling**,
  and the bot has **enough capacity left**. Invalid bids are recorded with
  the reason and treated as a pass.
- The **lowest valid bid wins**; an exact tie goes to the bot in **seat 0**
  (seat priority).
- The winner spends the order's size in capacity and earns **bid − cost**
  points. The loser spends and earns nothing.
- The same 30 orders are then played again with **seats swapped** and fresh
  capacity, so tie priority is shared. Higher total score wins; equal totals
  draw.

## Screens

1. **Arena / Live duel** — choose Bot A, Bot B and a seed; play, pause, step
   forward and back (or scrub) through all 60 orders. Both bids, the winner,
   capacity left and running score are visible at every step, with a plain
   explanation of why the order went the way it did.
2. **Replay** — rebuild a duel from its seed alone and step through every
   order, with the seed and the **log hash** readable at the top and a full
   order-by-order log table. Reload it: the hash is identical every time.
3. **Leaderboard** — round-robin: every bot plays every other bot on five
   league seeds, both seats (each duel already swaps seats). Win = 3 points,
   draw = 1, with W/D/L, average score, average conceded and average diff.
4. **Version comparison** — pick version X and version Y; both face the
   **same 3 opponents** on the **same seeds**. See the total-score diff,
   per-opponent diffs and W/D/L, plus a table of **every changed order**
   (bid or winner) between the two versions.
5. **Developer** — the bot interface, a live custom-bot editor, and JSON
   export/import of the full duel log (hash re-verified on import).

Deep links work too, e.g. `game/index.html#screen=replay&seed=arena-001&step=17`.

## Built-in bots (all deterministic)

| Bot | Style |
|---|---|
| **Sprint** | Volume at any price: always bids `cost + 1`. Wins almost everything — until its 24 capacity runs dry. |
| **Marge** | Margin hunter: only bids when headroom ≥ 6, then asks ~55% of it. Capacity lasts; volume suffers. |
| **Taktik v1** | Adaptive: cheap on small orders, raises margin as capacity gets scarce, snipes `cost + 1` in the final five orders. |
| **Taktik v2** | Tuned successor: skips fat low-headroom orders, prices the opponent's scarcity too, endgame one order earlier. Compare v1 → v2 on the comparison screen (+35 over the default test, but −56 against Marge — the diff table shows why). |
| **Zufall-fix** | Fixed-seed chaos: passes 15% of profitable orders, otherwise bids a pseudo-random margin. Looks random, replays identically. |
| **Balance** | Steady middle: `cost + 3` on everything it can carry, `cost + 1` when the ceiling is tight. |

## Bot interface

A bot is one JavaScript function: `state → integer bid | null` (pass).

```js
function myBot(state) {
  // state = {
  //   seed, leg (1|2), orderIndex (0..29), ordersRemaining,
  //   order: { size, ceiling, cost },   // cost = 3 * size
  //   capacitySelf, capacityOpponent,   // units left this leg (start: 24)
  //   scoreSelf, scoreOpponent,         // running duel totals
  //   seat,                             // 0 = tie priority, 1 = challenger
  //   history,                          // past steps of this leg (public)
  //   random()                          // deterministic, seeded per bot+order
  // }
  const { size, ceiling, cost } = state.order;
  if (size > state.capacitySelf) return null;  // cannot carry it
  if (ceiling <= cost) return null;            // no profitable bid exists
  return Math.min(ceiling, cost + 2);          // bid cost + 2
}
```

Rules for bots:

- Return an **integer** bid with `cost < bid ≤ ceiling`, or `null` to pass.
  Anything else is recorded as invalid (with the reason) and counts as a pass.
- Be **deterministic**: use `state.random()` for randomness (it is seeded per
  seed + bot + leg + order), never `Math.random()` — otherwise your duels
  will not replay to the same hash.
- You never see the opponent's current bid; `history` only contains past,
  already-resolved orders.

The full duel log can be exported as JSON from the Developer screen
(seed, orders, every bid, winner, reason, capacities, scores, hash) and
re-imported for inspection; the hash is recomputed on import, so a tampered
log is detected. Programmatically, `window.BotArena` exposes `runDuel`,
`ordersForSeed`, `hashLog`, `compareVersions` and the bot registry.

## Add your own bot

**Quick way (no file editing):** open the **Developer** screen, paste a
function body, press *Register as “Custom” bot*, then pick **Custom** in the
Arena, Replay, Leaderboard or comparison screens.

**Permanent way:** add an entry to the `BOTS` registry in `game/index.html`:

```js
"MyBot": {
  description: "MyBot — one line on its style, shown in the Arena.",
  bid(state) {
    const { size, ceiling, cost } = state.order;
    if (size > state.capacitySelf || ceiling <= cost) return null;
    return Math.min(ceiling, cost + 2);
  }
}
```

It immediately appears in every bot picker, the round-robin leaderboard and
version comparison. To compare two versions of your bot, register both
(e.g. `MyBot v1`, `MyBot v2`) and use the Version comparison screen — same
opponents, same seeds, diff and changed orders included.

## Determinism

Orders come from the seed alone (xmur3 + mulberry32 PRNG); bot randomness is
seeded per bot and order; the log hash is FNV-1a 64-bit over the canonical
JSON log. Example: seed `arena-001`, Sprint vs Taktik v2 →
Taktik v2 wins 122–20, log hash `d28cea8244bdc695` — on every machine, every
reload.

## Build / dossier

`main.ts` (Node 22, standard library only) copies `game/` and
`screenshots/` to `/output` and writes `dossier.json` there with the
vendored make.fun library in `vendor/makefun-game.ts`:

```sh
node main.ts                              # writes to /output
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Screenshots

- `screenshots/01-arena-live.png` — live duel mid-play, seed + log hash readable
- `screenshots/02-replay-order.png` — replay stopped on a specific order, with why it was won/lost
- `screenshots/03-leaderboard.png` — round-robin leaderboard
- `screenshots/04-version-compare.png` — Taktik v1 vs v2 comparison with changed orders

## License

MIT — see [LICENSE](LICENSE).
