"""Build the two in-game music banks from the supplied Maou Damashii recordings.

Run with the folder containing maou_bgm_orchestra{21,17,20,24}.mp3.
Requires FFmpeg and NumPy. No network access or original files in the build.
"""
from pathlib import Path
import struct
import subprocess
import sys

import numpy as np

RATE = 44100
TARGET = Path(__file__).resolve().parents[1] / 'hakuji'


def excerpt(folder, number, trim, end, loop):
    source = next(folder.glob(f'*maou_bgm_orchestra{number}.mp3'))
    raw = subprocess.check_output([
        'ffmpeg', '-v', 'error', '-i', str(source), '-ar', str(RATE),
        '-ac', '2', '-f', 'f32le', '-',
    ])
    start = round(trim * RATE)
    length = round((end - trim) * RATE)
    pcm = np.frombuffer(raw, '<f4').reshape(-1, 2)[start:start + length].copy()
    if len(pcm) != length:
        raise ValueError(f'{source.name} is shorter than its cue')
    # Match the last 140 ms to the lead-in of the returning bar. Keep the
    # downbeat itself intact and leave a little audio after the loop point
    # for MP3 decoder padding differences.
    back = round(loop * RATE)
    seam = length - round(.08 * RATE)
    width = round(.14 * RATE)
    window = slice(seam - width, seam)
    weight = (.5 - .5 * np.cos(np.linspace(0, np.pi, width)))[:, None]
    pcm[window] = pcm[window] * (1 - weight) + pcm[seam - width - back:seam - back] * weight
    pcm[seam:] = pcm[seam - back:length - back]
    # No streaming header or tags. Each part is decoded independently so
    # the player can discard the first cue before it needs the second act.
    audio = subprocess.check_output([
        'ffmpeg', '-v', 'error', '-f', 'f32le', '-ar', str(RATE), '-ac', '2',
        '-i', '-', '-c:a', 'libmp3lame', '-b:a', '160k', '-write_xing', '0',
        '-id3v2_version', '0', '-f', 'mp3', '-',
    ], input=pcm.tobytes())
    print(number, 'length (s)', seam / RATE, 'bytes', len(audio))
    # MP3 without a Xing header retains the encoder and decoder delay.
    delay = 1105
    return struct.pack('<II', seam - back + delay, seam + delay) + audio


def pack(path, first, second):
    # Two scene cues. A single split offset lets the browser fetch this
    # act once, without decoding two full tracks on the opening frame.
    path.write_bytes((4 + len(first)).to_bytes(4, 'little') + first + second)


if __name__ == '__main__':
    folder = Path(sys.argv[1])
    pack(TARGET / 'news.bin',
         excerpt(folder, 21, .565, 23.635, 8 * 240 / 124),
         excerpt(folder, 17, .23, 56.543, 20 * 240 / 128))
    pack(TARGET / 'sortie.bin',
         excerpt(folder, 20, .605, 99.126, 32 * 240 / 124),
         excerpt(folder, 24, .052, 99.40, 52 * 240 / 160))
