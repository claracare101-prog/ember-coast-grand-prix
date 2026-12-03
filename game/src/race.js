// Ember Coast Grand Prix — the race itself: the grid, the clock, and one step of
// the whole field. The live loop and the screenshot stager both run through
// here, so a staged shot is a real race played forward, not a posed picture.
import { CARS, GRID_OFFSETS, LAPS, STEP } from './config.js';
import { applyRubberBand, createRivalBrain, rivalControl } from './ai.js';
import { placeOnGrid } from './car.js';
import { createSkids, fadeSkids, resolveCarCollisions, stepCar } from './physics.js';

/** A fresh race: five cars on the grid, clock at zero, no skid marks yet. */
export function createRace(track) {
  const cars = [];
  const brains = [];
  // Rivals take the front four grid slots; the player starts last and chases.
  for (let i = 0; i < CARS.length - 1; i += 1) {
    cars.push(placeOnGrid(CARS[i + 1], track, i, GRID_OFFSETS));
    brains.push(createRivalBrain(CARS[i + 1], i));
  }
  const player = placeOnGrid(CARS[0], track, CARS.length - 1, GRID_OFFSETS);
  cars.push(player);
  return {
    track,
    cars,
    brains,
    player,
    skids: createSkids(),
    raceTime: 0,
    fadeTimer: 0,
    finished: false,
    resultsAt: 0,
  };
}

/** The player's control when a race is staged for a screenshot: an autopilot. */
export function autopilotControl(car, track, brain) {
  const control = rivalControl(car, brain, track, car.progress);
  applyRubberBand(car, control.band);
  return { steer: control.steer, throttle: control.throttle, brake: control.brake };
}

/**
 * One fixed step of the whole field. `playerControl` is a function returning the
 * player's { steer, throttle, brake } for this step (live input, or autopilot).
 */
export function stepRace(state, dt, playerControl) {
  const { track, cars, brains, player } = state;
  state.raceTime += dt;
  for (let i = 0; i < cars.length; i += 1) {
    const car = cars[i];
    if (car.finished) {
      // Finished cars are driven by the cruise loop below; skip them here.
      continue;
    }
    let control;
    if (car === player) {
      control = playerControl(car);
    } else {
      control = rivalControl(car, brains[i], track, player.progress);
      applyRubberBand(car, control.band);
    }
    stepCar(car, control, track, state.skids, dt);
    if (car.lapCount >= LAPS && !car.finished) {
      car.finished = true;
      car.finishTime = state.raceTime;
    }
  }
  // Finished cars keep circulating at a cruise instead of stopping on the
  // racing line, where they would become a wall for everyone still racing.
  for (let i = 0; i < cars.length; i += 1) {
    const car = cars[i];
    if (!car.finished) continue;
    let control;
    if (car === player) control = playerControl(car);
    else control = rivalControl(car, brains[i], track, player.progress);
    stepCar(car, {
      steer: control.steer,
      throttle: car.speed < 135 ? 0.5 : 0,
      brake: car.speed > 165 ? 0.5 : 0,
    }, track, state.skids, dt);
  }
  resolveCarCollisions(cars);
  state.fadeTimer += dt;
  if (state.fadeTimer > 1) {
    fadeSkids(state.skids);
    state.fadeTimer = 0;
  }
  if (player.finished && !state.finished) {
    state.finished = true;
    state.resultsAt = state.raceTime + 1.6;
  }
}

/** Run the race forward `seconds` with every car on autopilot. */
export function simulateRace(state, seconds, playerBrain) {
  const steps = Math.round(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    stepRace(state, STEP, (car) => autopilotControl(car, state.track, playerBrain));
    if (state.player.finished) break;
  }
}

export { STEP };
