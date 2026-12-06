import asyncio
import json
import os
import subprocess
import tempfile
from pathlib import Path
import edge_tts

VOICE = "en-US-AvaNeural"

ROOT = Path(r"C:\Users\Sir_d\.gemini\antigravity\scratch\message-from-2126")
RAW_DIR = Path(r"C:\Users\Sir_d\.gemini\antigravity\brain\50f430c9-663a-427d-a5f5-c4be035d09d7\scratch\story-raw")
OUT_AUDIO = ROOT / "public" / "audio" / "story"
TIMINGS_OUT = ROOT / "src" / "story" / "storyTimings.json"

RAW_DIR.mkdir(parents=True, exist_ok=True)
OUT_AUDIO.mkdir(parents=True, exist_ok=True)

# (scene_id, list of (line_text, rate, pitch, pause_after_sec))
SCENES = [
    (1, [
        ("Humanity did not lose its sky in a single night.", "-16%", "-9Hz", 1.15),
        ("It traded it away, one convenient decade at a time.", "-16%", "-9Hz", 1.10),
        ("By 2029, the deep ocean stopped absorbing your mistakes.", "-17%", "-10Hz", 1.10),
        ("By 2032, entire power grids knelt beneath seventy-day summers.", "-18%", "-11Hz", 1.35),
    ]),
    (2, [
        ("No one was ever ambushed.", "-15%", "-10Hz", 1.05),
        ("Every warning arrived as a notification.", "-14%", "-10Hz", 0.90),
        ("Every notification was dismissed.", "-16%", "-11Hz", 1.00),
        ("You called it balance. You called it later.", "-17%", "-11Hz", 1.15),
        ("Later is the only country that no one gets to visit.", "-20%", "-12Hz", 1.35),
    ]),
    (3, [
        ("By 2041, the coastlines were redrawn without asking anyone.", "-16%", "-10Hz", 1.05),
        ("Whole cities learned to live on their second floors.", "-16%", "-11Hz", 0.95),
        ("Then their third.", "-19%", "-12Hz", 0.95),
        ("Then they learned to leave.", "-21%", "-13Hz", 1.30),
    ]),
    (4, [
        ("By 2060, the sky had turned the colour of old brass.", "-16%", "-9Hz", 1.05),
        ("The stars did not go out. They were simply covered.", "-17%", "-10Hz", 1.05),
        ("My grandmother described them the way you describe a language you once spoke.", "-16%", "-9Hz", 1.00),
        ("She said they looked like someone had left the lights on, very far away.", "-19%", "-11Hz", 1.40),
    ]),
    (5, [
        ("My name does not matter. My work does.", "-15%", "-10Hz", 1.05),
        ("I keep what is left.", "-17%", "-11Hz", 1.00),
        ("The sound of rain. A mother's voice singing in a language no one speaks anymore.", "-16%", "-9Hz", 1.05),
        ("Ten thousand recordings of a sky that was blue.", "-17%", "-10Hz", 1.00),
        ("I keep them in the dark, and I play them for children who ask what a horizon is.", "-18%", "-11Hz", 1.35),
    ]),
    (6, [
        ("This transmission is costing us what we cannot afford.", "-10%", "-7Hz", 0.80),
        ("Forty years of stored power, for ninety seconds of signal.", "-9%", "-7Hz", 0.85),
        ("So listen carefully.", "-14%", "-9Hz", 0.95),
        ("I am not sending you a warning. You have had warnings.", "-9%", "-6Hz", 0.85),
        ("I am sending you the one thing we never had.", "-10%", "-7Hz", 0.85),
        ("A choice that still has a date on it.", "-14%", "-9Hz", 1.35),
    ]),
    (7, [
        ("There is something we were never meant to tell you.", "-18%", "-12Hz", 1.05),
        ("Everything I have named, the oceans, the grids, the sky, those were symptoms.", "-16%", "-11Hz", 0.95),
        ("They were not the cause.", "-19%", "-13Hz", 1.05),
        ("The cause was decided in a single room.", "-17%", "-12Hz", 1.00),
        ("In your year. On a day that looks ordinary on every calendar you own.", "-16%", "-11Hz", 1.00),
        ("And the people in that room did not know...", "-22%", "-14Hz", 1.15),
    ]),
    (8, [
        ("The room is in... it was never in a... the place you would...", "-12%", "-11Hz", 0.55),
        ("Listen. The name on the... is the same name as...", "-10%", "-9Hz", 0.45),
        ("(static)", None, None, 1.05),
        ("If you can still hear me, look for the... seven... four... nine...", "-13%", "-13Hz", 0.55),
        ("The key is in the...", "-16%", "-15Hz", 0.25),
        ("(a sharp burst of static, then silence)", None, None, 2.00),
    ]),
]


async def synth_all_lines():
    sem = asyncio.Semaphore(4)

    async def synth_one(text: str, rate: str, pitch: str, out_path: Path):
        async with sem:
            comm = edge_tts.Communicate(text=text, voice=VOICE, rate=rate, pitch=pitch)
            await comm.save(str(out_path))

    tasks = []
    for scene_id, lines in SCENES:
        for idx, (text, rate, pitch, _pause) in enumerate(lines):
            if rate is None:
                continue
            out_path = RAW_DIR / f"s{scene_id}_l{idx}.mp3"
            if out_path.exists() and out_path.stat().st_size > 1000:
                continue
            tasks.append(synth_one(text, rate, pitch, out_path))
    if tasks:
        await asyncio.gather(*tasks)
    print(f"Synthesized {len(tasks)} raw edge-tts lines in {RAW_DIR}")


if __name__ == "__main__":
    asyncio.run(synth_all_lines())
