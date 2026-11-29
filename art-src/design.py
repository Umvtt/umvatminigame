from art2d import *

# ---------- helpers ----------
def annulus(cx, cy, R, r, sy=1.0, a=0.0, n=90):
    """a ring with a real hole (outer loop, then inner loop backwards)"""
    t = np.linspace(0, 2*np.pi, n)
    o = np.stack([R*np.cos(t), R*sy*np.sin(t)], 1)
    i = np.stack([r*np.cos(t), r*sy*np.sin(t)], 1)[::-1]
    pts = np.vstack([o, i])
    ca, sa = np.cos(a), np.sin(a)
    return np.stack([cx + pts[:, 0]*ca - pts[:, 1]*sa, cy + pts[:, 0]*sa + pts[:, 1]*ca], 1)

def band(cx, cy, R, r, sy, a, t0, t1, n=60):
    """part of an elliptical ring between angles t0..t1"""
    t = np.linspace(t0, t1, n)
    o = np.stack([R*np.cos(t), R*sy*np.sin(t)], 1)
    i = np.stack([r*np.cos(t), r*sy*np.sin(t)], 1)[::-1]
    pts = np.vstack([o, i]); ca, sa = np.cos(a), np.sin(a)
    return np.stack([cx + pts[:, 0]*ca - pts[:, 1]*sa, cy + pts[:, 0]*sa + pts[:, 1]*ca], 1)

def stroke(pts, w):
    """turn a polyline into a band of width w"""
    pts = np.asarray(pts, float)
    d = np.gradient(pts, axis=0); d /= np.maximum(np.linalg.norm(d, axis=1, keepdims=True), 1e-9)
    nrm = np.stack([-d[:, 1], d[:, 0]], 1)*w/2
    return np.vstack([pts + nrm, (pts - nrm)[::-1]])

def arc(cx, cy, r, t0, t1, n=40, sy=1.0):
    t = np.linspace(t0, t1, n); return np.stack([cx + r*np.cos(t), cy + r*sy*np.sin(t)], 1)

def drop(cx, cy, r, tip=2.1, n=60):
    """teardrop, point up"""
    t = np.linspace(-np.pi/2 + .55, 3*np.pi/2 - .55, n)
    body = np.stack([cx + r*np.cos(t + np.pi), cy - r*np.sin(t + np.pi)*-1], 1)
    body = np.stack([cx + r*np.cos(t), cy + r*np.sin(t)], 1)
    body = body[np.argsort(np.arctan2(body[:, 1] - cy, body[:, 0] - cx))]
    pts = arc(cx, cy, r, -np.pi/2 + .62, 3*np.pi/2 - .62, n)
    return chaikin(np.vstack([pts, [[cx, cy - r*tip]]]), 2)

def wedge(cx, cy, r, a0, a1, n=24):
    return np.vstack([[[cx, cy]], arc(cx, cy, r, a0, a1, n)])

def item(slug, parts, **kw):
    return dict(slug=slug, kind="icon", size=(1, 1), parts=parts, **kw)

INK = "#23262c"

# ---------- playable games ----------
def hold():
    parts = [
        P([ell(.5, .76, .4, .12), rrect(.1, .62, .8, .14)], "#5b6270", "metal"),
        P(ell(.5, .62, .4, .12), "#a4adb9", "metal", z=.01),
        P(annulus(.5, .61, .33, .3, sy=.3), "#ffb02e", "ui", unlit=True),
        P([ell(.5 + .36*np.cos(a), .62 + .1*np.sin(a), .012) for a in np.linspace(0, 2*np.pi, 12, endpoint=False)], "#3c4250", "metal", dome=True, z=.012),
        P([rrect(.27, .42, .46, .17), ell(.5, .59, .23, .07)], "#a51d2a", "plain", z=.02),
        P(ell(.5, .42, .23, .07), "#e5333f", "ui", dome=True, z=.05),
        P(ell(.42, .4, .09, .022, a=-.05), "#ffffff", "shine", a=.9),
        P(rrect(.66, .14, .26, .14, .03), "#1b1e24", "plain", z=.01),
        T("47.3", .79, .21, .075, "#ff5a4f", "plain", unlit=True),
    ]
    return item("hold", parts)

def orbit():
    a = -.32
    parts = [
        P(band(.48, .54, .45, .34, .28, a, np.pi, 2*np.pi), "#e9d7a8", "plain", bw=.01, h=.008),
        P(ell(.48, .54, .27), "#e48a46", "plain", dome=True),
        P([rot(ell(.48, .45, .25, .028), a*.5, (.48, .54)), rot(ell(.48, .6, .25, .035), a*.5, (.48, .54))], "#b85d2a", "plain", a=.75, z=.02, h=.004, bw=.006),
        P(rot(ell(.56, .66, .06, .03), a*.5, (.48, .54)), "#c86a33", "plain", a=.8, z=.02, h=.004, bw=.006),
        P(band(.48, .54, .45, .34, .28, a, 0, np.pi), "#f3e4ba", "plain", z=.05, bw=.01, h=.008),
        P(ell(.39, .43, .08, .05, a=-.6), "#ffffff", "shine", a=.6),
        P(ell(.84, .2, .075), "#cfd3da", "stone", dome=True),
        P([ell(.82, .18, .018), ell(.86, .23, .012)], "#9aa0aa", "groove"),
        P([ell(.15, .18, .012), ell(.1, .78, .01), ell(.88, .86, .012)], "#fff3c4", "plain", unlit=True),
    ]
    return item("orbit", parts)

