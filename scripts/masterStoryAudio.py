import json
import math
import struct
import subprocess
import wave
from pathlib import Path

SR = 44100
ROOT = Path(r"C:\Users\Sir_d\.gemini\antigravity\scratch\message-from-2126")
RAW_DIR = Path(r"C:\Users\Sir_d\.gemini\antigravity\brain\50f430c9-663a-427d-a5f5-c4be035d09d7\scratch\story-raw")
OUT_AUDIO = ROOT / "public" / "audio" / "story"
TIMINGS_OUT = ROOT / "src" / "story" / "storyTimings.json"

OUT_AUDIO.mkdir(parents=True, exist_ok=True)


def run_ffmpeg(args):
    subprocess.run(["ffmpeg", "-y", "-v", "error", *args], check=True)


def decode_to_pcm(mp3_path: Path, gain: float = 1.0, lowpass_hz: int = 9500) -> list[float]:
    wav_tmp = RAW_DIR / f"_tmp_{mp3_path.stem}.wav"
    # Warm, close, tired steady female Archivist EQ sculpt
    af = f"highpass=f=70,lowpass=f={lowpass_hz},bass=g=4.2:f=125:w=0.65,equalizer=f=2400:t=q:w=1.2:g=-1.5,volume={gain}"
    run_ffmpeg(["-i", str(mp3_path), "-af", af, "-ar", str(SR), "-ac", "1", str(wav_tmp)])
    with wave.open(str(wav_tmp), "rb") as w:
        n = w.getnframes()
        raw = w.readframes(n)
    wav_tmp.unlink(missing_ok=True)
    # Trim leading/trailing edge-tts silence cleanly while preserving natural tails
    samples = [v / 32768.0 for v in struct.unpack("<" + "h" * n, raw)]
    start = 0
    end = len(samples)
    thresh = 0.004
    while start < end and abs(samples[start]) < thresh:
        start += 1
    while end > start and abs(samples[end - 1]) < thresh:
        end -= 1
    pad = int(SR * 0.04)
    return samples[max(0, start - pad) : min(len(samples), end + pad)]


def make_breath(duration: float = 0.34, amp: float = 0.032) -> list[float]:
    import random
    n = int(SR * duration)
    out = []
    b = 0.0
    for i in range(n):
        u = i / max(1, n - 1)
        env = math.sin(math.pi * u) ** 1.6
        b = b * 0.88 + (random.random() * 2.0 - 1.0) * 0.35
        out.append(b * amp * env)
    return out


def make_static_burst(duration: float, amp: float = 0.28) -> list[float]:
    import random
    n = int(SR * duration)
    out = []
    b = 0.0
    for i in range(n):
        u = i / max(1, n - 1)
        fade = min(1.0, u * 18.0) * min(1.0, (1.0 - u) * 14.0)
        crackle = 1.6 if random.random() < 0.025 else 0.75
        b = b * 0.45 + (random.random() * 2.0 - 1.0) * 0.55
        out.append(max(-0.95, min(0.95, b * amp * crackle * fade)))
    return out


def apply_dropout(samples: list[float], at_ratio: float, width_sec: float = 0.048):
    center = int(len(samples) * at_ratio)
    half = int(SR * width_sec * 0.5)
    for i in range(max(0, center - half), min(len(samples), center + half)):
        samples[i] *= 0.06


