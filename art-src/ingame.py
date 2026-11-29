from art2d import *
from design import leaf, stroke, annulus, arc, drop

def icon(slug, parts, size=(1, 1)):
    return dict(slug=slug, kind="icon", size=size, parts=parts)

# ---------------- Leave It Alone: the plant, stage by stage ----------------
def pot():
    return [
        P(poly((.3, .7), (.7, .7), (.64, .96), (.36, .96)), "#c4653d", "plain", bw=.03),
        P(rrect(.26, .65, .48, .08, .02), "#d97a4e", "plain", z=.015, bw=.02),
        P(ell(.5, .665, .2, .022), "#4a3020", "plain", z=.02, h=.004, bw=.006),
    ]

def flower(cx, cy, r, n=8, open_=1.0):
    pet = [rot(ell(cx, cy - r*.62*open_, r*.32, r*.55), k*2*np.pi/n, (cx, cy)) for k in range(n)]
    return [P(pet, "#f2a7b8", "plain", dome=True, z=.02), P(ell(cx, cy, r*.3), "#f2c230", "plain", dome=True, z=.03)]

def stage(i):
    def f():
        stem_top = [.64, .6, .5, .38, .26, .2, .14][i]
        parts = []
        if i == 0:
            parts = pot() + [P(ell(.5, .645, .04, .03), "#b48a5a", "plain", dome=True, z=.03)]
            return icon(f"plant-{i}", parts)
        parts.append(P(rrect(.488, stem_top, .024, .67 - stem_top, .012), "#3f7a33", "plain", bw=.01))
        L = []
        if i == 1:
            L = [leaf(.5, stem_top + .01, np.pi + .5, .09, .03), leaf(.5, stem_top + .01, -.5, .09, .03)]
        else:
            n = min(6, 2 + (i - 1)*1)
            span = .62 - stem_top
            for k in range(n):
                y = .6 - (k + .5)*span/(n + .5)
                side = k % 2
                ln = .2 + .1*min(1, i/4) - k*.012
                L.append(leaf(.5, y, (np.pi + .45) if side == 0 else -.45, ln, ln*.24))
            L.append(leaf(.5, stem_top + .01, -np.pi/2 - .3, .08, .025))
        parts.append(P(L, "#4c9a3c", "plain", dome=True))
        if i == 4:
            parts.append(P(ell(.5, stem_top - .03, .03, .045), "#7aa860", "plain", dome=True, z=.02))
        if i >= 5:
            parts += flower(.5, stem_top - .04, .07 if i == 5 else .1, open_=.8 if i == 5 else 1)
        return icon(f"plant-{i}", parts + pot())
    return f

# ---------------- Elevator (scene 400x300 -> size 4/3 x 1) ----------------
U = 1/300
def S_(x, y): return (x*U, y*U)
EW = (4/3, 1)

def elv_frame():
    parts = [
        P(rrect(50*U, 48*U, 160*U, 232*U, .01), "#8d949e", "metal", bw=.02),
        P(rrect(58*U, 56*U, 144*U, 222*U, .005), "#3b4048", "plain", z=-.01),
        P(poly(S_(70, 270), S_(116, 214), S_(144, 214), S_(190, 270)), "#6b7280", "plain"),
        P(rrect(116*U, 92*U, 28*U, 122*U), "#8d949e", "plain"),
        P(rrect(224*U, 140*U, 16*U, 40*U, .01), "#8d949e", "metal"),
        P([ell(232*U, 152*U, 4*U), ell(232*U, 168*U, 4*U)], "#e9ecef", "ui", dome=True, z=.01),
        P(rrect(10*U, 280*U, 380*U, 3*U), "#555a63", "groove"),
    ]
    return dict(slug="elv-frame", kind="icon", size=EW, parts=parts)

def elv_door(side):
    def f():
        x = 52 if side == "l" else 130
        parts = [P(rrect(x*U, 50*U, 78*U, 228*U), "#c3c9d0", "metal", bw=.008),
                 P(rrect((x + (66 if side == "l" else 8))*U, 150*U, 4*U, 30*U, .006), "#555a63", "groove")]
        return dict(slug=f"elv-door-{side}", kind="icon", size=EW, parts=parts)
    return f

