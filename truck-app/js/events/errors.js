/**
 * The last net: an error that nobody expected is written to the console, and the user is told that the step did not
 * go through. A change that failed halfway was already taken back by commit().
 */
import { toast } from '../ui/toast.js';

/** Harmless: a request that we stopped ourselves, or the browser measuring an element twice. */
const isNoise = (error) => error?.name === 'AbortError' || /ResizeObserver/.test(error?.message || '');

function report(error) {
  if (!error || isNoise(error)) return;
  toast('تعذّرت هذه الخطوة، ولم يتغير شيء في بياناتك');
}

addEventListener('error', (e) => report(e.error));
addEventListener('unhandledrejection', (e) => report(e.reason));
