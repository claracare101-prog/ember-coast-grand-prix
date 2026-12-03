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

## Build log (builder, 3 Des 04:05–04:11 WIB)
- Game ditulis baru dari nol di game/src (11 file, satu tugas jelas tiap file): config, track (Catmull-Rom centreline 800 sampel), physics (drift/skid/sand/boost/oil), car (grid + input pemain), ai (4 rival + corner speed limit + rubber band), race (grid/clock/step), render (pantai sunset, laut, palem), hud (LAP/POS/TIME/SPEED + standings + minimap + menu/countdown/results), input, shots, main (state machine menu/countdown/race/paused/results).
- main.ts ditulis via write call (header Ember Coast + refusal-report block), serve.ts + LICENSE + vendor/makefun-game.ts dari starter (vendor tidak diubah, sha256 cocok kit).
- Bug yang ditemukan & diperbaiki selama play-test headless (bukan dari tebak-tebakan):
  1. Lap counting palsu: nearest-sample lompat antar leg hairpin/chicane → Vela "finish" 41,7 dtk. Fix: trackPos odometer (snap hanya kalau lookup setuju ±60 sampel) + lapCount monotonik.
  2. AI ngerem untuk tikungan 260 px di depan → kecepatan mentok 150 di mana-mana. Fix: corner speed limit dari max heading-change di jendela 120 px ke depan (hairpin ~120, S-curve bebas, straight flat-out 335).
  3. Tabrakan averaging kecepatan → traffic jam + mobil berhenti di racing line. Fix: bump hanya potong 6% kecepatan mobil yang lebih cepat; mobil finish tetap cruising ~140, bukan berhenti.
  4. Speed negatif (rem dorong mundur sampai -60). Fix: tanpa gigi mundur, drag tidak overshoot.
  5. Pasir dalam jebak mobil (multiplier 1.6/dtk). Fix: 0.35/dtk + push posisi lebih kuat.
  6. Skid mark menumpuk jadi coretan hitam raksasa. Fix: hanya saat drift betulan, tiap 2 step, alpha 0.4, fade lebih cepat.
  7. Hairpin terlalu sempit (radius ~65 px, mobil tidak bisa belok). Fix: hairpin dilebarin (radius ~95 px) + steering authority 2.35 → 2.7.
  8. Hasil "DNF" untuk mobil yang masih balap. Fix: tampilkan "LAP 3".
- Hasil akhir simulasi headless (5 mobil autopilot, 3 lap): finish 39.8–49.0 dtk, lap ~13–15 dtk, field rapat. Drift shot: pemain di hairpin, drifting=true, 36 skid marks, on-track.
- Play test live (serve.ts + Playwright, keyboard beneran): menu → countdown → race, mobil pemain jalan (134 px/s setelah 8 dtk), pause/resume/restart OK, 0 console/page error.

## Screenshots (4 JPEG 1280x800, render asli dari kode game, 0 error)
- 1-cover.jpg 125.956 B — LAP 2/3, P4, 186 km/h, pemain lewati garis finish, seluruh track + rival + minimap terbaca.
- 2-drift.jpg 128.802 B — LAP 2/3, P4, 277 km/h, pemain drift di hairpin + skid marks + boost pad terlihat.
- 3-finallap.jpg 127.051 B — LAP 3/3, P3, 219 km/h, field rapat, waktu finish rival sudah tampil.
- 4-finish.jpg 104.523 B — "P3 — RACE OVER", tabel hasil lengkap (VELA 0:39.7, MAKO 0:40.0, EMBER 0:45.1, KESTREL/SABLE LAP 3).

## Dossier / checks (3 Des 04:11 WIB)
- node --check: 11/11 file game/src/*.js OK.
- MAKEFUN_OUTPUT_DIR=out node main.ts + ulang ke out2, diff -r out out2 BERSIH (byte-identical). dossier.json 717.247 B.
- Screenshots: semua 1280x800, masing-masing ≤256 KiB. game/ 65.463 B, 12 file.
- vendor/makefun-game.ts sha256 dc67187521b24025ff952f8c231485a6eb92d6d71d29edd2a08154ffb4376129 = sama dengan kit.
- Repo: claracare101-prog/ember-coast-grand-prix, commit b35d980, push OK. About: homepage https://make.fun/bounty/best-racing-game-20261202-2000 + topic makefun. README 3 badge make.fun. .makefun/owner.json wallet BcKihsgftoSgPyNg1jYhUtg7egRR5tUETJkB4EDVHXQ2.
- Yang BELUM: bundle/check/submit (tugas parent). Tidak ada submit yang dijalankan builder.
