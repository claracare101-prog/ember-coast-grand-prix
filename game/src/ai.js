// Ember Coast Grand Prix — the four rivals: each one chases a point ahead on the
// racing line, brakes for the corner it can see coming, and keeps the field close.
// Handling differs per car (top speed, grip, how far ahead it looks), so a Kestrel
// pulls away on the straights and a Sable claws it back in the hairpin. A gentle
// rubber band keeps the pack together for the whole race without ever gifting a win.

/** One rival's brain: its racing-line offset and how far ahead it aims. */
export function createRivalBrain(def, index) {
  return {
    def,
    // Each rival hugs a slightly different line through the corners, spread
    // wide enough that the pack does not spend the race shoving each other.
    lineOffset: [-30, 26, -12, 28][index % 4],
    lookaheadBase: 150 + index * 18,
    // Rubber-band state, eased so it never jerks.
    band: 0,
  };
}

/** Steer a car toward a point: returns -1..1, with a dead zone on the straight. */
function steerToward(car, tx, ty) {
  const want = Math.atan2(ty - car.y, tx - car.x);
  let diff = want - car.angle;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  return Math.max(-1, Math.min(1, diff * 2.4));
}

/**
 * The fastest the car should be going for the sharpest bend in the next ~300 px:
 * the biggest heading change over any short stretch ahead, turned into a speed
 * by the car's own turn rate. A hairpin bottom turns ~100 degrees in 120 px
 * and caps the approach near 120 px/s; an S-curve barely registers, so the
 * straights stay flat out. Without this the car arrives at the hairpin at
 * full speed and cuts straight across the infield.
 */
function cornerSpeedLimit(track, index) {
  const pts = track.points;
  const n = pts.length;
  const window = 30;
  let maxTurn = 0;
  for (let start = 0; start <= 50; start += 10) {
    const a = pts[(index + start) % n].angle;
    const b = pts[(index + start + window) % n].angle;
    let d = b - a;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    if (Math.abs(d) > maxTurn) maxTurn = Math.abs(d);
  }
  if (maxTurn < 0.25) return 999;
  // 30 samples is ~118 px of road; 1.9 rad/s is a cautious turn rate.
  return Math.max(95, (1.9 * 118) / maxTurn);
}

/**
 * One rival's control for this step. It aims at a point ahead on the centreline,
 * offset to its own racing line, and brakes only when the road ahead actually
 * turns away faster than the car can follow at its current speed — so the field
 * runs flat out on the straights and brakes late for the hairpin, instead of
 * crawling everywhere for a corner a quarter of a lap away.
 */
export function rivalControl(car, brain, track, playerProgress) {
  const pts = track.points;
  const stepLen = track.length / pts.length;
  const speed = Math.abs(car.speed);
  // The car's lap position, not its nearest sample: near the hairpin and the
  // chicane two legs run close together, and the nearest sample can sit on the
  // wrong one. Total progress only moves forward with the car, so the target
  // is always on the leg the car is actually racing.
  const n = pts.length;
  const progIndex = (((Math.floor(car.trackPos) % n) + n) % n);
  // Look further ahead the faster it goes, but never so far it brakes for a
  // corner it has not reached yet.
  const look = Math.round((90 + speed * 0.45) / stepLen);
  const targetIndex = (progIndex + look) % n;
  const tp = pts[targetIndex];
  let tx = tp.x + tp.nx * brain.lineOffset;
  let ty = tp.y + tp.ny * brain.lineOffset;

  // Off the road, forget the racing line: aim at the road by the car's own lap
  // position, so it rejoins where it left instead of cutting across the infield.
  if (car.offTrack) {
    const idx = (progIndex + 10) % n;
    tx = pts[idx].x;
    ty = pts[idx].y;
  }
  const steer = steerToward(car, tx, ty);

  // How far off-heading the target sits: the corner's demand at this speed.
  const want = Math.atan2(ty - car.y, tx - car.x);
  let diff = want - car.angle;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  const demand = Math.abs(diff);
  // Brake for the sharpest bend ahead (a hairpin bottom caps the approach near
  // 120 px/s) as well as for a target that sits far off the car's heading.
  const limit = cornerSpeedLimit(track, progIndex);
  const brake = speed > limit ? 1
    : demand > 0.55 && speed > 140 ? 1
    : demand > 0.38 && speed > 200 ? 0.7
    : demand > 0.28 && speed > 255 ? 0.45
    : 0;

  // Rubber band: a rival far behind the player finds a little extra pace, one far
  // ahead eases off, so the field stays a race instead of a procession.
  const gap = playerProgress - car.progress;
  const wantBand = gap > 320 ? 0.10 : gap < -320 ? -0.08 : 0;
  brain.band += (wantBand - brain.band) * 0.01;
  const throttle = brake > 0 ? 0.25 : 1;

  return {
    steer,
    throttle,
    brake,
    // The band is applied as a top-speed nudge by the caller, not here.
    band: brain.band,
  };
}

/** Apply the rubber-band nudge to a rival's top speed for this step. */
export function applyRubberBand(car, band) {
  // The nudge lives on the car, not the shared definition.
  car.speedBoost = 1 + band;
}
