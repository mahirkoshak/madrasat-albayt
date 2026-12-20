/**
 * Actions: Assistant. Each key is the data-act of a button.
 */
import { askController, askLedger, conversation } from '../ai/ask.js';
import { readQuoteMessage } from '../ai/quote-message.js';
import { toggleDictation } from '../ai/voice.js';
import { $ } from '../lib/dom.js';
import { render } from '../ui/render.js';

export const aiActions = {
  askx(v) {
    askLedger(v);
  },
  askstop() {
    askController?.abort();
  },
  asknew() {
    askController?.abort();
    conversation.length = 0;
    render();
    $('#ask-t').focus();
  },
  mic() {
    toggleDictation();
  },
  aiq() {
    readQuoteMessage();
  },
};