def sprout():
    parts = [
        P(rrect(.485, .2, .03, .42, .015), "#3f7a33", "leaf", bw=.012),
        P(ell(.33, .4, .17, .065, a=-.55), "#4c9a3c", "plain", dome=True),
        P(ell(.68, .32, .18, .07, a=.55), "#5cae47", "plain", dome=True),
        P(ell(.38, .2, .12, .05, a=-1.0), "#67b852", "plain", dome=True),
        P(ell(.62, .12, .1, .045, a=1.0), "#4c9a3c", "plain", dome=True),
        P([stroke(np.array([[.2, .49], [.45, .32]]), .008), stroke(np.array([[.82, .41], [.54, .24]]), .008)], "#2f5e28", "groove"),
        P(poly((.27, .62), (.73, .62), (.66, .94), (.34, .94)), "#c4653d", "plain", bw=.03),
        P(rrect(.23, .56, .54, .1, .025), "#d97a4e", "plain", z=.015, bw=.02),
        P(ell(.5, .575, .22, .025), "#4a3020", "plain", z=.02, h=.004, bw=.006),
        P(rrect(.27, .58, .1, .03, .01), "#ffffff", "shine", a=.35),
    ]
    return item("sprout", parts)

def dots():
    r = np.random.default_rng(5)
    pts = [(.2 + r.uniform(0, .6), .22 + r.uniform(0, .42)) for _ in range(40)]
    parts = [
        P(ell(.5, .9, .2, .035), "#4f5560", "metal"),
        P(rrect(.43, .74, .14, .16, .02), "#6b7280", "metal"),
        P(rrect(.08, .12, .84, .64, .06), "#2b2f37", "plain", bw=.03),
        P(rrect(.13, .17, .74, .54, .03), "#0e1517", "glass", z=.005),
        P([ell(x, y, .014 + r.uniform(0, .012)) for x, y in pts[6:]], "#e8f2f0", "plain", unlit=True),
        P([ell(x, y, .02) for x, y in pts[:6]], "#ff7a45", "plain", unlit=True),
        P(rrect(.13, .67, .3, .025, .01), "#ff7a45", "plain", unlit=True),
        P(poly((.13, .17), (.5, .17), (.13, .45)), "#ffffff", "shine", a=.12),
    ]
    return item("dots", parts)

def elevator():
    parts = [
        P(rrect(.17, .06, .66, .9, .03), "#7d8590", "metal", bw=.03),
        P(rrect(.22, .2, .56, .74, .01), "#3b4048", "plain", z=-.01, h=.004),
        P(rrect(.225, .205, .27, .73, .008), "#c3c9d0", "metal", z=.005),
        P(rrect(.505, .205, .27, .73, .008), "#cbd1d8", "metal", z=.005),
        P(ell(.6, .5, .13, .045, a=-.35), "#4f9a3e", "plain", dome=True, z=.02),
        P(ell(.62, .62, .11, .04, a=.3), "#64b04d", "plain", dome=True, z=.02),
        P(rrect(.35, .085, .3, .085, .02), "#16191e", "plain", z=.02),
        T("12", .54, .128, .06, "#ff5a4f", "plain", unlit=True),
        P(poly((.4, .145), (.43, .105), (.46, .145)), "#ff5a4f", "plain", unlit=True),
        P(rrect(.86, .42, .09, .2, .025), "#8d949e", "metal"),
        P(ell(.905, .48, .025), "#ff5a4f", "ui", dome=True, unlit=True),
        P(ell(.905, .56, .025), "#e9ecef", "ui", dome=True),
    ]
    return item("elevator", parts)

