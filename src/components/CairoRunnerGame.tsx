import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Film,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Trophy,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { UI_COPY } from '../data/i18n';
import type { Language } from '../types/portfolio';
import {
  RUNNER_CONSTANTS,
  applyRunnerAction,
  createInitialRunnerState,
  stepRunnerSimulation,
  type CairoZone,
  type CollectibleEntity,
  type ObstacleEntity,
  type RunnerAction,
  type RunnerState,
} from '../utils/runnerEngine';

const HIGH_SCORE_KEY = 'cairo_runner_high_score';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  color: string;
  size: number;
}

interface CairoRunnerGameProps {
  lang: Language;
  reducedMotion?: boolean;
  onExploreWork?: () => void;
}

function readStoredHighScore(): number {
  if (typeof window === 'undefined') return 0;
  try {
    const raw = Number(window.localStorage.getItem(HIGH_SCORE_KEY));
    return Number.isFinite(raw) && raw > 0 ? Math.floor(raw) : 0;
  } catch {
    return 0;
  }
}

function saveStoredHighScore(score: number) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(HIGH_SCORE_KEY, String(Math.floor(score)));
  } catch {
    // Ignore restricted storage errors
  }
}

function playSfx(kind: 'jump' | 'slide' | 'pickup' | 'crash', enabled: boolean) {
  if (!enabled || typeof window === 'undefined') return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const t = ctx.currentTime;

    if (kind === 'pickup') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(540, t);
      osc.frequency.exponentialRampToValueAtTime(880, t + 0.11);
      gain.gain.setValueAtTime(0.08, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
    } else if (kind === 'jump') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(220, t);
      osc.frequency.exponentialRampToValueAtTime(480, t + 0.14);
      gain.gain.setValueAtTime(0.06, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
    } else if (kind === 'slide') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(190, t);
      osc.frequency.exponentialRampToValueAtTime(80, t + 0.14);
      gain.gain.setValueAtTime(0.04, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
    } else {
      osc.type = 'square';
      osc.frequency.setValueAtTime(140, t);
      osc.frequency.exponentialRampToValueAtTime(42, t + 0.28);
      gain.gain.setValueAtTime(0.09, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
    }

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.32);
    window.setTimeout(() => ctx.close().catch(() => {}), 380);
  } catch {
    // Gracefully ignore blocked autoplay
  }
}

/** Projects a logical (laneX, z) coordinate onto a 2.5D graphic-novel perspective canvas. */
function project(
  laneX: number,
  z: number,
  w: number,
  h: number
): { x: number; y: number; scale: number } {
  const horizonY = h * 0.34;
  const playerY = h * 0.87;
  // Perspective compression so distant items converge dramatically
  const depth = Math.max(0.001, Math.min(1.25, z));
  const p = 1 - Math.pow(Math.min(depth, 1), 0.62);
  const scale = 0.18 + p * 0.82;
  const roadHalfBottom = w * 0.36;
  const roadHalfTop = w * 0.065;
  const laneSpacing = (roadHalfTop + (roadHalfBottom - roadHalfTop) * p) * 0.68;
  return {
    x: w * 0.5 + laneX * laneSpacing,
    y: horizonY + (playerY - horizonY) * p,
    scale,
  };
}