def save_pcm_to_mp3(samples: list[float], out_mp3: Path):
    wav_tmp = RAW_DIR / f"_mix_{out_mp3.stem}.wav"
    peak = max((abs(v) for v in samples), default=1.0)
    scale = min(1.0, 0.92 / max(0.01, peak))
    ints = [max(-32767, min(32767, int(v * scale * 32767.0))) for v in samples]
    with wave.open(str(wav_tmp), "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(struct.pack("<" + "h" * len(ints), *ints))
    run_ffmpeg(["-i", str(wav_tmp), "-codec:a", "libmp3lame", "-b:a", "128k", str(out_mp3)])
    wav_tmp.unlink(missing_ok=True)


def add_ambient_bed(voice: list[float], scene_id: int) -> list[float]:
    import random
    n = len(voice)
    total_sec = n / SR
    out = list(voice)

    # Cut scene 8 clean ambient bed BEFORE final 2s silence + flatline
    flatline_start_sec = max(0.0, total_sec - 4.4) if scene_id == 8 else total_sec
    silence_start_sec = max(0.0, flatline_start_sec - 2.0) if scene_id == 8 else total_sec

    lp1 = 0.0
    lp2 = 0.0
    phase1 = 0.0
    phase2 = 0.0

    for i in range(n):
        t = i / SR
        p = t / max(0.01, total_sec)
        rnd = random.random() * 2.0 - 1.0
        lp1 = lp1 * 0.96 + rnd * 0.04
        lp2 = lp2 * 0.82 + rnd * 0.18

        bed = 0.0
        if scene_id == 1:
            # Low static hum + single rising deep drone toward final line
            bed += lp1 * 0.09
            if p > 0.58:
                u = (p - 0.58) / 0.42
                freq = 50.0 + u * 26.0
                phase1 += 2.0 * math.pi * freq / SR
                bed += math.sin(phase1) * 0.14 * (u ** 1.1)
        elif scene_id == 2:
            # Soft slowed notification chime decaying into deep bass tone
            bed += lp1 * 0.06
            for strike in (0.18, 0.48, 0.78):
                dt = (p - strike) * total_sec
                if 0.0 <= dt < 3.6:
                    f = 520.0 * math.exp(-dt * 1.1) + 56.0
                    phase1 += 2.0 * math.pi * f / SR
                    bed += math.sin(phase1) * 0.095 * math.exp(-dt * 0.9)
        elif scene_id == 3:
            # Lapping water swells + faint distant siren fading out
            swell = 0.5 + 0.5 * math.sin(2.0 * math.pi * 0.22 * t)
            bed += lp1 * (0.08 + 0.09 * swell)
            if t < 9.0:
                fade = math.exp(-t * 0.28)
                sf = 540.0 + 70.0 * math.sin(2.0 * math.pi * 0.35 * t)
                phase2 += 2.0 * math.pi * sf / SR
                bed += math.sin(phase2) * 0.032 * fade
        elif scene_id == 4:
            # High thin wind + delicate music-box notes breaking off halfway
            wind_mod = 0.4 + 0.6 * math.sin(2.0 * math.pi * 0.15 * t)
            bed += (lp2 - lp1) * 0.055 * wind_mod
            notes = [(2.0, 659.25), (3.1, 493.88), (4.2, 415.30), (5.3, 329.63)]
            for nt, nf in notes:
                dt = t - nt
                if 0.0 <= dt < 1.3 and not (nt > 5.0 and dt > 0.32):
                    bed += math.sin(2.0 * math.pi * nf * dt) * 0.065 * math.exp(-dt * 3.8)
        elif scene_id == 5:
            # Server hall hum fading into quiet soft rain
            server = math.sin(2.0 * math.pi * 60.0 * t) * 0.035 + lp1 * 0.08
            rain_mix = max(0.0, min(1.0, (p - 0.32) * 2.5))
            bed += server * (1.0 - rain_mix * 0.5) + lp2 * 0.085 * rain_mix
        elif scene_id == 6:
            # Rising electrical whine building tension smoothly
            bed += lp1 * 0.08
            ef = 88.0 + 185.0 * (p ** 1.35)
            phase1 += 2.0 * math.pi * ef / SR
            bed += (math.sin(phase1) * 0.7 + math.sin(phase1 * 2.0) * 0.2) * (0.05 + 0.11 * p)
        elif scene_id == 7:
            # Drops near silence: 58 BPM heartbeat thump
            cycle = t % 1.034
            beat = 0.0
            if cycle < 0.14:
                beat = math.sin(2.0 * math.pi * 48.0 * cycle) * math.exp(-cycle * 22.0)
            elif 0.24 <= cycle < 0.38:
                dc = cycle - 0.24
                beat = 0.72 * math.sin(2.0 * math.pi * 44.0 * dc) * math.exp(-dc * 24.0)
            bed += beat * 0.26 + lp1 * 0.025
        elif scene_id == 8:
            if t < silence_start_sec:
                spike = 0.16 if (int(t * 7) % 11 == 0) else 0.05
                bed += lp2 * spike + lp1 * 0.09
            elif t < flatline_start_sec:
                # Two seconds absolute dead silence
                out[i] = 0.0
                continue
            else:
                # Steady low flatline tone fading cleanly
                df = t - flatline_start_sec
                fade = min(1.0, df * 6.0) * max(0.0, 1.0 - max(0.0, df - 1.7) / 0.7)
                out[i] = math.sin(2.0 * math.pi * 165.0 * df) * 0.16 * fade
                continue

        out[i] = max(-0.98, min(0.98, out[i] + bed))
    return out


SCRIPT_META = [
    (1, [
        ("Humanity did not lose its sky in a single night.", 1.10, True),
        ("It traded it away, one convenient decade at a time.", 1.05, False),
        ("By 2029, the deep ocean stopped absorbing your mistakes.", 1.10, True),
        ("By 2032, entire power grids knelt beneath seventy-day summers.", 1.35, False),
    ]),
    (2, [
        ("No one was ever ambushed.", 1.00, True),
        ("Every warning arrived as a notification.", 0.90, False),
        ("Every notification was dismissed.", 1.00, False),
        ("You called it balance. You called it later.", 1.15, True),
        ("Later is the only country that no one gets to visit.", 1.30, False),
    ]),
    (3, [
        ("By 2041, the coastlines were redrawn without asking anyone.", 1.05, True),
        ("Whole cities learned to live on their second floors.", 0.90, False),
        ("Then their third.", 0.95, True),
        ("Then they learned to leave.", 1.30, False),
    ]),
    (4, [
        ("By 2060, the sky had turned the colour of old brass.", 1.00, True),
        ("The stars did not go out. They were simply covered.", 1.05, False),
        ("My grandmother described them the way you describe a language you once spoke.", 1.00, True),
        ("She said they looked like someone had left the lights on, very far away.", 1.35, False),
    ]),
    (5, [
        ("My name does not matter. My work does.", 1.05, True),
        ("I keep what is left.", 1.00, False),
        ("The sound of rain. A mother's voice singing in a language no one speaks anymore.", 1.05, True),
        ("Ten thousand recordings of a sky that was blue.", 1.00, False),
        ("I keep them in the dark, and I play them for children who ask what a horizon is.", 1.35, True),
    ]),
    (6, [
        ("This transmission is costing us what we cannot afford.", 0.78, True),
        ("Forty years of stored power, for ninety seconds of signal.", 0.85, False),
        ("So listen carefully.", 0.95, True),
        ("I am not sending you a warning. You have had warnings.", 0.85, False),
        ("I am sending you the one thing we never had.", 0.85, False),
        ("A choice that still has a date on it.", 1.35, True),
    ]),
    (7, [
        ("There is something we were never meant to tell you.", 1.00, True),
        ("Everything I have named, the oceans, the grids, the sky, those were symptoms.", 0.95, False),
        ("They were not the cause.", 1.05, False),
        ("The cause was decided in a single room.", 1.00, True),
        ("In your year. On a day that looks ordinary on every calendar you own.", 0.95, False),
        ("And the people in that room did not know...", 1.15, True),
    ]),
    (8, [
        ("The room is in... it was never in a... the place you would...", 0.45, True),
        ("Listen. The name on the... is the same name as...", 0.35, False),
        ("(static)", 0.25, False),
        ("If you can still hear me, look for the... seven... four... nine...", 0.45, True),
        ("The key is in the...", 0.12, False),
        ("(a sharp burst of static, then silence)", 0.0, False),
    ]),
]


def build_all():
    timings = {}
    for scene_id, line_defs in SCRIPT_META:
        pcm = []
        line_spans = []
        gain = 0.85 if scene_id in (7, 8) else 1.0

        for idx, (_text, pause_sec, add_breath) in enumerate(line_defs):
            start_sec = len(pcm) / SR
            raw_mp3 = RAW_DIR / f"s{scene_id}_l{idx}.mp3"

            if scene_id == 8 and idx == 2:
                # (static) burst
                pcm.extend(make_static_burst(1.15, amp=0.34))
            elif scene_id == 8 and idx == 5:
                # Sharp burst of static -> 2.0s dead silence -> 2.4s low flatline
                pcm.extend(make_static_burst(0.55, amp=0.48))
                pcm.extend([0.0] * int(SR * 2.0))
                pcm.extend([0.0] * int(SR * 2.4))
            else:
                if add_breath:
                    pcm.extend(make_breath(0.28, amp=0.026 if scene_id != 7 else 0.04))
                seg = decode_to_pcm(raw_mp3, gain=gain)
                # Scene 7 tiny audio dropouts on specific words ("symptoms", "calendar")
                if scene_id == 7 and idx in (1, 4):
                    apply_dropout(seg, 0.76, width_sec=0.055)
                # Scene 8 subtle trembling fragmentation crackles
                if scene_id == 8:
                    apply_dropout(seg, 0.42, width_sec=0.045)
                    apply_dropout(seg, 0.78, width_sec=0.06)
                pcm.extend(seg)

            pcm.extend([0.0] * int(SR * pause_sec))
            end_sec = len(pcm) / SR
            line_spans.append({"start": round(start_sec, 3), "end": round(end_sec, 3)})

        mixed = add_ambient_bed(pcm, scene_id)
        out_mp3 = OUT_AUDIO / f"scene{scene_id}.mp3"
        save_pcm_to_mp3(mixed, out_mp3)
        timings[str(scene_id)] = {
            "durationSec": round(len(mixed) / SR, 3),
            "lines": line_spans,
        }
        print(f"Built {out_mp3.name} ({round(len(mixed) / SR, 2)}s)")

    TIMINGS_OUT.write_text(json.dumps(timings, indent=2), encoding="utf-8")
    print(f"Wrote exact timings to {TIMINGS_OUT}")


if __name__ == "__main__":
    build_all()
