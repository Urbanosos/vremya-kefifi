# Turns a recording into a game sound: python3 tools/prepare-sound.py "звук/запись.m4a" name
# Trims silence at both ends, normalizes loudness, adds tiny fades (no clicks when looping),
# encodes AAC 64 kbps mono to assets/sound/<name>.m4a with macOS afconvert. Then run: node tools/pack-sounds.mjs
import sys, os, wave, array, subprocess, tempfile
src, name = sys.argv[1], sys.argv[2]
root = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
tmp = tempfile.mkdtemp()
raw, clean = os.path.join(tmp, 'raw.wav'), os.path.join(tmp, 'clean.wav')
subprocess.run(['afconvert', '-f', 'WAVE', '-d', 'LEI16@44100', '-c', '1', src, raw], check=True)
w = wave.open(raw); a = array.array('h', w.readframes(w.getnframes())); sr = w.getframerate()
win = sr // 100; th = max(abs(x) for x in a) * 0.04
lv = [max(abs(x) for x in a[i:i + win]) for i in range(0, len(a), win)]
s = next(i for i, v in enumerate(lv) if v > th) * win
e = (len(lv) - next(i for i, v in enumerate(reversed(lv)) if v > th)) * win
b = a[max(0, s - win):min(len(a), e + win)]
g = 0.85 * 32767 / max(abs(x) for x in b)
f = int(sr * 0.012); out = array.array('h')
for i, x in enumerate(b):
    k = min(1, i / f, (len(b) - 1 - i) / f); out.append(int(max(-32767, min(32767, x * g * k))))
o = wave.open(clean, 'wb'); o.setnchannels(1); o.setsampwidth(2); o.setframerate(sr); o.writeframes(out.tobytes()); o.close()
dst = os.path.join(root, 'assets', 'sound', name + '.m4a')
subprocess.run(['afconvert', '-f', 'm4af', '-d', 'aac', '-b', '64000', clean, dst], check=True)
print(f'{name}: {len(a)/sr:.2f}s -> {len(out)/sr:.2f}s, gain x{g:.1f} -> {os.path.relpath(dst, root)}')