function drawCairoBackground(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  zone: CairoZone,
  scrollPhase: number,
  speedRatio: number
) {
  const horizonY = h * 0.34;

  // Sky / tunnel upper vault palette per zone (all inside red-noir universe!)
  const skyGrad = ctx.createLinearGradient(0, 0, 0, horizonY + 30);
  if (zone === 'metro') {
    skyGrad.addColorStop(0, '#09080c');
    skyGrad.addColorStop(1, '#261215');
  } else if (zone === 'tracks') {
    skyGrad.addColorStop(0, '#050507');
    skyGrad.addColorStop(1, '#1d0d10');
  } else if (zone === 'streets') {
    skyGrad.addColorStop(0, '#0a0910');
    skyGrad.addColorStop(0.65, '#2b0d12');
    skyGrad.addColorStop(1, '#4c161b');
  } else {
    skyGrad.addColorStop(0, '#09080d');
    skyGrad.addColorStop(0.55, '#3b0e14');
    skyGrad.addColorStop(1, '#7a161c');
  }
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, w, h);

  // Subtle crimson moon on outdoor Cairo zones
  if (zone === 'streets' || zone === 'rooftops') {
    const moonR = zone === 'rooftops' ? h * 0.22 : h * 0.14;
    const moonX = w * 0.72;
    const moonY = horizonY - moonR * 0.35;
    ctx.save();
    ctx.beginPath();
    ctx.arc(moonX, moonY, moonR, 0, Math.PI * 2);
    ctx.fillStyle = zone === 'rooftops' ? '#DC1E26' : '#B51A22';
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = '#F1E9D8';
    ctx.stroke();
    ctx.restore();
  }

  // Far Cairo silhouette layer
  if (zone === 'rooftops') {
    // Distant Giza Pyramids silhouette
    ctx.fillStyle = '#120b0e';
    ctx.beginPath();
    ctx.moveTo(w * 0.08, horizonY);
    ctx.lineTo(w * 0.22, horizonY - h * 0.16);
    ctx.lineTo(w * 0.36, horizonY);
    ctx.lineTo(w * 0.48, horizonY - h * 0.12);
    ctx.lineTo(w * 0.62, horizonY);
    ctx.closePath();
    ctx.fill();
    // Minarets & Cairo dome silhouette on right
    ctx.fillStyle = '#09080a';
    ctx.beginPath();
    ctx.arc(w * 0.76, horizonY, w * 0.065, Math.PI, 0);
    ctx.fill();
    ctx.fillRect(w * 0.68, horizonY - h * 0.21, 9, h * 0.21);
    ctx.fillRect(w * 0.83, horizonY - h * 0.19, 8, h * 0.19);
  } else if (zone === 'streets') {
    // Old Cairo buildings & balconies on left and right
    ctx.fillStyle = '#0d0a0c';
    for (let i = 0; i < 6; i++) {
      const bx = i < 3 ? i * (w * 0.12) : w * 0.65 + (i - 3) * (w * 0.12);
      const bh = h * (0.16 + ((i * 37) % 10) * 0.012);
      ctx.fillRect(bx, horizonY - bh, w * 0.11, bh + 4);
      // Warm mashrabiya window glints
      ctx.fillStyle = i % 2 === 0 ? '#E8A849' : '#DC1E26';
      for (let wy = 0; wy < 2; wy++) {
        ctx.fillRect(bx + 12, horizonY - bh + 18 + wy * 22, 10, 12);
        ctx.fillRect(bx + w * 0.06, horizonY - bh + 18 + wy * 22, 10, 12);
      }
      ctx.fillStyle = '#0d0a0c';
    }
  } else {
    // Metro / underground arched tunnel ribs sweeping toward camera
    for (let i = 0; i < 7; i++) {
      const t = (i / 7 + (scrollPhase % 1) / 7) % 1;
      const p = 1 - Math.pow(1 - t, 1.5);
      const archHalfW = w * 0.12 + p * w * 0.48;
      const archTopY = horizonY - p * h * 0.38;
      ctx.strokeStyle =
        zone === 'metro'
          ? `rgba(241, 233, 216, ${0.08 + p * 0.2})`
          : `rgba(220, 30, 38, ${0.12 + p * 0.26})`;
      ctx.lineWidth = 2 + p * 5;
      ctx.beginPath();
      ctx.moveTo(w * 0.5 - archHalfW, h * 0.92);
      ctx.lineTo(w * 0.5 - archHalfW, archTopY + h * 0.12);
      ctx.quadraticCurveTo(w * 0.5, archTopY - h * 0.08, w * 0.5 + archHalfW, archTopY + h * 0.12);
      ctx.lineTo(w * 0.5 + archHalfW, h * 0.92);
      ctx.stroke();

      // Overhead station / tunnel light
      const lampY = archTopY + h * 0.03;
      ctx.fillStyle = zone === 'metro' ? '#F1E9D8' : '#DC1E26';
      ctx.globalAlpha = 0.25 + p * 0.55;
      ctx.fillRect(w * 0.5 - 12 * p, lampY, 24 * p, 4 * p);
      // Side tunnel crimson/amber marker lights on walls so outer gutters feel alive
      ctx.fillStyle = i % 2 === 0 ? '#DC1E26' : '#E8A849';
      ctx.globalAlpha = 0.2 + p * 0.55;
      ctx.fillRect(w * 0.5 - archHalfW + 8 * p, horizonY + p * h * 0.14, 18 * p, 5 * p);
      ctx.fillRect(w * 0.5 + archHalfW - 26 * p, horizonY + p * h * 0.14, 18 * p, 5 * p);
      ctx.globalAlpha = 1;
    }
  }

  // Ground plane
  ctx.fillStyle = zone === 'rooftops' ? '#121014' : zone === 'streets' ? '#161113' : '#0b0a0d';
  ctx.fillRect(0, horizonY, w, h - horizonY);

  // Subtle side wall tile bands / perspective ballast lines in outer gutters
  for (let i = 0; i < 6; i++) {
    const z = 1 - ((i / 6 + scrollPhase * 0.65) % 1);
    const lIn = project(-1.42, z, w, h);
    const rIn = project(1.42, z, w, h);
    ctx.strokeStyle =
      zone === 'metro' || zone === 'tracks'
        ? `rgba(220, 30, 38, ${0.06 + lIn.scale * 0.18})`
        : `rgba(232, 168, 73, ${0.06 + lIn.scale * 0.16})`;
    ctx.lineWidth = Math.max(1, 2.5 * lIn.scale);
    ctx.beginPath();
    ctx.moveTo(0, lIn.y);
    ctx.lineTo(lIn.x, lIn.y);
    ctx.moveTo(rIn.x, rIn.y);
    ctx.lineTo(w, rIn.y);
    ctx.stroke();
  }

  // Perspective 3-lane track / street deck
  const roadTopL = w * 0.5 - w * 0.065;
  const roadTopR = w * 0.5 + w * 0.065;
  const roadBotL = w * 0.5 - w * 0.36;
  const roadBotR = w * 0.5 + w * 0.36;

  ctx.fillStyle = zone === 'metro' || zone === 'tracks' ? '#19161b' : '#1d1719';
  ctx.beginPath();
  ctx.moveTo(roadTopL, horizonY);
  ctx.lineTo(roadTopR, horizonY);
  ctx.lineTo(roadBotR, h);
  ctx.lineTo(roadBotL, h);
  ctx.closePath();
  ctx.fill();

  // Crimson-and-cream comic side curbs
  ctx.strokeStyle = '#DC1E26';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(roadTopL, horizonY);
  ctx.lineTo(roadBotL, h);
  ctx.moveTo(roadTopR, horizonY);
  ctx.lineTo(roadBotR, h);
  ctx.stroke();

  // Moving sleepers / street crossbars for visceral speed feedback
  const bars = 12;
  for (let i = 0; i < bars; i++) {
    const z = 1 - ((i / bars + scrollPhase * 0.65) % 1);
    const left = project(-1.42, z, w, h);
    const right = project(1.42, z, w, h);
    ctx.strokeStyle =
      zone === 'metro' || zone === 'tracks'
        ? `rgba(241, 233, 216, ${0.08 + left.scale * 0.16})`
        : `rgba(220, 30, 38, ${0.08 + left.scale * 0.18})`;
    ctx.lineWidth = Math.max(1, 3.5 * left.scale);
    ctx.beginPath();
    ctx.moveTo(left.x, left.y);
    ctx.lineTo(right.x, right.y);
    ctx.stroke();
  }

  // Lane divider dashed lines
  for (const div of [-0.5, 0.5]) {
    const top = project(div, 1, w, h);
    const bot = project(div, 0, w, h);
    ctx.strokeStyle = 'rgba(241, 233, 216, 0.32)';
    ctx.lineWidth = 2.5;
    ctx.setLineDash([12, 16]);
    ctx.lineDashOffset = -scrollPhase * 90;
    ctx.beginPath();
    ctx.moveTo(top.x, top.y);
    ctx.lineTo(bot.x, bot.y);
    ctx.stroke();
  }
  ctx.setLineDash([]);

  // Side Cairo street lanterns scrolling past in outdoor zones
  if (zone === 'streets' || zone === 'rooftops') {
    for (let i = 0; i < 4; i++) {
      const z = 1 - ((i / 4 + scrollPhase * 0.5) % 1);
      for (const side of [-1.72, 1.72]) {
        const pt = project(side, z, w, h);
        const poleH = 85 * pt.scale;
        ctx.fillStyle = '#070709';
        ctx.fillRect(pt.x - 3 * pt.scale, pt.y - poleH, 6 * pt.scale, poleH);
        ctx.beginPath();
        ctx.arc(pt.x, pt.y - poleH, 9 * pt.scale, 0, Math.PI * 2);
        ctx.fillStyle = side < 0 ? '#E8A849' : '#DC1E26';
        ctx.fill();
      }
    }
  }

  // Dynamic crimson speed lines at edges as speed increases
  if (speedRatio > 0.25) {
    ctx.strokeStyle = `rgba(241, 233, 216, ${Math.min(0.28, speedRatio * 0.25)})`;
    ctx.lineWidth = 2;
    for (let i = 0; i < 6; i++) {
      const leftSide = i % 2 === 0;
      const sx = leftSide ? w * (0.04 + (i % 3) * 0.04) : w * (0.96 - (i % 3) * 0.04);
      const sy = ((scrollPhase * 420 + i * 110) % h);
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx + (leftSide ? -10 : 10), sy + 46);
      ctx.stroke();
    }
  }
}

