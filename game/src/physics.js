// Ember Coast Grand Prix — the driving model: one step function every car shares.
// A car has a heading and a forward speed; steering turns the heading, and a
// lateral slide (the drift) decays back to zero unless the driver keeps the wheel
// turned hard at speed. Sand off the road drags hard, boost pads shove the car
// forward, oil takes the steering away for a moment, and cars nudge each other
// instead of passing through.
import { BOOST_PADS, OIL_SLICKS, STEP } from './config.js';
import { curvatureAhead, lateralOffset, nearestSample } from './track.js';

/** Fresh skid-mark pool: capped, oldest first, fading slowly. */
export function createSkids() {
  return { marks: [], max: 450 };
}

function addSkid(skids, x, y, angle) {
  if (skids.marks.length >= skids.max) skids.marks.shift();
  skids.marks.push({ x, y, angle, alpha: 0.4 });
}

/** A new car at rest, placed on the grid or anywhere on the track. */
export function createCar(def, x, y, angle) {
  return {
    def, x, y, angle, speed: 0, slide: 0,
    lap: 1, progress: 0, trackPos: 0, sample: 0, offTrack: false,
    drifting: false, boost: 0, oil: 0, finished: false, finishTime: 0,
    steer: 0, throttle: 0, brake: 0,
    // Per-car memory for lap counting and the racing line.
    prevSample: 0, lapCount: 0,
  };
}

/**
 * One fixed step of driving. `control` is { steer (-1..1), throttle (0..1),
 * brake (0..1) }. Returns nothing; the car and the skid pool are mutated.
 */
