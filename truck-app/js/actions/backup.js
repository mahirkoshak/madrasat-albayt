/**
 * Actions: One file with the whole ledger and its pictures, to keep or to move to another device.
 */
import { isoDate } from '../lib/format.js';
import { pictureStore } from '../lib/pictures.js';
import { saveFile } from '../lib/share.js';
import { migrate } from '../state/migrate.js';
import { commit, setState, state } from '../state/store.js';
import { navigate } from '../ui/render.js';
import { ask } from '../ui/confirm.js';
import { toast } from '../ui/toast.js';

const FORMAT = 'truck-ledger-backup';

/** Keys of the stored pictures that the ledger uses. */
const pictureKeys = () => [...new Set(JSON.stringify(state).match(/\bpic\d{10,}\w+/g) || [])];

export const backupActions = {
  async backup() {
    const pictures = {};
    for (const key of pictureKeys()) pictures[key] = await pictureStore.get(key).catch(() => '');
    const content = JSON.stringify({ format: FORMAT, at: Date.now(), ledger: state, pictures });
    saveFile(new File([content], `truck-ledger-${isoDate(Date.now())}.json`, { type: 'application/json' }));
    toast('حُفظت النسخة في ملفات التنزيل');
  },
};

/** Replace the ledger with a backup file. Checked like any stored data, and can be undone. */
export async function restoreBackup(file) {
  let data;
  try {
    data = JSON.parse(await file.text());
  } catch {
    return toast('تعذّرت قراءة الملف');
  }
  const isLedger =
    data?.format === FORMAT &&
    ['trucks', 'trailers', 'drivers', 'trips', 'exps'].every((k) => Array.isArray(data.ledger?.[k]));
  if (!isLedger) return toast('هذا الملف ليس نسخة من دفتر الشاحنات');
  let ledger;
  try {
    ledger = migrate(data.ledger); // checked and repaired before anything is replaced
  } catch (error) {
    console.error(error);
    return toast('تعذّرت قراءة هذه النسخة');
  }
  for (const [key, picture] of Object.entries(data.pictures || {}))
    if (/^pic\w+$/.test(key) && /^data:(image\/|application\/pdf)/.test(picture))
      await pictureStore.put(key, picture).catch(() => {});
  ask(
    {
      title: 'استعادة هذه النسخة؟',
      note: `فيها: الشاحنات ${ledger.trucks.length}، والرحلات ${ledger.trips.length}. وتحل محل البيانات الحالية.`,
      yes: 'نعم، استعدها',
      danger: true,
    },
    () => {
      commit('استُعيدت النسخة الاحتياطية', () => setState(ledger));
      navigate('fleet');
    },
  );
}