function drawObstacle(
  ctx: CanvasRenderingContext2D,
  obs: ObstacleEntity,
  w: number,
  h: number
) {
  const pt = project(obs.lane, obs.z, w, h);
  const s = pt.scale;
  const objW = 86 * s;

  ctx.save();
  if (obs.kind === 'barrier') {
    const objH = 44 * s;
    const x = pt.x - objW / 2;
    const y = pt.y - objH;
    // Drop shadow
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(x + 4 * s, pt.y - 4 * s, objW, 8 * s);
    // Main striped comic barrier
    ctx.fillStyle = '#F1E9D8';
    ctx.fillRect(x, y, objW, objH * 0.62);
    ctx.fillStyle = '#DC1E26';
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo(x + i * (objW / 4), y);
      ctx.lineTo(x + i * (objW / 4) + objW * 0.14, y);
      ctx.lineTo(x + i * (objW / 4) + objW * 0.06, y + objH * 0.62);
      ctx.lineTo(x + i * (objW / 4) - objW * 0.06, y + objH * 0.62);
      ctx.closePath();
      ctx.fill();
    }
    ctx.strokeStyle = '#070709';
    ctx.lineWidth = Math.max(1.5, 3 * s);
    ctx.strokeRect(x, y, objW, objH * 0.62);
    // Legs
    ctx.fillStyle = '#070709';
    ctx.fillRect(x + objW * 0.14, y + objH * 0.62, 8 * s, objH * 0.38);
    ctx.fillRect(x + objW * 0.78, y + objH * 0.62, 8 * s, objH * 0.38);
    // Tiny up chevron jump hint
    ctx.fillStyle = '#F1E9D8';
    ctx.beginPath();
    ctx.moveTo(pt.x, y - 14 * s);
    ctx.lineTo(pt.x - 8 * s, y - 5 * s);
    ctx.lineTo(pt.x + 8 * s, y - 5 * s);
    ctx.closePath();
    ctx.fill();
  } else if (obs.kind === 'overhead_sign') {
    const signH = 44 * s;
    const postH = 112 * s;
    const x = pt.x - objW * 0.56;
    const signY = pt.y - postH;
    // Left & right support poles
    ctx.fillStyle = '#201d22';
    ctx.fillRect(x, signY, 7 * s, postH);
    ctx.fillRect(x + objW * 1.12 - 7 * s, signY, 7 * s, postH);
    // Crimson station sign board hanging overhead
    ctx.fillStyle = '#DC1E26';
    ctx.fillRect(x, signY, objW * 1.12, signH);
    ctx.strokeStyle = '#F1E9D8';
    ctx.lineWidth = Math.max(1.5, 2.8 * s);
    ctx.strokeRect(x, signY, objW * 1.12, signH);
    // Cream stripe + down arrow slide cue
    ctx.fillStyle = '#F1E9D8';
    ctx.fillRect(x + 8 * s, signY + signH * 0.36, objW * 1.12 - 16 * s, 6 * s);
    ctx.beginPath();
    ctx.moveTo(pt.x, signY + signH + 14 * s);
    ctx.lineTo(pt.x - 9 * s, signY + signH + 4 * s);
    ctx.lineTo(pt.x + 9 * s, signY + signH + 4 * s);
    ctx.closePath();
    ctx.fill();
  } else {
    // Express Cairo Metro Car (switch lane!)
    const trainW = objW * 1.06;
    const trainH = 112 * s;
    const x = pt.x - trainW / 2;
    const y = pt.y - trainH;
    // Body
    ctx.fillStyle = '#19171c';
    ctx.fillRect(x, y, trainW, trainH);
    // Red racing stripe
    ctx.fillStyle = '#DC1E26';
    ctx.fillRect(x, y + trainH * 0.52, trainW, trainH * 0.16);
    // Front windshield
    ctx.fillStyle = '#F1E9D8';
    ctx.globalAlpha = 0.85;
    ctx.fillRect(x + trainW * 0.12, y + trainH * 0.14, trainW * 0.76, trainH * 0.28);
    ctx.globalAlpha = 1;
    // Ink frame
    ctx.strokeStyle = '#070709';
    ctx.lineWidth = Math.max(2, 3.5 * s);
    ctx.strokeRect(x, y, trainW, trainH);
    // Glowing twin headlights
    for (const hx of [x + trainW * 0.22, x + trainW * 0.78]) {
      ctx.beginPath();
      ctx.arc(hx, y + trainH * 0.82, 9 * s, 0, Math.PI * 2);
      ctx.fillStyle = '#FFF3C4';
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawCollectible(
  ctx: CanvasRenderingContext2D,
  item: CollectibleEntity,
  w: number,
  h: number,
  time: number
) {
  const pt = project(item.lane, item.z, w, h);
  const s = pt.scale;
  const bob = Math.sin(time * 6 + item.id) * 6 * s;
  const elev = item.elevated ? 64 * s : 28 * s;
  const cx = pt.x;
  const cy = pt.y - elev + bob;
  const r = Math.max(6, 17 * s);

  ctx.save();
  // Glow halo
  ctx.beginPath();
  ctx.arc(cx, cy, r * 1.45, 0, Math.PI * 2);
  ctx.fillStyle =
    item.kind === 'clapper'
      ? 'rgba(241, 233, 216, 0.26)'
      : 'rgba(220, 30, 38, 0.28)';
  ctx.fill();

  if (item.kind === 'reel') {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fillStyle = '#181415';
    ctx.fill();
    ctx.lineWidth = Math.max(1.5, 2.5 * s);
    ctx.strokeStyle = '#F1E9D8';
    ctx.stroke();
    for (let a = 0; a < 4; a++) {
      const ang = (a * Math.PI) / 2 + time * 3;
      ctx.beginPath();
      ctx.arc(cx + Math.cos(ang) * r * 0.5, cy + Math.sin(ang) * r * 0.5, r * 0.19, 0, Math.PI * 2);
      ctx.fillStyle = '#F1E9D8';
      ctx.fill();
    }
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.22, 0, Math.PI * 2);
    ctx.fillStyle = '#DC1E26';
    ctx.fill();
  } else if (item.kind === 'clapper') {
    ctx.fillStyle = '#DC1E26';
    ctx.fillRect(cx - r, cy - r * 0.72, r * 2, r * 1.44);
    ctx.fillStyle = '#F1E9D8';
    ctx.fillRect(cx - r, cy - r * 0.72, r * 2, r * 0.42);
    ctx.strokeStyle = '#070709';
    ctx.lineWidth = Math.max(1.5, 2.2 * s);
    ctx.strokeRect(cx - r, cy - r * 0.72, r * 2, r * 1.44);
  } else {
    // Timeline edit bar icon
    ctx.fillStyle = '#F1E9D8';
    ctx.fillRect(cx - r * 1.1, cy - r * 0.55, r * 2.2, r * 1.1);
    ctx.fillStyle = '#DC1E26';
    ctx.fillRect(cx - r * 0.85, cy - r * 0.25, r * 0.85, r * 0.5);
    ctx.strokeStyle = '#070709';
    ctx.lineWidth = Math.max(1.5, 2.2 * s);
    ctx.strokeRect(cx - r * 1.1, cy - r * 0.55, r * 2.2, r * 1.1);
  }
  ctx.restore();
}

/** Draws stylized red-noir cartoon Samir running from behind/3-quarter view with curly hair & black hoodie. */
function drawSamirRunner(
  ctx: CanvasRenderingContext2D,
  state: RunnerState,
  w: number,
  h: number,
  time: number
) {
  const pt = project(state.laneX, 0, w, h);
  const jumpOffset = state.jumpHeight * 112;
  const isSliding = state.slideTimer > 0.02;
  const isMoving = state.phase === 'playing';
  const stride = isMoving ? Math.sin(time * 16) : 0;
  const bob = isMoving && state.jumpHeight < 0.05 && !isSliding ? Math.abs(Math.cos(time * 16)) * 6 : 0;
  const tilt = (state.lane - state.laneX) * 0.35;

  const baseX = pt.x;
  const baseY = pt.y;

  // Ground shadow shrinks during jump
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(
    baseX,
    baseY + 4,
    30 * (1 - state.jumpHeight * 0.42),
    9 * (1 - state.jumpHeight * 0.42),
    0,
    0,
    Math.PI * 2
  );
  ctx.fillStyle = 'rgba(0,0,0,0.6)';
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.translate(baseX, baseY - jumpOffset - bob);
  ctx.rotate(tilt);

  if (isSliding) {
    ctx.scale(1.16, 0.58);
    ctx.translate(0, 12);
  }

  // Legs (animated running stride)
  ctx.lineWidth = 10;
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#0c0b0e';
  // Left leg
  ctx.beginPath();
  ctx.moveTo(-10, -34);
  ctx.lineTo(-14 - stride * 8, -4 - Math.max(0, stride * 12));
  ctx.stroke();
  // Right leg
  ctx.beginPath();
  ctx.moveTo(10, -34);
  ctx.lineTo(14 + stride * 8, -4 - Math.max(0, -stride * 12));
  ctx.stroke();

  // Cream/crimson sneakers
  ctx.fillStyle = '#F1E9D8';
  ctx.fillRect(-20 - stride * 8, -8 - Math.max(0, stride * 12), 14, 7);
  ctx.fillRect(8 + stride * 8, -8 - Math.max(0, -stride * 12), 14, 7);
  ctx.fillStyle = '#DC1E26';
  ctx.fillRect(-20 - stride * 8, -3 - Math.max(0, stride * 12), 14, 3);
  ctx.fillRect(8 + stride * 8, -3 - Math.max(0, -stride * 12), 14, 3);

  // Arms swinging in hoodie sleeves
  ctx.strokeStyle = '#151317';
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(-18, -68);
  ctx.lineTo(-27 + stride * 7, -44);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(18, -68);
  ctx.lineTo(27 - stride * 7, -44);
  ctx.stroke();

  // Black hoodie torso with signature crimson graphic-novel rim light
  ctx.beginPath();
  ctx.roundRect(-22, -76, 44, 46, 12);
  ctx.fillStyle = '#111014';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#DC1E26';
  ctx.stroke();

  // Hoodie back/shoulders cream ink highlight
  ctx.strokeStyle = 'rgba(241, 233, 216, 0.5)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-14, -71);
  ctx.lineTo(14, -71);
  ctx.stroke();

  // Stylized SE tiny red badge on hoodie back
  ctx.fillStyle = '#DC1E26';
  ctx.fillRect(-7, -60, 14, 9);

  // Head
  ctx.beginPath();
  ctx.arc(0, -90, 15, 0, Math.PI * 2);
  ctx.fillStyle = '#c89b79';
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = '#070709';
  ctx.stroke();

  // Curly black hairstyle matching Samir's approved cartoon cover
  const curls = [
    { x: -13, y: -96, r: 7 },
    { x: -9, y: -104, r: 8 },
    { x: 0, y: -107, r: 9 },
    { x: 9, y: -104, r: 8 },
    { x: 13, y: -96, r: 7 },
    { x: -5, y: -99, r: 7 },
    { x: 6, y: -99, r: 7 },
  ];
  ctx.fillStyle = '#09080b';
  for (const c of curls) {
    ctx.beginPath();
    ctx.arc(c.x, c.y, c.r, 0, Math.PI * 2);
    ctx.fill();
  }
  // Crimson rim-light arc on right edge of hair
  ctx.strokeStyle = '#DC1E26';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, -96, 17, -0.9, 0.3);
  ctx.stroke();

  ctx.restore();
}