def clock():
    ticks = []
    for k in range(12):
        a = k/12*2*np.pi
        ticks.append(rot(rrect(.49, .32, .02, .055 if k % 3 == 0 else .035, .005), a, (.5, .58)))
    parts = [
        P(rot(rrect(.72, .17, .09, .07, .02), .7, (.765, .205)), "#8d949e", "metal"),
        P(rrect(.46, .12, .08, .1, .01), "#8d949e", "metal"),
        P(rrect(.41, .05, .18, .08, .03), "#b3bac3", "metal", z=.01),
        P(ell(.5, .58, .37), "#b9c0c8", "metal", bw=.04),
        P(ell(.5, .58, .3), "#f5f2ea", "plain", z=.01, h=.004, bw=.008),
        P(wedge(.5, .58, .27, -np.pi/2, -np.pi/2 + 1.1), "#9b85f0", "plain", a=.35, z=.012, h=.002, bw=.004),
        P(ticks, "#2b2f36", "plain", z=.014, h=.003, bw=.003),
        P(rot(rrect(.488, .36, .024, .24, .01), 1.1, (.5, .58)), "#6c4fe0", "plain", z=.02, h=.006, bw=.006),
        P(ell(.5, .58, .035), "#6c4fe0", "metal", dome=True, z=.025),
        P(ell(.38, .44, .13, .05, a=-.7), "#ffffff", "shine", a=.45),
    ]
    return item("clock", parts)

def plane():
    parts = [
        P([rot(rrect(.06, .66, .16, .025, .012), -.35, (.14, .67)), rot(rrect(.1, .76, .1, .022, .011), -.35, (.15, .77))], "#8ec3f2", "plain", a=.85),
        P(poly((.16, .58), (.92, .18), (.44, .62)), "#f6f4ef", "plain", bw=.015),
        P(poly((.44, .62), (.92, .18), (.5, .8)), "#d8d3c8", "plain", bw=.015),
        P(poly((.44, .62), (.5, .8), (.4, .68)), "#bdb6a8", "plain", bw=.01),
        P(stroke(np.array([[.24, .565], [.86, .225]]), .02), "#3d86e0", "plain", z=.01, h=.004, bw=.005),
        P(stroke(np.array([[.47, .64], [.9, .2]]), .006), "#9a9386", "groove"),
    ]
    return item("plane", parts)

def pixel():
    tiles = []
    odd = None
    for rr in range(4):
        for cc in range(4):
            t = rrect(.1 + cc*.145, .1 + rr*.145, .125, .125, .02)
            if (rr, cc) == (2, 2): odd = t
            else: tiles.append(t)
    parts = [
        P(rrect(.06, .06, .63, .63, .05), "#ece6da", "plain", bw=.02),
        P(tiles, "#dd9b2e", "plain", z=.01, bw=.01, h=.008),
        P(odd, "#f0b85a", "plain", z=.01, bw=.01, h=.008),
        P(rot(rrect(.76, .72, .1, .26, .04), -.75, (.81, .85)), "#5a3a26", "wood"),
        P(rot(rrect(.745, .66, .08, .08, .015), -.75, (.785, .7)), "#8d949e", "metal"),
        P(ell(.58, .55, .23), "#2b2f36", "metal", bw=.03),
        P(ell(.58, .55, .185), "#f0b85a", "glass", a=.55, z=.01),
        P(ell(.5, .47, .07, .04, a=-.7), "#ffffff", "shine", a=.8),
    ]
    return item("pixel", parts)

def rain():
    parts = [
        P(rrect(.08, .06, .84, .88, .05), "#2c3a52", "plain", bw=.02),
        P([rrect(.08 + k*.084, .82, .084, .06) for k in range(0, 10, 2)], "#eef1f6", "plain", z=.005, h=.004, bw=.004),
        P([rrect(.08 + k*.084, .82, .084, .06) for k in range(1, 10, 2)], "#1a2232", "plain", z=.005, h=.004, bw=.004),
        P([stroke(np.array([[x, .08], [x + .005, y]]), .012) for x, y in [(.26, .3), (.74, .4)]], "#8fb4e0", "plain", a=.5),
        P([drop(.26, .4, .06), drop(.74, .5, .055)], "#a9cdf2", "glass", a=.8, dome=True, z=.01),
        P(drop(.5, .6, .11, tip=2.0), "#3fb6d0", "glass", a=.9, dome=True, z=.02),
        P([ell(.46, .58, .025, .04, a=.3), ell(.23, .4, .01, .018), ell(.71, .5, .01, .018)], "#ffffff", "shine", a=.9),
        P([ell(.16, .2, .012), ell(.84, .16, .01), ell(.62, .24, .009), ell(.36, .72, .011)], "#cfe3ff", "glass", a=.7, dome=True),
    ]
    return item("rain", parts)

# ---------- planned games ----------
def line():
    xs = np.linspace(.1, .9, 60)
    wob = np.stack([xs, .3 + .025*np.sin(xs*17) + .012*np.sin(xs*41)], 1)
    ruler = [
        P(rrect(.06, .44, .88, .18, .02), "#e8c35a", "wood", bw=.015),
        P([rrect(.1 + k*.04, .44, .008, .07 if k % 5 == 0 else .04) for k in range(21)], "#6b4f1d", "groove"),
    ]
    pencil = [
        P(rrect(.18, .74, .56, .1, .01), "#f2b632", "plain", bw=.02),
        P(rrect(.18, .79, .56, .05, .01), "#d99a20", "plain", z=.002, h=.004),
        P(poly((.18, .74), (.06, .79), (.18, .84)), "#ecc9a0", "wood", bw=.01),
        P(poly((.1, .77), (.06, .79), (.1, .81)), "#2b2f36", "plain", z=.005),
        P(rrect(.74, .735, .07, .11, .01), "#b9c0c8", "metal"),
        P(rrect(.81, .735, .09, .11, .03), "#e88aa0", "plain"),
    ]
    pencil = transform(pencil, a=-.28, c=(.5, .79), dy=-.02)
    parts = [P(stroke(wob, .035), "#6c4fe0", "plain", h=.004, bw=.006)] + ruler + pencil
    return item("line", parts)

