#!/usr/bin/env python3
"""Records the sentences that have no voice yet, with the same ElevenLabs voices as the voice maker, and wires them in.

Runs by itself on GitHub after every push (.github/workflows/voices.yml); it can also run on any computer:

    ELEVENLABS_API_KEY=... python3 tools/auto_voices.py            # record what is missing
    python3 tools/auto_voices.py --dry-run                          # just count it

Voices, model and speed come from src/audio/voices.json (what the voice maker last used). The voice ids are looked up by
name in the ElevenLabs account ("my voices"), or given as ELEVEN_VOICE_AR / ELEVEN_VOICE_EN.
Each clip is saved twice:
  src/audio/clips/<name>.mp3 + src/audio/manifest.json   (the next build embeds it, like an imported zip)
  ../assets/audio/<name>.mp3 + ../assets/audio/extra.json (the live site picks it up at once, without a rebuild)
File names are the voice maker's: the first 16 hex digits of sha1("lang|text").
Stops cleanly when the ElevenLabs credits run out, keeping what was recorded; the rest is done on the next run.
"""
import argparse, hashlib, json, os, sys, threading, time, urllib.error, urllib.request
from concurrent.futures import ThreadPoolExecutor

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.dirname(HERE)
REPO = os.path.dirname(SRC)
AUD = os.path.join(SRC, 'src', 'audio')
LIVE = os.path.join(REPO, 'assets', 'audio')
API = os.environ.get('ELEVEN_API', 'https://api.elevenlabs.io')   # overridable for tests
sys.path.insert(0, HERE)
from make_audio import speech_list  # noqa: E402


def call(path, key, body=None, accept='application/json'):
    req = urllib.request.Request(API + path, data=json.dumps(body).encode() if body is not None else None,
                                 headers={'xi-api-key': key, 'Content-Type': 'application/json', 'Accept': accept},
                                 method='POST' if body is not None else 'GET')
    with urllib.request.urlopen(req, timeout=120) as r:
        return r.read()


class OutOfCredits(Exception):
    pass


def synth(key, voice, text, model, speed, stab):
    body = {'text': text, 'model_id': model, 'voice_settings': {'stability': stab, 'similarity_boost': 0.8, 'speed': speed}}
    for attempt in range(6):
        try:
            return call(f'/v1/text-to-speech/{voice}?output_format=mp3_44100_64', key, body, 'audio/mpeg')
        except urllib.error.HTTPError as e:
            detail = e.read().decode('utf-8', 'ignore')
            if e.code in (401, 402) and any(w in detail.lower() for w in ('quota', 'credit', 'limit')) or e.code == 402:
                raise OutOfCredits(detail[:200])
            if e.code == 422 and 'speed' in body['voice_settings']:
                del body['voice_settings']['speed']; continue       # a model without the speed setting
            if e.code == 429 or e.code >= 500:
                time.sleep(2 * (attempt + 1)); continue             # busy: wait a little
            raise RuntimeError(f'ElevenLabs {e.code}: {detail[:200]}')
        except urllib.error.URLError:
            time.sleep(2 * (attempt + 1))
    raise RuntimeError('ElevenLabs busy')


