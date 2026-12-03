// Ember Coast Grand Prix — the circuit: its centreline, its geometry and its paint.
// The centreline is a closed Catmull-Rom spline through the control points, sampled
// densely once at boot. Every lookup the game needs (nearest point, curvature ahead,
// a point a given distance along the track) works off that sample table, so the
// physics, the AI and the minimap all agree on where the road is.
import { BOOST_PADS, CONTROL_POINTS, FIELD, OIL_SLICKS, PALETTE, TRACK_HALF_WIDTH } from './config.js';

/** Samples along the closed centreline; 800 keeps the nearest-point lookup cheap. */
export const SAMPLES = 800;

/** One sampled point: position, heading along the track and the outward normal. */
export function buildTrack() {
  const pts = [];
  const n = CONTROL_POINTS.length;
  const per = SAMPLES / n;
  for (let i = 0; i < n; i += 1) {
    const p0 = CONTROL_POINTS[(i - 1 + n) % n];
    const p1 = CONTROL_POINTS[i];
    const p2 = CONTROL_POINTS[(i + 1) % n];
    const p3 = CONTROL_POINTS[(i + 2) % n];
    const steps = Math.round(per);
    for (let s = 0; s < steps; s += 1) {
      const t = s / steps;
      const t2 = t * t;
      const t3 = t2 * t;
      const x = 0.5 * ((2 * p1[0]) + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3);
      const y = 0.5 * ((2 * p1[1]) + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3);
      pts.push({ x, y, angle: 0, nx: 0, ny: 0 });
    }
  }
  // Heading and normal from neighbours, so the road has a direction everywhere.
  for (let i = 0; i < pts.length; i += 1) {
    const a = pts[(i - 1 + pts.length) % pts.length];
    const b = pts[(i + 1) % pts.length];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len = Math.hypot(dx, dy) || 1;
    pts[i].angle = Math.atan2(dy, dx);
    pts[i].nx = -dy / len;
    pts[i].ny = dx / len;
  }
  // Cumulative length, for boost/oil placement and the minimap.
  let length = 0;
  for (let i = 0; i < pts.length; i += 1) {
    const b = pts[(i + 1) % pts.length];
    length += Math.hypot(b.x - pts[i].x, b.y - pts[i].y);
    pts[i].dist = length;
  }
  return { points: pts, length, halfWidth: TRACK_HALF_WIDTH };
}

/** Index of the centreline sample nearest to (x, y). Brute force is fast enough: 800 samples. */
export function nearestSample(track, x, y) {
  const pts = track.points;
  let best = 0;
  let bestD = Infinity;
  for (let i = 0; i < pts.length; i += 1) {
    const dx = pts[i].x - x;
    const dy = pts[i].y - y;
    const d = dx * dx + dy * dy;
    if (d < bestD) {
      bestD = d;
      best = i;
    }
  }
  return { index: best, distance: Math.sqrt(bestD) };
}

/** How sharply the track turns `ahead` samples past `index` (radians per sample). */
export function curvatureAhead(track, index, ahead) {
  const pts = track.points;
  const a = pts[index].angle;
  const b = pts[(index + ahead) % pts.length].angle;
  let diff = b - a;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  return diff;
}

/** A point on the centreline `back` px behind sample `index`, plus its heading. */
export function pointBehind(track, index, back) {
  const pts = track.points;
  const stepLen = track.length / pts.length;
  const steps = Math.max(0, Math.round(back / stepLen));
  const p = pts[(index - steps + pts.length * 2) % pts.length];
  return p;
}

/** Signed distance from the centreline: negative is inside the turn's left edge. */
export function lateralOffset(track, index, x, y) {
  const p = track.points[index];
  return (x - p.x) * p.nx + (y - p.y) * p.ny;
}

// ---- painting ---------------------------------------------------------------

function strokePath(ctx, pts, width, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i += 1) ctx.lineTo(pts[i].x, pts[i].y);
  ctx.closePath();
  ctx.stroke();
}

/** Red/white kerb blocks along a stretch of the edge, for the hairpin and chicane. */
function drawKerb(ctx, track, from, to, side) {
  const pts = track.points;
  const step = 2;
  for (let i = from; i < to; i += step) {
    const p = pts[i % pts.length];
    const off = side * (track.halfWidth - 2);
    const x = p.x + p.nx * off;
    const y = p.y + p.ny * off;
    ctx.fillStyle = (Math.floor(i / step) % 2 === 0) ? PALETTE.kerbRed : PALETTE.kerbWhite;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(p.angle);
    ctx.fillRect(-7, -7, 14, 14);
    ctx.restore();
  }
}

