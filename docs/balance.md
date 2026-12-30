# Last Circle playtest log

## First expansion

**Priority 1 — Bots rarely upgrade.** At the end of the sampled windows, 311/360 participants in the previous build and 313/360 in the expanded build had the base pistol active. These counts include dead characters. Bots ignore chests, and match generation removes 90% of floor weapons. A bot can also keep chasing a dropped starter pistol it cannot auto-equip. Test regular chest access and ignoring redundant weapons before judging weapon popularity from bot eliminations.

**Priority 1 — Legendary Sniper one-shot threshold.** A normal hit does 108 damage. All 300 stationary trials ended on the first shot. Check armored targets and moving opponents before changing damage. The exact ID checks in player aiming and camera code also exclude rarity variants from the base sniper's extra range and zoom.

**Priority 2 — Close-range role.** At 80 units the Double Barrel took 2.57 seconds versus 0.97 for the pump. Its pellet spread often forces a reload. Test tighter spread at 40–100 units first. Crossbow also has a long wait because automatic reload starts after cooldown.

**Priority 2 — Exotic value depends on distance.** Exotic Arc Caster beats Legendary Rifle by 0.02 seconds at 240 but trails by 0.59 seconds at 420. The single-target test omits splash value, cover and slowing effects. Check group encounters and splash through walls. Test the new Frostbite slow against moving players.

**Watch supply consumption.** Ammo boxes refill partially spent magazines immediately, even if only one round is missing. Armor supplies can also be consumed for minimal benefit. Check whether proximity pickup wastes too much loot.

## What changed

Regular drops use relative weights including the six new standard weapons. The special chest rolls one of six exotics uniformly and still drops a Legendary Pulse Blaster. Each new supply gets five world spawns. Bandages restore 20 HP up to 75. Small shields add 25 armor up to 50, large shields add 75 up to 100, and repairs add 40 to existing armor. Adrenaline grants 20% movement speed for six seconds. Frostbite slows by 25% for 0.7 seconds. Ammo boxes refill both slots. Supplies apply on contact when eligible.

## Range trials

Run `node scripts/range-test.mjs`. Each cell gives median time to eliminate in seconds (lower middle trial) and percentage eliminated within six seconds. A dash means fewer than half succeeded. There were 100 seeded trials per cell at 60 Hz, with the actual combat and simulation systems, continuous player fire, perfect center aim, a stationary 100 HP target, no armor, no obstacles and no return fire. These are benchmarks, not player win rates.

| Weapon | 80 units | 240 units | 420 units |
|---|---:|---:|---:|
| Pistol | 2.65 (100%) | 2.85 (100%) | 3.82 (95%) |
| SMG | 1.10 (100%) | 2.38 (100%) | 5.82 (55%) |
| Shotgun | 0.97 (100%) | — (17%) | — (0%) |
| Rifle | 0.93 (100%) | 1.08 (100%) | 1.25 (100%) |
| Revolver | 1.22 (100%) | 1.38 (100%) | 1.58 (100%) |
| Auto shotgun | 1.10 (100%) | 5.63 (71%) | — (0%) |
| LMG | 0.88 (100%) | 1.30 (100%) | 2.45 (100%) |
| Sniper | 1.30 (100%) | 1.38 (100%) | 1.50 (100%) |
| Rocket | 1.23 (100%) | 1.53 (100%) | 1.88 (100%) |
| Pulse Blaster | 1.07 (100%) | 1.20 (100%) | 1.35 (100%) |
| Arc Caster | 1.57 (100%) | 2.50 (96%) | 4.23 (64%) |
| Burst Rifle | 1.33 (100%) | 1.47 (100%) | 1.65 (100%) |
| Marksman Rifle | 1.02 (100%) | 1.13 (100%) | 1.25 (100%) |
| Double Barrel | 2.57 (100%) | — (1%) | — (0%) |
| Heavy Pistol | 1.32 (100%) | 1.48 (100%) | 1.68 (100%) |
| Minigun | 1.00 (100%) | 2.78 (100%) | 4.50 (89%) |
| Crossbow | 2.03 (100%) | 2.23 (100%) | 2.47 (100%) |
| Solar Cannon | 1.08 (100%) | 1.32 (100%) | 1.58 (100%) |
| Frostbite | 0.90 (100%) | 1.03 (100%) | 1.18 (100%) |
| Void Reaper | 0.72 (100%) | 0.88 (100%) | 1.30 (100%) |
| Thunderstrike | 1.00 (100%) | 1.10 (100%) | 1.20 (100%) |
| Dragon's Breath | 0.83 (100%) | 3.22 (93%) | — (0%) |
| Exotic Arc Caster | 0.65 (100%) | 0.85 (100%) | 1.62 (100%) |
| Rifle · Legendary | 0.72 (100%) | 0.87 (100%) | 1.03 (100%) |
| Sniper · Legendary | 0.05 (100%) | 0.13 (100%) | 0.25 (100%) |

