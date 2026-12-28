import test from 'node:test';
import assert from 'node:assert/strict';
import {
  RUNNER_CONSTANTS,
  applyRunnerAction,
  buildSpawnPattern,
  checkCollectiblePickup,
  checkObstacleCollision,
  computeRunnerSpeed,
  createInitialRunnerState,
  getZoneForDistance,
  stepRunnerSimulation,
  type RunnerState,
  updateHighScore,
} from './runnerEngine';

test('applyRunnerAction clamps lanes to -1..1 and triggers jump/slide when playing', () => {
  const ready = createInitialRunnerState(100);
  assert.equal(applyRunnerAction(ready, 'left').lane, 0);

  let s: RunnerState = { ...ready, phase: 'playing' };
  s = applyRunnerAction(s, 'left');
  assert.equal(s.lane, -1);
  s = applyRunnerAction(s, 'left');
  assert.equal(s.lane, -1);
  s = applyRunnerAction(s, 'right');
  s = applyRunnerAction(s, 'right');
  s = applyRunnerAction(s, 'right');
  assert.equal(s.lane, 1);

  s = applyRunnerAction(s, 'jump');
  assert.equal(s.jumpTimer, RUNNER_CONSTANTS.JUMP_DURATION);
  assert.equal(s.slideTimer, 0);

  s = applyRunnerAction(s, 'slide');
  assert.equal(s.slideTimer, RUNNER_CONSTANTS.SLIDE_DURATION);
});

test('getZoneForDistance cycles through Cairo Metro, Tracks, Streets, and Rooftops', () => {
  assert.equal(getZoneForDistance(0), 'metro');
  assert.equal(getZoneForDistance(150), 'tracks');
  assert.equal(getZoneForDistance(290), 'streets');
  assert.equal(getZoneForDistance(430), 'rooftops');
  assert.equal(getZoneForDistance(570), 'metro');
});

test('computeRunnerSpeed ramps upward progressively and caps at MAX_SPEED', () => {
  assert.equal(computeRunnerSpeed(0), RUNNER_CONSTANTS.BASE_SPEED);
  assert.ok(computeRunnerSpeed(10) > RUNNER_CONSTANTS.BASE_SPEED);
  assert.equal(computeRunnerSpeed(999), RUNNER_CONSTANTS.MAX_SPEED);
});

test('checkObstacleCollision enforces fair jump, slide, and lane-switch clearing rules', () => {
  const barrier = { id: 1, lane: 0 as const, z: 0.01, kind: 'barrier' as const, length: 0.04 };
  assert.equal(checkObstacleCollision({ laneX: 0, jumpHeight: 0, slideTimer: 0 }, barrier), true);
  assert.equal(checkObstacleCollision({ laneX: 0, jumpHeight: 0.65, slideTimer: 0 }, barrier), false);
  assert.equal(checkObstacleCollision({ laneX: -1, jumpHeight: 0, slideTimer: 0 }, barrier), false);

  const sign = { id: 2, lane: 0 as const, z: 0.01, kind: 'overhead_sign' as const, length: 0.04 };
  assert.equal(checkObstacleCollision({ laneX: 0, jumpHeight: 0, slideTimer: 0 }, sign), true);
  assert.equal(checkObstacleCollision({ laneX: 0, jumpHeight: 0, slideTimer: 0.4 }, sign), false);

  const train = { id: 3, lane: 1 as const, z: 0.0, kind: 'train' as const, length: 0.2 };
  assert.equal(checkObstacleCollision({ laneX: 1, jumpHeight: 0.9, slideTimer: 0.4 }, train), true);
  assert.equal(checkObstacleCollision({ laneX: 0, jumpHeight: 0, slideTimer: 0 }, train), false);
});

test('checkCollectiblePickup rewards matching lane and respects elevated jump requirement', () => {
  const lowReel = { id: 1, lane: 0 as const, z: 0.02, kind: 'reel' as const, elevated: false, collected: false };
  assert.equal(checkCollectiblePickup({ laneX: 0, jumpHeight: 0 }, lowReel), true);
  assert.equal(checkCollectiblePickup({ laneX: 1, jumpHeight: 0 }, lowReel), false);

  const highReel = { ...lowReel, elevated: true };
  assert.equal(checkCollectiblePickup({ laneX: 0, jumpHeight: 0 }, highReel), false);
  assert.equal(checkCollectiblePickup({ laneX: 0, jumpHeight: 0.5 }, highReel), true);
});

test('buildSpawnPattern never blocks all 3 lanes and places collectibles in the open lane', () => {
  const seeds = [0.05, 0.25, 0.5, 0.72, 0.91];
  for (const seed of seeds) {
    let i = 0;
    const rng = () => ((seed + i++ * 0.17) % 1);
    const wave = buildSpawnPattern(rng, 10, 'metro');
    const blockedLanes = new Set(wave.obstacles.map((o) => o.lane));
    assert.ok(blockedLanes.size <= 2, 'must leave at least 1 lane open');
    assert.ok(wave.collectibles.length >= 2);
    for (const col of wave.collectibles) {
      assert.equal(blockedLanes.has(col.lane), false, 'collectibles must be inside open lane');
    }
  }
});

test('stepRunnerSimulation advances score/distance, handles pickup, and triggers gameover on crash', () => {
  let state = {
    ...createInitialRunnerState(20),
    phase: 'playing' as const,
    spawnCooldown: 10,
    collectibles: [
      { id: 9, lane: 0 as const, z: 0.01, kind: 'clapper' as const, elevated: false, collected: false },
    ],
  };

  const pickupStep = stepRunnerSimulation(state, 0.02, () => 0.5);
  assert.ok(pickupStep.events.includes('pickup'));
  assert.ok(pickupStep.state.score >= 50);
  assert.equal(pickupStep.state.reels, 2);

  const crashState = {
    ...pickupStep.state,
    obstacles: [{ id: 12, lane: 0 as const, z: 0.01, kind: 'barrier' as const, length: 0.05 }],
  };
  const crashStep = stepRunnerSimulation(crashState, 0.02, () => 0.5);
  assert.ok(crashStep.events.includes('crash'));
  assert.equal(crashStep.state.phase, 'gameover');
  assert.equal(crashStep.state.isNewBest, true);
  assert.equal(updateHighScore(15, 20).highScore, 20);
});
