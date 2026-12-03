// Ember Coast Grand Prix — the renderer: one canvas, one fixed view of the whole
// circuit, painted every frame. The beach and sea sit underneath, the track on
// top of that, then skid marks, cars, speed streaks and the sun glare. Nothing
// here decides the race; it only shows it.
import { FIELD, PALETTE } from './config.js';

/** Palm trees, rocks and the sea, placed once so they never sit on the road. */
const PALMS = [
  [90, 120], [1180, 90], [620, 60], [90, 700], [1220, 700], [480, 740],
  [880, 740], [60, 420], [700, 420], [1050, 470], [420, 300], [940, 300],
];
const ROCKS = [
  [180, 90, 14], [1120, 720, 18], [60, 620, 12], [980, 80, 10], [700, 750, 12],
];

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  let scale = 1;
  let offsetX = 0;
  let offsetY = 0;

  function resize() {
    const w = canvas.clientWidth || window.innerWidth;
    const h = canvas.clientHeight || window.innerHeight;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    scale = Math.min(canvas.width / FIELD.width, canvas.height / FIELD.height);
    offsetX = (canvas.width - FIELD.width * scale) / 2;
    offsetY = (canvas.height - FIELD.height * scale) / 2;
  }
  window.addEventListener('resize', resize);
  resize();

  function drawBackground(time) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    // Sunset wash over the whole frame, then the sand.
    const sky = ctx.createLinearGradient(0, 0, 0, canvas.height);
    sky.addColorStop(0, '#ff9a5a');
    sky.addColorStop(0.45, '#f7b267');
    sky.addColorStop(1, '#e8a04c');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(scale, 0, 0, scale, offsetX, offsetY);
    const sand = ctx.createLinearGradient(0, 0, FIELD.width, FIELD.height);
    sand.addColorStop(0, PALETTE.sandLight);
    sand.addColorStop(0.5, PALETTE.sand);
    sand.addColorStop(1, PALETTE.sandDark);
    ctx.fillStyle = sand;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    // The sea along the top edge, with slow waves rolling in.
    ctx.fillStyle = PALETTE.sea;
    ctx.fillRect(0, 0, FIELD.width, 62);
    ctx.fillStyle = PALETTE.seaDeep;
    ctx.fillRect(0, 0, FIELD.width, 26);
    ctx.strokeStyle = 'rgba(191, 232, 226, 0.7)';
    ctx.lineWidth = 3;
    for (let row = 0; row < 3; row += 1) {
      ctx.beginPath();
      for (let x = 0; x <= FIELD.width; x += 16) {
        const y = 14 + row * 16 + Math.sin(x * 0.02 + time * 1.4 + row * 2.1) * 4;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    // A patch of grass in the infield, so the middle of the circuit is not bare sand.
    ctx.fillStyle = PALETTE.grass;
    ctx.beginPath();
    ctx.ellipse(640, 380, 220, 110, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.08)';
    ctx.beginPath();
    ctx.ellipse(640, 380, 220, 110, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawDecorations() {
    for (const [x, y, r] of ROCKS) {
      ctx.fillStyle = '#8d8578';
      ctx.beginPath();
      ctx.ellipse(x, y, r, r * 0.7, 0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.25)';
      ctx.beginPath();
      ctx.ellipse(x - r * 0.25, y - r * 0.25, r * 0.45, r * 0.28, 0.3, 0, Math.PI * 2);
      ctx.fill();
    }
    for (const [x, y] of PALMS) {
      // Trunk, then a five-frond canopy.
      ctx.strokeStyle = '#7a5230';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + 4, y - 12, x + 2, y - 22);
      ctx.stroke();
      ctx.fillStyle = '#3f8f4f';
      for (let f = 0; f < 5; f += 1) {
        const a = (f / 5) * Math.PI * 2 + 0.4;
        ctx.beginPath();
        ctx.ellipse(x + 2 + Math.cos(a) * 12, y - 22 + Math.sin(a) * 8, 13, 5, a, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#2c6b38';
      ctx.beginPath();
      ctx.arc(x + 2, y - 22, 5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawSkids(skids) {
    ctx.save();
    for (const m of skids.marks) {
      ctx.globalAlpha = m.alpha;
      ctx.fillStyle = '#1c1a20';
      ctx.save();
      ctx.translate(m.x, m.y);
      ctx.rotate(m.angle);
      ctx.fillRect(-7, -1.75, 14, 3.5);
      ctx.restore();
    }
    ctx.restore();
  }

  /** One car, drawn top-down: body, nose, wing, roof stripe and a number roundel. */
  function drawCar(car, isPlayer, time) {
    const def = car.def;
    const len = 30 * def.nose;
    const wid = 16;
    ctx.save();
    ctx.translate(car.x, car.y);
    ctx.rotate(car.angle);
    // Shadow, offset toward the low sun.
    ctx.fillStyle = 'rgba(20, 10, 0, 0.28)';
    ctx.beginPath();
    ctx.ellipse(3, 4, len * 0.55, wid * 0.62, 0, 0, Math.PI * 2);
    ctx.fill();
    // Rear wing for the winged cars.
    if (def.wing) {
      ctx.fillStyle = def.dark;
      ctx.fillRect(-len / 2 - 3, -wid / 2 - 1, 5, wid + 2);
    }
    // Body: a rounded nose, a tapered tail.
    ctx.fillStyle = def.color;
    ctx.beginPath();
    ctx.moveTo(len / 2, 0);
    ctx.quadraticCurveTo(len / 2 - 2, -wid / 2, len * 0.18, -wid / 2);
    ctx.lineTo(-len / 2 + 2, -wid / 2 + 1);
    ctx.quadraticCurveTo(-len / 2 - 2, 0, -len / 2 + 2, wid / 2 - 1);
    ctx.lineTo(len * 0.18, wid / 2);
    ctx.quadraticCurveTo(len / 2 - 2, wid / 2, len / 2, 0);
    ctx.closePath();
    ctx.fill();
    // Roof stripe down the middle for the striped cars.
    if (def.stripe) {
      ctx.fillStyle = def.accent;
      ctx.fillRect(-len * 0.12, -2.5, len * 0.32, 5);
    }
    // Cockpit and windscreen.
    ctx.fillStyle = '#20242e';
    ctx.beginPath();
    ctx.ellipse(len * 0.05, 0, 6, 5.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(180,220,255,0.75)';
    ctx.beginPath();
    ctx.ellipse(len * 0.3, 0, 3.5, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    // Wheels: four dark blocks, turned visibly when the car steers.
    ctx.fillStyle = '#14141a';
    const steerTurn = (car.steer || 0) * 0.35;
    for (const [wx, wy, front] of [
      [len * 0.32, -wid / 2 - 1, true], [len * 0.32, wid / 2 + 1, true],
      [-len * 0.3, -wid / 2 - 1, false], [-len * 0.3, wid / 2 + 1, false],
    ]) {
      ctx.save();
      ctx.translate(wx, wy);
      ctx.rotate(front ? steerTurn : 0);
      ctx.fillRect(-4, -2, 8, 4);
      ctx.restore();
    }
    ctx.restore();
    // Player marker: a small gold triangle above the player's car, so the eye
    // finds it instantly in a field of five.
    if (isPlayer) {
      const bob = Math.sin(time * 5) * 2;
      ctx.fillStyle = PALETTE.gold;
      ctx.beginPath();
      ctx.moveTo(car.x, car.y - 26 + bob);
      ctx.lineTo(car.x - 7, car.y - 36 + bob);
      ctx.lineTo(car.x + 7, car.y - 36 + bob);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.35)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    // Boost flame when a pad fires.
    if (car.boost > 0) {
      const fx = Math.cos(car.angle);
      const fy = Math.sin(car.angle);
      ctx.fillStyle = 'rgba(255, 159, 28, 0.85)';
      ctx.beginPath();
      ctx.moveTo(car.x - fx * (len / 2), car.y - fy * (len / 2));
      ctx.lineTo(car.x - fx * (len / 2 + 16 + Math.random() * 8), car.y - fy * (len / 2 + 16) - 5);
      ctx.lineTo(car.x - fx * (len / 2 + 16 + Math.random() * 8), car.y - fy * (len / 2 + 16) + 5);
      ctx.closePath();
      ctx.fill();
    }
  }

  /** Speed streaks: short lines past the cars when the player is flat out. */
  function drawSpeedStreaks(player, time) {
    const speed = Math.abs(player.speed);
    if (speed < 220) return;
    const strength = Math.min(1, (speed - 220) / 120);
    ctx.save();
    ctx.globalAlpha = 0.35 * strength;
    ctx.strokeStyle = '#fff3d6';
    ctx.lineWidth = 2;
    const dir = player.angle;
    for (let i = 0; i < 14; i += 1) {
      const a = Math.random() * Math.PI * 2;
      const r = 90 + Math.random() * 260;
      const cx = player.x + Math.cos(a) * r;
      const cy = player.y + Math.sin(a) * r;
      const len = 14 + Math.random() * 22;
      ctx.beginPath();
      ctx.moveTo(cx - Math.cos(dir) * len, cy - Math.sin(dir) * len);
      ctx.lineTo(cx + Math.cos(dir) * len, cy + Math.sin(dir) * len);
      ctx.stroke();
    }
    ctx.restore();
  }

  /** The sun glare in the top-left, warm and soft, never over the road. */
  function drawSunGlare() {
    const g = ctx.createRadialGradient(120, 60, 10, 120, 60, 260);
    g.addColorStop(0, 'rgba(255, 236, 180, 0.5)');
    g.addColorStop(1, 'rgba(255, 236, 180, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 420, 320);
  }

  return {
    draw(state, time) {
      drawBackground(time);
      drawDecorations();
      state.drawTrack(ctx);
      drawSkids(state.skids);
      for (const car of state.cars) drawCar(car, car === state.player, time);
      drawSpeedStreaks(state.player, time);
      drawSunGlare();
    },
    canvas,
  };
}