export function stepCar(car, control, track, skids, dt) {
  const def = car.def;
  const onBoost = car.boost > 0;
  const onOil = car.oil > 0;
  if (car.oil > 0) car.oil -= dt;

  // Throttle and braking, with the boost pad's shove on top.
  const top = def.topSpeed * (onBoost ? 1.28 : 1) * (car.speedBoost || 1);
  if (control.throttle > 0) car.speed += def.accel * control.throttle * dt;
  if (control.brake > 0) car.speed -= def.brake * control.brake * dt;
  // No reverse gear in this game: braking to a stop stops the car, it never
  // starts rolling backwards.
  if (car.speed < 0) car.speed = 0;
  // Drag: gentle on tarmac, brutal on sand, a little extra at the top end.
  // Drag never pushes the car backwards: it can only take speed to zero.
  const drag = car.offTrack ? 190 : 26 + car.speed * 0.055;
  const dragAmount = Math.min(Math.abs(car.speed), drag * dt);
  car.speed -= Math.sign(car.speed) * dragAmount;
  if (car.speed > top) car.speed = Math.max(top, car.speed - 320 * dt);
  if (Math.abs(car.speed) < 2 && control.throttle === 0) car.speed = 0;

  // Steering: sharper at low speed, lazier at full speed; oil halves the bite.
  const steerAuthority = 2.7 * def.grip * (onOil ? 0.45 : 1);
  const speedFactor = Math.min(1, Math.abs(car.speed) / 140);
  const turnRate = steerAuthority * speedFactor * (1 - Math.min(0.55, Math.abs(car.speed) / 900));
  car.angle += control.steer * turnRate * Math.sign(car.speed || 1) * dt;
  car.steer = control.steer;

  // Drift: hard steering at speed builds a lateral slide; the slide itself turns
  // the car a touch more, which is what makes a drift feel like a drift. It
  // takes a deliberate hard turn to start one — a car merely following the
  // racing line does not drift through every corner.
  const wantDrift = Math.abs(control.steer) > 0.9 && Math.abs(car.speed) > 200;
  if (wantDrift) {
    car.slide += control.steer * 120 * dt;
    car.angle += control.steer * 0.55 * dt * speedFactor;
    car.speed -= 34 * dt;
  }
  car.slide *= Math.max(0, 1 - (wantDrift ? 1.4 : 4.2) * dt);
  if (Math.abs(car.slide) > 130) car.slide = Math.sign(car.slide) * 130;
  car.drifting = wantDrift && Math.abs(car.slide) > 26;

  // Move: forward plus the slide, sideways to the heading.
  const fx = Math.cos(car.angle);
  const fy = Math.sin(car.angle);
  const nx = -fy;
  const ny = fx;
  car.x += (fx * car.speed + nx * car.slide) * dt;
  car.y += (fy * car.speed + ny * car.slide) * dt;

  // Where the car is on the track, and whether it is still on it.
  const near = nearestSample(track, car.x, car.y);
  car.sample = near.index;
  car.offTrack = near.distance > track.halfWidth + 6;
  // Sand stops a runaway: a car deep off the road is pushed gently back to it.
  // The push is positional, not a speed kill — a car that can still drive must
  // be able to power out of the sand instead of crawling there for seconds.
  if (near.distance > track.halfWidth + 26) {
    const p = track.points[near.index];
    const push = (near.distance - track.halfWidth - 26) * 0.9;
    const dx = p.x - car.x;
    const dy = p.y - car.y;
    const len = Math.hypot(dx, dy) || 1;
    car.x += (dx / len) * push * dt * 12;
    car.y += (dy / len) * push * dt * 12;
    car.speed *= Math.max(0, 1 - 0.35 * dt);
  }

  // Track position along the loop: the car's own odometer. It is snapped to
  // the nearest sample when that sample agrees with where the car should be,
  // and carried forward by speed when the lookup jumps — near the hairpin and
  // the chicane two legs run close together, and the nearest sample can sit on
  // the wrong one or leap across a cut corner. Either way the position never
  // gets stuck behind the car, so its target is always ahead of it.
  const nSamples = track.points.length;
  const stepLen = track.length / nSamples;
  const expected = car.trackPos + Math.max(0, car.speed) * dt / stepLen;
  let snap = near.index - expected;
  snap = ((snap % nSamples) + nSamples) % nSamples;
  if (snap > nSamples / 2) snap -= nSamples;
  car.trackPos = Math.abs(snap) < 60 ? expected + snap : expected;
  car.prevSample = near.index;
  // Laps only ever count up: a shove backwards across the line must not
  // un-finish a lap the car already drove.
  car.lapCount = Math.max(car.lapCount, Math.floor(car.trackPos / nSamples));
  car.lap = Math.min(3, car.lapCount + 1);
  car.progress = car.trackPos;

  // Boost pads: crossing one lights the boost timer.
  for (const pad of BOOST_PADS) {
    const d = Math.abs(near.index - pad);
    if (d < 7 || d > track.points.length - 7) {
      const p = track.points[pad];
      if (Math.hypot(car.x - p.x, car.y - p.y) < 46) car.boost = 1.1;
    }
  }
  if (car.boost > 0) car.boost -= dt;
  // Oil slicks: a touch costs steering for a second.
  for (const slick of OIL_SLICKS) {
    const p = track.points[slick];
    if (Math.hypot(car.x - (p.x + p.nx * 8), car.y - (p.y + p.ny * 8)) < 26 && car.oil <= 0) {
      car.oil = 1.0;
    }
  }

  // Skid marks from the rear wheels while actually drifting: one pair every
  // other step, so a long drift reads as two lines, not a black smear.
  car.skidTick = (car.skidTick || 0) + 1;
  if (car.drifting && car.skidTick % 2 === 0 && skids) {
    const rear = 12;
    const side = 7;
    addSkid(skids, car.x - fx * rear - nx * side, car.y - fy * rear - ny * side, car.angle);
    addSkid(skids, car.x - fx * rear + nx * side, car.y - fy * rear + ny * side, car.angle);
  }
}

/** Push overlapping cars apart so the field can bump without stacking. A bump
 * costs the faster car a little speed; the slower car keeps its pace, so a tap
 * never stalls the whole pack the way averaging both speeds down would. */
export function resolveCarCollisions(cars) {
  for (let i = 0; i < cars.length; i += 1) {
    for (let j = i + 1; j < cars.length; j += 1) {
      const a = cars[i];
      const b = cars[j];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const d = Math.hypot(dx, dy);
      const min = 30;
      if (d > 0.01 && d < min) {
        // Ease apart over a few steps, not all at once, so a tap in a pack
        // does not shove a car sideways off the road.
        const push = (min - d) / 4;
        const ux = dx / d;
        const uy = dy / d;
        a.x -= ux * push;
        a.y -= uy * push;
        b.x += ux * push;
        b.y += uy * push;
        const faster = a.speed > b.speed ? a : b;
        faster.speed *= 0.94;
      }
    }
  }
}

/** Fade the oldest skid marks; called once a second. */
export function fadeSkids(skids) {
  for (const m of skids.marks) m.alpha *= 0.96;
  while (skids.marks.length > 0 && skids.marks[0].alpha < 0.05) skids.marks.shift();
}

export { curvatureAhead, lateralOffset, STEP };
