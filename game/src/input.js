// Ember Coast Grand Prix — input: keyboard arrows/WASD plus mouse and touch.
// The state object is plain booleans the car reads every step; `takeActions`
// drains edge-triggered actions (confirm, pause, restart) once per frame.
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_RESTART = 4;

export function createInput(canvas) {
  const state = {
    up: false, down: false, left: false, right: false, handbrake: false,
  };
  let actions = 0;
  let confirmPressed = false;

  function press(code) {
    switch (code) {
      case 'ArrowUp':
      case 'KeyW':
        state.up = true;
        break;
      case 'ArrowDown':
      case 'KeyS':
        state.down = true;
        break;
      case 'ArrowLeft':
      case 'KeyA':
        state.left = true;
        break;
      case 'ArrowRight':
      case 'KeyD':
        state.right = true;
        break;
      case 'Space':
        state.handbrake = true;
        break;
      case 'Enter':
        actions |= ACTION_CONFIRM;
        break;
      case 'KeyP':
      case 'Escape':
        actions |= ACTION_PAUSE;
        break;
      case 'KeyR':
        actions |= ACTION_RESTART;
        break;
      default:
        break;
    }
  }

  function release(code) {
    switch (code) {
      case 'ArrowUp':
      case 'KeyW':
        state.up = false;
        break;
      case 'ArrowDown':
      case 'KeyS':
        state.down = false;
        break;
      case 'ArrowLeft':
      case 'KeyA':
        state.left = false;
        break;
      case 'ArrowRight':
      case 'KeyD':
        state.right = false;
        break;
      case 'Space':
        state.handbrake = false;
        break;
      default:
        break;
    }
  }

  window.addEventListener('keydown', (event) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) {
      event.preventDefault();
    }
    if (!event.repeat) press(event.code);
  });
  window.addEventListener('keyup', (event) => release(event.code));
  window.addEventListener('blur', () => {
    state.up = state.down = state.left = state.right = state.handbrake = false;
  });
  // Mouse / touch: a click anywhere is a confirm (start, restart, dismiss).
  canvas.addEventListener('pointerdown', () => {
    confirmPressed = true;
    actions |= ACTION_CONFIRM;
  });

  return {
    state,
    takeActions() {
      const out = actions;
      actions = 0;
      return out;
    },
    wasConfirmPressed() {
      const out = confirmPressed;
      confirmPressed = false;
      return out;
    },
  };
}
