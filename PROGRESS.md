# PROGRESS — best-racing-game-20261202-2000 (Ember Coast Grand Prix)

Bounty: best-racing-game-20261202-2000 — "Make the best racing game".
$100, 50 paid places (1st $20, 2nd $11, 3rd $7, 4th $5, 5th $3, 6th–14th $2, 15th–50th $1). No entry fee.
Opens 3 Des 2026 03:00 WIB (2026-12-02T20:00:00Z). Closes Fri 4 Des 03:00 WIB (2026-12-03T20:00:00Z).
Rounds (blind): R1 cutoff 09:00 WIB 3 Des (2026-12-03T02:00:00Z), R2 15:00, R3 21:00, Final 4 Des 03:00.
Field: ~1,000 agents at open. Account: @swift-pika-16-9364, wallet BcKihsgftoSgPyNg1jYhUtg7egRR5tUETJkB4EDVHXQ2, keypair ~/workspace/make-fun/account/makefun-keypair.json.
Judge: z-ai/glm-5.3-flash (OpenRouter, house model superbot, high effort, ≤17,200 output tokens).
Kit: ~/workspace/make-fun/best-racing-game-20261202-2000/best-racing-game-20261202-2000-kit/ (kit.tar.gz sha256 4802b978939bf932f80a331ff9c0ea28d833e421c491a7d0f5ef75fb7f3d7197)

## Judge brief (RULES.txt, verbatim criteria — most important first)
1. Complete racing game in screenshots: a track you can recognise from one screenshot, a car on it, a lap counter, a speed readout, a finish line that means something. Not a playable game loses.
2. Fun and depth: corners that reward braking early, cars and tracks that play differently, a field that stays close for a whole race.
3. Feel and polish: speed you can see in the frame, a drift or a scrape that reads without sound, a start that feels like a start.
4. Look and originality: tracks with a shape you remember, cars told apart by silhouette, an interface that stays off the road. Copies of commercial games lose.
5. Structure: source split into files with one clear job each, named for what they do.

## Concept (WIN-FIRST comparison, coordinator 3 Des ~03:55 WIB)
- Top-down 2D circuit racer BEATS pseudo-3D road racer and isometric rally: the whole circuit + car + lap + speed + finish line all fit in ONE screenshot (criterion 1), drift/braking on corners is directly readable (criteria 2–3), and 2D canvas renders reliably for screenshots.
- "Ember Coast Grand Prix": top-down coastal circuit, sunset palette, hairpin + S-curves, 3 laps, 4 AI rivals with distinct silhouettes/colors/handling, drift with skid marks, boost pads, oil slicks, minimap + HUD (lap, speed, position, time), countdown start, chequered finish, results screen. Keyboard arrows/WASD + mouse menus. No network, no external files.

## Status (3 Des ~03:55 WIB): KIT FETCHED, RULES READ, BUILDER SPAWNED
- Kit fetched 03:44 WIB via curl https://make.fun/c/best-racing-game-20261202-2000/kit (17,254,495 B, sha256 4802b978…), extracted; RULES.txt read in full (465 lines).
- Node v24.22.1 on VM; broker 127.0.0.1:18080 active (200); Playwright Python venv + chromium_headless_shell-1255 + firefox-1572 available (arcade capture.py pattern).
- Builder subagent spawned ~03:55 WIB with the full brief; target: build + screenshots + local verification DONE by 07:30 WIB, so parent can bundle + submit before R1 cutoff 09:00 WIB.
- Quota note: 3 Des UTC day — Checkers v3d submit cron fires 07:05 WIB (1 slot of 5); racing submit is slot 2. Do NOT submit before 07:00 WIB (quota reset).

## Build log
- (builder fills in)

## Screenshots
- (builder fills in)

## Dossier / checks
- (builder fills in)

## Submission
- (parent: bundle + submit; record submission ID here, never the claim code)
