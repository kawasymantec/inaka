"""Pack the three independent terrain masks, preserving the PNG as fallback."""
import gzip
from pathlib import Path

from PIL import Image
import numpy as np


def pack_surface(mask, target):
    # TextureLoader flips the PNG on upload. DataTexture reads row zero first.
    if mask.size != (2800, 4000) or mask.mode != 'RGB':
        raise ValueError('Expected the 0.5 m RGB surface map')
    pixels = np.asarray(mask)[::-1]
    stone = pixels[:, :, 0]
    # Aligned to mip levels 0..4. Leave room for off-axis filter taps.
    patch = stone[256:1280, 1408:1920]
    if np.count_nonzero(patch[32:-32, 32:-32]) != np.count_nonzero(stone):
        raise ValueError('The new flagstone roads need a larger surface patch')

    # Beyond 16 pixels per sample the original 175 x 250 mip grid halves
    # unevenly. Retain the global stone pyramid from level 2 for distant
    # filtering, with two levels of overlap for 4x anisotropic sampling.
    distant = stone
    for _ in range(2):
        h, w = distant.shape
        total = distant.reshape(h // 2, 2, w // 2, 2).sum((1, 3), dtype=np.uint16)
        distant = ((total + 2) // 4).astype(np.uint8)
    # No embedded timestamp. The .bin suffix prevents HTTP content encoding
    # from silently treating this data as an already-compressed asset.
    with target.open('wb') as f, gzip.GzipFile(filename='', mode='wb', fileobj=f, mtime=0) as packed:
        packed.write(pixels[:, :, 1:].tobytes())
        packed.write(patch.tobytes())
        packed.write(distant.tobytes())


if __name__ == '__main__':
    assets = Path(__file__).resolve().parents[1] / 'public'
    with Image.open(assets / 'surface.png') as mask:
        pack_surface(mask, assets / 'surface.bin')
