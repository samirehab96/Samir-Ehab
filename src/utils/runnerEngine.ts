export type GamePhase = 'ready' | 'playing' | 'paused' | 'gameover';
export type CairoZone = 'metro' | 'tracks' | 'streets' | 'rooftops';
export type LaneIndex = -1 | 0 | 1;
export type RunnerAction = 'left' | 'right' | 'jump' | 'slide';

export type ObstacleKind = 'barrier' | 'overhead_sign' | 'train';
export type CollectibleKind = 'reel' | 'clapper' | 'timeline';

export interface ObstacleEntity {
  id: number;
  lane: LaneIndex;
  z: number; // 0 = runner plane, 1 = horizon spawn
  kind: ObstacleKind;
  length: number; // depth span in z space
}

export interface CollectibleEntity {
  id: number;
  lane: LaneIndex;
  z: number;
  kind: CollectibleKind;
  elevated: boolean;
  collected: boolean;
}

export interface RunnerState {
  phase: GamePhase;
  lane: LaneIndex;
  laneX: number; // smooth visual lane position [-1..1]
  jumpTimer: number; // seconds remaining
  jumpHeight: number; // normalized [0..1]
  slideTimer: number; // seconds remaining
  score: number;
  reels: number;
  distance: number; // meters
  elapsed: number; // seconds
  speed: number; // z units per second
  zone: CairoZone;
  highScore: number;
  isNewBest: boolean;
  obstacles: ObstacleEntity[];
  collectibles: CollectibleEntity[];
  spawnCooldown: number;
  nextId: number;
}

export const RUNNER_CONSTANTS = {
  LANES: [-1, 0, 1] as readonly LaneIndex[],
  BASE_SPEED: 0.44,
  MAX_SPEED: 0.94,
  SPEED_RAMP_PER_SEC: 0.011,
  DISTANCE_RATE: 32, // meters per z-unit
  JUMP_DURATION: 0.62,
  SLIDE_DURATION: 0.56,
  ZONE_SEGMENT_METERS: 140,
  HIT_Z_WINDOW: 0.055,
  PICKUP_Z_WINDOW: 0.075,
  LANE_HIT_TOLERANCE: 0.46,
  COLLECTIBLE_POINTS: {
    reel: 25,
    timeline: 35,
    clapper: 50,
  } as Record<CollectibleKind, number>,
};

const ZONE_SEQUENCE: readonly CairoZone[] = ['metro', 'tracks', 'streets', 'rooftops'];

export function createInitialRunnerState(highScore = 0): RunnerState {
  return {
    phase: 'ready',
    lane: 0,
    laneX: 0,
    jumpTimer: 0,
    jumpHeight: 0,
    slideTimer: 0,
    score: 0,
    reels: 0,
    distance: 0,
    elapsed: 0,
    speed: RUNNER_CONSTANTS.BASE_SPEED,
    zone: 'metro',
    highScore: Math.max(0, Math.floor(highScore)),
    isNewBest: false,
    obstacles: [],
    collectibles: [],
    spawnCooldown: 0.55,
    nextId: 1,
  };
}

export function getZoneForDistance(distanceMeters: number): CairoZone {
  const safe = Math.max(0, distanceMeters);
  const idx = Math.floor(safe / RUNNER_CONSTANTS.ZONE_SEGMENT_METERS) % ZONE_SEQUENCE.length;
  return ZONE_SEQUENCE[idx];
}

export function computeRunnerSpeed(elapsedSeconds: number): number {
  const safe = Math.max(0, elapsedSeconds);
  return Math.min(
    RUNNER_CONSTANTS.MAX_SPEED,
    RUNNER_CONSTANTS.BASE_SPEED + safe * RUNNER_CONSTANTS.SPEED_RAMP_PER_SEC
  );
}

export function applyRunnerAction(state: RunnerState, action: RunnerAction): RunnerState {
  if (state.phase !== 'playing') return state;

  if (action === 'left') {
    const nextLane = Math.max(-1, state.lane - 1) as LaneIndex;
    return { ...state, lane: nextLane };
  }
  if (action === 'right') {
    const nextLane = Math.min(1, state.lane + 1) as LaneIndex;
    return { ...state, lane: nextLane };
  }
  if (action === 'jump' && state.jumpTimer <= 0) {
    return {
      ...state,
      jumpTimer: RUNNER_CONSTANTS.JUMP_DURATION,
      slideTimer: 0,
    };
  }
  if (action === 'slide' && state.slideTimer <= 0) {
    return {
      ...state,
      slideTimer: RUNNER_CONSTANTS.SLIDE_DURATION,
      jumpTimer: state.jumpTimer > 0 ? Math.min(state.jumpTimer, 0.08) : 0,
    };
  }
  return state;
}

