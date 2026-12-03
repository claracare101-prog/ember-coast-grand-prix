// Ember Coast Grand Prix — the interface: the top bar (lap, position, time,
// speed), the standings tower, the minimap, and the menu / countdown / results
// overlays. Everything sits at the edges, so the road is never covered.
import { FIELD, FONT, FONT_DISPLAY, LAPS, PALETTE } from './config.js';
import { minimapTransform } from './track.js';

/** Race time as M:SS.t */
export function formatTime(seconds) {
  const m = Math.floor(seconds / 60);
  const s = seconds - m * 60;
  return `${m}:${s.toFixed(1).padStart(4, '0')}`;
}

function panel(ctx, x, y, w, h, radius = 10) {
  ctx.fillStyle = PALETTE.panel;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  ctx.fill();
}

/** Race order: finished cars by their finish time, the rest by progress. */
export function standings(cars) {
  return [...cars].sort((a, b) => {
    if (a.finished && b.finished) return a.finishTime - b.finishTime;
    if (a.finished) return -1;
    if (b.finished) return 1;
    return b.progress - a.progress;
  });
}

/** The top bar: LAP, position, race time, speed. */
export function drawTopBar(ctx, state) {
  const player = state.player;
  const pos = standings(state.cars).indexOf(player) + 1;
  const speedKmh = Math.round(Math.abs(player.speed) * 0.9);
  ctx.save();
  ctx.textBaseline = 'middle';
  // LAP
  panel(ctx, 16, 12, 150, 56);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `bold 11px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText('LAP', 30, 28);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `28px ${FONT_DISPLAY}`;
  ctx.fillText(`${Math.min(player.lap, LAPS)}/${LAPS}`, 30, 52);
  // Position
  panel(ctx, 178, 12, 120, 56);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `bold 11px ${FONT}`;
  ctx.fillText('POSITION', 192, 28);
  ctx.fillStyle = PALETTE.gold;
  ctx.font = `28px ${FONT_DISPLAY}`;
  ctx.fillText(`P${pos}`, 192, 52);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `bold 16px ${FONT}`;
  ctx.fillText(`/ ${state.cars.length}`, 232, 54);
  // Race time
  panel(ctx, 310, 12, 150, 56);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `bold 11px ${FONT}`;
  ctx.fillText('TIME', 324, 28);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `24px ${FONT_DISPLAY}`;
  ctx.fillText(formatTime(state.raceTime), 324, 52);
  // Speed, right side, biggest number on the bar.
  panel(ctx, FIELD.width - 216, 12, 200, 56);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `bold 11px ${FONT}`;
  ctx.textAlign = 'right';
  ctx.fillText('SPEED', FIELD.width - 30, 28);
  ctx.fillStyle = player.boost > 0 ? PALETTE.boostPad : PALETTE.text;
  ctx.font = `30px ${FONT_DISPLAY}`;
  ctx.fillText(`${speedKmh}`, FIELD.width - 78, 52);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `bold 13px ${FONT}`;
  ctx.fillText('km/h', FIELD.width - 30, 54);
  if (player.boost > 0) {
    ctx.fillStyle = PALETTE.boostPad;
    ctx.font = `bold 12px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('BOOST!', FIELD.width - 116, 78);
  }
  ctx.restore();
}

