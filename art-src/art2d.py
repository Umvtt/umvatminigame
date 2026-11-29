"""art2d - code-drawn 2D game art in three looks from one design.
  color  : lit, textured, 3D-looking (height maps + materials + lighting)
  bw     : black & white version of color (channel mix + auto tone)
  doodle : black pen on white paper (wobbly outlines, hidden lines removed, hatching)
Usage:  python3 art2d.py DESIGN.py [--mode color|bw|doodle|all] [--out DIR] [--size 512]
DESIGN.py does `from art2d import *` and defines ITEMS = [item_fn, ...] (each returns an item dict).
Needs: numpy, scipy, Pillow, contourpy (comes with matplotlib)."""
import os, sys, glob, argparse, runpy
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
from scipy.ndimage import distance_transform_edt, gaussian_filter, map_coordinates, maximum_filter
from scipy.spatial import Voronoi

# =============================== shapes (unit space: 1 = image height, y down) ===============================
def ell(cx, cy, rx, ry=None, a=0.0, n=72):
    ry = rx if ry is None else ry
    t = np.linspace(0, 2*np.pi, n, endpoint=False)
    x, y = rx*np.cos(t), ry*np.sin(t); ca, sa = np.cos(a), np.sin(a)
    return np.stack([cx + x*ca - y*sa, cy + x*sa + y*ca], 1)

def rrect(x, y, w, h, r=0.0, n=10):
    r = min(r, w/2, h/2)
    if r <= 0:
        return np.array([[x, y], [x+w, y], [x+w, y+h], [x, y+h]], float)
    pts = []
    for cx, cy, a0 in [(x+w-r, y+r, -np.pi/2), (x+w-r, y+h-r, 0), (x+r, y+h-r, np.pi/2), (x+r, y+r, np.pi)]:
        for t in np.linspace(a0, a0 + np.pi/2, n):
            pts.append((cx + r*np.cos(t), cy + r*np.sin(t)))
    return np.array(pts)

def poly(*pts): return np.array(pts, float)

def chaikin(P, it=2):
    for _ in range(it):
        Q = np.roll(P, -1, 0); P = np.stack([.75*P + .25*Q, .25*P + .75*Q], 1).reshape(-1, 2)
    return P

def rot(P, a, c=(.5, .5), s=1.0):
    c = np.array(c); R = np.array([[np.cos(a), -np.sin(a)], [np.sin(a), np.cos(a)]])
    return (P - c) @ R.T*s + c

def mirror(P, cx=.5):
    Q = P.copy(); Q[:, 0] = 2*cx - Q[:, 0]; return Q[::-1]

def flame(cx, by, w, h, seed=0, n=48, down=False):
    r = np.random.default_rng(seed); s = np.linspace(0, 1, n)
    hw = w*np.minimum(1, np.sqrt(s/.2))*(1 - s)**1.15
    p1, p2 = r.uniform(0, 6, 2)
    wl, wr = .28*w*np.sin(s*7 + p1)*s, .28*w*np.sin(s*6.3 + p2)*s
    lean = .18*w*np.sin(s*3 + p1)*s; sg = 1 if down else -1
    L = np.stack([cx - hw + wl + lean, by + sg*s*h], 1); R = np.stack([cx + hw + wr + lean, by + sg*s*h], 1)[::-1]
    return np.vstack([L, R])

def arc_chord(cx, cy, r, level):
    """part of a circle below y=level (liquid in a round flask)"""
    t0 = np.arcsin(np.clip((level - cy)/r, -1, 1)); t = np.linspace(t0, np.pi - t0, 60)
    return np.stack([cx + r*np.cos(t), cy + r*np.sin(t)], 1)

def P(shapes, c, m="plain", **kw):
    if isinstance(shapes, np.ndarray): shapes = [shapes]
    d = dict(polys=list(shapes), c=c, m=m); d.update(kw); return d

def T(text, tx, ty, ts, c, m="plain", **kw):
    d = dict(polys=[], txt=text, tx=tx, ty=ty, ts=ts, c=c, m=m); d.update(kw); return d

