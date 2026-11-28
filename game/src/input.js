// Keyboard and pointer input. Held keys steer the turkey's pace and jump; one-shot
// presses (start or restart, pause, mute) are queued as bit flags and taken once by the
// loop, so a press between two frames is never lost and never counted twice. A pointer
// press on the canvas counts as confirm, and during play it jumps too.

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_MUTE = 4;

const LEFT = new Set(['ArrowLeft', 'KeyA']);
const RIGHT = new Set(['ArrowRight', 'KeyD']);
const JUMP = new Set(['ArrowUp', 'KeyW', 'Space']);
const HIDE = new Set(['ArrowDown', 'KeyS']);
const CONFIRM = new Set(['Enter']);
const PAUSE = new Set(['KeyP', 'Escape']);
const MUTE = new Set(['KeyM']);

export function createInput(target) {
  let left = false;
  let right = false;
  let hide = false;
  let jumpHeld = false;
  let jumpQueued = false;
  let actions = 0;

  window.addEventListener('keydown', (event) => {
    if (LEFT.has(event.code)) left = true;
    else if (RIGHT.has(event.code)) right = true;
    else if (HIDE.has(event.code)) hide = true;
    else if (JUMP.has(event.code)) {
      jumpHeld = true;
      if (!event.repeat) {
        jumpQueued = true;
        actions |= ACTION_CONFIRM;
      }
    } else if (CONFIRM.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CONFIRM;
    } else if (PAUSE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_PAUSE;
    } else if (MUTE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_MUTE;
    } else return;
    event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    if (LEFT.has(event.code)) left = false;
    else if (RIGHT.has(event.code)) right = false;
    else if (HIDE.has(event.code)) hide = false;
    else if (JUMP.has(event.code)) jumpHeld = false;
  });
  // A key released while the tab is hidden never sends keyup: let go of everything on blur.
  window.addEventListener('blur', () => {
    left = false;
    right = false;
    hide = false;
    jumpHeld = false;
  });
  target.addEventListener('pointerdown', () => {
    actions |= ACTION_CONFIRM;
    jumpQueued = true;
  });

  return {
    /** -1 to dawdle, 1 to hurry, 0 to run at base pace. */
    pace() {
      return (right ? 1 : 0) - (left ? 1 : 0);
    },
    /** Whether the hide key is held down right now. */
    hiding() {
      return hide;
    },
    /** Whether the jump key is held (for a higher jump while held). */
    jumpHeld() {
      return jumpHeld;
    },
    /** True once per jump press, until the loop reads it. */
    takeJump() {
      const queued = jumpQueued;
      jumpQueued = false;
      return queued;
    },
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