/** The standings tower down the left edge, so the pack stays visible. */
export function drawStandings(ctx, state) {
  const order = standings(state.cars);
  ctx.save();
  panel(ctx, 16, 84, 176, order.length * 30 + 16);
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  order.forEach((car, i) => {
    const y = 84 + 16 + i * 30 + 10;
    ctx.fillStyle = car.def.color;
    ctx.beginPath();
    ctx.arc(34, y, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = car === state.player ? PALETTE.gold : PALETTE.text;
    ctx.font = `bold ${car === state.player ? 15 : 13}px ${FONT}`;
    ctx.fillText(`P${i + 1}`, 48, y + 1);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `13px ${FONT}`;
    ctx.fillText(car.def.name, 78, y + 1);
    if (car.finished) {
      ctx.fillStyle = PALETTE.muted;
      ctx.font = `11px ${FONT}`;
      ctx.textAlign = 'right';
      ctx.fillText(formatTime(car.finishTime), 184, y + 1);
      ctx.textAlign = 'left';
    }
  });
  ctx.restore();
}

/** The minimap, bottom-right, with every car as a dot on the circuit. */
export function drawMinimap(ctx, state) {
  const box = { x: FIELD.width - 216, y: FIELD.height - 150, w: 200, h: 134 };
  ctx.save();
  panel(ctx, box.x, box.y, box.w, box.h);
  const toMap = minimapTransform(state.track, { x: box.x + 4, y: box.y + 4, w: box.w - 8, h: box.h - 8 });
  ctx.strokeStyle = 'rgba(245,242,232,0.85)';
  ctx.lineWidth = 3;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  state.track.points.forEach((p, i) => {
    const [x, y] = toMap(p.x, p.y);
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.closePath();
  ctx.stroke();
  // Finish marker on the map.
  const [fx, fy] = toMap(state.track.points[0].x, state.track.points[0].y);
  ctx.fillStyle = PALETTE.gold;
  ctx.beginPath();
  ctx.arc(fx, fy, 4, 0, Math.PI * 2);
  ctx.fill();
  for (const car of state.cars) {
    const [x, y] = toMap(car.x, car.y);
    ctx.fillStyle = car.def.color;
    ctx.beginPath();
    ctx.arc(x, y, car === state.player ? 5 : 3.5, 0, Math.PI * 2);
    ctx.fill();
    if (car === state.player) {
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
  }
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `bold 10px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText('EMBER COAST', box.x + 10, box.y + 12);
  ctx.restore();
}

/** The controls hint, bottom-left, small and out of the way. */
export function drawControlsHint(ctx) {
  ctx.save();
  ctx.fillStyle = 'rgba(20,16,24,0.55)';
  ctx.beginPath();
  ctx.roundRect(16, FIELD.height - 34, 330, 22, 8);
  ctx.fill();
  ctx.fillStyle = PALETTE.text;
  ctx.font = `12px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('Arrows / WASD drive  •  Space drift  •  P pause  •  R restart', 26, FIELD.height - 22);
  ctx.restore();
}

/** The countdown: 3, 2, 1, GO — big, centred, impossible to miss. */
export function drawCountdown(ctx, label, sub) {
  ctx.save();
  ctx.fillStyle = 'rgba(20, 12, 8, 0.35)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = label === 'GO!' ? '#7CFC00' : PALETTE.gold;
  ctx.font = `120px ${FONT_DISPLAY}`;
  ctx.shadowColor = 'rgba(0,0,0,0.5)';
  ctx.shadowBlur = 24;
  ctx.fillText(label, FIELD.width / 2, FIELD.height / 2 - 30);
  ctx.shadowBlur = 0;
  ctx.fillStyle = PALETTE.text;
  ctx.font = `bold 20px ${FONT}`;
  ctx.fillText(sub, FIELD.width / 2, FIELD.height / 2 + 70);
  ctx.restore();
}

/** The title menu, over a live view of the circuit. */
export function drawMenu(ctx, best) {
  ctx.save();
  ctx.fillStyle = 'rgba(20, 12, 8, 0.45)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.gold;
  ctx.font = `bold 22px ${FONT}`;
  ctx.fillText('MAKE.FUN  •  BEST RACING GAME', FIELD.width / 2, 150);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `84px ${FONT_DISPLAY}`;
  ctx.fillText('EMBER COAST', FIELD.width / 2, 250);
  ctx.font = `84px ${FONT_DISPLAY}`;
  ctx.fillStyle = '#ff5a1f';
  ctx.fillText('GRAND PRIX', FIELD.width / 2, 340);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `20px ${FONT}`;
  ctx.fillText('3 laps around a sunset coast circuit  •  5 cars  •  drift the hairpin, ride the boost pads', FIELD.width / 2, 410);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `16px ${FONT}`;
  ctx.fillText('Arrows / WASD to drive  •  Space to drift  •  beat Vela, Kestrel, Mako and Sable', FIELD.width / 2, 445);
  const pulse = 0.65 + Math.sin(performance.now() / 280) * 0.35;
  ctx.globalAlpha = pulse;
  ctx.fillStyle = PALETTE.gold;
  ctx.font = `bold 26px ${FONT}`;
  ctx.fillText('PRESS ENTER OR CLICK TO RACE', FIELD.width / 2, 520);
  ctx.globalAlpha = 1;
  if (best > 0) {
    ctx.fillStyle = PALETTE.text;
    ctx.font = `16px ${FONT}`;
    ctx.fillText(`Best result: ${best}`, FIELD.width / 2, 570);
  }
  ctx.restore();
}

/** The results screen: the full standings with times. */
export function drawResults(ctx, state) {
  const order = standings(state.cars);
  const playerPos = order.indexOf(state.player) + 1;
  ctx.save();
  ctx.fillStyle = 'rgba(20, 12, 8, 0.55)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.gold;
  ctx.font = `64px ${FONT_DISPLAY}`;
  ctx.fillText(playerPos === 1 ? 'YOU WIN!' : `P${playerPos} — RACE OVER`, FIELD.width / 2, 150);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `20px ${FONT}`;
  ctx.fillText(playerPos === 1 ? 'Ember takes the Ember Coast Grand Prix!' : 'The coast keeps its crown — for now.', FIELD.width / 2, 205);
  const w = 460;
  const x = FIELD.width / 2 - w / 2;
  let y = 250;
  panel(ctx, x, y, w, order.length * 44 + 20);
  order.forEach((car, i) => {
    const rowY = y + 20 + i * 44 + 20;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = car.def.color;
    ctx.beginPath();
    ctx.arc(x + 28, rowY, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = car === state.player ? PALETTE.gold : PALETTE.text;
    ctx.font = `bold 20px ${FONT}`;
    ctx.fillText(`P${i + 1}`, x + 48, rowY);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `20px ${FONT}`;
    ctx.fillText(car.def.name, x + 100, rowY);
    ctx.textAlign = 'right';
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `18px ${FONT}`;
    // A car that has not finished yet is still racing, not out: show its lap.
    ctx.fillText(car.finished ? formatTime(car.finishTime) : `LAP ${car.lap}`, x + w - 24, rowY);
  });
  y += order.length * 44 + 20;
  ctx.textAlign = 'center';
  const pulse = 0.65 + Math.sin(performance.now() / 280) * 0.35;
  ctx.globalAlpha = pulse;
  ctx.fillStyle = PALETTE.gold;
  ctx.font = `bold 22px ${FONT}`;
  ctx.fillText('PRESS ENTER TO RACE AGAIN', FIELD.width / 2, y + 44);
  ctx.globalAlpha = 1;
  ctx.restore();
}

/** Paused, plain and obvious. */
export function drawPaused(ctx) {
  ctx.save();
  ctx.fillStyle = 'rgba(20, 12, 8, 0.5)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.text;
  ctx.font = `64px ${FONT_DISPLAY}`;
  ctx.fillText('PAUSED', FIELD.width / 2, FIELD.height / 2 - 10);
  ctx.font = `18px ${FONT}`;
  ctx.fillText('P to resume  •  R to restart', FIELD.width / 2, FIELD.height / 2 + 50);
  ctx.restore();
}