def stack():
    handle = stroke(arc(.66, .38, .06, -1.3, 1.3), .03)
    parts = [
        P(rrect(.14, .74, .72, .15, .02), "#3466b0", "cloth", bw=.02),
        P(rrect(.17, .76, .66, .05, .01), "#f3ecdc", "plain", z=.005, h=.004, bw=.004),
        P(rot(rrect(.2, .58, .6, .15, .02), .05, (.5, .65)), "#c8443b", "cloth", z=.01, bw=.02),
        P(rot(rrect(.23, .6, .54, .05, .01), .05, (.5, .65)), "#f3ecdc", "plain", z=.015, h=.004, bw=.004),
        P(handle, "#ece7de", "plain", z=.01, bw=.012),
        P(rrect(.36, .32, .27, .26, .04), "#f0ece4", "plain", z=.02, bw=.03),
        P(rrect(.36, .38, .27, .06), "#2a9d8f", "plain", z=.025, h=.004, bw=.004),
        P(ell(.49, .22, .1), "#d93a3d", "plain", dome=True, z=.03),
        P(rrect(.485, .08, .015, .07, .007), "#6b4a2b", "wood"),
        P(ell(.55, .1, .05, .022, a=-.4), "#5c9a4a", "plain", dome=True),
        P(ell(.45, .18, .03, .02, a=-.6), "#ffffff", "shine", a=.8),
    ]
    return item("stack", parts)

