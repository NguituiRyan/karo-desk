"""Voice the narration, then rebuild the video, in one command.

    python video/narrate.py kokoro      Kokoro af_heart, local (the default cut)
    python video/narrate.py kenya       Kenyan English, edge-tts en-KE-ChilembaNeural (needs internet)
    python video/narrate.py kenya --tts-only    voice it, but leave the video as it is

The script reads narration/s1.txt to s7.txt, writes narration/<voice>/sN.wav, copies them
to narration/sN.wav (what assemble.py reads), runs assemble.py, and keeps a copy of the
film in out/<voice>/. Both voices need Python 3.12: Kokoro through `npx hyperframes tts`
(HYPERFRAMES_PYTHON), edge-tts as `py -3.12 -m edge_tts`.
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
VOICES = {"kokoro": "af_heart", "kenya": "en-KE-ChilembaNeural"}


def voice_kokoro(text_file, wav):
    """One scene with Kokoro af_heart, through the HyperFrames CLI."""
    env = dict(os.environ, HYPERFRAMES_PYTHON=os.environ.get("HYPERFRAMES_PYTHON", PYTHON312))
    subprocess.run(
        f'npx hyperframes tts --text-file "{text_file}" --voice af_heart -o "{wav}"',
        shell=True, check=True, env=env, capture_output=True,
    )


def voice_kenya(text_file, wav):
    """One scene in Kenyan English with edge-tts, converted to 24 kHz mono WAV."""
    mp3 = wav.with_suffix(".mp3")
    subprocess.run(["py", "-3.12", "-m", "edge_tts", "--voice", VOICES["kenya"], "--file", str(text_file), "--write-media", str(mp3)], check=True)
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(mp3), "-ar", "24000", "-ac", "1", str(wav)], check=True)
    mp3.unlink()


def main():
    args = [arg for arg in sys.argv[1:] if not arg.startswith("--")]
    voice = args[0] if args else "kokoro"
    if voice not in VOICES:
        sys.exit(f"Voice must be one of: {', '.join(VOICES)}")
    folder = NARRATION / voice
    folder.mkdir(parents=True, exist_ok=True)
    speak = voice_kokoro if voice == "kokoro" else voice_kenya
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