def wrap(polys, w=1.0, h=1.0):
    """copies shapes across tile edges so tiles repeat seamlessly"""
    out = []
    for p in polys:
        for ox in (-w, 0, w):
            for oy in (-h, 0, h):
                q = p + [ox, oy]
                if q[:, 0].max() > 0 and q[:, 0].min() < w and q[:, 1].max() > 0 and q[:, 1].min() < h:
                    out.append(q)
    return out

def stones(n=5, seed=11, jitter=.3, shrink=.84, smooth_it=3):
    """seamless Voronoi stones for floor tiles: returns one list of wrapped polygons per stone"""
    r = np.random.default_rng(seed)
    g = np.array([[(i + .5 + r.uniform(-jitter, jitter))/n, (j + .5 + r.uniform(-jitter, jitter))/n] for i in range(n) for j in range(n)])
    vor = Voronoi(np.vstack([g + [ox, oy] for ox in (-1, 0, 1) for oy in (-1, 0, 1)])); base = 4*len(g); out = []
    for i in range(len(g)):
        pts = vor.vertices[vor.regions[vor.point_region[base + i]]]; c = pts.mean(0)
        pts = pts[np.argsort(np.arctan2(pts[:, 1] - c[1], pts[:, 0] - c[0]))]
        out.append(wrap([chaikin((pts - c)*shrink + c, smooth_it)]))
    return out

def transform(parts, a=0.0, s=1.0, c=(.5, .5), dx=0.0, dy=0.0):
    for p in parts:
        p["polys"] = [rot(q, a, c, s) + [dx, dy] for q in p["polys"]]
    return parts

def hex2rgb(h):
    h = h.lstrip("#"); return np.array([int(h[i:i+2], 16) for i in (0, 2, 4)], float)/255

def mix(a, b, t): return a*(1 - t) + b*t

# =============================== shared internals ===============================
N = 256
def _noise(beta, seed):
    r = np.random.default_rng(seed)
    kx = np.fft.fftfreq(N)[None, :]; ky = np.fft.fftfreq(N)[:, None]
    k = np.sqrt(kx**2 + ky**2); k[0, 0] = 1
    sp = (r.normal(size=(N, N)) + 1j*r.normal(size=(N, N)))/k**beta; sp[0, 0] = 0
    n = np.real(np.fft.ifft2(sp)); return (n - n.mean())/n.std()
NZ, NZF, NZ2 = _noise(1.7, 1), _noise(.9, 2), _noise(1.7, 7)
def samp(nz, u, v): return map_coordinates(nz, [v % N, u % N], order=1, mode="wrap")

def _font():
    for f in ["/usr/share/fonts/opentype/inter/Inter-ExtraBold.otf", "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"] + \
             glob.glob("/usr/share/fonts/**/*Bold*.ttf", recursive=True):
        if os.path.exists(f): return f
FONT = _font()

def mask(p, W, H, S, ss=2):
    im = Image.new("L", (W*ss, H*ss), 0); d = ImageDraw.Draw(im)
    if p.get("txt"):
        d.text((p["tx"]*S*ss, p["ty"]*S*ss), p["txt"], font=ImageFont.truetype(FONT, int(p["ts"]*S*ss)), fill=255, anchor="mm")
    for q in p["polys"]:
        d.polygon([(x*S*ss, y*S*ss) for x, y in q], fill=255)
    return np.asarray(im.resize((W, H), Image.BOX), float)/255

def edt(hm, tile):
    if not tile: return distance_transform_edt(np.pad(hm, 1))[1:-1, 1:-1]
    Pd = hm.shape[0]//5
    return distance_transform_edt(np.pad(hm, Pd, mode="wrap"))[Pd:-Pd, Pd:-Pd]

