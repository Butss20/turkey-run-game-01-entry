// Everything the player sees, and nothing else: the stage backdrops, the turkey, the
// farmer, the obstacles and pickups, the particles, the HUD and the screens. It reads
// the world's state and paints it; it never changes a rule.

import { FIELD, GOAL_METRES, PALETTE, STAGES } from './config.js';
import { FONT } from './config.js';
import {
  KIND_BALE,
  KIND_CHILLI,
  KIND_CORN,
  KIND_FEATHER,
  KIND_FENCE,
  KIND_HAYSTACK,
  KIND_KNIFE_FALL,
  KIND_KNIFE_SWING,
  KIND_MUD,
  KIND_OVEN,
} from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER_CAUGHT = 'over-caught';
export const SCREEN_OVER_ESCAPED = 'over-escaped';

const TAU = Math.PI * 2;

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, TAU);
  ctx.fill();
}

export function createRenderer(canvas) {
  canvas.width = FIELD.width;
  canvas.height = FIELD.height;
  const ctx = canvas.getContext('2d');

  function text(str, x, y, size, color, align = 'left', weight = 800) {
    ctx.font = `${weight} ${size}px ${FONT}`;
    ctx.textAlign = align;
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = color;
    ctx.fillText(str, x, y);
  }

  function outlineText(str, x, y, size, color, align = 'left', weight = 900) {
    ctx.font = `${weight} ${size}px ${FONT}`;
    ctx.textAlign = align;
    ctx.textBaseline = 'alphabetic';
    ctx.lineWidth = Math.max(4, size / 8);
    ctx.strokeStyle = 'rgba(60, 25, 8, 0.85)';
    ctx.strokeText(str, x, y);
    ctx.fillStyle = color;
    ctx.fillText(str, x, y);
  }

  function drawSky(state) {
    const stage = STAGES[state.stage];
    const grad = ctx.createLinearGradient(0, 0, 0, FIELD.groundY);
    grad.addColorStop(0, stage.sky[0]);
    grad.addColorStop(1, stage.sky[1]);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, FIELD.width, FIELD.groundY);
    // Sun and drifting clouds, parallaxed by the scroll.
    ctx.fillStyle = '#ffe9a8';
    ellipse(ctx, 1080 - (state.scroll * 0.02) % 200, 96, 44, 44);
    ctx.fillStyle = 'rgba(255, 248, 236, 0.85)';
    for (let i = 0; i < 4; i += 1) {
      const cx = ((i * 360 - state.scroll * 0.08) % 1500 + 1500) % 1500 - 110;
      const cy = 70 + i * 46;
      ellipse(ctx, cx, cy, 52, 20);
      ellipse(ctx, cx + 34, cy + 8, 40, 16);
    }
    // Distant hills.
    ctx.fillStyle = 'rgba(122, 82, 48, 0.55)';
    for (let i = 0; i < 3; i += 1) {
      const hx = ((i * 560 - state.scroll * 0.15) % 1600 + 1600) % 1600 - 160;
      ctx.beginPath();
      ctx.moveTo(hx - 260, FIELD.groundY);
      ctx.quadraticCurveTo(hx, FIELD.groundY - 150, hx + 260, FIELD.groundY);
      ctx.closePath();
      ctx.fill();
    }
  }

  function drawStageBackdrop(state) {
    const stage = state.stage;
    if (stage === 0) {
      // Farmyard: a farmhouse, a fence line and pumpkins, parallaxed by the scroll.
      const hx = ((880 - state.scroll * 0.5) % 1600 + 1600) % 1600 - 160;
      ctx.fillStyle = '#b56a3a';
      ctx.fillRect(hx, 420, 220, 200);
      ctx.fillStyle = '#7a3b1e';
      ctx.beginPath();
      ctx.moveTo(hx - 20, 420);
      ctx.lineTo(hx + 110, 340);
      ctx.lineTo(hx + 240, 420);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#e07840';
      for (let i = 0; i < 5; i += 1) {
        const px = ((i * 260 - state.scroll * 0.9) % 1500 + 1500) % 1500 - 100;
        ellipse(ctx, px, FIELD.groundY - 12, 26, 20);
        ctx.fillStyle = '#7a4a1a';
        ctx.fillRect(px - 2, FIELD.groundY - 38, 5, 12);
        ctx.fillStyle = '#e07840';
      }
    } else if (stage === 1) {
      // Barn: dark planks and a hayloft window.
      ctx.fillStyle = 'rgba(30, 16, 8, 0.35)';
      ctx.fillRect(0, 0, FIELD.width, FIELD.groundY);
      ctx.fillStyle = '#5d3a28';
      for (let x = 0; x < FIELD.width; x += 90) {
        ctx.fillRect(x, 120, 8, FIELD.groundY - 120);
      }
      ctx.fillStyle = '#f7b267';
      ctx.fillRect(560, 180, 160, 120);
      ctx.fillStyle = '#3a2412';
      ctx.fillRect(600, 210, 80, 60);
    } else if (stage === 2) {
      // Kitchen: an opaque checkered tile wall, and a window with the farm outside.
      ctx.fillStyle = '#efe3c8';
      ctx.fillRect(0, 0, FIELD.width, FIELD.groundY);
      ctx.fillStyle = '#cf7a52';
      for (let y = 0; y < FIELD.groundY; y += 64) {
        for (let x = 0; x < FIELD.width; x += 64) {
          if (((x + y) / 64) % 2 === 0) {
            ctx.fillRect(x, y, 64, 64);
          }
        }
      }
      // Window frame, then the farm at dusk inside it, then the mullion bars.
      ctx.fillStyle = '#3a2a1a';
      ctx.fillRect(80, 90, 260, 180);
      ctx.save();
      ctx.beginPath();
      ctx.rect(92, 102, 236, 156);
      ctx.clip();
      const winGrad = ctx.createLinearGradient(0, 102, 0, 258);
      winGrad.addColorStop(0, '#f7b267');
      winGrad.addColorStop(1, '#e07840');
      ctx.fillStyle = winGrad;
      ctx.fillRect(92, 102, 236, 156);
      ctx.fillStyle = '#ffe9a8';
      ellipse(ctx, 292, 138, 20, 20);
      ctx.fillStyle = '#7a4a2a';
      ctx.beginPath();
      ctx.moveTo(92, 258);
      ctx.quadraticCurveTo(180, 196, 268, 232);
      ctx.lineTo(328, 258);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#5d3a28';
      ctx.fillRect(150, 218, 34, 26);
      ctx.restore();
      ctx.fillStyle = '#3a2a1a';
      ctx.fillRect(206, 102, 8, 156);
      ctx.fillRect(92, 176, 236, 8);
    } else {
      // Forest edge: pine silhouettes.
      ctx.fillStyle = '#3d5a2e';
      for (let i = 0; i < 9; i += 1) {
        const tx = ((i * 170 - state.scroll * 0.35) % 1500 + 1500) % 1500 - 80;
        ctx.beginPath();
        ctx.moveTo(tx - 46, FIELD.groundY);
        ctx.lineTo(tx, FIELD.groundY - 210 - (i % 3) * 40);
        ctx.lineTo(tx + 46, FIELD.groundY);
        ctx.closePath();
        ctx.fill();
      }
      // The forest gate the turkey is running for.
      const gx = FIELD.width - 120;
      ctx.fillStyle = '#6b4a2a';
      ctx.fillRect(gx, 400, 16, 220);
      ctx.fillRect(gx + 104, 400, 16, 220);
      ctx.fillRect(gx - 10, 384, 140, 22);
      ctx.fillStyle = '#f7e8c9';
      text('FOREST', gx + 60, 378, 20, '#f7e8c9', 'center');
    }
    // Ground.
    ctx.fillStyle = STAGES[stage].ground;
    ctx.fillRect(0, FIELD.groundY, FIELD.width, FIELD.height - FIELD.groundY);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
    ctx.fillRect(0, FIELD.groundY, FIELD.width, 6);
  }

  function drawTurkey(t, time) {
    const bob = t.grounded ? Math.sin(t.runPhase * 9) * 2 : 0;
    const x = t.x;
    const y = t.y + bob;
    const blink = t.invulnerable > 0 && Math.floor(time * 14) % 2 === 0;
    if (blink) ctx.globalAlpha = 0.35;
    // Tail fan.
    for (let i = -2; i <= 2; i += 1) {
      ctx.save();
      ctx.translate(x + 8, y + 22);
      ctx.rotate(i * 0.38 - 0.1 + Math.sin(t.runPhase * 9) * 0.04);
      ctx.fillStyle = PALETTE.turkeyTail[i + 2];
      ctx.beginPath();
      ctx.ellipse(0, -26, 9, 26, 0, 0, TAU);
      ctx.fill();
      ctx.restore();
    }
    // Body.
    ctx.fillStyle = PALETTE.turkeyBody;
    ellipse(ctx, x + 30, y + 28, 30, 24);
    ctx.fillStyle = PALETTE.turkeyDark;
    ellipse(ctx, x + 30, y + 36, 26, 14);
    // Wing.
    ctx.fillStyle = PALETTE.turkeyDark;
    ctx.beginPath();
    ctx.ellipse(x + 28, y + 26, 16, 10, -0.5 + Math.sin(t.runPhase * 9) * 0.25, 0, TAU);
    ctx.fill();
    // Legs, running.
    const legSwing = t.grounded ? Math.sin(t.runPhase * 9) * 10 : 6;
    ctx.strokeStyle = '#f2a541';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x + 22, y + 48);
    ctx.lineTo(x + 22 + legSwing, FIELD.groundY);
    ctx.moveTo(x + 38, y + 48);
    ctx.lineTo(x + 38 - legSwing, FIELD.groundY);
    ctx.stroke();
    // Head, beak, wattle, eye.
    ctx.fillStyle = PALETTE.turkeyHead;
    ellipse(ctx, x + 56, y + 8, 13, 12);
    ctx.fillStyle = PALETTE.turkeyBeak;
    ctx.beginPath();
    ctx.moveTo(x + 66, y + 4);
    ctx.lineTo(x + 80, y + 9);
    ctx.lineTo(x + 66, y + 13);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.turkeyWattle;
    ellipse(ctx, x + 62, y + 18, 4, 7);
    ctx.fillStyle = '#1a1a1a';
    ellipse(ctx, x + 59, y + 5, 2.5, 2.5);
    ctx.globalAlpha = 1;
  }

  function drawFarmer(f, time) {
    const x = f.x;
    const y = FIELD.groundY - f.height;
    const stepSwing = Math.sin(f.animPhase) * 8;
    // Legs.
    ctx.strokeStyle = PALETTE.farmerOveralls;
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(x + 22, y + 62);
    ctx.lineTo(x + 22 + stepSwing, FIELD.groundY);
    ctx.moveTo(x + 44, y + 62);
    ctx.lineTo(x + 44 - stepSwing, FIELD.groundY);
    ctx.stroke();
    // Body: overalls over a checked shirt.
    ctx.fillStyle = PALETTE.farmerShirt;
    roundRect(ctx, x + 8, y + 30, 50, 36, 8);
    ctx.fill();
    ctx.fillStyle = PALETTE.farmerOveralls;
    ctx.fillRect(x + 14, y + 44, 38, 26);
    ctx.fillRect(x + 14, y + 30, 8, 22);
    ctx.fillRect(x + 44, y + 30, 8, 22);
    // Arms reaching forward, grabbing for the turkey.
    ctx.strokeStyle = PALETTE.farmerSkin;
    ctx.lineWidth = 8;
    const reach = 10 + Math.sin(f.animPhase * 0.7) * 5;
    ctx.beginPath();
    ctx.moveTo(x + 52, y + 38);
    ctx.lineTo(x + 52 + reach + 14, y + 30);
    ctx.moveTo(x + 52, y + 50);
    ctx.lineTo(x + 52 + reach + 10, y + 52);
    ctx.stroke();
    // Head and straw hat.
    ctx.fillStyle = PALETTE.farmerSkin;
    ellipse(ctx, x + 33, y + 18, 15, 14);
    ctx.fillStyle = PALETTE.farmerHat;
    ellipse(ctx, x + 33, y + 8, 26, 7);
    ctx.fillRect(x + 20, y - 6, 26, 12);
    // Angry eyes and moustache.
    ctx.strokeStyle = '#1a1a1a';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(x + 22, y + 12);
    ctx.lineTo(x + 30, y + 15);
    ctx.moveTo(x + 44, y + 12);
    ctx.lineTo(x + 36, y + 15);
    ctx.stroke();
    ctx.fillStyle = '#5d3a1a';
    ellipse(ctx, x + 33, y + 26, 9, 3);
    // "!" when he is close, "?" while he searches a haystack.
    if (f.mode === 'search') {
      outlineText('?', x + 33, y - 24, 40, '#ffe9a8', 'center');
    } else if (f.spotted) {
      outlineText('!', x + 33, y - 24, 44, '#ff5a3c', 'center');
    }
  }

  function drawItems(state, time) {
    for (const item of state.items) {
      if (!item.active) continue;
      if (item.kind === KIND_HAYSTACK) continue; // drawn after the turkey, so it can hide it
      const x = item.x;
      const y = item.y;
      if (item.kind === KIND_FENCE) {
        ctx.fillStyle = PALETTE.wood;
        ctx.fillRect(x, y + 8, 6, item.height - 8);
        ctx.fillRect(x + item.width - 6, y + 8, 6, item.height - 8);
        ctx.fillRect(x - 4, y + 12, item.width + 8, 8);
        ctx.fillRect(x - 4, y + 34, item.width + 8, 8);
      } else if (item.kind === KIND_BALE) {
        ctx.fillStyle = PALETTE.hay;
        roundRect(ctx, x, y, item.width, item.height, 12);
        ctx.fill();
        ctx.strokeStyle = '#8a6a1a';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(x + 8, y + 10);
        ctx.lineTo(x + item.width - 8, y + 10);
        ctx.moveTo(x + 8, y + item.height - 10);
        ctx.lineTo(x + item.width - 8, y + item.height - 10);
        ctx.stroke();
      } else if (item.kind === KIND_OVEN) {
        ctx.fillStyle = '#3a3f46';
        roundRect(ctx, x, y, item.width, item.height, 8);
        ctx.fill();
        ctx.fillStyle = '#20242a';
        roundRect(ctx, x + 12, y + 34, item.width - 24, 56, 6);
        ctx.fill();
        ctx.fillStyle = item.flamesOn ? '#ff9a3c' : '#4a2a1a';
        ellipse(ctx, x + item.width / 2, y + 62, 26, 16);
        ctx.fillStyle = '#e8e2d5';
        for (let d = 0; d < 3; d += 1) ellipse(ctx, x + 22 + d * 26, y + 14, 5, 5);
        if (item.flamesOn) {
          const flick = Math.sin(time * 22) * 6;
          for (let f = 0; f < 3; f += 1) {
            const fx = x + 16 + f * 32;
            ctx.fillStyle = PALETTE.flame[f % 3];
            ctx.beginPath();
            ctx.moveTo(fx - 12, y);
            ctx.quadraticCurveTo(fx - 4, y - 52 - flick, fx, y - 74 - flick);
            ctx.quadraticCurveTo(fx + 4, y - 52 - flick, fx + 12, y);
            ctx.closePath();
            ctx.fill();
          }
        }
      } else if (item.kind === KIND_MUD) {
        ctx.fillStyle = '#5d3a1e';
        ellipse(ctx, x + item.width / 2, y + 7, item.width / 2, 8);
        ctx.fillStyle = 'rgba(255,255,255,0.15)';
        ellipse(ctx, x + item.width / 2 - 18, y + 5, 22, 3);
      } else if (item.kind === KIND_CORN) {
        ctx.fillStyle = PALETTE.corn;
        ellipse(ctx, x + 13, y + 13, 9, 13);
        ctx.fillStyle = '#7a9e3f';
        ctx.beginPath();
        ctx.moveTo(x + 4, y + 22);
        ctx.lineTo(x + 13, y + 26);
        ctx.lineTo(x + 22, y + 22);
        ctx.closePath();
        ctx.fill();
      } else if (item.kind === KIND_FEATHER) {
        ctx.save();
        ctx.translate(x + 15, y + 15);
        ctx.rotate(-0.5 + Math.sin(time * 3) * 0.15);
        ctx.fillStyle = PALETTE.feather;
        ctx.beginPath();
        ctx.ellipse(0, 0, 7, 14, 0, 0, TAU);
        ctx.fill();
        ctx.strokeStyle = '#c9a227';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, -14);
        ctx.lineTo(0, 14);
        ctx.stroke();
        ctx.restore();
      } else if (item.kind === KIND_CHILLI) {
        ctx.fillStyle = PALETTE.chilli;
        ctx.beginPath();
        ctx.moveTo(x + 6, y + 6);
        ctx.quadraticCurveTo(x + 26, y + 2, x + 22, y + 20);
        ctx.quadraticCurveTo(x + 12, y + 26, x + 6, y + 6);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#7a9e3f';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(x + 20, y + 4);
        ctx.quadraticCurveTo(x + 26, y - 4, x + 28, y - 6);
        ctx.stroke();
      } else if (item.kind === KIND_KNIFE_FALL) {
        ctx.fillStyle = PALETTE.knifeBlade;
        ctx.beginPath();
        ctx.moveTo(x + 2, y + 14);
        ctx.lineTo(x + 9, y);
        ctx.lineTo(x + 16, y + 14);
        ctx.lineTo(x + 16, y + 44);
        ctx.lineTo(x + 2, y + 44);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = PALETTE.knifeHandle;
        ctx.fillRect(x + 2, y + 44, 14, 20);
      } else if (item.kind === KIND_KNIFE_SWING) {
        ctx.strokeStyle = '#8a8f98';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(item.pivotX, item.pivotY);
        ctx.lineTo(item.x + item.width / 2, item.y + 8);
        ctx.stroke();
        ctx.fillStyle = PALETTE.knifeBlade;
        ctx.beginPath();
        ctx.moveTo(item.x + 2, item.y + 14);
        ctx.lineTo(item.x + 10, item.y);
        ctx.lineTo(item.x + 18, item.y + 14);
        ctx.lineTo(item.x + 18, item.y + 48);
        ctx.lineTo(item.x + 2, item.y + 48);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = PALETTE.knifeHandle;
        ctx.fillRect(item.x + 2, item.y + 48, 16, 22);
      }
    // Haystacks are drawn after the turkey (see drawHaystacks), so a hiding turkey
    // disappears behind one.
  }
  }

  function drawHaystacks(state) {
    for (const item of state.items) {
      if (!item.active || item.kind !== KIND_HAYSTACK) continue;
      ctx.fillStyle = PALETTE.hay;
      ctx.beginPath();
      ctx.moveTo(item.x, item.y + item.height);
      ctx.quadraticCurveTo(item.x + item.width / 2, item.y - 26, item.x + item.width, item.y + item.height);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#8a6a1a';
      ctx.lineWidth = 2;
      for (let s = -1; s <= 1; s += 1) {
        ctx.beginPath();
        ctx.moveTo(item.x + item.width / 2 + s * 22, item.y + 8);
        ctx.lineTo(item.x + item.width / 2 + s * 30, item.y + item.height - 8);
        ctx.stroke();
      }
    }
  }

  function drawParticles(state) {
    for (const p of state.particles) {
      if (!p.active) continue;
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
    }
    ctx.globalAlpha = 1;
  }

  function drawHud(state, best) {
    // Top bar.
    ctx.fillStyle = 'rgba(40, 22, 12, 0.55)';
    roundRect(ctx, 16, 12, 1248, 64, 12);
    ctx.fill();
    text(`SCORE ${state.score}`, 34, 56, 30, '#fff8ec');
    text(`BEST ${Math.max(best, state.score)}`, 300, 56, 22, '#e8d9b8');
    // Stage + distance progress.
    const stage = STAGES[state.stage];
    text(stage.name, 640, 42, 24, '#ffe9a8', 'center');
    const progress = Math.min(1, state.distance / GOAL_METRES);
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    roundRect(ctx, 470, 50, 340, 12, 6);
    ctx.fill();
    ctx.fillStyle = '#7ac74f';
    roundRect(ctx, 470, 50, 340 * progress, 12, 6);
    ctx.fill();
    text(`${Math.floor(state.distance)} m / ${GOAL_METRES} m`, 640, 76, 15, '#e8d9b8', 'center');
    // Lives as hearts.
    for (let i = 0; i < 3; i += 1) {
      const hx = 1160 + i * 34;
      ctx.fillStyle = i < state.lives ? '#ff5a6e' : 'rgba(255,255,255,0.25)';
      ctx.beginPath();
      ctx.moveTo(hx, 52);
      ctx.bezierCurveTo(hx - 12, 38, hx - 22, 48, hx, 62);
      ctx.bezierCurveTo(hx + 22, 48, hx + 12, 38, hx, 52);
      ctx.fill();
    }
    // The farmer's proximity: how close he is behind the turkey.
    const gap = Math.max(0, state.turkey.x - (state.farmer.x + state.farmer.width));
    const closeness = 1 - Math.min(1, gap / 500);
    ctx.fillStyle = 'rgba(40, 22, 12, 0.55)';
    roundRect(ctx, 16, 656, 300, 52, 10);
    ctx.fill();
    text('FARMER', 30, 678, 15, '#e8d9b8');
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    roundRect(ctx, 30, 686, 200, 10, 5);
    ctx.fill();
    ctx.fillStyle = closeness > 0.66 ? '#ff5a3c' : closeness > 0.33 ? '#f2a541' : '#7ac74f';
    roundRect(ctx, 30, 686, 200 * closeness, 10, 5);
    ctx.fill();
    text(closeness > 0.66 ? 'RUN!' : closeness > 0.33 ? 'HE IS CLOSE' : 'BEHIND YOU', 240, 696, 14, '#fff8ec');
    if (state.boostT > 0) text('CHILLI BOOST!', 640, 700, 20, '#ff7b2f', 'center');
    // Stage banner.
    if (state.stageBannerT > 0) {
      ctx.globalAlpha = Math.min(1, state.stageBannerT);
      outlineText(`${STAGES[state.stage].name} — ${state.stage === 1 ? 'the knives are falling!' : state.stage === 2 ? 'mind the oven!' : state.stage === 3 ? 'the forest gate is near!' : 'run, turkey, run!'}`, 640, 330, 34, '#ffe9a8', 'center');
      ctx.globalAlpha = 1;
    }
  }

  function drawTitle(state, best) {
    ctx.fillStyle = 'rgba(40, 16, 6, 0.45)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    outlineText('THE LAST GOBBLE', 640, 190, 84, '#ffe9a8', 'center');
    outlineText('A turkey\u2019s Thanksgiving escape', 640, 244, 30, '#fff8ec', 'center');
    text('The farmer is coming for dinner. Outrun him from the farmyard,', 640, 300, 22, '#e8d9b8', 'center');
    text('through the barn and the kitchen, to the forest gate.', 640, 330, 22, '#e8d9b8', 'center');
    outlineText('PRESS SPACE OR CLICK TO RUN', 640, 420, 32, '#7ac74f', 'center');
    text('\u2190 \u2192 pace  •  SPACE jump  •  \u2193 hide in a haystack  •  P pause  •  M mute', 640, 470, 20, '#fff8ec', 'center');
    text('Dodge fences, ovens and carving knives. Grab corn. Don\u2019t get caught.', 640, 500, 20, '#e8d9b8', 'center');
    if (best > 0) text(`BEST SCORE ${best}`, 640, 560, 24, '#ffe9a8', 'center');
  }

  function drawOver(state, best, escaped) {
    ctx.fillStyle = escaped ? 'rgba(20, 50, 20, 0.55)' : 'rgba(50, 10, 5, 0.6)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    if (escaped) {
      outlineText('ESCAPED!', 640, 220, 88, '#7ac74f', 'center');
      text('You made it to the forest gate — happy Thanksgiving, turkey!', 640, 280, 26, '#fff8ec', 'center');
    } else {
      outlineText('CAUGHT!', 640, 220, 88, '#ff5a3c', 'center');
      text(`The farmer got you at ${Math.floor(state.distance)} m — dinner is served.`, 640, 280, 26, '#fff8ec', 'center');
    }
    text(`SCORE ${state.score}   •   DISTANCE ${Math.floor(state.distance)} m   •   BEST ${Math.max(best, state.score)}`, 640, 350, 26, '#ffe9a8', 'center');
    outlineText('PRESS SPACE OR CLICK TO RUN AGAIN', 640, 440, 30, '#7ac74f', 'center');
  }

  function draw(state, screen, best, time) {
    drawSky(state);
    drawStageBackdrop(state);
    drawItems(state, time);
    drawTurkey(state.turkey, time);
    drawHaystacks(state);
    drawFarmer(state.farmer, time);
    drawParticles(state);
    if (screen === SCREEN_TITLE) {
      drawTitle(state, best);
    } else if (screen === SCREEN_OVER_CAUGHT) {
      drawOver(state, best, false);
    } else if (screen === SCREEN_OVER_ESCAPED) {
      drawOver(state, best, true);
    } else {
      drawHud(state, best);
      if (screen === SCREEN_PAUSED) {
        ctx.fillStyle = 'rgba(40, 22, 12, 0.6)';
        ctx.fillRect(0, 0, FIELD.width, FIELD.height);
        outlineText('PAUSED', 640, 330, 72, '#ffe9a8', 'center');
        text('Press P or click to keep running', 640, 390, 24, '#fff8ec', 'center');
      }
    }
  }

  return { draw };
}