export function checkObstacleCollision(
  state: Pick<RunnerState, 'laneX' | 'jumpHeight' | 'slideTimer'>,
  obstacle: ObstacleEntity
): boolean {
  const laneDelta = Math.abs(state.laneX - obstacle.lane);
  if (laneDelta > RUNNER_CONSTANTS.LANE_HIT_TOLERANCE) return false;

  const frontZ = obstacle.z;
  const backZ = obstacle.z + obstacle.length;
  const zOverlap =
    frontZ <= RUNNER_CONSTANTS.HIT_Z_WINDOW && backZ >= -RUNNER_CONSTANTS.HIT_Z_WINDOW * 0.45;
  if (!zOverlap) return false;

  if (obstacle.kind === 'barrier') {
    // Low barrier: clearing it requires jumping high enough
    return state.jumpHeight < 0.42;
  }
  if (obstacle.kind === 'overhead_sign') {
    // High sign/arch: clearing it requires sliding
    return state.slideTimer <= 0.02;
  }
  // Full-height express train car: must switch lane
  return true;
}

export function checkCollectiblePickup(
  state: Pick<RunnerState, 'laneX' | 'jumpHeight'>,
  item: CollectibleEntity
): boolean {
  if (item.collected) return false;
  if (Math.abs(state.laneX - item.lane) > 0.56) return false;
  if (Math.abs(item.z) > RUNNER_CONSTANTS.PICKUP_Z_WINDOW) return false;
  if (item.elevated && state.jumpHeight < 0.2) return false;
  return true;
}

export function updateHighScore(score: number, currentHigh: number): {
  highScore: number;
  isNewBest: boolean;
} {
  const rounded = Math.max(0, Math.floor(score));
  const best = Math.max(0, Math.floor(currentHigh));
  if (rounded > best) {
    return { highScore: rounded, isNewBest: true };
  }
  return { highScore: best, isNewBest: false };
}

/**
 * Spawns fair, always-solvable 3-lane patterns (never blocks all 3 lanes simultaneously).
 */
export function buildSpawnPattern(
  rng: () => number,
  nextIdStart: number,
  zone: CairoZone
): { obstacles: ObstacleEntity[]; collectibles: CollectibleEntity[]; nextId: number } {
  let id = nextIdStart;
  const obstacles: ObstacleEntity[] = [];
  const collectibles: CollectibleEntity[] = [];
  const lanes: LaneIndex[] = [-1, 0, 1];

  // Always reserve at least 1 completely open lane for guaranteed fairness
  const openLane = lanes[Math.floor(rng() * lanes.length)];
  const blockedCandidates = lanes.filter((l) => l !== openLane);

  const roll = rng();
  const blockCount = roll > 0.46 ? 2 : 1;

  for (let i = 0; i < blockCount; i++) {
    const lane = blockedCandidates[i];
    const kRoll = rng();
    let kind: ObstacleKind = 'barrier';
    let length = 0.04;

    if ((zone === 'metro' || zone === 'tracks') && kRoll > 0.62) {
      kind = 'train';
      length = 0.2;
    } else if (kRoll > 0.34 && kRoll <= 0.62) {
      kind = 'overhead_sign';
      length = 0.04;
    } else {
      kind = 'barrier';
      length = 0.04;
    }

    obstacles.push({
      id: id++,
      lane,
      z: 1.0 + i * 0.02,
      kind,
      length,
    });
  }

  // Place a welcoming ribbon of collectible reels/icons down the open lane
  const streakCount = rng() > 0.45 ? 3 : 2;
  const specialPick: CollectibleKind =
    rng() > 0.8 ? 'clapper' : rng() > 0.55 ? 'timeline' : 'reel';
  const elevateLine = rng() > 0.72;

  for (let s = 0; s < streakCount; s++) {
    collectibles.push({
      id: id++,
      lane: openLane,
      z: 0.94 + s * 0.085,
      kind: s === streakCount - 1 ? specialPick : 'reel',
      elevated: elevateLine,
      collected: false,
    });
  }

  return { obstacles, collectibles, nextId: id };
}

