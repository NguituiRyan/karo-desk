"""Voice the narration, then rebuild the video, in one command.

    python video/narrate.py             Kokoro af_heart, on this computer
    python video/narrate.py --tts-only  voice it, but leave the video as it is

The script reads narration/s1.txt to s7.txt, writes narration/kokoro/sN.wav, copies them
to narration/sN.wav (what assemble.py reads), runs assemble.py, and keeps a copy of the
film in out/kokoro/. Kokoro needs Python 3.12, through `npx hyperframes tts`
(HYPERFRAMES_PYTHON).
"""

import os
import shutil
import subprocess
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
NARRATION = HERE / "narration"
OUT = HERE / "out"
SCENES = [f"s{i}" for i in range(1, 8)]
PYTHON312 = r"C:\Users\phant\AppData\Local\Programs\Python\Python312\python.exe"
VOICES = {"kokoro": "af_heart"}


def voice_kokoro(text_file, wav):
    """One scene with Kokoro af_heart, through the HyperFrames CLI."""
    env = dict(os.environ, HYPERFRAMES_PYTHON=os.environ.get("HYPERFRAMES_PYTHON", PYTHON312))
    subprocess.run(
        f'npx hyperframes tts --text-file "{text_file}" --voice af_heart -o "{wav}"',
        shell=True, check=True, env=env, capture_output=True,
    )


def main():
    args = [arg for arg in sys.argv[1:] if not arg.startswith("--")]
    voice = args[0] if args else "kokoro"
    if voice not in VOICES:
        sys.exit(f"Voice must be one of: {', '.join(VOICES)}")
    folder = NARRATION / voice
    folder.mkdir(parents=True, exist_ok=True)
    speak = voice_kokoro
    for scene in SCENES:
        wav = folder / f"{scene}.wav"
        speak(NARRATION / f"{scene}.txt", wav)
        print(f"{voice} {scene}: {wav}")
    if "--tts-only" in sys.argv:
        return
    for scene in SCENES:
        shutil.copyfile(folder / f"{scene}.wav", NARRATION / f"{scene}.wav")
    subprocess.run([sys.executable, str(HERE / "assemble.py")], check=True)
    kept = OUT / voice
    kept.mkdir(parents=True, exist_ok=True)
    for name in ("karo-desk-demo.mp4", "karo-desk-demo.srt"):
        shutil.copyfile(OUT / name, kept / name)
    print(f"The {voice} cut is out/karo-desk-demo.mp4 (a copy is in out/{voice}/).")


if __name__ == "__main__":
    main()