def _downscale(arr, W, H, K, tile, mode="RGBA"):
    if tile:  # shrink a 3x3 repeat and keep the middle so edges stay seamless
        reps = (3, 3, 1) if arr.ndim == 3 else (3, 3)
        big = Image.fromarray(np.tile(arr, reps), mode).resize((3*W//K, 3*H//K), Image.LANCZOS)
        return big.crop((W//K, H//K, 2*W//K, 2*H//K))
    return Image.fromarray(arr, mode).resize((W//K, H//K), Image.LANCZOS)

# =============================== COLOR mode ===============================
UNLIT = ("fire", "glow", "sky", "shine", "shadow", "cloud")
SKY, GROUND, KEY, HAZE = hex2rgb("#9fb6e0"), hex2rgb("#8a7461"), hex2rgb("#fff3dc"), hex2rgb("#d4e4ea")

def _material(p, hm, X, Y, S, K):
    """texture multiplier, shine strength, shine sharpness, height detail, metalness, light-through"""
    mat = p["m"]; ys, xs = np.nonzero(hm); th = 0
    if len(xs) > 3:
        w, v = np.linalg.eigh(np.cov(np.stack([xs, ys]))); th = np.arctan2(v[1, 1], v[0, 1])
    u = X*np.cos(th) + Y*np.sin(th); vv = -X*np.sin(th) + Y*np.cos(th)
    z, one = np.zeros_like(X), np.ones_like(X)
    if mat == "wood":
        st = samp(NZF, u*N*1.5, vv*N*20); rings = np.sin(2*np.pi*(vv*22 + .9*samp(NZ, u*N*.8, vv*N*.8)))
        return 1 + .13*st + .08*rings, .12, 16, .8*st, 0, 0
    if mat == "metal":
        return .97 + .02*samp(NZF, u*N*.5, vv*N*40) + .02*samp(NZ, X*N*3, Y*N*3), 1.0, 60, z, .8, 0
    if mat == "leather":
        n = samp(NZF, X*N*14, Y*N*14); return 1 + .1*n, .25, 14, .6*n, 0, 0
    if mat == "cloth":
        return 1 + .05*np.sin(X*S*np.pi/2/K)*np.sin(Y*S*np.pi/2/K) + .06*samp(NZ, X*N*3, Y*N*3), .06, 6, z, 0, 0
    if mat == "gem": return one, 1.5, 120, z, 0, .7
    if mat == "glass": return one, 1.6, 160, z, 0, .3
    if mat == "liquid": return 1 + .04*samp(NZ, X*N*4, Y*N*4), 1.2, 90, z, 0, .8
    if mat == "stone":
        n1, n2 = samp(NZ, X*N*2, Y*N*2), samp(NZF, X*N*8, Y*N*8)
        return 1 + .12*n1 + .1*n2, .12, 10, (2.5*n2 + 1.5*n1)*K, 0, 0
    if mat == "leaf":
        n = samp(NZF, X*N*6, Y*N*6); return 1 + .16*n, .2, 18, 5*n*K, 0, .15
    if mat == "grass":
        n = samp(NZF, X*N*12, Y*N*12); return 1 + .12*samp(NZ, X*N*3, Y*N*3) + .08*n, .06, 8, n*K, 0, .1
    if mat == "flat":
        if len(p["polys"]) > 10:  # forests: needle texture
            n = samp(NZF, X*N*14, Y*N*14); return 1 + .06*n, .05, 8, .45*n*K, 0, .1
        n = samp(NZF, X*N*8, Y*N*8); return 1 + .03*n, .03, 8, .2*n*K, 0, 0
    if mat == "ui": return one, .8, 50, z, 0, .15
    if mat == "groove": return .85*one, 0, 8, z, 0, 0
    return 1 + .02*samp(NZ, X*N*4, Y*N*4), .35, 35, z, 0, 0

def render_color(item, size=512, K=2):
    w, h = item["size"]; S = size*K; W, H = int(w*S), int(h*S)
    kind = item["kind"]; tile, icon, bg = kind == "tile", kind == "icon", kind == "bg"
    gmode = "wrap" if tile else "nearest"
    yy, xx = np.mgrid[0:H, 0:W]; X, Y = (xx + .5)/S, (yy + .5)/S
    A = np.zeros((H, W, 3)); AL = np.zeros((H, W)); HT = np.zeros((H, W)); GL = np.zeros((H, W, 3))
    KS = np.zeros((H, W)); SH = np.full((H, W), 10.); UN = np.zeros((H, W)); MT = np.zeros((H, W)); TR = np.zeros((H, W))
    for p in item["parts"]:
        m = mask(p, W, H, S); hm = m > .5
        if m.max() < .05: continue
        mat, a, c = p["m"], p.get("a", 1), hex2rgb(p["c"])
        unlit = mat in UNLIT or p.get("unlit")
        uf = 1. if unlit else (.8 if p.get("txt") else 0.)
        pa = m*a
        tex, ks, sh, hn, mt, tr = _material(p, hm, X, Y, S, K)
        col = c[None, None, :]*tex[..., None]
        if mat == "shadow":
            pa = gaussian_filter(m, 4*K, mode=gmode)*a; col = np.zeros((H, W, 3))
        elif mat == "glow":
            pa = np.clip(gaussian_filter(m, S*.04, mode=gmode)*a*1.3, 0, 1); col = np.broadcast_to(c, (H, W, 3))
        elif mat == "shine":
            pa = gaussian_filter(m, 1.5*K)*a*.85; col = np.ones((H, W, 3))
        elif mat == "sky":
            ys = np.nonzero(hm)[0]; t = np.clip((Y - ys.min()/S)/((ys.max() - ys.min())/S), 0, 1)
            col = mix(c, hex2rgb(p.get("c2", p["c"])), (t**1.3)[..., None])
        elif mat == "cloud":  # soft, clean clouds: bright top, cool shaded underside, soft edge
            d = edt(hm, tile); ys = np.nonzero(hm)[0]
            v = np.clip((Y - ys.min()/S)/max((ys.max() - ys.min())/S, 1e-3), 0, 1)
            col = mix(c, hex2rgb("#c9d6e8"), (np.clip(v - .35, 0, 1)*.9)[..., None])
            col = mix(col, hex2rgb("#ffffff"), (np.exp(-d/(S*.01))*np.clip(.6 - v, 0, 1))[..., None])
            pa = gaussian_filter(m, 1.2*K)*a
        elif mat == "fire":
            d = edt(hm, tile); core = np.clip(d/max(d.max(), 1), 0, 1)
            col = c*(.8 + .3*core)[..., None]
            col = mix(col, hex2rgb("#fff3b8"), (np.clip(core - .5, 0, 1)*1.3)[..., None])
            col = col*(1 + .1*samp(NZF, X*N*6, Y*N*6))[..., None]
            col = mix(col*.75, col, np.clip(d/(2.5*K), 0, 1)[..., None])
            GL += c*gaussian_filter(m, S*.035)[..., None]*.18
        elif p.get("unlit"):
            GL += col*gaussian_filter(m, S*.05)[..., None]*.4
        if bg and mat == "flat" and not p.get("unlit"):  # depth haze at each layer's top edge
            has = hm.any(0); top = np.where(has, hm.argmax(0), 0)
            v = np.clip((yy - top[None, :])/(S*.1), 0, 1)
            col = mix(col, HAZE, ((1 - v)*.12)[..., None])
        if not unlit:
            d = edt(hm, tile); dome = p.get("dome")
            dbw = .025 if mat != "flat" else (.006 if len(p["polys"]) > 10 else .02)
            dh = .025 if mat != "flat" else (.008 if len(p["polys"]) > 10 else .004)
            bw = max(d.max(), 1) if dome else max(p.get("bw", dbw)*S, 1)
            hh = bw*.8 if dome else p.get("h", p.get("bw", dh))*S
            t = np.clip(d/bw, 0, 1)
            prof = np.sqrt(1 - (1 - t)**2) if dome else 1 - (1 - t)**2
            hloc = HT - 3*K*np.clip(d/(2*K), 0, 1) if mat == "groove" else p.get("z", 0)*S + hh*prof + hn*t
            HT = HT*(1 - m) + hloc*m
        na = pa + AL*(1 - pa)
        A = (col*pa[..., None] + A*(AL*(1 - pa))[..., None])/np.maximum(na, 1e-6)[..., None]; AL = na
        for M_, v_ in ((KS, 0 if unlit else ks), (SH, sh), (UN, uf), (MT, 0 if unlit else mt), (TR, 0 if unlit else tr)):
            M_ *= (1 - pa); M_ += v_*pa
    # ---- lighting ----
    gx = (np.roll(HT, -1, 1) - np.roll(HT, 1, 1))/(2*K); gy = (np.roll(HT, -1, 0) - np.roll(HT, 1, 0))/(2*K)
    n = np.stack([-gx, -gy, np.ones_like(HT)], -1); n /= np.linalg.norm(n, axis=-1, keepdims=True)
    L = np.array(item.get("light", [.45, -.75, .9] if bg else [-.55, -.7, .9]), float); L /= np.linalg.norm(L)
    Hv = L + [0, 0, 1]; Hv /= np.linalg.norm(Hv)
    diff = np.clip((n @ L + .2)/1.2, 0, 1); up = -n[..., 1]
    amb = mix(GROUND, SKY, (np.clip(up*1.5, -1, 1)*.5 + .5)[..., None])*.5
    ao = np.clip(1 - (gaussian_filter(HT, S*.02, mode=gmode) - HT)*.03/K, .4, 1)
    ao *= np.clip(1 - (gaussian_filter(HT, S*.006, mode=gmode) - HT)*.06/K, .55, 1)
    nh = np.clip(n @ Hv, 0, 1); spec = KS*(nh**SH + .12*nh**(SH/8))
    rd = np.array([-L[0], -L[1]]); rd /= max(np.linalg.norm(rd), 1e-6)
    rim = np.clip(1 - n[..., 2], 0, 1)**1.2*np.clip(n[..., :2] @ rd, 0, 1)
    base = A*(amb + KEY*diff[..., None]*.82)*ao[..., None]
    e = np.clip(up*1.4 + .15, -1, 1)
    env = np.where((e > 0)[..., None], mix(hex2rgb("#e9eef4"), hex2rgb("#86a9d8"), np.clip(e, 0, 1)[..., None]),
                   mix(hex2rgb("#e9eef4"), hex2rgb("#3f3630"), np.clip(-e, 0, 1)[..., None]))
    base = mix(base, A*(.2 + env*.95)*ao[..., None], MT[..., None])
    back = np.clip(n @ (np.array([-L[0], -L[1], .5])/np.linalg.norm([L[0], L[1], .5])), 0, 1)
    base = base + A*(TR*back*.55)[..., None]
    lit = base + spec[..., None]*mix(np.ones(3), A, (MT*.6)[..., None]) + (rim*.32)[..., None]*hex2rgb("#a9c8ff")*(1 - MT*.5)[..., None]
    lit = lit*mix(np.array([1.03, 1.0, .95]), np.array([.88, .93, 1.1]), np.clip(1 - diff, 0, 1)[..., None])
    lit = np.clip(lit, 0, 1); lit = lit*.65 + lit*lit*(3 - 2*lit)*.35
    rgbl = lit*(1 - UN)[..., None] + A*UN[..., None]
    if bg and item.get("sun"):  # light rays + vignette
        sx, sy = item["sun"]; ang = np.arctan2(Y - sy, X - sx); dist = np.hypot(X - sx, Y - sy)
        rays = np.clip(.5 + .5*np.sin(ang*13 + 1)*np.sin(ang*7 + 2.3), 0, 1)**3
        GL += hex2rgb("#fff1c9")*(rays*np.exp(-dist/.5)*.09 + np.exp(-dist/.22)*.07)[..., None]
    if bg:
        rgbl = rgbl*(1 - .2*(((X/w - .5)*2)**2*.6 + ((Y - .5)*2)**2*.4))[..., None]
    rgbp = rgbl*AL[..., None] + GL
    alpha = np.clip(AL + np.clip(GL.max(-1), 0, 1)*(1 - AL), 0, 1)
    rgb = rgbp/np.maximum(alpha, 1e-6)[..., None]
    if icon:
        solid = (AL > .5).astype(float)
        ring = np.clip(gaussian_filter(maximum_filter(solid, 2*K + 1), .8*K) - alpha, 0, 1)*.7
        na = alpha + ring*(1 - alpha)
        rgb = (rgb*alpha[..., None] + hex2rgb("#17131f")*(ring*(1 - alpha))[..., None])/np.maximum(na, 1e-6)[..., None]; alpha = na
        dy, dx = int(S*.03), int(S*.02)
        sd = np.zeros_like(alpha); sd[dy:, dx:] = gaussian_filter(alpha, S*.014)[:-dy, :-dx]*.42
        na = alpha + sd*(1 - alpha); rgb = rgb*(alpha/np.maximum(na, 1e-6))[..., None]; alpha = na
    else:
        alpha = np.ones_like(alpha)
    out = (np.dstack([np.clip(rgb, 0, 1), np.clip(alpha, 0, 1)])*255).astype(np.uint8)
    return _downscale(out, W, H, K, tile)

# =============================== BW mode ===============================
def to_bw(im):
    a = np.asarray(im.convert("RGBA"), float)/255; rgb, al = a[..., :3], a[..., 3]
    Lm = rgb @ [.42, .46, .12]  # reds a bit lighter, blues a bit darker: colours stay separable
    blur = np.asarray(Image.fromarray((Lm*255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(6)), float)/255
    Lm = np.clip(Lm + (Lm - blur)*.35, 0, 1)
    v = Lm[al > .9] if (al > .9).any() else Lm.ravel()
    lo, hi = np.percentile(v, 1.5), np.percentile(v, 99.5)
    Lm = np.clip((Lm - lo)/max(hi - lo, .05)*.92 + .04, 0, 1)
    mean = Lm[al > .9].mean() if (al > .9).any() else Lm.mean()
    Lm = Lm**np.clip(np.log(.5)/np.log(max(mean, 1e-3)), .6, 1.4)  # dark images (forests) get lifted
    Lm = Lm*.55 + Lm*Lm*(3 - 2*Lm)*.45
    return Image.fromarray((np.dstack([Lm, Lm, Lm, al])*255).astype(np.uint8), "RGBA")

def render_bw(item, size=512): return to_bw(render_color(item, size))

# =============================== DOODLE mode ===============================
def render_doodle(item, size=512, K=2, paper=True):
    import contourpy
    w, h = item["size"]; S = size*K; W, H = int(w*S), int(h*S)
    kind = item["kind"]; tile, icon, bg = kind == "tile", kind == "icon", kind == "bg"
    PEN = 2.6*K*size/512
    def wob(pts, amp, salt):
        x, y = pts[:, 0]/S, pts[:, 1]/S
        return pts + np.stack([samp(NZ, x*N*3 + salt, y*N*3), samp(NZ2, x*N*3, y*N*3 + salt)], 1)*amp*K*size/512
    def smooth(pts, closed, k=4):
        if len(pts) < 2*k + 2: return pts
        f = np.ones(2*k + 1)/(2*k + 1)
        if closed:
            Pp = np.vstack([pts[-k:], pts, pts[:k]]); return np.stack([np.convolve(Pp[:, i], f, "valid") for i in (0, 1)], 1)
        return np.vstack([pts[:k], np.stack([np.convolve(pts[:, i], f, "valid") for i in (0, 1)], 1), pts[-k:]])
    def contours(mm):
        out = []
        for ln in contourpy.contour_generator(z=mm).lines(.5):
            if len(ln) >= 6: out.append(smooth(ln*1.0, np.allclose(ln[0], ln[-1]))*K)
        return out
    def line(d, pts, width, salt, amp=2.2):
        d.line([tuple(q) for q in wob(pts, amp, salt)], fill=255, width=max(1, int(round(width))), joint="curve")
    def hatch(region, angle, spacing, salt, width):
        im = Image.new("L", (W, H), 0); d = ImageDraw.Draw(im); c, s = np.cos(angle), np.sin(angle)
        diag = np.hypot(W, H); nn = int(np.ceil(diag/spacing))
        for o in spacing*np.arange(-nn, nn + 1):
            t = np.linspace(-diag, diag, 160)
            line(d, np.stack([W/2 + t*c - o*s, H/2 + t*s + o*c], 1), width, salt + o*.01, 1.4)
        return np.asarray(im, float)/255*region
    def small(mm): return np.asarray(Image.fromarray((mm*255).astype(np.uint8)).resize((W//K, H//K), Image.BILINEAR), float)/255
    parts = []
    for p in item["parts"]:
        if p["m"] == "grass" and p.get("bw", 0) >= .01: continue      # grass base/patches: only tufts are drawn
        if bg and p["m"] in ("flat", "cloud") and len(p["polys"]) > 4:  # trees / clouds one at a time
            g = p.get("group", 4)
            parts += [dict(p, polys=p["polys"][j:j + g], grp=True) for j in range(0, len(p["polys"]), g)]
        else:
            parts.append(p)
    ink = np.zeros((H, W)); solid = np.zeros((H, W)); yy, xx = np.mgrid[0:H, 0:W]
    for i, p in enumerate(parts):
        mat, a = p["m"], p.get("a", 1)
        if mat in ("glow", "sky", "shine"): continue
        m = np.asarray(Image.fromarray((mask(p, W//K, H//K, S//K)*255).astype(np.uint8)).resize((W, H), Image.BILINEAR), float)/255
        hm = m > .5
        if not hm.any(): continue
        depth = (.55 + .45*i/max(len(parts) - 1, 1)) if bg else 1.0  # far layers: thinner pen
        if mat == "shadow":
            sp = W/(np.sqrt(2)*round(W/(np.sqrt(2)*10*K))) if tile else 10*K
            ink = np.maximum(ink, hatch(gaussian_filter(m, 3) > .5, -np.pi/4, sp, i, PEN*.5)); continue
        if a >= .99: ink = ink*(1 - m)  # front shapes hide lines behind them
        if mat == "groove": ink = np.maximum(ink, m); continue
        if hm.mean() > .95: continue
        lay = Image.new("L", (W, H), 0); d = ImageDraw.Draw(lay)
        txt = bool(p.get("txt"))
        for pts in contours(small(m)):
            line(d, pts, PEN*depth*(.8 if txt else 1), i*.37, .6 if txt else 2.2)
            if len(pts) > 40 and not tile and not txt:
                line(d, pts, PEN*.5*depth, i*.37 + 9.1, 3.2)  # light second sketch pass
        ink = np.maximum(ink, np.asarray(lay, float)/255)
        if mat in ("fire", "cloud") or p.get("unlit") or txt or hm.sum() < (S*.05)**2: continue
        dist = distance_transform_edt(np.pad(hm, 1))[1:-1, 1:-1]; inner = dist > 3.5*K
        k = int(.05*S) if not bg else int(.03*S)
        dark = None
        if bg:
            region = inner & (hm & ~np.roll(hm, (-k, k), (0, 1))) & bool(p.get("grp")) & (depth > .7)
        elif tile:
            region = inner & (hm & ~np.roll(hm, (-k, -k), (0, 1)))
        else:
            ys, xs = np.nonzero(hm); cx, cy = xs.mean(), ys.mean(); ext = max(np.ptp(xs), np.ptp(ys), 4)/2
            u = ((cx - xx)*.7 + (cy - yy)*.7)/ext
            if p.get("dome"): u = u + (dist/max(dist.max(), 1))*.5 - .25
            region, dark = inner & (u < -.2), inner & (u < -.65)
        if dark is not None and dark.any(): ink = np.maximum(ink, hatch(dark, np.pi/4, 11*K, i + .5, PEN*.55))
        if region.any():
            sp = W/(np.sqrt(2)*round(W/(np.sqrt(2)*9*K))) if tile else 9*K
            ink = np.maximum(ink, hatch(region, -np.pi/4, sp, i, PEN*.55))
        solid = np.maximum(solid, m)
    if icon:  # bold outer silhouette, like going over it with a marker
        lay = Image.new("L", (W, H), 0); d = ImageDraw.Draw(lay)
        for pts in contours(gaussian_filter(small(np.clip(solid, 0, 1)), .8)):
            line(d, pts, PEN*1.9, 5.5, 1.6)
        ink = np.maximum(ink, np.asarray(lay, float)/255)
    gray = np.clip(1 - ink, 0, 1)*.985 + .015*(1 - samp(NZF, xx/S*N*12, yy/S*N*12)*.5)
    if paper or not icon:
        rgba = np.dstack([gray]*3 + [np.ones_like(gray)])
    else:  # transparent icon: white inside the drawing, ink lines, nothing outside
        al = np.clip(np.maximum(gaussian_filter(np.clip(solid, 0, 1), K) > .02, ink), 0, 1).astype(float)
        rgba = np.dstack([gray]*3 + [al])
    return _downscale((np.clip(rgba, 0, 1)*255).astype(np.uint8), W, H, K, tile)

# =============================== preview sheet ===============================
def sheet(paths, out, title="", cols=4, cell=300, pixel=False):
    ims = [Image.open(p).convert("RGBA") for p in paths]; G, M = 18, 30
    rows = []
    cur = []
    for im in ims:
        span = 2 if im.width > im.height*1.5 else 1
        if sum(s for _, s in cur) + span > cols: rows.append(cur); cur = []
        cur.append((im, span))
    if cur: rows.append(cur)
    Wd = M*2 + cols*cell + (cols - 1)*G; Hd = M*2 + 50 + len(rows)*(cell + G)
    sh = Image.new("RGB", (Wd, Hd), "#17191e"); d = ImageDraw.Draw(sh)
    d.text((M, M), title, fill="#ffffff", font=ImageFont.truetype(FONT, 30))
    y = M + 50
    for r in rows:
        x = M
        for im, span in r:
            cw = cell*span + G*(span - 1)
            d.rounded_rectangle([x, y, x + cw, y + cell], 16, fill="#262a32")
            t = im.copy(); t.thumbnail((cw - 24, cell - 24), Image.NEAREST if pixel else Image.LANCZOS)
            sh.paste(t, (x + (cw - t.width)//2, y + (cell - t.height)//2), t); x += cw + G
        y += cell + G
    sh.save(out); return out

def tile_preview(path, out, n=2):
    im = Image.open(path); big = Image.new(im.mode, (im.width*n, im.height*n))
    for i in range(n):
        for j in range(n): big.paste(im, (i*im.width, j*im.height))
    big.save(out); return out

# =============================== CLI ===============================
def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("design"); ap.add_argument("--mode", default="color", choices=["color", "bw", "doodle", "all"])
    ap.add_argument("--out", default="out"); ap.add_argument("--size", type=int, default=512)
    ap.add_argument("--transparent-doodle", action="store_true")
    a = ap.parse_args()
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    ns = runpy.run_path(a.design)
    items = ns["ITEMS"]
    modes = ["color", "bw", "doodle"] if a.mode == "all" else [a.mode]
    for md in modes:
        os.makedirs(f"{a.out}/{md}", exist_ok=True); paths = []
        for fn in items:
            it = fn(); slug = it.get("slug", fn.__name__)
            if md == "color": im = render_color(it, a.size)
            elif md == "bw": im = render_bw(it, a.size)
            else: im = render_doodle(it, a.size, paper=not a.transparent_doodle)
            pth = f"{a.out}/{md}/{slug}.png"; im.save(pth); paths.append(pth)
            if it["kind"] == "tile": tile_preview(pth, f"{a.out}/{md}/{slug}_repeat2x2.png")
            print("saved", pth)
        sheet([p.replace(".png", "_repeat2x2.png") if os.path.exists(p.replace(".png", "_repeat2x2.png")) else p for p in paths],
              f"{a.out}/{md}_sheet.png", f"{md} - {len(paths)} assets")

if __name__ == "__main__":
    main()