def stranger(mood):
    def f():
        hx, hy = 300*U, 120*U
        parts = [
            P(chaikin(poly(S_(264, 282), S_(266, 196), S_(278, 154), S_(300, 140), S_(322, 154), S_(334, 196), S_(336, 282)), 2), "#7a8ba8", "cloth", bw=.02),
            P(rrect(296*U, 138*U, 8*U, 16*U, .01), "#f1d3b8", "plain"),
            P(ell(hx, hy, 22*U, 24*U), "#f1d3b8", "plain", dome=True),
            P(chaikin(poly(S_(278, 112), S_(284, 96), S_(300, 92), S_(318, 98), S_(322, 114), S_(312, 104), S_(292, 104)), 2), "#5a4636", "plain", z=.01),
            # plant held in front
            P(rrect(340*U, 120*U, 4*U, 100*U, .006), "#3f7a33", "plain", z=.03),
            P([leaf(342*U, 160*U, -.35, 50*U, 12*U), leaf(342*U, 140*U, -1.0, 46*U, 11*U), leaf(342*U, 126*U, -1.9, 40*U, 10*U), leaf(342*U, 182*U, .15, 40*U, 10*U)], "#4c9a3c", "plain", dome=True, z=.035),
            P(poly(S_(318, 214), S_(366, 214), S_(360, 250), S_(324, 250)), "#c4653d", "plain", z=.04, bw=.012),
            P([rrect(308*U, 222*U, 16*U, 12*U, .02), rrect(360*U, 222*U, 16*U, 12*U, .02)], "#f1d3b8", "plain", z=.045),
        ]
        # face: eyes and mouth are inked straight on
        ey = hy - 2*U
        if mood == "laugh":
            eyes = [stroke(arc(hx - 8*U, ey + 2*U, 4*U, np.pi + .3, 2*np.pi - .3), 2.2*U), stroke(arc(hx + 8*U, ey + 2*U, 4*U, np.pi + .3, 2*np.pi - .3), 2.2*U)]
        else:
            eyes = [ell(hx - 8*U, ey, 2.4*U), ell(hx + 8*U, ey, 2.4*U)]
        mouth = {
            "comfortable": stroke(arc(hx, hy + 6*U, 7*U, .5, np.pi - .5), 2.2*U),
            "fine": rrect(hx - 6*U, hy + 10*U, 12*U, 2.2*U, .002),
            "uneasy": stroke(arc(hx, hy + 18*U, 8*U, np.pi + .7, 2*np.pi - .7), 2.2*U),
            "unbearable": stroke(np.stack([hx + np.linspace(-8, 8, 20)*U, hy + 11*U + 1.6*U*np.sin(np.linspace(0, 4*np.pi, 20))], 1), 2*U),
            "laugh": chaikin(poly((hx - 8*U, hy + 7*U), (hx + 8*U, hy + 7*U), (hx, hy + 16*U)), 2),
        }[mood]
        parts.append(P(eyes + [mouth], "#000000", "groove"))
        if mood == "unbearable":
            parts.append(P(drop(hx + 20*U, hy - 6*U, 3.4*U), "#bfe3f2", "plain", z=.02))
        return dict(slug=f"elv-stranger-{mood}", kind="icon", size=EW, parts=parts)
    return f

# ---------------- canvas sprites ----------------
def planet():
    a = -.3
    from design import band
    parts = [
        P(band(.5, .5, .48, .37, .26, a, np.pi, 2*np.pi), "#e9d7a8", "plain", bw=.01),
        P(ell(.5, .5, .3), "#e48a46", "plain", dome=True),
        P([rot(ell(.5, .42, .27, .03), a*.5, (.5, .5)), rot(ell(.5, .58, .27, .035), a*.5, (.5, .5))], "#b85d2a", "plain", z=.02, h=.004, bw=.006),
        P(band(.5, .5, .48, .37, .26, a, 0, np.pi), "#f3e4ba", "plain", z=.05, bw=.01),
    ]
    return icon("planet", parts)

def moon():
    parts = [P(ell(.5, .5, .4), "#cfd3da", "stone", dome=True),
             P([ell(.4, .4, .09), ell(.62, .58, .07), ell(.42, .66, .05)], "#b3b8c2", "plain", dome=True, z=-.01)]
    return icon("moon", parts)

def plane():
    parts = [
        P(poly((.06, .56), (.94, .46), (.28, .26)), "#f6f4ef", "plain", bw=.015),
        P(poly((.06, .56), (.94, .46), (.34, .72)), "#d8d3c8", "plain", bw=.015),
        P(poly((.3, .54), (.94, .46), (.42, .62)), "#bdb6a8", "plain", z=.01, bw=.01),
    ]
    return icon("plane", parts)

def raindrop():
    return icon("drop", [P(drop(.5, .62, .28, tip=2.0), "#a9cdf2", "glass", dome=True)])

def big_button():
    parts = [
        P([ell(.5, .78, .44, .14), rrect(.06, .64, .88, .14)], "#5b6270", "metal"),
        P(ell(.5, .64, .44, .14), "#a4adb9", "metal", z=.01),
        P([rrect(.24, .4, .52, .22), ell(.5, .62, .26, .08)], "#a51d2a", "plain", z=.02),
        P(ell(.5, .4, .26, .08), "#e5333f", "ui", dome=True, z=.05),
    ]
    return icon("button", parts)

def stopwatch():
    ticks = [rot(rrect(.49, .27, .02, .06 if k % 3 == 0 else .04, .005), k/12*2*np.pi, (.5, .56)) for k in range(12)]
    parts = [
        P(rot(rrect(.72, .22, .09, .08, .02), .78, (.765, .26)), "#8d949e", "metal"),
        P(rrect(.46, .08, .08, .1, .01), "#8d949e", "metal"),
        P(rrect(.41, .02, .18, .08, .03), "#b3bac3", "metal", z=.01),
        P(ell(.5, .56, .4), "#b9c0c8", "metal", bw=.04),
        P(ell(.5, .56, .33), "#f5f2ea", "plain", z=.01, h=.004, bw=.008),
        P(ticks, "#000000", "groove"),
    ]
    return icon("stopwatch", parts)

ITEMS = [stage(i) for i in range(7)] + [elv_frame, elv_door("l"), elv_door("r")] + \
        [stranger(m) for m in ("comfortable", "fine", "uneasy", "unbearable", "laugh")] + \
        [planet, moon, plane, raindrop, big_button, stopwatch]
