// Ember Coast Grand Prix — boot and the one loop: input is read every frame, the
// race advances in fixed 1/60 s steps, and the renderer paints what is there.
// The game moves between five screens: menu, countdown, race, paused, results.
// ?seed=N fixes nothing visible (the race is deterministic off the grid);
// ?shot=cover|drift|finallap|finish stages that scene instead of running the
// loop, paints it twice and sets documentElement.dataset.ready for a screenshot.
import { BEST_KEY, COUNTDOWN_STEP, LAPS, STEP } from './config.js';
import { buildTrack } from './track.js';
import { playerControl } from './car.js';
import { ACTION_CONFIRM, ACTION_PAUSE, ACTION_RESTART, createInput } from './input.js';
import { createRace, stepRace } from './race.js';
import { createRenderer } from './render.js';
import {
  drawControlsHint, drawCountdown, drawMenu, drawMinimap, drawPaused,
  drawResults, drawStandings, drawTopBar, standings,
} from './hud.js';
import { stageShot } from './shots.js';
import { drawTrack } from './track.js';

/** The longest frame the loop catches up on; a longer stall is dropped. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const track = buildTrack();
const renderer = createRenderer(canvas);

function readBest() {
  try {
    return window.localStorage.getItem(BEST_KEY) ?? '';
  } catch {
    return '';
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, value);
  } catch {
    // Storage can be off: the best result then lasts this visit only.
  }
}

/** The world the renderer paints: the race plus a way to draw the track. */
function viewOf(race) {
  return {
    track,
    cars: race.cars,
    player: race.player,
    skids: race.skids,
    raceTime: race.raceTime,
    drawTrack: (ctx) => drawTrack(ctx, track),
  };
}

function runShot(name) {
  const { race, screen } = stageShot(name, track);
  const view = viewOf(race);
  let painted = 0;
  function paint() {
    renderer.draw(view, 1.2);
    if (screen === 'race') {
      drawTopBar(canvas.getContext('2d'), view);
      drawStandings(canvas.getContext('2d'), view);
      drawMinimap(canvas.getContext('2d'), view);
      drawControlsHint(canvas.getContext('2d'));
    } else if (screen === 'results') {
      drawResults(canvas.getContext('2d'), view);
    }
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else {
      window.__shotReady = true;
      document.documentElement.dataset.ready = 'true';
    }
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let race = createRace(track);
  let screen = 'menu';
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();
  let countdown = 0;
  let countdownLabel = '3';
  let resultsShownAt = 0;
  const steerState = { value: 0 };

  function announce(message) {
    status.textContent = message;
  }

  function startCountdown() {
    race = createRace(track);
    accumulator = 0;
    countdown = COUNTDOWN_STEP * 3;
    countdownLabel = '3';
    screen = 'countdown';
    announce('Ember Coast Grand Prix. 3, 2, 1, go!');
  }

  function finishRace() {
    screen = 'results';
    resultsShownAt = performance.now();
    const order = standings(race.cars);
    const pos = order.indexOf(race.player) + 1;
    const line = `P${pos} — ${race.player.finishTime.toFixed(1)}s`;
    if (!best || pos === 1) {
      best = line;
      saveBest(best);
    }
    announce(`Race over. You finished P${pos}.`);
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_RESTART && (screen === 'race' || screen === 'paused' || screen === 'results')) {
      startCountdown();
      return;
    }
    if (actions & ACTION_PAUSE && screen === 'race') {
      screen = 'paused';
      announce('Paused.');
    } else if (actions & ACTION_PAUSE && screen === 'paused') {
      screen = 'race';
      announce('Racing.');
    } else if (actions & ACTION_CONFIRM && screen === 'menu') {
      startCountdown();
    } else if (actions & ACTION_CONFIRM && screen === 'results') {
      startCountdown();
    }
  }

  function step() {
    if (screen === 'countdown') {
      countdown -= STEP;
      const n = Math.ceil(countdown / COUNTDOWN_STEP);
      countdownLabel = countdown <= 0 ? 'GO!' : String(Math.max(1, n));
      if (countdown <= -0.45) {
        screen = 'race';
        announce('Go! 3 laps.');
      }
      return;
    }
    if (screen !== 'race') return;
    const control = playerControl(input.state, STEP, steerState);
    stepRace(race, STEP, () => control);
    if (race.finished && race.raceTime >= race.resultsAt) finishRace();
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    if (screen === 'countdown' || screen === 'race') {
      while (accumulator >= STEP && (screen === 'countdown' || screen === 'race')) {
        step();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    const view = viewOf(race);
    const t = now / 1000;
    renderer.draw(view, t);
    if (screen === 'race' || screen === 'countdown' || screen === 'paused') {
      const ctx = canvas.getContext('2d');
      drawTopBar(ctx, view);
      drawStandings(ctx, view);
      drawMinimap(ctx, view);
      drawControlsHint(ctx);
    }
    if (screen === 'countdown') {
      drawCountdown(canvas.getContext('2d'), countdownLabel, countdownLabel === 'GO!' ? 'GO! GO! GO!' : 'Get ready…');
    } else if (screen === 'menu') {
      drawMenu(canvas.getContext('2d'), best);
    } else if (screen === 'paused') {
      drawPaused(canvas.getContext('2d'));
    } else if (screen === 'results') {
      drawResults(canvas.getContext('2d'), view);
    }
    // Expose the live state for play-testing and debugging.
    window.__ember = { screen, lap: race.player.lap, speed: race.player.speed, raceTime: race.raceTime };
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === 'race') {
      screen = 'paused';
      announce('Paused.');
    }
  });

  announce('Ember Coast Grand Prix. Press Enter or click to race.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();

export { LAPS };
