// The operator's stamps: every secret on the receiver, awarded once and kept
// on this device. Names and hints live in i18n (t.stampList[id]).
import { store } from './store.js';

export const STAMP_IDS = [
  'lock', // tuned to the worn frequency
  'echo', // found the echo of your own address
  'numbers', // found the numbers station
  'sos', // opened the logbook
  'lullaby', // tuned the hidden 41.7
  'fullmoon', // turned the moon to full
  'konami', // phosphor mode
  'delivered', // won Night Shift
  'home', // spelled HOME in Night Shift
  'operator', // Morse Desk streak of 5
  'regular', // third visit
  'nightowl', // listened between midnight and 5 am
  'oddpath', // tried a planet, an admin page, or home itself
  'console' // said hello in the developer console
];

const EVENT = 'klws:stamp';

export const getStamps = () => new Set(store.get('stamps', []));

export function award(id) {
  const have = getStamps();
  if (have.has(id) || !STAMP_IDS.includes(id)) return false;
  have.add(id);
  store.set('stamps', [...have]);
  window.dispatchEvent(new CustomEvent(EVENT, { detail: { id } }));
  return true;
}

export function onStamp(fn) {
  const h = e => fn(e.detail.id);
  window.addEventListener(EVENT, h);
  return () => window.removeEventListener(EVENT, h);
}
