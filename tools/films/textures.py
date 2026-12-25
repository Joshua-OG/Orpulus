"""Makes the seamless surface pictures in img/3d (needs numpy and pillow).
   python tools/films/textures.py <360 hall picture from render.py>"""
import sys
import numpy as np
from PIL import Image
OUT = 'img/3d/'; rng = np.random.default_rng(11)
def noise(n, power, sx=1.0, sy=1.0):
    """Seamless noise: random phases, shaped in frequency space."""
    fy, fx = np.meshgrid(np.fft.fftfreq(n) * n, np.fft.fftfreq(n) * n, indexing='ij'); f = np.hypot(fx * sx, fy * sy); f[0, 0] = 1
    z = np.fft.ifft2(np.fft.fft2(rng.standard_normal((n, n))) / f ** power).real; z -= z.mean(); return z / z.std()
def save(a, name, q=82): Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).save(OUT + name, quality=q, optimize=True)
n = 1024
big, mid, fine = noise(n, 1.9), noise(n, 1.1), noise(n, 0.25)
c = 108 + big * 9 + mid * 5 + fine * 2.5; yy, xx = np.mgrid[0:n, 0:n]
joint = np.minimum(np.minimum(yy % 512, 512 - yy % 512), np.minimum(xx % 512, 512 - xx % 512)); cut = np.clip(1 - joint / 1.8, 0, 1)
scuff = np.clip(noise(n, 1.3, 1, 0.12) - 1.7, 0, 1) * 26
c = (c - scuff) * (1 - cut * 0.65); save(np.stack([c * 0.97, c, c * 1.05], -1), 'concrete.jpg')
save(np.stack([118 + big * 26 + mid * 10 + scuff * 2 + cut * 90] * 3, -1), 'concrete-r.jpg', 78)
m = 512
save(np.stack([128 + noise(m, 0.35, 0.03, 1) * 20 + noise(m, 1.4) * 8] * 3, -1), 'brushed.jpg', 80)
save(np.stack([128 + noise(m, 1.2) * 10 + noise(m, 0.3) * 13] * 3, -1), 'paint.jpg', 80)
k = 168 + noise(m, 1.3) * 5 + noise(m, 0.2, 1, 6) * 4; box = np.stack([k, k * 0.79, k * 0.58], -1)
box[:, 232:280] = box[:, 232:280] * [0.86, 0.84, 0.78] + 10; save(box, 'carton.jpg', 80)
save(np.array(Image.open(sys.argv[1]).convert('RGB').resize((1024, 512), Image.LANCZOS)), 'hall.jpg', 84)