## Bot sample

Run `node scripts/playtest.mjs`. For the baseline use the same script with game code at 8dd8d65. Each seed starts 30 characters at 30 Hz with the player slot controlled by AI. The player slot retains its starting medkit. Stop at player-slot elimination, victory or 120 seconds. These are short opening samples, not full matches. New loot changes the random sequence, so the same seeds do not guarantee identical starting positions. The difference of two pistol users is too small to infer a trend. No storm deaths occurred in either sample.

Columns give seed, elapsed seconds, first elimination time, deaths, credited kills, uncredited deaths and final active base pistols.

### Baseline

```text
1 120.0 14.3 19 19 0 28
2 32.7 10.0 12 12 0 29
3 120.0 9.1 21 21 0 24
4 120.0 9.6 21 21 0 24
5 17.9 9.8 6 6 0 28
6 96.3 8.1 21 21 0 23
7 24.2 11.6 10 10 0 25
8 120.0 7.9 23 23 0 25
9 35.2 10.2 12 12 0 27
10 38.4 8.9 15 15 0 24
11 34.4 9.6 12 12 0 27
12 27.2 11.0 14 14 0 27
```

### Expanded

```text
1 21.5 11.4 9 9 0 30
2 36.8 13.2 10 10 0 27
3 43.9 8.5 15 15 0 28
4 66.0 8.4 17 17 0 27
5 120.0 11.8 22 22 0 24
6 120.0 9.6 23 23 0 26
7 120.0 8.9 25 25 0 20
8 120.0 10.1 20 20 0 25
9 71.1 13.0 20 20 0 28
10 37.7 10.2 19 19 0 24
11 15.6 6.9 3 3 0 29
12 24.7 13.0 10 10 0 25
```

## Resupply and furnished-map pass (December 29, 2026)

Eight deterministic full-match AI-only seeds, 30 Hz; all three configurations completed 8/8 matches. These samples are small, and changes alter the random sequence, so results are directional rather than statistically conclusive.

| Configuration | Mean duration | Caches claimed |
|---|---:|---:|
| Prior map, without timed caches | 206.3 s | N/A |
| Furnishings and initial caches | 199.7 s | 8/16 |
| Caches placed near active contestants, expanded AI interest, inventory re-pickup fix | 230.9 s | 11/16 |

The second configuration had a 50% cache claim rate. Placement now prefers valid spots 170–650 world units from at least one living contestant within the upcoming safe circle; bots consider resupply caches from a greater distance when low on health, shield, or reserve. Rewards remain unchanged. The updated sample improved usage but lengthened average matches, so check a larger 100-match sample and human playtests before further tuning. Evaluation now records remaining contestants, inventory upgrades, average shield at 30/60/90 seconds, and cache spawn/claim totals.

## Typed ammo and POI exotic progression

With seven independent ammo families and six shared conditional vaults, the first eight-seed AI-only run completed 8/8 matches, averaging 230.6 seconds with 9/16 resupply caches claimed. This is similar to the preceding 230.9-second sample, but changed loot placement changes random sequences. The next evaluation also records exotic vault claims, exotic holders, and contestants with no usable ammo at the checkpoints. Human playtesting remains necessary before changing the exotic requirements or ammo quantities.

### Curved roads and stricter vault progression

The initial five-seed test with the new conditions completed all matches, but bots opened zero vaults. Bots now prioritize nearby, safe vault prerequisites and seek eligible terminals without skipping any check. The follow-up eight-seed sample completed 8/8 matches (average 218.0 seconds), opened 14/16 resupply caches and 7/48 exotic vaults. No exotics were held at the 30- or 60-second checkpoints; six of eight matches had at least one vault unlocked by game end. This is a small AI-only sample, not a guarantee of human difficulty.

### Expanded modes and multi-POI exotic gates

The latest configuration has nine vaults, each with at least one other-POI chest requirement, longer time/dwell windows and a 4.5-second interrupted channel. One controlled integration scenario verifies that Frostbite is obtainable after all its conditions, and boundary/ability tests cover all nine. In a preliminary final AI-only sample (one seed each for Solo, Duo, Trio, Squads, Steady Storm and Blitz, and three seeds for Juggernaut), all nine matches completed and no vaults opened. The extreme rarity is intentional, but actual human difficulty and the frequency of earned exotics still need larger playtests. The Juggernaut was adjusted from twelve opponents to eight, 600 health, shield and elimination recovery after an early 31.6-second loss; the three subsequent matches completed in 141.8–156.1 seconds. Run other modes with the balance workflow's mode input or `GAME_MODE=duo MATCH_COUNT=10 node scripts/balance-evaluation.mjs`.
