// The game's rules and state, with no drawing and no browser in it: the turkey's run,
// the farmer who chases it, the obstacles and pickups of each stage, the haystacks it
// hides in, the score, lives and distance. step() advances one fixed step and returns
// what happened as bit flags, so the caller can react (sound, announcements) without the
// world knowing about screens or sound. Nothing here allocates after createWorld returns,
// and nothing reads Math.random — all chance comes from the seeded random passed in.

import {
  FARMER,
  FIELD,
  GOAL_METRES,
  LIVES,
  OBSTACLE,
  PICKUP,
  POOL_SIZE,
  PX_PER_METRE,
  SCORE,
  STAGES,
  TURKEY,
} from './config.js';
import { pick, range, rangeInt } from './random.js';

export const KIND_FENCE = 'fence';
export const KIND_BALE = 'bale';
export const KIND_OVEN = 'oven';
export const KIND_MUD = 'mud';
export const KIND_HAYSTACK = 'haystack';
export const KIND_CORN = 'corn';
export const KIND_FEATHER = 'feather';
export const KIND_CHILLI = 'chilli';
export const KIND_KNIFE_FALL = 'knifeFall';
export const KIND_KNIFE_SWING = 'knifeSwing';

export const EVENT_HIT = 1;
export const EVENT_CORN = 2;
export const EVENT_FEATHER = 4;
export const EVENT_CHILLI = 8;
export const EVENT_STAGE = 16;
export const EVENT_SPOTTED = 32;
export const EVENT_OVER_CAUGHT = 64;
export const EVENT_ESCAPED = 128;
export const EVENT_HIDE = 256;
export const EVENT_WHOOSH = 512;

const SOLID_KINDS = new Set([KIND_FENCE, KIND_BALE, KIND_OVEN]);

function overlaps(a, b) {
  return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
}

