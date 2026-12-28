# /// script
# requires-python = ">=3.10"
# dependencies = ["numpy", "scipy", "pillow"]
# ///
"""Puts a render on a dark ground, for the black page.

The renders sit on a flat light grey (the GROUND of tools/images.mjs) with a soft shadow under the
part. This finds that ground (the light, colourless pixels joined to the border, and large flat
holes such as the pickup slots), and gives it a new dark value with a faint light behind the part.
The shadow keeps its shape: each ground pixel keeps its share of the old ground's brightness, so a
grey shadow becomes a darker shadow on the dark ground. At the outline the edge pixels are unmixed
from the old ground (an alpha from the nearest pure part and pure ground colours), so no light
fringe is left. The part itself is not touched.

  uv run tools/dark-ground.py in.png out.png [--floor 90] [--ground 221,219,217] [--halo 0]
"""
import argparse

import numpy as np
from PIL import Image
from scipy import ndimage as ndi

ap = argparse.ArgumentParser()
ap.add_argument("src")
ap.add_argument("dst")
ap.add_argument("--ground", default="221,219,217", help="the old ground colour")
ap.add_argument("--floor", type=float, default=90, help="darkest luma still counted as ground or shadow")
ap.add_argument("--centre", type=float, default=27, help="new ground at the middle, 0 to 255")
ap.add_argument("--edge", type=float, default=17, help="new ground at the corners")
ap.add_argument("--holes", type=int, default=400, help="enclosed flat ground larger than this many pixels is a hole")
ap.add_argument("--band", type=int, default=3, help="width of the edge band that is unmixed, px")
ap.add_argument("--halo", type=float, default=0, help="a soft light just outside the outline, added to the ground, 0 to 255")
ap.add_argument("--halo-r", type=float, default=0.012, help="how far the halo reaches, as a share of the width")
o = ap.parse_args()

a = np.asarray(Image.open(o.src).convert("RGB")).astype(np.float32)
h, w, _ = a.shape
G = np.array([float(v) for v in o.ground.split(",")], np.float32)
luma = lambda x: x @ np.array([0.2126, 0.7152, 0.0722], np.float32)
L, LG = luma(a), float(luma(G))
chroma = a.max(2) - a.min(2)

# the ground and its shadow: light, colourless, joined to the border
cand = (L > o.floor) & (chroma < 14)
lab, _ = ndi.label(cand)
edge_ids = np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))
ground = np.isin(lab, edge_ids[edge_ids > 0])
# holes through the part (pickup slots): enclosed areas of exactly the old ground
flat = np.abs(a - G).max(2) < 6
hl, n = ndi.label(flat & ~ground)
if n:
    sizes = ndi.sum(np.ones_like(L), hl, index=np.arange(1, n + 1))
    ground |= np.isin(hl, 1 + np.flatnonzero(sizes > o.holes))
part = ~ground

# nearest pure ground and nearest pure part for every pixel
R = o.band
d_to_part = ndi.distance_transform_edt(ground)
d_to_ground = ndi.distance_transform_edt(part)
deep_g = ground & (d_to_part >= R)
deep_p = part & (d_to_ground >= R)
_, gi = ndi.distance_transform_edt(~deep_g, return_indices=True)
_, pi = ndi.distance_transform_edt(~deep_p, return_indices=True)
Bg = a[gi[0], gi[1]]
F = a[pi[0], pi[1]]

# alpha of the part: 0 on pure ground, 1 on the part, unmixed in the band between
alpha = part.astype(np.float32)
band = (ground & (d_to_part < R)) | (part & (d_to_ground < R))
v = Bg - F
vv = (v * v).sum(2)
unmix = np.clip(((Bg - a) * v).sum(2) / np.maximum(vv, 1e-3), 0, 1)
ok = band & (vv > 30 * 30)
alpha[ok] = unmix[ok]

# the new ground: dark, a faint light behind the part, the old shadow as a share of brightness
yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
r = np.hypot((xx - w / 2) / (w / 2), (yy - h / 2) / (h / 2)) / np.sqrt(2)
N = o.edge + (o.centre - o.edge) * (1 - np.clip(r, 0, 1) ** 1.6)
share = np.clip(luma(Bg) / LG, 0, 1.05)
NB = N * share
# a soft light just outside the outline, so a dark part keeps its shape on the dark ground
if o.halo:
    NB = NB + o.halo * np.exp(-d_to_part / (o.halo_r * w))
NB = NB[..., None].repeat(3, 2)
out = a + (1 - alpha)[..., None] * (NB - Bg)
# a whisper of noise on the ground so the gradient does not band once it is compressed
rng = np.random.default_rng(1)
out += ((1 - alpha) * rng.normal(0, 0.6, (h, w)).astype(np.float32))[..., None]
Image.fromarray(np.clip(np.rint(out), 0, 255).astype(np.uint8)).save(o.dst)
print(f"{o.src}: ground {ground.mean() * 100:.0f} %, edge band {band.sum()} px")