/** The chequered finish band across the road at sample 0, plus its gantry. */
function drawFinishLine(ctx, track) {
  const p = track.points[0];
  const half = track.halfWidth;
  const cols = 8;
  const rows = 2;
  const w = (half * 2) / cols;
  const h = 16 / rows;
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      ctx.fillStyle = (r + c) % 2 === 0 ? '#111116' : '#f5f2e8';
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.angle);
      ctx.fillRect(-half + c * w, -8 + r * h, w + 0.5, h + 0.5);
      ctx.restore();
    }
  }
  // Gantry: two posts and an EMBER COAST banner over the line.
  const px = p.nx;
  const py = p.ny;
  ctx.fillStyle = '#1d1a24';
  ctx.fillRect(p.x + px * (half + 10) - 4, p.y + py * (half + 10) - 4, 8, 8);
  ctx.fillRect(p.x - px * (half + 10) - 4, p.y - py * (half + 10) - 4, 8, 8);
  ctx.save();
  ctx.translate(p.x, p.y - 4);
  ctx.rotate(p.angle);
  ctx.fillStyle = '#ff5a1f';
  ctx.fillRect(-half - 8, -26, half * 2 + 16, 16);
  ctx.fillStyle = '#fff7e8';
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('EMBER COAST', 0, -18);
  ctx.restore();
}

/** A boost pad: a chevron strip across the road that glows orange. */
function drawBoostPad(ctx, track, index) {
  const p = track.points[index % track.points.length];
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(p.angle);
  ctx.fillStyle = PALETTE.boostPad;
  ctx.globalAlpha = 0.92;
  for (let k = -1; k <= 1; k += 1) {
    ctx.beginPath();
    ctx.moveTo(k * 12 - 14, -30);
    ctx.lineTo(k * 12, -18);
    ctx.lineTo(k * 12 + 14, -30);
    ctx.lineTo(k * 12 + 14, -18);
    ctx.lineTo(k * 12, -6);
    ctx.lineTo(k * 12 - 14, -18);
    ctx.closePath();
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.restore();
}

/** An oil slick: a dark glossy ellipse the cars slide on. */
function drawOilSlick(ctx, track, index) {
  const p = track.points[index % track.points.length];
  ctx.save();
  ctx.translate(p.x + p.nx * 8, p.y + p.ny * 8);
  ctx.rotate(p.angle + 0.4);
  ctx.fillStyle = PALETTE.oil;
  ctx.globalAlpha = 0.88;
  ctx.beginPath();
  ctx.ellipse(0, 0, 26, 15, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 0.35;
  ctx.fillStyle = '#5a4a8a';
  ctx.beginPath();
  ctx.ellipse(-6, -4, 10, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.globalAlpha = 1;
}

/** Paint the whole circuit: asphalt, edges, kerbs, centre dashes, pads, slicks, line. */
export function drawTrack(ctx, track) {
  const pts = track.points;
  // Dark shoulder, then asphalt, so the road has a hard edge against the sand.
  strokePath(ctx, pts, track.halfWidth * 2 + 10, PALETTE.asphaltEdge);
  strokePath(ctx, pts, track.halfWidth * 2, PALETTE.asphalt);
  // Edge lines, left and right.
  const left = pts.map((p) => ({ x: p.x + p.nx * (track.halfWidth - 4), y: p.y + p.ny * (track.halfWidth - 4) }));
  const right = pts.map((p) => ({ x: p.x - p.nx * (track.halfWidth - 4), y: p.y - p.ny * (track.halfWidth - 4) }));
  strokePath(ctx, left, 3, 'rgba(245,242,232,0.55)');
  strokePath(ctx, right, 3, 'rgba(245,242,232,0.55)');
  // Dashed centre line.
  ctx.setLineDash([18, 22]);
  strokePath(ctx, pts, 3, 'rgba(232,228,210,0.5)');
  ctx.setLineDash([]);
  // Kerbs on the hairpin (samples ~560-660) and the chicane (~740-790).
  drawKerb(ctx, track, 560, 664, 1);
  drawKerb(ctx, track, 560, 664, -1);
  drawKerb(ctx, track, 736, 792, 1);
  drawKerb(ctx, track, 736, 792, -1);
  for (const pad of BOOST_PADS) drawBoostPad(ctx, track, pad);
  for (const slick of OIL_SLICKS) drawOilSlick(ctx, track, slick);
  drawFinishLine(ctx, track);
}

/** The minimap path: the centreline scaled into a box. Returns a path function. */
export function minimapTransform(track, box) {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const p of track.points) {
    if (p.x < minX) minX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.x > maxX) maxX = p.x;
    if (p.y > maxY) maxY = p.y;
  }
  const scale = Math.min((box.w - 16) / (maxX - minX), (box.h - 16) / (maxY - minY));
  const ox = box.x + 8 + ((box.w - 16) - (maxX - minX) * scale) / 2 - minX * scale;
  const oy = box.y + 8 + ((box.h - 16) - (maxY - minY) * scale) / 2 - minY * scale;
  return (x, y) => [ox + x * scale, oy + y * scale];
}

export { FIELD };