export function createWorld(random) {
  const turkey = {
    x: TURKEY.startX, y: FIELD.groundY - TURKEY.height,
    width: TURKEY.width, height: TURKEY.height,
    vy: 0, grounded: true, hidden: false, invulnerable: 0,
    coyote: 0, jumpBuffer: 0, runPhase: 0, prevJumpHeld: false,
  };
  const farmer = { x: FARMER.startX, width: FARMER.width, height: FARMER.height, mode: 'chase', searchT: 0, animPhase: 0, spotted: false };
  const items = [];
  for (let i = 0; i < POOL_SIZE; i += 1) {
    items.push({ active: false, kind: KIND_FENCE, x: 0, y: 0, width: 0, height: 0, speed: 0, vy: 0, angle: 0, angleVel: 0, flameT: 0, flamesOn: false, pivotX: 0, pivotY: 0, length: 0, life: 0 });
  }
  const particles = [];
  for (let i = 0; i < 64; i += 1) {
    particles.push({ active: false, x: 0, y: 0, vx: 0, vy: 0, life: 0, maxLife: 1, color: '#ffffff', size: 3 });
  }
  const state = {
    turkey, farmer, items, particles,
    scroll: 0, distance: 0, score: 0, bonus: 0,
    lives: LIVES, stage: 0, stageBannerT: 0, elapsed: 0,
    speed: TURKEY.baseSpeed, boostT: 0, stunT: 0, muddy: false,
    over: false, escaped: false, spawnIn: 14, hideT: 0,
  };

  function freeItem() {
    for (let i = 0; i < items.length; i += 1) if (!items[i].active) return items[i];
    return null;
  }

  function freeParticle() {
    for (let i = 0; i < particles.length; i += 1) if (!particles[i].active) return particles[i];
    return null;
  }

  function burst(x, y, color, n, spread = 160) {
    for (let i = 0; i < n; i += 1) {
      const p = freeParticle();
      if (p === null) return;
      p.active = true;
      p.x = x;
      p.y = y;
      p.vx = range(random, -spread, spread);
      p.vy = range(random, -220, -40);
      p.life = range(random, 0.35, 0.7);
      p.maxLife = p.life;
      p.color = color;
      p.size = rangeInt(random, 2, 5);
    }
  }

  function spawn(kind, x, yOverride) {
    const item = freeItem();
    if (item === null) return null;
    item.active = true;
    item.kind = kind;
    item.x = x;
    item.vy = 0;
    item.angle = 0;
    item.angleVel = 0;
    item.flameT = range(random, 0, 2.4);
    item.flamesOn = false;
    item.life = 0;
    if (kind === KIND_FENCE) {
      item.width = OBSTACLE.fence.width;
      item.height = OBSTACLE.fence.height;
      item.y = FIELD.groundY - item.height;
    } else if (kind === KIND_BALE) {
      item.width = OBSTACLE.bale.width;
      item.height = OBSTACLE.bale.height;
      item.y = FIELD.groundY - item.height;
    } else if (kind === KIND_OVEN) {
      item.width = OBSTACLE.oven.width;
      item.height = OBSTACLE.oven.height;
      item.y = FIELD.groundY - item.height;
    } else if (kind === KIND_MUD) {
      item.width = OBSTACLE.mud.width;
      item.height = OBSTACLE.mud.height;
      item.y = FIELD.groundY - item.height;
    } else if (kind === KIND_HAYSTACK) {
      item.width = OBSTACLE.haystack.width;
      item.height = OBSTACLE.haystack.height;
      item.y = FIELD.groundY - item.height;
    } else if (kind === KIND_CORN) {
      item.width = PICKUP.corn.size;
      item.height = PICKUP.corn.size;
      item.y = yOverride ?? FIELD.groundY - 90 - range(random, 0, 120);
    } else if (kind === KIND_FEATHER) {
      item.width = PICKUP.feather.size;
      item.height = PICKUP.feather.size;
      item.y = yOverride ?? FIELD.groundY - 170;
    } else if (kind === KIND_CHILLI) {
      item.width = PICKUP.chilli.size;
      item.height = PICKUP.chilli.size;
      item.y = yOverride ?? FIELD.groundY - 80;
    } else if (kind === KIND_KNIFE_FALL) {
      item.width = 18;
      item.height = 64;
      item.y = -item.height;
      item.x = x;
      item.vy = 0;
    } else if (kind === KIND_KNIFE_SWING) {
      item.width = 20;
      item.height = 74;
      item.pivotX = x;
      item.pivotY = 96;
      item.length = 300;
      item.angle = range(random, -0.5, 0.5);
      item.angleVel = range(random, 1.1, 1.5) * (random() < 0.5 ? -1 : 1);
      item.x = item.pivotX;
      item.y = item.pivotY;
    }
    return item;
  }

  function spawnCornRow(x) {
    const n = rangeInt(random, 3, 5);
    for (let i = 0; i < n; i += 1) {
      spawn(KIND_CORN, x + i * 44, FIELD.groundY - 90 - Math.sin((i / Math.max(1, n - 1)) * Math.PI) * 110);
    }
  }

  /** One spawn group for the current stage, placed just off the right edge. */
  function spawnGroup() {
    const x = FIELD.width + range(random, 40, 160);
    const stage = state.stage;
    const table = stage === 0
      ? [KIND_FENCE, KIND_BALE, KIND_CORN, KIND_HAYSTACK, KIND_MUD, KIND_FENCE, KIND_CORN, KIND_BALE]
      : stage === 1
        ? [KIND_FENCE, KIND_BALE, KIND_KNIFE_FALL, KIND_CORN, KIND_HAYSTACK, KIND_MUD, KIND_KNIFE_FALL, KIND_BALE]
        : stage === 2
          ? [KIND_OVEN, KIND_KNIFE_SWING, KIND_KNIFE_FALL, KIND_OVEN, KIND_CORN, KIND_BALE, KIND_KNIFE_SWING]
          : [KIND_FENCE, KIND_BALE, KIND_CORN, KIND_HAYSTACK, KIND_FEATHER, KIND_CORN, KIND_MUD];
    const kind = pick(random, table);
    if (kind === KIND_CORN) spawnCornRow(x);
    else if (kind === KIND_KNIFE_FALL) {
      spawn(KIND_KNIFE_FALL, x);
      if (random() < 0.5) spawn(KIND_KNIFE_FALL, x + 130);
    } else {
      spawn(kind, x);
      if (kind === KIND_OVEN && random() < 0.6) spawn(KIND_CORN, x + 130, FIELD.groundY - 200);
      if (kind === KIND_FENCE && random() < 0.5) spawn(KIND_CORN, x + 10, FIELD.groundY - 170);
    }
    if (random() < 0.06) spawn(KIND_FEATHER, x + 220);
    if (random() < 0.08) spawn(KIND_CHILLI, x + 260);
    // The gap until the next group shrinks as the stages get harder.
    state.spawnIn = range(random, 15, 24) - state.stage * 1.5;
  }

  function reset() {
    turkey.x = TURKEY.startX;
    turkey.y = FIELD.groundY - TURKEY.height;
    turkey.vy = 0;
    turkey.grounded = true;
    turkey.hidden = false;
    turkey.invulnerable = 0;
    turkey.coyote = 0;
    turkey.jumpBuffer = 0;
    turkey.runPhase = 0;
    turkey.prevJumpHeld = false;
    farmer.x = FARMER.startX;
    farmer.mode = 'chase';
    farmer.searchT = 0;
    farmer.spotted = false;
    for (const item of items) item.active = false;
    for (const p of particles) p.active = false;
    state.scroll = 0;
    state.distance = 0;
    state.score = 0;
    state.bonus = 0;
    state.lives = LIVES;
    state.stage = 0;
    state.stageBannerT = 0;
    state.elapsed = 0;
    state.speed = TURKEY.baseSpeed;
    state.boostT = 0;
    state.stunT = 0;
    state.muddy = false;
    state.over = false;
    state.escaped = false;
    state.spawnIn = 14;
    state.hideT = 0;
    spawn(KIND_CORN, 560, FIELD.groundY - 120);
    spawn(KIND_CORN, 604, FIELD.groundY - 150);
    spawn(KIND_FENCE, 980);
  }

  function hitTurkey(events) {
    if (turkey.invulnerable > 0 || state.over) return events;
    state.lives -= 1;
    turkey.invulnerable = TURKEY.invulnerable;
    turkey.x = Math.max(TURKEY.xMin, turkey.x - TURKEY.knockback);
    state.stunT = 0.35;
    burst(turkey.x + 32, turkey.y + 20, '#e8a33c', 14);
    burst(turkey.x + 32, turkey.y + 20, '#ffffff', 8);
    events |= EVENT_HIT;
    if (state.lives <= 0) {
      state.over = true;
      events |= EVENT_OVER_CAUGHT;
    }
    return events;
  }

  /**
   * One fixed step. `input` is { pace, jump, jumpHeld, hiding } (see input.js).
   * With `harmless` set (the title screen's backdrop) things drift by but nothing touches
   * the turkey and nothing scores, and the farmer waits off-screen.
   */
  function step(dt, input, harmless) {
    let events = 0;
    if (state.over || state.escaped) return events;
    state.elapsed += dt;
    if (state.stageBannerT > 0) state.stageBannerT -= dt;
    if (state.stunT > 0) state.stunT -= dt;
    if (state.boostT > 0) state.boostT -= dt;
    if (turkey.invulnerable > 0) turkey.invulnerable -= dt;

    // --- the turkey's pace and the scroll speed ---
    const stageSpeed = STAGES[state.stage].speed;
    let speed = TURKEY.baseSpeed + stageSpeed + (input.pace > 0 ? TURKEY.paceBonus : input.pace < 0 ? -TURKEY.pacePenalty : 0);
    if (state.boostT > 0) speed += PICKUP.chilli.boostSpeed;
    if (state.muddy) speed *= 0.45;
    if (turkey.hidden) speed = 0;
    if (state.stunT > 0) speed = 0;
    if (harmless) speed = 200;
    state.speed = speed;
    const scrollDelta = speed * dt;
    state.scroll += scrollDelta;
    state.distance = state.scroll / PX_PER_METRE;

    // --- the turkey drifts left/right with its pace, easing back to its spot ---
    if (!turkey.hidden) {
      if (input.pace > 0) turkey.x = Math.min(TURKEY.xMax, turkey.x + 150 * dt);
      else if (input.pace < 0) turkey.x = Math.max(TURKEY.xMin, turkey.x - 150 * dt);
      else turkey.x += (TURKEY.startX - turkey.x) * Math.min(1, 1.2 * dt);
    }
    turkey.runPhase += (speed / 60) * dt;

    // --- jumping, with coyote time, a jump buffer and a cut on early release ---
    if (input.jump) turkey.jumpBuffer = TURKEY.jumpBuffer;
    else if (turkey.jumpBuffer > 0) turkey.jumpBuffer -= dt;
    if (turkey.grounded) turkey.coyote = TURKEY.coyote;
    else if (turkey.coyote > 0) turkey.coyote -= dt;
    if (turkey.jumpBuffer > 0 && (turkey.grounded || turkey.coyote > 0) && !turkey.hidden) {
      turkey.vy = TURKEY.jumpVelocity;
      turkey.grounded = false;
      turkey.coyote = 0;
      turkey.jumpBuffer = 0;
    }
    if (!input.jumpHeld && turkey.prevJumpHeld && turkey.vy < 0) turkey.vy *= 0.45;
    turkey.prevJumpHeld = input.jumpHeld;
    turkey.vy += TURKEY.gravity * dt;
    turkey.y += turkey.vy * dt;
    if (turkey.y >= FIELD.groundY - turkey.height) {
      turkey.y = FIELD.groundY - turkey.height;
      turkey.vy = 0;
      turkey.grounded = true;
    } else if (turkey.y < FIELD.groundY - turkey.height) {
      turkey.grounded = false;
    }

    // --- the farmer: he chases, and searches a haystack while the turkey hides ---
    if (!harmless) {
      if (farmer.mode === 'search') {
        farmer.searchT -= dt;
        if (farmer.searchT <= 0) {
          farmer.x = Math.max(FARMER.startX, farmer.x - FARMER.searchSetback);
          farmer.mode = 'chase';
          turkey.hidden = false;
        }
      } else {
        // His screen speed is his world speed minus the turkey's scroll speed: he
        // only closes when the turkey dawdles or is slowed, and he warms up over the
        // first seconds so a new player can learn the controls before he threatens.
        const warmup = Math.min(1, 0.5 + state.elapsed / 25);
        let farmerWorldSpeed = (FARMER.baseSpeed + FARMER.speedPerStage * state.stage) * warmup;
        if (speed < 320) farmerWorldSpeed += FARMER.slowTurkeyBonus;
        farmer.x += (farmerWorldSpeed - speed) * dt;
        // He never falls further back than just off the left edge.
        if (farmer.x < -160) farmer.x = -160;
      }
      farmer.animPhase += dt * (farmer.mode === 'search' ? 2 : 9);
      const gap = turkey.x - (farmer.x + farmer.width);
      if (!farmer.spotted && gap < 220 && farmer.mode === 'chase') {
        farmer.spotted = true;
        events |= EVENT_SPOTTED;
      } else if (farmer.spotted && gap > 340) {
        farmer.spotted = false;
      }
      if (farmer.x + farmer.width - FARMER.catchGap >= turkey.x && !turkey.hidden) {
        state.over = true;
        events |= EVENT_OVER_CAUGHT;
        return events;
      }
    }

    // --- spawning: a new group every few metres of scrolling ---
    if (!harmless) {
      state.spawnIn -= scrollDelta / PX_PER_METRE;
      if (state.spawnIn <= 0) spawnGroup();
    }

    // --- hiding: only inside a haystack, only on the ground ---
    let nearHay = false;
    if (!harmless && turkey.grounded) {
      for (const item of items) {
        if (item.active && item.kind === KIND_HAYSTACK && overlaps(turkey, item)) {
          nearHay = true;
          break;
        }
      }
    }
    if (nearHay && input.hiding && farmer.mode === 'chase') {
      if (!turkey.hidden) {
        turkey.hidden = true;
        farmer.mode = 'search';
        farmer.searchT = FARMER.searchTime;
        events |= EVENT_HIDE;
      }
    } else if (turkey.hidden && (!input.hiding || farmer.mode !== 'search')) {
      turkey.hidden = false;
    }

    // --- items: drift left with the scroll, fall, swing, burn, and collide ---
    state.muddy = false;
    for (const item of items) {
      if (!item.active) continue;
      if (item.kind === KIND_KNIFE_SWING) {
        item.angleVel += -Math.sin(item.angle) * 2.2 * dt * 3.2;
        item.angle += item.angleVel * dt;
        item.angleVel *= 0.995;
        const bx = item.pivotX + Math.sin(item.angle) * item.length;
        const by = item.pivotY + Math.cos(item.angle) * item.length;
        item.x = bx - item.width / 2;
        item.y = by - item.height / 2;
      } else if (item.kind === KIND_KNIFE_FALL) {
        item.vy += 2400 * dt;
        item.y += item.vy * dt;
        if (item.y > FIELD.groundY - 8) {
          item.y = FIELD.groundY - 8;
          item.vy = 0;
          item.life += dt;
          if (item.life > 1.2) item.active = false;
        }
      } else if (item.kind === KIND_OVEN) {
        item.flameT += dt;
        if (item.flameT > 2.6) {
          item.flameT = 0;
          item.flamesOn = !item.flamesOn;
          if (item.flamesOn && !harmless && Math.abs(item.x - turkey.x) < 320) events |= EVENT_WHOOSH;
        }
      }
      if (item.kind !== KIND_KNIFE_SWING) item.x -= scrollDelta;
      else item.pivotX -= scrollDelta;
      if (item.x + item.width < -80) {
        item.active = false;
        continue;
      }
      if (harmless) continue;
      if (item.kind === KIND_MUD && overlaps(turkey, item)) state.muddy = true;
      if (item.kind === KIND_CORN && overlaps(turkey, item)) {
        item.active = false;
        state.bonus += PICKUP.corn.points;
        burst(item.x + 13, item.y + 13, '#f2c94c', 8);
        events |= EVENT_CORN;
        continue;
      }
      if (item.kind === KIND_FEATHER && overlaps(turkey, item)) {
        item.active = false;
        state.bonus += PICKUP.feather.points;
        burst(item.x + 15, item.y + 15, '#f7e8c9', 12);
        events |= EVENT_FEATHER;
        continue;
      }
      if (item.kind === KIND_CHILLI && overlaps(turkey, item)) {
        item.active = false;
        state.boostT = PICKUP.chilli.boostSeconds;
        burst(item.x + 14, item.y + 14, '#d92b1f', 10);
        events |= EVENT_CHILLI;
        continue;
      }
      if (SOLID_KINDS.has(item.kind) && overlaps(turkey, item)) {
        events = hitTurkey(events);
        if (state.over) return events;
        continue;
      }
      if (item.kind === KIND_OVEN && item.flamesOn) {
        const flame = { x: item.x + 8, y: item.y - 74, width: item.width - 16, height: 74 };
        if (overlaps(turkey, flame)) {
          events = hitTurkey(events);
          if (state.over) return events;
        }
      }
      if ((item.kind === KIND_KNIFE_FALL || item.kind === KIND_KNIFE_SWING) && overlaps(turkey, item)) {
        events = hitTurkey(events);
        if (state.over) return events;
      }
    }

    // --- particles ---
    for (const p of particles) {
      if (!p.active) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        continue;
      }
      p.x += p.vx * dt - scrollDelta * 0.6;
      p.y += p.vy * dt;
      p.vy += 500 * dt;
    }

    // --- stages and the goal ---
    const nextStage = state.stage + 1;
    if (nextStage < STAGES.length && state.distance >= STAGES[nextStage].start) {
      state.stage = nextStage;
      state.bonus += SCORE.stageBonus;
      state.stageBannerT = 2.2;
      events |= EVENT_STAGE;
    }
    state.score = Math.floor(state.distance) + state.bonus;
    if (!harmless && state.distance >= GOAL_METRES) {
      state.escaped = true;
      events |= EVENT_ESCAPED;
    }
    return events;
  }

  reset();
  return { state, reset, step, burst, spawn };
}