def beat():
    pads = []
    for k in range(4):
        x, y = .19 + (k % 2)*.32, .3 + (k//2)*.27
        pads.append((x, y))
    parts = [
        P(ell(.66, .43, .17, .14), "#8b6cf0", "glow", a=.6),
        P(rrect(.11, .2, .78, .62, .08), "#262a31", "plain", bw=.03),
        P([rrect(x, y, .28, .22, .04) for (x, y) in pads[:1] + pads[2:]], "#5a606c", "ui", z=.015),
        P(rrect(*pads[1], .28, .22, .04), "#8b6cf0", "ui", z=.01, unlit=True),
        P([stroke(arc(.5, .51, .46, -.5, .5), .025), stroke(arc(.5, .51, .46, np.pi - .5, np.pi + .5), .025)], "#8b6cf0", "plain"),
        P([ell(.18 + k*.064, .12, .012, .03 + .02*((k*7) % 3)) for k in range(11)], "#8b6cf0", "plain", unlit=True),
    ]
    return item("beat", parts)

def pole():
    broom = [
        P(rrect(.475, .2, .05, .62, .02), "#b07a45", "wood", bw=.012),
        P(poly((.33, .02), (.67, .02), (.6, .22), (.4, .22)), "#e2c065", "cloth", bw=.02),
        P([stroke(np.array([[.38 + k*.04, .03], [.42 + k*.03, .2]]), .008) for k in range(7)], "#a88a3a", "groove"),
        P(rrect(.38, .19, .24, .05, .015), "#c8443b", "plain", z=.01),
    ]
    broom = transform(broom, a=.14, c=(.5, .82))
    parts = [
        P([stroke(arc(.5, .82, .36, -2.6, -2.0), .02), stroke(arc(.5, .82, .36, -1.1, -.5), .02)], "#e0603a", "plain", a=.8),
    ] + broom + [
        P(rrect(.42, .8, .16, .2, .08), "#f0c6a0", "plain", dome=True),
        P(rrect(.445, .815, .11, .07, .035), "#f9e2d2", "plain", z=.01, h=.004, bw=.006),
    ]
    return item("pole", parts)

def mix():
    pal = chaikin(poly((.06, .52), (.2, .3), (.5, .24), (.82, .32), (.94, .52), (.86, .74), (.6, .82), (.44, .72), (.3, .86), (.12, .8)), 3)
    parts = [
        P(pal, "#d6ab72", "wood", bw=.03),
        P(ell(.3, .62, .05), "#7a5634", "groove"),
        P(ell(.28, .44, .07, .055), "#2fb3c9", "plain", dome=True, z=.01),
        P(ell(.48, .36, .07, .055), "#d6418e", "plain", dome=True, z=.01),
        P(ell(.7, .42, .07, .055), "#f2c230", "plain", dome=True, z=.01),
        P(ell(.6, .63, .12, .07, a=.2), "#e2546f", "plain", dome=True, z=.01),
        P([ell(.26, .42, .02, .012), ell(.46, .34, .02, .012), ell(.68, .4, .02, .012), ell(.56, .6, .03, .015)], "#ffffff", "shine", a=.8),
        P(rot(rrect(.56, .2, .05, .5, .02), .7, (.585, .45)), "#7a4a2a", "wood", z=.03),
        P(rot(rrect(.555, .64, .06, .07, .01), .7, (.585, .45)), "#b9c0c8", "metal", z=.03),
        P(rot(poly((.56, .71), (.61, .71), (.585, .82)), .7, (.585, .45)), "#e2546f", "plain", z=.03),
    ]
    return item("mix", parts)

def ants():
    legs = []
    for x0, s in [(.42, -1), (.5, -1), (.58, -1), (.42, 1), (.5, 1), (.58, 1)]:
        legs.append(stroke(np.array([[x0, .6], [x0 + .05*np.sign(x0 - .5 + .001)*(1 if x0 != .5 else 0) - .03, .6 + .14*s*-1 if False else .6 + .14]]), .018))
    legs = [stroke(np.array([[x, .6], [x + dx, .7], [x + dx*1.6, .8]]), .018) for x, dx in [(.4, -.06), (.5, 0), (.58, .06)]]
    legs += [stroke(np.array([[x, .58], [x + dx, .5], [x + dx*1.5, .44]]), .016) for x, dx in [(.4, -.07), (.5, -.01), (.58, .05)]]
    parts = [
        P(legs, "#2a2420", "plain", bw=.006),
        P([stroke(np.array([[.8, .5], [.86, .38], [.94, .34]]), .014), stroke(np.array([[.8, .52], [.9, .46], [.96, .48]]), .014)], "#2a2420", "plain", bw=.005),
        P(ell(.27, .6, .14, .1), "#3a2c24", "plain", dome=True),
        P(ell(.5, .58, .08, .06), "#3e3028", "plain", dome=True),
        P(ell(.72, .54, .09, .08), "#3a2c24", "plain", dome=True),
        P(ell(.76, .51, .018), "#f4f1ea", "plain", z=.03),
        P(chaikin(poly((.2, .44), (.32, .28), (.46, .3), (.5, .42), (.38, .5), (.24, .5)), 2), "#f3d99a", "stone", z=.06, bw=.025),
        P([ell(.24, .56, .04, .02, a=-.4), ell(.68, .5, .03, .015, a=-.5)], "#ffffff", "shine", a=.5),
    ]
    return item("ants", parts)

def shadow():
    house = poly((.12, .46), (.27, .3), (.42, .46), (.42, .62), (.12, .62))
    parts = [
        P(rrect(.04, .14, .54, .58, .04), "#e9e4da", "plain", bw=.02),
        P(house, "#6f7682", "plain", z=.005, h=.004, bw=.006, a=.85),
        P(ell(.66, .9, .2, .045), "#000000", "shadow", a=.25),
        P(rrect(.62, .7, .08, .2, .01), "#8d949e", "metal"),
        P(poly((.48, .52), (.66, .42), (.84, .52), (.66, .62)), "#7fb2ee", "plain", z=.02, bw=.01),
        P(poly((.48, .52), (.66, .62), (.66, .8), (.48, .7)), "#3f80cf", "plain", z=.02, bw=.01),
        P(poly((.84, .52), (.66, .62), (.66, .8), (.84, .7)), "#2a62a8", "plain", z=.02, bw=.01),
        P(poly((.6, .46), (.66, .3), (.72, .46)), "#a9cbf5", "plain", z=.03, bw=.01),
        P(poly((.86, .06), (.98, .14), (.92, .24), (.8, .16)), "#2b2f36", "plain"),
        P(ell(.86, .2, .05, .03, a=.6), "#fff3c4", "plain", unlit=True, z=.01),
    ]
    return item("shadow", parts)

def knot():
    Pn = [(.16, .22), (.82, .16), (.88, .7), (.2, .8), (.5, .1), (.48, .9), (.36, .48), (.66, .5)]
    E = [(0, 2), (1, 3), (4, 5), (6, 1), (7, 3), (0, 7), (2, 4), (5, 6)]
    dark = [stroke(np.array([Pn[a], Pn[b]]), .022) for k, (a, b) in enumerate(E) if k % 3]
    teal = [stroke(np.array([Pn[a], Pn[b]]), .026) for k, (a, b) in enumerate(E) if not k % 3]
    parts = [
        P(dark, "#3a3f48", "plain", bw=.008),
        P(teal, "#2a9d8f", "plain", bw=.008, z=.005),
        P([ell(x, y, .055) for i, (x, y) in enumerate(Pn) if i != 7], "#f4f2ec", "plain", dome=True, z=.02),
        P(ell(*Pn[7], .065), "#2a9d8f", "plain", dome=True, z=.025),
        P(ell(Pn[7][0] - .02, Pn[7][1] - .025, .02, .012), "#ffffff", "shine", a=.8),
    ]
    return item("knot", parts)

def traffic():
    parts = [
        P(ell(.5, .95, .16, .03), "#5b6270", "metal"),
        P(rrect(.465, .76, .07, .2, .01), "#7d8590", "metal"),
        P(rrect(.32, .04, .36, .76, .07), "#2a2e36", "plain", bw=.03),
        P([poly((.34, .1 + k*.23), (.66, .1 + k*.23), (.62, .17 + k*.23), (.38, .17 + k*.23)) for k in range(3)], "#1b1e24", "plain", z=.03, bw=.01),
        P(ell(.5, .2, .085), "#5a2626", "glass", dome=True, z=.01),
        P(ell(.5, .43, .085), "#5a4a1e", "glass", dome=True, z=.01),
        P(ell(.5, .66, .16), "#3fdc7a", "glow", a=.7),
        P(ell(.5, .66, .085), "#46e07f", "glass", dome=True, z=.01, unlit=True),
        P([ell(.47, .17, .025, .015), ell(.47, .4, .025, .015), ell(.47, .63, .025, .015)], "#ffffff", "shine", a=.7),
    ]
    return item("traffic", parts)

def tones():
    whites = [rrect(.08 + k*.12, .5, .11, .4, .02) for k in range(7)]
    blacks = [rrect(.15 + k*.12, .5, .07, .24, .015) for k in (0, 1, 3, 4, 5)]
    parts = [
        P(rrect(.05, .42, .9, .5, .04), "#2a2e36", "plain", bw=.02),
        P(whites, "#f5f2ea", "plain", z=.01, bw=.012),
        P(rrect(.44, .5, .11, .4, .02), "#c9b8ff", "plain", z=.012, bw=.012),
        P(blacks, "#1e2127", "plain", z=.03, bw=.012),
        P(rrect(.6, .06, .03, .28, .012), "#6c4fe0", "plain", z=.01),
        P(chaikin(poly((.63, .06), (.75, .12), (.78, .22), (.68, .16), (.63, .14)), 2), "#6c4fe0", "plain", z=.01),
        P(ell(.56, .34, .065, .05, a=-.4), "#6c4fe0", "plain", dome=True, z=.02),
        P([ell(.26, .3, .03), ell(.36, .22, .03)], "#9b85f0", "plain", dome=True),
    ]
    return item("tones", parts)

def bubbles():
    bub, pops = [], []
    for rr in range(4):
        for cc in range(4):
            x, y = .2 + cc*.2 + (rr % 2)*.0, .2 + rr*.2
            (pops if (rr, cc) in [(1, 2), (3, 0)] else bub).append((x, y))
    parts = [
        P(rot(rrect(.06, .06, .88, .88, .05), -.06), "#cfe2ee", "glass", a=.55, bw=.015),
        P([chaikin(poly((x - .06, y), (x - .02, y - .04), (x + .02, y + .02), (x + .06, y - .03), (x + .04, y + .04), (x - .04, y + .04)), 1) for x, y in pops], "#b5cde0", "plain", a=.8, z=.005, h=.004, bw=.006),
        P([ell(x, y, .075) for x, y in bub], "#d8ebf6", "glass", a=.8, dome=True, z=.01),
        P([ell(x - .025, y - .03, .025, .014, a=-.6) for x, y in bub], "#ffffff", "shine", a=.9),
    ]
    return item("bubbles", parts)

def tea():
    L = [(.33, .12), (.32, .22), (.37, .38), (.42, .5), (.42, .56), (.36, .7), (.35, .82)]
    glass = chaikin(np.array(L + [(1 - x, y) for x, y in reversed(L)]), 3)
    Lt = [(.355, .3), (.38, .4), (.43, .5), (.43, .56), (.375, .7), (.365, .8)]
    liq = chaikin(np.array(Lt + [(1 - x, y) for x, y in reversed(Lt)]), 3)
    parts = [
        P(ell(.5, .87, .4, .09), "#b8323a", "plain", bw=.02),
        P(ell(.5, .85, .32, .06), "#d84a4a", "plain", z=.008, bw=.01),
        P(annulus(.5, .865, .37, .35, sy=.22), "#f4e9d0", "plain", z=.01, h=.003, bw=.004),
        P(glass, "#e3f1f8", "glass", a=.3, z=.005),
        P(liq, "#8e2412", "liquid", z=.012),
        P(ell(.5, .12, .17, .025), "#e3f1f8", "glass", a=.5, z=.02),
        P(rot(rrect(.6, .02, .025, .32, .012), .35, (.62, .2)), "#c0c6cc", "metal", z=.025),
        P(stroke(np.array([[.37, .26], [.4, .42], [.39, .5]]), .02), "#ffffff", "shine", a=.6),
        P([rrect(.78, .7, .12, .12, .015), rot(rrect(.8, .58, .11, .11, .015), .3, (.85, .63))], "#f7f5f0", "plain", bw=.015),
    ]
    return item("tea", parts)

def gull():
    parts = [
        P(annulus(.78, .74, .14, .065), "#c98a3e", "plain", dome=False, bw=.04, h=.03),
        P([ell(.78 + .1*np.cos(a), .74 + .1*np.sin(a), .012, .006, a=a + 1.2) for a in np.linspace(0, 2*np.pi, 14, endpoint=False)], "#f6e6c0", "plain", z=.035, h=.004, bw=.004),
        P(chaikin(poly((.38, .44), (.2, .18), (.04, .14), (.18, .3), (.3, .5)), 2), "#c7ccd3", "cloth"),
        P(chaikin(poly((.04, .14), (.12, .16), (.16, .24), (.08, .2)), 1), "#2b2f36", "plain", z=.005),
        P(ell(.46, .52, .2, .1, a=-.15), "#f4f4f2", "plain", dome=True),
        P(ell(.66, .42, .085), "#f6f6f4", "plain", dome=True, z=.01),
        P(poly((.73, .43), (.86, .44), (.73, .47)), "#f2b23a", "plain", z=.02),
        P(ell(.68, .4, .012), "#1d1f24", "plain", z=.03),
        P(chaikin(poly((.42, .48), (.6, .2), (.82, .08), (.7, .28), (.52, .52)), 2), "#d5d9de", "cloth", z=.03),
        P(chaikin(poly((.82, .08), (.76, .14), (.72, .2), (.78, .16)), 1), "#2b2f36", "plain", z=.035),
        P(poly((.28, .54), (.18, .5), (.2, .58)), "#c7ccd3", "plain"),
    ]
    return item("gull", parts)

def park():
    car = [
        P(rrect(.3, .18, .4, .7, .13), "#e3a13a", "plain", dome=False, bw=.06, h=.05),
        P(rrect(.36, .34, .28, .14, .05), "#1d2733", "glass", z=.04),
        P(rrect(.37, .66, .26, .1, .04), "#1d2733", "glass", z=.04),
        P(rrect(.37, .48, .26, .18, .03), "#e9ae4c", "plain", z=.045, bw=.02, h=.01),
        P([ell(.36, .22, .035, .02), ell(.64, .22, .035, .02)], "#fff6c8", "plain", unlit=True, z=.05),
        P([ell(.37, .85, .03, .015), ell(.63, .85, .03, .015)], "#ff4d4d", "plain", unlit=True, z=.05),
        P([rrect(.26, .4, .05, .04, .015), rrect(.69, .4, .05, .04, .015)], "#c98a2a", "plain", z=.03),
        P(ell(.44, .38, .05, .02, a=-.4), "#ffffff", "shine", a=.6),
    ]
    car = transform(car, a=-.32, c=(.56, .56), s=.9, dx=.06)
    parts = [
        P(rrect(.06, .06, .26, .26, .05), "#2f6fd6", "ui", bw=.02),
        T("P", .19, .19, .2, "#ffffff", "plain", z=.01, h=.006, bw=.006),
    ] + car
    return item("park", parts)

def zoom():
    parts = [
        P(rot(rrect(.66, .64, .11, .32, .045), -.75, (.72, .8)), "#4a2e20", "wood"),
        P(rot(rrect(.645, .58, .09, .09, .015), -.75, (.69, .625)), "#b9c0c8", "metal"),
        P(ell(.44, .42, .34), "#2b2f36", "metal", bw=.035),
        P(ell(.44, .42, .28), "#f4c4d0", "glass", a=.75, z=.01),
        T("?", .44, .43, .32, "#c43d63", "plain", z=.02, h=.01, bw=.01),
        P(ell(.33, .3, .09, .05, a=-.7), "#ffffff", "shine", a=.8),
    ]
    return item("zoom", parts)

def skip():
    parts = [
        P(ell(.5, .66, .46, .26), "#3f86b8", "liquid", bw=.02),
        P(annulus(.28, .74, .14, .11, sy=.32), "#d9ecf8", "plain", z=.005, h=.003, bw=.004),
        P(annulus(.5, .62, .1, .078, sy=.32), "#d9ecf8", "plain", z=.005, h=.003, bw=.004),
        P(annulus(.68, .54, .07, .052, sy=.32), "#d9ecf8", "plain", z=.005, h=.003, bw=.004),
        P([ell(.62, .42, .012), ell(.68, .38, .01), ell(.74, .41, .011)], "#d9ecf8", "glass", dome=True, a=.9),
        P(ell(.82, .32, .1, .045, a=-.2), "#8d9198", "stone", dome=True, z=.02),
        P(ell(.79, .3, .035, .012, a=-.2), "#ffffff", "shine", a=.6),
    ]
    return item("skip", parts)

def domino():
    def tile(cx, cy, a, accent=False):
        x, y = cx - .09, cy - .26
        pips = [(.045, .07), (.135, .16), (.09, .37), (.045, .44), (.135, .44)]
        ps = [
            P(rrect(x, y, .18, .52, .03), "#c94a3a" if accent else "#24272e", "plain", bw=.02),
            P(rrect(x + .02, y + .255, .14, .01), "#000000", "groove"),
            P([ell(x + px, y + py, .018) for px, py in pips], "#f4f1ea", "plain", dome=True, z=.01),
        ]
        return transform(ps, a=a, c=(cx, cy + .26))
    parts = tile(.3, .56, -.75) + tile(.47, .52, -.38) + tile(.64, .48, 0, True) + tile(.84, .48, 0)
    return item("domino", parts)

def sock():
    def one(dx, dy, a, base, stripe, dots=False):
        shape = chaikin(poly((.32, .08), (.56, .08), (.56, .58), (.76, .7), (.78, .86), (.64, .92), (.36, .82), (.3, .62)), 3)
        ps = [P(shape, base, "cloth", bw=.03),
              P(rrect(.31, .08, .26, .1, .02), stripe, "cloth", z=.01, bw=.01),
              P(rrect(.31, .22, .26, .04), stripe, "cloth", z=.01, bw=.008),
              P(chaikin(poly((.62, .8), (.78, .8), (.74, .9), (.62, .92)), 2), stripe, "cloth", z=.008, bw=.01)]
        if dots:
            ps.append(P([ell(.38 + (k % 3)*.07, .34 + (k//3)*.08, .015) for k in range(9)], stripe, "cloth", z=.01, bw=.006))
        return transform(ps, a=a, c=(.5, .5), s=.86, dx=dx, dy=dy)
    parts = one(-.16, .0, -.25, "#9aa3b0", "#eef0f3", dots=True) + one(.14, .04, .2, "#2a9d8f", "#f4ead2")
    return item("sock", parts)

def wheel():
    cols = ["#e85d4a", "#f4f1ea", "#3a86d6", "#f4f1ea", "#f2c230", "#f4f1ea", "#2a9d8f", "#f4f1ea"]
    parts = [
        P(poly((.44, .82), (.56, .82), (.64, .96), (.36, .96)), "#6b7280", "metal"),
        P(ell(.5, .5, .42), "#2a2e36", "plain", bw=.03),
    ]
    for k in range(8):
        parts.append(P(wedge(.5, .5, .35, k*np.pi/4 + .1, (k + 1)*np.pi/4 + .1), cols[k], "plain", z=.01, bw=.012, h=.006))
    parts += [
        P([ell(.5 + .385*np.cos(a), .5 + .385*np.sin(a), .016) for a in np.linspace(0, 2*np.pi, 16, endpoint=False)], "#ffe39a", "plain", unlit=True, z=.02),
        P(ell(.5, .5, .06), "#b9c0c8", "metal", dome=True, z=.03),
        P(poly((.42, .02), (.58, .02), (.5, .16)), "#e5333f", "plain", z=.05, bw=.015),
        P(ell(.36, .32, .12, .05, a=-.7), "#ffffff", "shine", a=.25),
    ]
    return item("wheel", parts)

def moth():
    parts = [
        P(ell(.5, .5, .4), "#ffe7a3", "glow", a=.55),
        P(chaikin(poly((.5, .44), (.3, .14), (.08, .14), (.06, .34), (.22, .5)), 3), "#cbb894", "cloth", bw=.02),
        P(mirror(chaikin(poly((.5, .44), (.3, .14), (.08, .14), (.06, .34), (.22, .5)), 3)), "#cbb894", "cloth", bw=.02),
        P(chaikin(poly((.5, .52), (.24, .56), (.16, .76), (.3, .84), (.46, .66)), 3), "#b09d78", "cloth", bw=.02),
        P(mirror(chaikin(poly((.5, .52), (.24, .56), (.16, .76), (.3, .84), (.46, .66)), 3)), "#b09d78", "cloth", bw=.02),
        P([ell(.22, .3, .06), ell(.78, .3, .06)], "#8b6cf0", "plain", dome=True, z=.01),
        P([ell(.22, .3, .025), ell(.78, .3, .025)], "#1e2230", "plain", z=.02),
        P(ell(.5, .52, .05, .22), "#7c6b50", "cloth", dome=True, z=.03),
        P([stroke(np.array([[.48, .3], [.42, .16], [.36, .1]]), .012), stroke(np.array([[.52, .3], [.58, .16], [.64, .1]]), .012)], "#5a4c38", "plain", z=.02),
    ]
    return item("moth", parts)

ITEMS = [hold, orbit, sprout, dots, elevator, clock, plane, pixel, rain,
         line, stack, beat, pole, mix, ants, shadow, knot, traffic, tones, bubbles,
         tea, gull, park, zoom, skip, domino, sock, wheel, moth]
