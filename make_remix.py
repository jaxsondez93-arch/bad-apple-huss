#!/usr/bin/env python3
"""Make the HTML player's synced video and Huss-only soundtrack."""
import argparse
from array import array
from pathlib import Path
import subprocess
from tempfile import TemporaryDirectory
import wave

RATE = 44100
SECONDS = 217.6174  # credits-free cut at frame 6522 of the 30000/1001 source
ROOT_HZ = 286


def mix_sample(track, sample, start, speed, gain, end):
    count = min(int((len(sample) - 1) / speed), end - start, len(track) - start)
    fade = round(RATE * 0.008)
    for i in range(count):
        pos = i * speed
        k = int(pos)
        pcm = sample[k] + (sample[k + 1] - sample[k]) * (pos - k)
        envelope = min(1.0, i / fade, (count - i) / fade)
        track[start + i] += pcm * gain * envelope


def soundtrack(meme, score, output):
    raw = subprocess.check_output([
        'ffmpeg', '-v', 'error', '-ss', '2.48', '-i', str(meme), '-t', '0.70',
        '-ac', '1', '-ar', str(RATE), '-af', 'highpass=f=115', '-f', 'f32le', '-'
    ])
    phrase = array('f')
    phrase.frombytes(raw)
    if len(phrase) != round(RATE * 0.70):
        raise ValueError('Use the linked 11.3-second meme sample')
    huss = phrase[:round(RATE * 0.24)]
    track = array('f', [0.0]) * round(RATE * SECONDS)
    mix_sample(track, phrase, round(0.23 * RATE), 1, 0.82, len(track))

    ticks = 0
    events = bytes.fromhex(score.read_text())
    if not events or len(events) % 3:
        raise ValueError('The score must contain 3-byte note events')
    for lo, hi, span in zip(events[::3], events[1::3], events[2::3]):
        start = round(ticks * 15 * RATE / 138)
        ticks += span
        end = round(ticks * 15 * RATE / 138)
        hz = lo | (hi << 8)
        if hz:
            mix_sample(track, huss, start, hz / ROOT_HZ, 0.81, end)
            if span >= 2:
                mix_sample(track, huss, start, hz / (2 * ROOT_HZ), 0.25, end)

    peak = max(map(abs, track))
    gain = 30000 / peak
    pcm = array('h', (round(sample * gain) for sample in track))
    with wave.open(str(output), 'wb') as wav:
        wav.setparams((1, 2, RATE, len(pcm), 'NONE', ''))
        wav.writeframes(pcm.tobytes())


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('video', type=Path)
    parser.add_argument('meme', type=Path)
    parser.add_argument('--output', type=Path, default=Path('huss-cut.mp4'))
    args = parser.parse_args()
    score = Path(__file__).with_name('score.hex')
    with TemporaryDirectory() as tmp:
        remix = Path(tmp) / 'remix.wav'
        soundtrack(args.meme, score, remix)
        subprocess.run([
            'ffmpeg', '-nostdin', '-v', 'error', '-threads', '4', '-i', str(args.video),
            '-i', str(remix), '-map', '0:v:0', '-map', '1:a:0', '-map_metadata', '-1',
            '-t', str(SECONDS), '-c:v', 'copy',
            '-c:a', 'aac', '-b:a', '128k', '-movflags', '+faststart', '-y', str(args.output),
        ], check=True)


if __name__ == '__main__':
    main()
