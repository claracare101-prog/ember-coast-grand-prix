// Ember Coast Grand Prix — the player's car: keyboard and mouse become driving.
// Arrow keys / WASD drive; Up is throttle, Down is brake, Left/Right steer. The
// player starts last on the grid and has to carve through the field.
import { createCar } from './physics.js';

/** Place a car on the grid slot `slot` behind the start line. */
export function placeOnGrid(def, track, slot, gridOffsets) {
  const off = gridOffsets[slot];
  const p0 = track.points[0];
  const behind = track.points[(track.points.length - Math.round(off.back / (track.length / track.points.length))) % track.points.length];
  const x = behind.x + behind.nx * off.side;
  const y = behind.y + behind.ny * off.side;
  const car = createCar(def, x, y, behind.angle);
  const slotIndex = (track.points.length - Math.round(off.back / (track.length / track.points.length))) % track.points.length;
  car.prevSample = slotIndex;
  car.sample = slotIndex;
  // Behind the start line, so lap 1 starts when the car crosses it.
  car.trackPos = slotIndex - track.points.length;
  car.progress = car.trackPos;
  return car;
}

/**
 * Read the input state into a driving control. Steering is smoothed so the car
 * does not snap; the handbrake (Space) trades speed for a sharper, dirtier turn.
 */
export function playerControl(input, dt, steerState) {
  const up = input.up ? 1 : 0;
  const down = input.down ? 1 : 0;
  const left = input.left ? 1 : 0;
  const right = input.right ? 1 : 0;
  const target = right - left;
  // Ease the wheel toward where the driver points it.
  const rate = target === 0 ? 10 : 7;
  steerState.value += (target - steerState.value) * Math.min(1, rate * dt);
  if (Math.abs(steerState.value) < 0.02 && target === 0) steerState.value = 0;
  return {
    steer: steerState.value,
    throttle: up,
    brake: down || (input.handbrake ? 0.85 : 0),
    handbrake: !!input.handbrake,
  };
}

/** The player's car, built from the EMBER definition. */
export function createPlayerCar(def, track, gridOffsets) {
  return placeOnGrid(def, track, 4, gridOffsets);
}
