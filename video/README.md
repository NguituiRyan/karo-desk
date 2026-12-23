# Demo video

`out/karo-desk-demo.mp4` is 1280×720, 100 seconds long, with captions burned in. `out/karo-desk-demo.srt` holds the same captions, to upload to YouTube as a subtitle track. The footage is a real headless-Chrome recording of the live sites. The narration is the local Kokoro `af_heart` voice reading `narration/s1.txt` to `s7.txt`, the entrant's script.

To voice the narration again and rebuild the video, run from the repository root:

```bash
python video/narrate.py
```

It voices the seven scene texts with Kokoro, copies them to `narration/sN.wav`, rebuilds `out/karo-desk-demo.mp4`, and keeps a copy in `out/kokoro/`. Kokoro needs Python 3.12 and runs on this computer.

To record the footage again (it drives https://karo-desk.vercel.app and https://tausi-ridge.vercel.app in headless Chrome), then rebuild:

```bash
node video/record.mjs
```

```bash
python video/assemble.py
```

Each scene's footage is fitted to its narration: sped up a little when it runs long, or held on its last frame when it runs short.

`shots/` holds the thumbnail (`thumbnail.html`, rendered at 1500 × 1000) and six stills from the recording, for the Devpost gallery. `endcard.html` is the closing card.

Rules check: the video is under 2 minutes, shows the real sites running in a browser, and uses no third-party logos or music. The voice is a text-to-speech voice-over of the entrant's own script, which the office-hour FAQs allow.