export interface StepResult {
  state: RunnerState;
  events: Array<'pickup' | 'crash'>;
}

export function stepRunnerSimulation(
  prev: RunnerState,
  dtRaw: number,
  rng: () => number = Math.random
): StepResult {
  if (prev.phase !== 'playing') {
    return { state: prev, events: [] };
  }

  const dt = Math.min(0.05, Math.max(0.001, dtRaw));
  const events: Array<'pickup' | 'crash'> = [];

  const elapsed = prev.elapsed + dt;
  const speed = computeRunnerSpeed(elapsed);
  const deltaZ = speed * dt;
  const distance = prev.distance + deltaZ * RUNNER_CONSTANTS.DISTANCE_RATE;
  const zone = getZoneForDistance(distance);

  // Smooth horizontal lane glide
  const lerpAlpha = Math.min(1, dt * 15);
  const laneX = prev.laneX + (prev.lane - prev.laneX) * lerpAlpha;

  // Vertical jump arc (sinusoidal)
  const jumpTimer = Math.max(0, prev.jumpTimer - dt);
  const jumpProgress =
    jumpTimer > 0 ? 1 - jumpTimer / RUNNER_CONSTANTS.JUMP_DURATION : 0;
  const jumpHeight = jumpTimer > 0 ? Math.sin(jumpProgress * Math.PI) : 0;

  // Slide timer
  const slideTimer = Math.max(0, prev.slideTimer - dt);

  // Advance obstacles & collectibles
  let obstacles = prev.obstacles
    .map((obs) => ({ ...obs, z: obs.z - deltaZ }))
    .filter((obs) => obs.z + obs.length > -0.18);

  let collectibles = prev.collectibles
    .map((item) => ({ ...item, z: item.z - deltaZ }))
    .filter((item) => item.z > -0.12 && !item.collected);

  let score = prev.score + deltaZ * RUNNER_CONSTANTS.DISTANCE_RATE * 0.5;
  let reels = prev.reels;

  // Check pickups
  const probe = { laneX, jumpHeight, slideTimer };
  collectibles = collectibles.map((item) => {
    if (checkCollectiblePickup(probe, item)) {
      score += RUNNER_CONSTANTS.COLLECTIBLE_POINTS[item.kind];
      reels += item.kind === 'clapper' ? 2 : 1;
      events.push('pickup');
      return { ...item, collected: true };
    }
    return item;
  });

  // Check collisions
  let crashed = false;
  for (const obs of obstacles) {
    if (checkObstacleCollision(probe, obs)) {
      crashed = true;
      events.push('crash');
      break;
    }
  }

  // Spawn next wave
  let spawnCooldown = prev.spawnCooldown - dt;
  let nextId = prev.nextId;
  if (!crashed && spawnCooldown <= 0) {
    const wave = buildSpawnPattern(rng, nextId, zone);
    obstacles = [...obstacles, ...wave.obstacles];
    collectibles = [...collectibles, ...wave.collectibles];
    nextId = wave.nextId;
    spawnCooldown = Math.max(0.72, 1.38 - (speed - RUNNER_CONSTANTS.BASE_SPEED) * 1.15);
  }

  if (crashed) {
    const best = updateHighScore(score, prev.highScore);
    return {
      state: {
        ...prev,
        phase: 'gameover',
        laneX,
        jumpTimer,
        jumpHeight,
        slideTimer,
        score: Math.floor(score),
        reels,
        distance: Math.floor(distance),
        elapsed,
        speed,
        zone,
        obstacles,
        collectibles,
        highScore: best.highScore,
        isNewBest: best.isNewBest,
        spawnCooldown,
        nextId,
      },
      events,
    };
  }

  return {
    state: {
      ...prev,
      laneX,
      jumpTimer,
      jumpHeight,
      slideTimer,
      score,
      reels,
      distance,
      elapsed,
      speed,
      zone,
      highScore: prev.highScore,
      obstacles,
      collectibles,
      spawnCooldown,
      nextId,
    },
    events,
  };
}
