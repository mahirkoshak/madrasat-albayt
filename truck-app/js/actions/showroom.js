/**
 * Actions: 3D view and sound. Each key is the data-act of a button.
 */
import { $ } from '../lib/dom.js';
import { saveState, state } from '../state/store.js';
import { render } from '../ui/render.js';
import { stopEngine, updateEngineButton } from '../ui/stage.js';
import { toast } from '../ui/toast.js';

export const showroomActions = {
  fold() {
    state.fold = !state.fold;
    if (state.fold) {
      stopEngine();
      window.Rig?.lights(0);
    }
    saveState();
    render();
  },
  spin() {
    window.Rig?.spin();
  },
  eng() {
    if (window.Snd?.on()) {
      window.Snd.stop();
      window.Rig?.lights(0);
    } else {
      window.Rig?.lights(1);
      const b = $('#eng');
      b?.classList.add('cr');
      setTimeout(() => b?.classList.remove('cr'), 1250);
      if (!window.Snd?.start()) toast('لا يعمل الصوت في هذا المتصفح');
    }
    updateEngineButton();
  },
  zin() {
    window.Rig?.zoom(1.45);
  },
  zout() {
    window.Rig?.zoom(1 / 1.45);
  },
  zreset() {
    window.Rig?.reset();
  },
};