export function CairoRunnerGame({
  lang,
  reducedMotion = false,
  onExploreWork,
}: CairoRunnerGameProps) {
  const isAr = lang === 'ar';
  const copy = UI_COPY[lang].runner;

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stateRef = useRef<RunnerState>(createInitialRunnerState(readStoredHighScore()));
  const particlesRef = useRef<Particle[]>([]);
  const scrollPhaseRef = useRef(0);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);
  const soundRef = useRef(true);

  const [hud, setHud] = useState(() => ({
    phase: stateRef.current.phase,
    score: 0,
    reels: 0,
    distance: 0,
    highScore: stateRef.current.highScore,
    isNewBest: false,
    zone: 'metro' as CairoZone,
  }));
  const [soundEnabled, setSoundEnabled] = useState(true);

  useEffect(() => {
    soundRef.current = soundEnabled;
  }, [soundEnabled]);

  const spawnBurst = useCallback((x: number, y: number, color: string, count = 10) => {
    if (reducedMotion) return;
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const spd = 70 + Math.random() * 140;
      particlesRef.current.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 40,
        life: 0.42 + Math.random() * 0.25,
        color,
        size: 3 + Math.random() * 3.5,
      });
    }
  }, [reducedMotion]);

  const syncHud = useCallback((s: RunnerState) => {
    setHud({
      phase: s.phase,
      score: Math.floor(s.score),
      reels: s.reels,
      distance: Math.floor(s.distance),
      highScore: Math.max(Math.floor(s.highScore), Math.floor(s.score)),
      isNewBest: s.isNewBest,
      zone: s.zone,
    });
  }, []);

  const triggerAction = useCallback(
    (action: RunnerAction) => {
      const prev = stateRef.current;
      if (prev.phase !== 'playing') return;
      const next = applyRunnerAction(prev, action);
      if (next !== prev) {
        stateRef.current = next;
        if (action === 'jump') playSfx('jump', soundRef.current);
        if (action === 'slide') playSfx('slide', soundRef.current);
      }
    },
    []
  );

  const startGame = useCallback(() => {
    const fresh = createInitialRunnerState(Math.max(readStoredHighScore(), stateRef.current.highScore));
    fresh.phase = 'playing';
    stateRef.current = fresh;
    particlesRef.current = [];
    syncHud(fresh);
    canvasRef.current?.focus();
  }, [syncHud]);

  const togglePause = useCallback(() => {
    const s = stateRef.current;
    if (s.phase === 'playing') {
      stateRef.current = { ...s, phase: 'paused' };
      syncHud(stateRef.current);
    } else if (s.phase === 'paused') {
      stateRef.current = { ...s, phase: 'playing' };
      syncHud(stateRef.current);
    }
  }, [syncHud]);

  // Keyboard controls when game section is playing
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const s = stateRef.current;
      if (s.phase !== 'playing' && s.phase !== 'paused') return;

      const key = e.key.toLowerCase();
      if (key === 'p' || key === 'escape') {
        e.preventDefault();
        togglePause();
        return;
      }
      if (s.phase !== 'playing') return;

      if (key === 'arrowleft' || key === 'a') {
        e.preventDefault();
        triggerAction('left');
      } else if (key === 'arrowright' || key === 'd') {
        e.preventDefault();
        triggerAction('right');
      } else if (key === 'arrowup' || key === 'w' || key === ' ') {
        e.preventDefault();
        triggerAction('jump');
      } else if (key === 'arrowdown' || key === 's') {
        e.preventDefault();
        triggerAction('slide');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [togglePause, triggerAction]);

  // Main requestAnimationFrame loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let lastTs = performance.now();
    let hudTimer = 0;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(320, Math.round(rect.width * dpr));
      canvas.height = Math.max(200, Math.round(rect.height * dpr));
    };
    resize();
    window.addEventListener('resize', resize);

    const frame = (ts: number) => {
      rafId = window.requestAnimationFrame(frame);
      const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
      lastTs = ts;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = canvas.width / dpr;
      const h = canvas.height / dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      let s = stateRef.current;
      if (s.phase === 'playing') {
        const res = stepRunnerSimulation(s, dt);
        s = res.state;
        stateRef.current = s;
        scrollPhaseRef.current += s.speed * dt * (reducedMotion ? 0.5 : 1.9);

        for (const ev of res.events) {
          if (ev === 'pickup') {
            playSfx('pickup', soundRef.current);
            const pt = project(s.laneX, 0.04, w, h);
            spawnBurst(pt.x, pt.y - 44, '#F1E9D8', 8);
          } else if (ev === 'crash') {
            playSfx('crash', soundRef.current);
            saveStoredHighScore(s.highScore);
            const pt = project(s.laneX, 0, w, h);
            spawnBurst(pt.x, pt.y - 48, '#DC1E26', 18);
            syncHud(s);
          }
        }

        hudTimer += dt;
        if (hudTimer >= 0.08) {
          hudTimer = 0;
          syncHud(s);
        }
      } else if (s.phase === 'ready') {
        scrollPhaseRef.current += dt * (reducedMotion ? 0.05 : 0.25);
      }

      const speedRatio =
        (s.speed - RUNNER_CONSTANTS.BASE_SPEED) /
        (RUNNER_CONSTANTS.MAX_SPEED - RUNNER_CONSTANTS.BASE_SPEED);

      drawCairoBackground(ctx, w, h, s.zone, scrollPhaseRef.current, speedRatio);

      // Draw far-to-near entities sorted by z descending
      const drawables = [
        ...s.obstacles.map((o) => ({ kind: 'obs' as const, z: o.z, data: o })),
        ...s.collectibles.map((c) => ({ kind: 'col' as const, z: c.z, data: c })),
      ].sort((a, b) => b.z - a.z);

      const timeSec = ts / 1000;
      for (const d of drawables) {
        if (d.z > 1.05 || d.z < -0.1) continue;
        if (d.kind === 'obs') drawObstacle(ctx, d.data, w, h);
        else drawCollectible(ctx, d.data, w, h, timeSec);
      }

      drawSamirRunner(ctx, s, w, h, timeSec);

      // Particle bursts
      particlesRef.current = particlesRef.current.filter((p) => {
        p.life -= dt;
        if (p.life <= 0) return false;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 260 * dt;
        ctx.globalAlpha = Math.max(0, p.life * 2);
        ctx.fillStyle = p.color;
        ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
        ctx.globalAlpha = 1;
        return true;
      });
    };

    rafId = window.requestAnimationFrame(frame);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [reducedMotion, spawnBurst, syncHud]);

  const handleTouchStart = (e: React.TouchEvent<HTMLCanvasElement>) => {
    const t = e.touches[0];
    if (!t) return;
    touchStartRef.current = { x: t.clientX, y: t.clientY };
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLCanvasElement>) => {
    const start = touchStartRef.current;
    const t = e.changedTouches[0];
    touchStartRef.current = null;
    if (!start || !t) return;
    const dx = t.clientX - start.x;
    const dy = t.clientY - start.y;
    const absX = Math.abs(dx);
    const absY = Math.abs(dy);
    if (Math.max(absX, absY) < 24) return;
    if (absX > absY) triggerAction(dx > 0 ? 'right' : 'left');
    else triggerAction(dy > 0 ? 'slide' : 'jump');
  };

  return (
    <section
      id="game"
      className="relative z-10 scroll-mt-16 py-12 md:py-16 px-5 md:px-10 bg-[#0A090C] overflow-hidden"
    >
      <div
        aria-hidden="true"
        className="absolute inset-0 comic-halftone opacity-35 pointer-events-none"
      />

      <div className="relative z-10 mx-auto max-w-[1160px]">
        {/* Section header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-5">
          <div>
            <p
              className={`inline-flex items-center gap-2 px-2.5 py-0.5 bg-[#DC1E26] text-[#FBF7EF] border-2 border-[#070709] text-[11px] font-bold mb-3 ${
                isAr ? '' : 'font-mono-tabular tracking-[0.16em] uppercase'
              }`}
            >
              <Sparkles className="w-3 h-3" />
              <span>{copy.kicker}</span>
            </p>
            <h2
              className={`font-bold text-[#F1E9D8] ${
                isAr
                  ? 'font-ar-display font-black text-[clamp(2rem,3.6vw,3.1rem)] leading-[1.28]'
                  : 'font-display uppercase text-[clamp(2.1rem,4vw,3.3rem)] leading-none'
              }`}
            >
              {copy.title}
            </h2>
            <p className="mt-2.5 text-sm text-[#CFC5B3] max-w-[58ch] leading-relaxed">
              {copy.subtitle}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <span
              data-testid="runner-zone-badge"
              className={`px-3 py-1.5 bg-[#F1E9D8] text-[#070709] border-2 border-[#070709] shadow-[3px_3px_0_#DC1E26] text-xs font-bold ${
                isAr ? 'font-ar-body' : 'font-mono-tabular uppercase'
              }`}
            >
              {copy.zones[hud.zone]}
            </span>

            {hud.phase === 'playing' || hud.phase === 'paused' ? (
              <button
                type="button"
                onClick={togglePause}
                className="comic-btn inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold bg-[#121115] text-[#F1E9D8] border-2 border-[#F1E9D8]/35 hover:border-[#DC1E26] cursor-pointer"
              >
                {hud.phase === 'paused' ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
                <span>{hud.phase === 'paused' ? copy.resumeBtn : copy.pauseBtn}</span>
              </button>
            ) : null}

            <button
              type="button"
              onClick={() => setSoundEnabled((s) => !s)}
              aria-label={soundEnabled ? copy.soundOn : copy.soundOff}
              className="comic-btn inline-flex items-center justify-center w-9 h-9 bg-[#121115] text-[#F1E9D8] border-2 border-[#F1E9D8]/35 hover:border-[#DC1E26] cursor-pointer"
            >
              {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4 text-[#8F877B]" />}
            </button>
          </div>
        </div>

        {/* Live Telemetry Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4">
          <div className="p-2.5 sm:p-3 bg-[#121115] border-2 border-[#F1E9D8]/20 shadow-[3px_3px_0_#000] flex items-center justify-between">
            <span className="text-[11px] font-mono-tabular text-[#8F877B] uppercase">{copy.scoreLabel}</span>
            <span data-testid="runner-score" className="font-mono-tabular text-base font-bold text-[#F1E9D8]" dir="ltr">
              {hud.score}
            </span>
          </div>
          <div className="p-2.5 sm:p-3 bg-[#121115] border-2 border-[#F1E9D8]/20 shadow-[3px_3px_0_#000] flex items-center justify-between">
            <span className="text-[11px] font-mono-tabular text-[#8F877B] uppercase">{copy.distLabel}</span>
            <span className="font-mono-tabular text-base font-bold text-[#F1E9D8]" dir="ltr">
              {hud.distance}m
            </span>
          </div>
          <div className="p-2.5 sm:p-3 bg-[#121115] border-2 border-[#F1E9D8]/20 shadow-[3px_3px_0_#000] flex items-center justify-between">
            <span className="text-[11px] font-mono-tabular text-[#8F877B] uppercase inline-flex items-center gap-1">
              <Film className="w-3 h-3 text-[#DC1E26]" />
              {copy.reelsLabel}
            </span>
            <span className="font-mono-tabular text-base font-bold text-[#DC1E26]" dir="ltr">
              {hud.reels}
            </span>
          </div>
          <div className="p-2.5 sm:p-3 bg-[#DC1E26] border-2 border-[#070709] shadow-[3px_3px_0_#F1E9D8] flex items-center justify-between">
            <span className="text-[11px] font-mono-tabular text-[#FBF7EF]/90 uppercase inline-flex items-center gap-1">
              <Trophy className="w-3 h-3" />
              {copy.bestLabel}
            </span>
            <span data-testid="runner-best" className="font-mono-tabular text-base font-bold text-[#FBF7EF]" dir="ltr">
              {hud.highScore}
            </span>
          </div>
        </div>

        {/* Game Viewport */}
        <div
          dir="ltr"
          className="comic-panel relative w-full h-[350px] sm:h-[400px] bg-[#070709] overflow-hidden select-none"
        >
          <canvas
            ref={canvasRef}
            tabIndex={0}
            aria-label={copy.title}
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
            className="w-full h-full block outline-none touch-none"
          />

          {/* Ready overlay */}
          {hud.phase === 'ready' && (
            <div
              dir={isAr ? 'rtl' : 'ltr'}
              className="absolute inset-0 z-20 flex items-center justify-center p-4 sm:p-5 bg-[#070709]/60 backdrop-blur-[1.5px]"
            >
              <div className="comic-panel-cream relative max-w-md w-full p-5 sm:p-7 text-center">
                <div
                  aria-hidden="true"
                  className="absolute inset-0 comic-halftone-cream opacity-60 pointer-events-none"
                />
                <div className="relative z-10">
                  <span
                    className={`inline-block px-3 py-1 mb-2.5 bg-[#DC1E26] text-[#FBF7EF] border-2 border-[#070709] text-[10px] font-bold -rotate-2 ${
                      isAr ? 'font-ar-body' : 'font-mono-tabular tracking-[0.16em] uppercase'
                    }`}
                  >
                    {copy.stageBadge}
                  </span>
                  <h3
                    className={`font-black text-[#070709] mb-2 ${
                      isAr
                        ? 'font-ar-display text-2xl sm:text-3xl leading-[1.3]'
                        : 'font-display uppercase text-3xl sm:text-4xl leading-none'
                    }`}
                  >
                    {copy.title}
                  </h3>
                  <p className="text-xs font-semibold text-[#2A2421] mb-4 sm:mb-5">
                    <span className="hidden sm:inline">{copy.controlsDesktop}</span>
                    <span className="sm:hidden">{copy.controlsMobile}</span>
                  </p>
                  <button
                    type="button"
                    data-testid="runner-play-btn"
                    onClick={startGame}
                    className={`comic-btn inline-flex items-center gap-2 px-6 sm:px-7 py-2.5 sm:py-3 text-sm font-bold bg-[#DC1E26] text-[#FBF7EF] border-2 border-[#070709] hover:bg-[#EF2A33] cursor-pointer ${
                      isAr ? 'font-ar-body' : 'uppercase tracking-[0.08em]'
                    }`}
                  >
                    <Play className={`w-4 h-4 fill-current ${isAr ? 'rotate-180' : ''}`} />
                    <span>{copy.playBtn}</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Pause overlay */}
          {hud.phase === 'paused' && (
            <div
              dir={isAr ? 'rtl' : 'ltr'}
              className="absolute inset-0 z-20 flex items-center justify-center p-5 bg-[#070709]/70"
            >
              <button
                type="button"
                onClick={togglePause}
                className="comic-btn inline-flex items-center gap-2 px-7 py-3 text-sm font-bold bg-[#F1E9D8] text-[#070709] border-2 border-[#070709] cursor-pointer"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>{copy.resumeBtn}</span>
              </button>
            </div>
          )}

          {/* Game Over overlay */}
          {hud.phase === 'gameover' && (
            <div
              dir={isAr ? 'rtl' : 'ltr'}
              data-testid="runner-gameover"
              className="absolute inset-0 z-20 flex items-center justify-center p-5 bg-[#070709]/75 backdrop-blur-[2px]"
            >
              <div className="comic-panel-cream relative max-w-md w-full p-6 sm:p-7 text-center animate-comic-pop">
                <div
                  aria-hidden="true"
                  className="absolute inset-0 comic-halftone-cream opacity-65 pointer-events-none"
                />
                <div className="relative z-10">
                  <div className="flex items-center justify-center gap-2 mb-3">
                    <span className="inline-block px-2.5 py-0.5 bg-[#070709] text-[#F1E9D8] font-mono-tabular text-[10px] font-bold tracking-[0.14em] uppercase -rotate-2">
                      {copy.gameOverBadge}
                    </span>
                    {hud.isNewBest && (
                      <span className="inline-block px-2.5 py-0.5 bg-[#DC1E26] text-[#FBF7EF] border border-[#070709] font-mono-tabular text-[10px] font-bold tracking-[0.14em] uppercase rotate-2">
                        {copy.newBestBadge}
                      </span>
                    )}
                  </div>
                  <h3
                    className={`font-black text-[#070709] mb-4 ${
                      isAr
                        ? 'font-ar-display text-2xl sm:text-3xl leading-[1.3]'
                        : 'font-display uppercase text-3xl sm:text-4xl leading-none'
                    }`}
                  >
                    {copy.gameOverTitle}
                  </h3>
                  <div className="grid grid-cols-3 gap-2 mb-5 text-center">
                    <div className="p-2 bg-[#070709]/10 border border-[#070709]/25">
                      <p className="text-[10px] uppercase font-bold text-[#4A403A]">{copy.scoreLabel}</p>
                      <p className="font-mono-tabular text-base font-black text-[#070709]">{hud.score}</p>
                    </div>
                    <div className="p-2 bg-[#070709]/10 border border-[#070709]/25">
                      <p className="text-[10px] uppercase font-bold text-[#4A403A]">{copy.distLabel}</p>
                      <p className="font-mono-tabular text-base font-black text-[#070709]">{hud.distance}m</p>
                    </div>
                    <div className="p-2 bg-[#DC1E26]/15 border border-[#DC1E26]/40">
                      <p className="text-[10px] uppercase font-bold text-[#7A1217]">{copy.bestLabel}</p>
                      <p className="font-mono-tabular text-base font-black text-[#DC1E26]">{hud.highScore}</p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center justify-center gap-3">
                    <button
                      type="button"
                      data-testid="runner-restart-btn"
                      onClick={startGame}
                      className="comic-btn inline-flex items-center gap-1.5 px-5 py-2.5 text-xs font-bold bg-[#DC1E26] text-[#FBF7EF] border-2 border-[#070709] hover:bg-[#EF2A33] cursor-pointer uppercase tracking-[0.06em]"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>{copy.restartBtn}</span>
                    </button>
                    {onExploreWork && (
                      <button
                        type="button"
                        onClick={onExploreWork}
                        className="comic-btn inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-bold bg-[#070709] text-[#F1E9D8] border-2 border-[#070709] hover:bg-[#1E1C21] cursor-pointer uppercase tracking-[0.06em]"
                      >
                        <span>{copy.exploreBtn}</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Mobile / Touch-Friendly Control Pad + Desktop Hint */}
        <div className="mt-4 flex flex-col sm:flex-row items-center justify-between gap-3">
          <p className="text-xs text-[#8F877B] text-center sm:text-start">
            <span className="hidden sm:inline">{copy.controlsDesktop}</span>
            <span className="sm:hidden">{copy.controlsMobile}</span>
          </p>

          <div dir="ltr" className="flex items-center gap-2">
            <button
              type="button"
              aria-label="Move left"
              onClick={() => triggerAction('left')}
              className="comic-btn w-11 h-11 bg-[#121115] border-2 border-[#F1E9D8]/35 text-[#F1E9D8] flex items-center justify-center active:bg-[#DC1E26] cursor-pointer"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <button
              type="button"
              aria-label="Jump"
              onClick={() => triggerAction('jump')}
              className="comic-btn w-11 h-11 bg-[#DC1E26] border-2 border-[#070709] text-[#FBF7EF] flex items-center justify-center cursor-pointer"
            >
              <ArrowUp className="w-5 h-5" />
            </button>
            <button
              type="button"
              aria-label="Slide"
              onClick={() => triggerAction('slide')}
              className="comic-btn w-11 h-11 bg-[#F1E9D8] border-2 border-[#070709] text-[#070709] flex items-center justify-center cursor-pointer"
            >
              <ArrowDown className="w-5 h-5" />
            </button>
            <button
              type="button"
              aria-label="Move right"
              onClick={() => triggerAction('right')}
              className="comic-btn w-11 h-11 bg-[#121115] border-2 border-[#F1E9D8]/35 text-[#F1E9D8] flex items-center justify-center active:bg-[#DC1E26] cursor-pointer"
            >
              <ArrowRight className="w-5 h-5" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