def voice_id(key, lang, info):
    env = os.environ.get('ELEVEN_VOICE_' + lang.upper())
    if env:
        return env
    want = ((info.get('voices') or {}).get(lang) or {}).get('voice', '')
    mine = json.loads(call('/v1/voices', key)).get('voices', [])
    for v in mine:
        if want and (v['name'] == want or v['name'].startswith(want)):
            return v['voice_id']
    first = want.split(' - ')[0].strip()
    for v in mine:
        if first and v['name'].startswith(first):
            return v['voice_id']
    raise SystemExit(f'No ElevenLabs voice named "{want}" in this account: set ELEVEN_VOICE_{lang.upper()} to its voice id.')


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('--dry-run', action='store_true')
    ap.add_argument('--max-chars', type=int, default=int(os.environ.get('VOICE_MAX_CHARS', '80000')),
                    help='stop after about this many characters in one run (ElevenLabs credits)')
    ap.add_argument('--summary', help='write a short report here (markdown)')
    a = ap.parse_args()

    man_p = os.path.join(AUD, 'manifest.json')
    manifest = json.load(open(man_p, encoding='utf-8')) if os.path.isfile(man_p) else {}
    seen, todo = set(), []
    for it in speech_list(True):
        k = f"{it['lang']}|{it['text']}"
        if k in seen or (k in manifest and os.path.isfile(os.path.join(AUD, 'clips', manifest[k]))):
            continue
        seen.add(k); todo.append(it)
    chars = sum(len(t['text']) for t in todo)
    print(f'{len(todo)} sentences without a voice ({chars:,} characters).')
    report = lambda s: (open(a.summary, 'a', encoding='utf-8').write(s + '\n') if a.summary else None)
    if a.dry_run or not todo:
        report(f'Voices: nothing to record.' if not todo else f'Voices: {len(todo)} sentences to record (dry run).')
        return
    key = os.environ.get('ELEVENLABS_API_KEY', '').strip()
    if not key:
        print('No ELEVENLABS_API_KEY: nothing recorded.')
        report(f'Voices: {len(todo)} sentences wait for a voice. Add the ELEVENLABS_API_KEY secret to record them automatically.')
        return

    info = json.load(open(os.path.join(AUD, 'voices.json'), encoding='utf-8'))
    voices = {lang: voice_id(key, lang, info) for lang in {t['lang'] for t in todo}}
    model = lambda lang: ((info.get('voices') or {}).get(lang) or {}).get('model') or 'eleven_multilingual_v2'
    speed = lambda lang: float((info.get('rate') or {}).get(lang) or 0.92)
    stab = float(info.get('stability') or 0.5)

    budget, batch = a.max_chars, []
    for t in todo:
        if budget - len(t['text']) < 0 and batch:
            break
        budget -= len(t['text']); batch.append(t)

    os.makedirs(os.path.join(AUD, 'clips'), exist_ok=True); os.makedirs(LIVE, exist_ok=True)
    extra_p = os.path.join(LIVE, 'extra.json')
    extra = json.load(open(extra_p, encoding='utf-8')) if os.path.isfile(extra_p) else {}
    lock, stop, done, failed = threading.Lock(), threading.Event(), [], []

    def one(t):
        if stop.is_set():
            return
        k = f"{t['lang']}|{t['text']}"
        fn = hashlib.sha1(k.encode('utf-8')).hexdigest()[:16] + '.mp3'
        try:
            mp3 = synth(key, voices[t['lang']], t['text'], model(t['lang']), speed(t['lang']), stab)
        except OutOfCredits as e:
            stop.set(); print('ElevenLabs credits ran out:', e); return
        except Exception as e:   # one bad sentence does not stop the others
            with lock: failed.append(k)
            print('failed:', k[:60], e); return
        if len(mp3) < 500:
            with lock: failed.append(k)
            return
        for d in (os.path.join(AUD, 'clips'), LIVE):
            with open(os.path.join(d, fn), 'wb') as f: f.write(mp3)
        with lock:
            manifest[k] = fn; extra[k] = 'assets/audio/' + fn; done.append(k)
            if len(done) % 50 == 0:
                print(f'  {len(done)} recorded…'); save()

    def save():
        with open(man_p, 'w', encoding='utf-8') as f: json.dump(manifest, f, ensure_ascii=False, indent=1, sort_keys=True)
        with open(extra_p, 'w', encoding='utf-8') as f: json.dump(extra, f, ensure_ascii=False)

    with ThreadPoolExecutor(max_workers=3) as ex:
        list(ex.map(one, batch))
    save()
    left = len(todo) - len(done)
    msg = f'Voices: recorded {len(done)} new sentences' + (f'; {left} still use the device voice' if left else '') + \
          (' (ElevenLabs credits ran out)' if stop.is_set() else '') + (f'; {len(failed)} failed' if failed else '') + '.'
    print(msg); report(msg)


if __name__ == '__main__':
    main()
