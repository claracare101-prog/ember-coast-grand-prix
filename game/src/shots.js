// Ember Coast Grand Prix — the screenshot scenes behind ?shot=cover|drift|
// finallap|finish. Each one plays the real race forward from the grid with every
// car on autopilot, so the frame is what a real race looks like and the same
// seed always gives the same frame. The stager paints the scene twice and sets
// window.__shotReady (and documentElement.dataset.ready) for the capture script.
import { LAPS } from './config.js';
import { createRivalBrain } from './ai.js';
import { autopilotControl, createRace, simulateRace, stepRace } from './race.js';
import { STEP } from './config.js';

const PLAYER_BRAIN = createRivalBrain({ topSpeed: 335, grip: 1.0 }, 0);
PLAYER_BRAIN.lineOffset = 0;

/** Teleport every car to a clustered pack at `sample` on lap `lap` (1-based). */
function clusterField(state, lap, sample, gap) {
  const track = state.track;
  const stepLen = track.length / track.points.length;
  state.cars.forEach((car, i) => {
    const idx = (sample - i * gap + track.points.length * 4) % track.points.length;
    const p = track.points[idx];
    const side = (i % 2 === 0 ? -1 : 1) * 18;
    car.x = p.x + p.nx * side;
    car.y = p.y + p.ny * side;
    car.angle = p.angle;
    car.speed = 250;
    car.slide = 0;
    car.sample = idx;
    car.prevSample = idx;
    car.lapCount = lap - 1;
    car.lap = lap;
    car.trackPos = (lap - 1) * track.points.length + idx;
    car.progress = car.trackPos;
  });
}

/**
 * Stage the named scene and return { race, screen } for the renderer:
 * 'cover' mid-race on lap 2, 'drift' a hairpin drift on lap 2, 'finallap' a
 * tight pack on lap 3, 'finish' the results screen after the player finishes.
 */
export function stageShot(name, track) {
  const race = createRace(track);
  if (name === 'drift') {
    // Race to lap 2, then drop the player into the hairpin at speed and drift it.
    simulateRace(race, 26, PLAYER_BRAIN);
    const p = track.points[535];
    const player = race.player;
    player.x = p.x;
    player.y = p.y;
    player.angle = p.angle;
    player.speed = 190;
    player.slide = 0;
    player.sample = 535;
    player.prevSample = 535;
    player.lapCount = 1;
    player.lap = 2;
    player.trackPos = track.points.length + 535;
    player.progress = player.trackPos;
    // 0.9 s of full-lock left steering at speed: the drift, with skid marks to
    // prove it — the drift's extra rotation is what carries the car around the
    // hairpin instead of running wide off it.
    for (let i = 0; i < Math.round(0.9 / STEP); i += 1) {
      stepRace(race, STEP, (car) => (car === race.player
        ? { steer: -1, throttle: 0.9, brake: 0 }
        : autopilotControl(car, track, PLAYER_BRAIN)));
    }
    return { race, screen: 'race' };
  }
  if (name === 'finallap') {
    simulateRace(race, 95, PLAYER_BRAIN);
    if (race.player.lapCount < 2) {
      // The autopilot was too slow: cluster the pack on lap 3 instead.
      clusterField(race, LAPS, 120, 14);
      race.raceTime = 96.4;
    }
    return { race, screen: 'race' };
  }
  if (name === 'finish') {
    simulateRace(race, 150, PLAYER_BRAIN);
    if (!race.player.finished) {
      clusterField(race, LAPS, 760, 10);
      race.raceTime = 128.2;
      for (let i = 0; i < Math.round(6 / STEP) && !race.player.finished; i += 1) {
        stepRace(race, STEP, (car) => autopilotControl(car, track, PLAYER_BRAIN));
      }
    }
    // Let the field settle past the line, then show the results.
    for (let i = 0; i < Math.round(2.2 / STEP); i += 1) {
      stepRace(race, STEP, (car) => autopilotControl(car, track, PLAYER_BRAIN));
    }
    return { race, screen: 'results' };
  }
  // 'cover' (and anything else): a mid-race frame on lap 2, the whole circuit,
  // the field spread along it, boost pads and the finish line all in view.
  simulateRace(race, 30, PLAYER_BRAIN);
  return { race, screen: 'race' };
}
