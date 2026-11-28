// Boot and the one loop: input is read every frame, the world advances in fixed 1/60 s
// steps (several in a slow frame, none in a fast one), and the renderer paints what is
// there. The game moves between five screens: title, play, paused, caught and escaped.
//
// ?seed=N fixes the run's random pattern. ?shot=start|play|kitchen|end (with &seed=N)
// stages that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.
import { BEST_KEY, LIVES, STEP } from './config.js';
import { createRandom } from './random.js';
import { createAudio } from './audio.js';
import { createWorld, EVENT_CHILLI, EVENT_CORN, EVENT_ESCAPED, EVENT_FEATHER, EVENT_HIDE, EVENT_HIT, EVENT_OVER_CAUGHT, EVENT_SPOTTED, EVENT_STAGE, EVENT_WHOOSH } from './world.js';
import { ACTION_CONFIRM, ACTION_MUTE, ACTION_PAUSE, createInput } from './input.js';
import {
  SCREEN_OVER_CAUGHT,
  SCREEN_OVER_ESCAPED,
  SCREEN_PAUSED,
  SCREEN_PLAY,
  SCREEN_TITLE,
  createRenderer,
} from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, scene.best, performance.now() / 1000);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();
  let lastStepPhase = 0;
  let muted = false;

  // A small handle for automated play-testing: the live screen, score, lives,
  // distance and farmer gap, read from the console or a test driver.
  window.__game = {
    get screen() { return screen; },
    get score() { return world.state.score; },
    get lives() { return world.state.lives; },
    get distance() { return Math.floor(world.state.distance); },
    get stage() { return world.state.stage; },
    get farmerGap() { return Math.round(world.state.turkey.x - (world.state.farmer.x + world.state.farmer.width)); },
    get turkeyX() { return Math.round(world.state.turkey.x); },
    get over() { return world.state.over; },
    get escaped() { return world.state.escaped; },
  };

  // Screen readers (and anyone watching the page's text) hear the screen changes and each hit.
  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    audio.unlock();
    audio.gobble();
    world.reset();
    accumulator = 0;
    screen = SCREEN_PLAY;
    announce(`Playing. ${LIVES} lives. Run for the forest gate.`);
  }

  function endGame(escaped) {
    screen = escaped ? SCREEN_OVER_ESCAPED : SCREEN_OVER_CAUGHT;
    if (world.state.score > best) {
      best = world.state.score;
      saveBest(best);
    }
    if (escaped) audio.win();
    else audio.caught();
    announce(escaped
      ? `Escaped! Score ${world.state.score}. Best ${best}.`
      : `Caught at ${Math.floor(world.state.distance)} metres. Score ${world.state.score}. Best ${best}.`);
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_MUTE) {
      muted = audio.toggleMute();
      announce(muted ? 'Sound off.' : 'Sound on.');
    }
    if (actions & ACTION_CONFIRM) {
      audio.unlock();
      if (screen === SCREEN_TITLE || screen === SCREEN_OVER_CAUGHT || screen === SCREEN_OVER_ESCAPED) {
        audio.click();
        startGame();
      } else if (screen === SCREEN_PAUSED) {
        screen = SCREEN_PLAY;
        announce('Playing.');
      }
    } else if (actions & ACTION_PAUSE) {
      if (screen === SCREEN_PLAY) {
        screen = SCREEN_PAUSED;
        announce('Paused.');
      } else if (screen === SCREEN_PAUSED) {
        screen = SCREEN_PLAY;
        announce('Playing.');
      }
    }
  }

  function playSound(events) {
    if (events & EVENT_CORN) audio.pickup();
    if (events & EVENT_FEATHER) audio.feather();
    if (events & EVENT_CHILLI) audio.whoosh();
    if (events & EVENT_HIT) audio.hit();
    if (events & EVENT_SPOTTED) audio.alarm();
    if (events & EVENT_STAGE) audio.gobble();
    if (events & EVENT_HIDE) audio.gobble();
    if (events & EVENT_WHOOSH) audio.whoosh();
  }

  function step() {
    if (screen === SCREEN_TITLE) {
      world.step(STEP, { pace: 0, jump: false, jumpHeld: false, hiding: false }, true);
      return;
    }
    const jump = input.takeJump();
    const events = world.step(STEP, {
      pace: input.pace(),
      jump,
      jumpHeld: input.jumpHeld(),
      hiding: input.hiding(),
    }, false);
    playSound(events);
    if (events & EVENT_ESCAPED) endGame(true);
    else if (events & EVENT_OVER_CAUGHT) endGame(false);
    else if (events & EVENT_HIT) {
      announce(world.state.lives === 1 ? 'Hit. 1 life left.' : `Hit. ${world.state.lives} lives left.`);
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    if (screen === SCREEN_TITLE || screen === SCREEN_PLAY) {
      let first = true;
      while (accumulator >= STEP && (screen === SCREEN_TITLE || screen === SCREEN_PLAY)) {
        if (screen === SCREEN_PLAY && first) {
          step();
          first = false;
        } else if (screen === SCREEN_TITLE) {
          step();
        } else {
          // Later sub-steps in the same frame run with no fresh jump press.
          const events = world.step(STEP, {
            pace: input.pace(),
            jump: false,
            jumpHeld: input.jumpHeld(),
            hiding: input.hiding(),
          }, false);
          playSound(events);
          if (events & EVENT_ESCAPED) endGame(true);
          else if (events & EVENT_OVER_CAUGHT) endGame(false);
        }
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    // Footsteps while the turkey runs on the ground.
    if (screen === SCREEN_PLAY && world.state.turkey.grounded && !world.state.turkey.hidden && world.state.speed > 0) {
      const phase = Math.floor(world.state.turkey.runPhase * 4.5);
      if (phase !== lastStepPhase) {
        lastStepPhase = phase;
        audio.step(now);
      }
    }
    renderer.draw(world.state, screen, best, now / 1000);
  }

  // Leaving the tab pauses a running game rather than letting the farmer catch the turkey unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('The Last Gobble. Press Space or click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
