// The screenshot scenes behind ?shot=start|play|kitchen|end. Each one plays the real
// rules forward from a fresh world for a fixed number of steps, steered by a simple
// autopilot (jump the fence or oven ahead, dodge a knife overhead, hide in a haystack
// when the farmer is breathing down the turkey's neck, hurry otherwise), so the frame
// is what a short game really looks like and the same seed always gives the same frame.
import { FIELD, GOAL_METRES, PX_PER_METRE } from './config.js';
import {
  EVENT_OVER_CAUGHT,
  KIND_BALE,
  KIND_CORN,
  KIND_FENCE,
  KIND_HAYSTACK,
  KIND_KNIFE_FALL,
  KIND_KNIFE_SWING,
  KIND_OVEN,
} from './world.js';
import { STEP } from './config.js';
import { SCREEN_OVER_CAUGHT, SCREEN_OVER_ESCAPED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 5;
const PLAY_SECONDS = 24;
const KITCHEN_SECONDS = 7;
const END_LIMIT_SECONDS = 600;
const SOLID = new Set([KIND_FENCE, KIND_BALE, KIND_OVEN]);

/** The nearest solid obstacle whose near edge is within `lookAhead` of the turkey's front, or null. */
function obstacleAhead(state, lookAhead) {
  const t = state.turkey;
  const front = t.x + t.width;
  let best = null;
  for (const item of state.items) {
    if (!item.active) continue;
    // A knife stuck in the ground is jumped like a fence; a falling one is not.
    const jumpable = SOLID.has(item.kind)
      || (item.kind === KIND_KNIFE_FALL && item.y >= FIELD.groundY - 8);
    if (!jumpable) continue;
    const nearGap = item.x - front;
    if (nearGap < -20 || nearGap > lookAhead) continue;
    if (best === null || item.x < best.x) best = item;
  }
  return best;
}

/**
 * A falling knife that would land on the turkey if it kept running right, or null.
 * The knife falls straight down at a fixed world-x while the screen scrolls left, so
 * where it lands is where its x will be when it reaches the ground; the turkey picks
 * the pace (stop or back off) that keeps it clear of that spot. A swinging knife is
 * not a threat to a grounded turkey — its blade never reaches the ground — so it is
 * ignored here; an airborne turkey just holds its jump.
 */
function knifeDodge(state) {
  const t = state.turkey;
  const speed = state.speed;
  let worst = null;
  for (const item of state.items) {
    if (!item.active || item.kind !== KIND_KNIFE_FALL) continue;
    if (item.y >= FIELD.groundY - 8) continue; // stuck: jumped as an obstacle
    const dist = FIELD.groundY - 8 - item.y;
    if (dist <= 0) continue;
    // Time until it reaches the ground: vy grows 2400 px/s^2.
    const tLand = (-item.vy + Math.sqrt(item.vy * item.vy + 4800 * dist)) / 2400;
    if (tLand > 1.5) continue;
    const xLand = item.x - speed * tLand;
    const clear = (x) => Math.abs(xLand + 9 - (x + 32)) > 55;
    const xRight = Math.min(t.x + 150 * tLand, 700);
    if (clear(xRight)) continue; // running right is already safe
    const dStill = Math.abs(xLand + 9 - (t.x + 32));
    const dLeft = Math.abs(xLand + 9 - (Math.max(t.x - 150 * tLand, 80) + 32));
    const pace = dLeft > dStill ? -1 : 0;
    if (worst === null || tLand < worst.tLand) worst = { pace, tLand };
  }
  return worst;
}

/** A haystack the turkey is standing in, or null. */
function haystackHere(state) {
  const t = state.turkey;
  for (const item of state.items) {
    if (!item.active || item.kind !== KIND_HAYSTACK) continue;
    if (item.x < t.x + t.width && item.x + item.width > t.x) return item;
  }
  return null;
}

/**
 * One autopilot decision: { pace, jump, jumpHeld, hiding }. `dawdle` makes it
 * never jump and dawdle, so the farmer catches it for the end scene.
 */
function autopilot(state, dawdle) {
  const t = state.turkey;
  const f = state.farmer;
  if (dawdle) return { pace: -1, jump: false, jumpHeld: false, hiding: false };
  const gap = t.x - (f.x + f.width);
  if (gap < 150 && haystackHere(state) !== null && t.grounded) {
    return { pace: 0, jump: false, jumpHeld: false, hiding: true };
  }
  // Jump the nearest solid when grounded and close — first priority on the ground.
  const obstacle = obstacleAhead(state, 210);
  // Jump when the obstacle's near edge is close: the jump carries the turkey about
  // 440 px of relative travel, so starting 210 px out leaves it high over the
  // obstacle and landing well past even the widest oven.
  if (obstacle !== null && t.grounded) {
    return { pace: 1, jump: true, jumpHeld: true, hiding: false };
  }
  // On the ground only: dodge a falling knife by moving away from where it will land.
  // Never do this while airborne — changing jumpHeld mid-jump would cut the jump
  // short and drop the turkey onto the very obstacle it is clearing.
  if (t.grounded) {
    const dodge = knifeDodge(state);
    if (dodge !== null) {
      return { pace: dodge.pace, jump: false, jumpHeld: false, hiding: false };
    }
  }
  // Otherwise run right, holding the jump while airborne so it is never cut short.
  return { pace: 1, jump: false, jumpHeld: !t.grounded, hiding: false };
}

function playFor(world, seconds, dawdle) {
  for (let i = 0; i < seconds / STEP; i += 1) {
    const events = world.step(STEP, autopilot(world.state, dawdle), false);
    if (events & EVENT_OVER_CAUGHT) return true;
  }
  return false;
}

/**
 * Set `world` to the named scene (start, play, kitchen or end; any other name is start)
 * and return the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'kitchen' && name !== 'end') {
    for (let i = 0; i < START_SECONDS / STEP; i += 1) world.step(STEP, { pace: 0, jump: false, jumpHeld: false, hiding: false }, true);
    return { screen: SCREEN_TITLE, best: 0 };
  }
  if (name === 'kitchen') {
    // Jump the staging straight into the kitchen: the oven, a swinging knife and corn
    // placed by hand, the farmer close behind, then let the autopilot play it out.
    const s = world.state;
    s.scroll = 1400 * PX_PER_METRE;
    s.distance = 1400;
    s.stage = 2;
    s.spawnIn = 18;
    // The farmer starts just off the left edge, close enough to feel the chase
    // (a sliver of him shows) but far enough that one unlucky hit does not end
    // the scene on the spot.
    s.farmer.x = -40;
    world.spawn(KIND_OVEN, 760);
    world.spawn(KIND_KNIFE_SWING, 980);
    world.spawn(KIND_CORN, 520, FIELD.groundY - 130);
    world.spawn(KIND_CORN, 564, FIELD.groundY - 160);
    world.spawn(KIND_BALE, 1180);
    for (let i = 0; i < KITCHEN_SECONDS / STEP; i += 1) {
      world.step(STEP, autopilot(world.state, false), false);
    }
    return { screen: world.state.over ? SCREEN_OVER_CAUGHT : SCREEN_PLAY, best: world.state.score };
  }
  if (name === 'end') {
    // Run well first, so the end screen shows a real run's score and distance, then
    // dawdle: the farmer closes in and catches the turkey.
    playFor(world, 18, false);
    playFor(world, END_LIMIT_SECONDS, true);
    return { screen: world.state.escaped ? SCREEN_OVER_ESCAPED : SCREEN_OVER_CAUGHT, best: world.state.score };
  }
  playFor(world, PLAY_SECONDS, false);
  return { screen: world.state.over ? SCREEN_OVER_CAUGHT : SCREEN_PLAY, best: world.state.score };
}
