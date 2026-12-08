# Bad Apple!! — The Huss Cut

[**Play on GitHub Pages**](https://jaxsondez93-arch.github.io/bad-apple-huss/)

A static HTML player for *Bad Apple!!*. A canvas redraws each frame using repeating `HUSS` letters. The soundtrack plays the melody using pitch-shifted vocal samples from the “Huss Huss Huss” meme instead of the original recording. The cut stops before the end credits.

## Run locally

Run `python3 -m http.server 8000` here and open `http://localhost:8000/`. The player needs no backend or JavaScript dependencies.

To regenerate `huss-cut.mp4`, install Python 3 and FFmpeg, then run:

```sh
python3 make_remix.py badapple.mp4 huss.mp3
```

Use the 1444×1080, 29.97 fps *Bad Apple!!* video and the [11.3-second Huss sample](https://soundboardguys.com/sound/huss-huss-huss) as inputs. `score.hex` encodes the melody in three-byte events: little-endian pitch in hertz and duration in sixteenth notes at 138 BPM. Zero pitch is a rest.

## Credits

- Original animation and music: *Bad Apple!! feat. nomico*. Melody sequence adapted from Cirno’s Lab.
- Huss vocal: [@larpniverse](https://www.tiktok.com/@larpniverse), sampled from the SoundboardGuys upload linked above.

Unofficial fan remix. No ownership of the original media is claimed.
