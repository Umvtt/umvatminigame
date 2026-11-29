from art2d import *
from design import stroke, annulus, arc, band, leaf, drop

def icon(slug, parts): return dict(slug=slug, kind="icon", size=(1, 1), parts=parts)

def kite():
    body = poly((.5, .06), (.78, .36), (.5, .74), (.24, .36))
    tail = stroke(np.array([[.5, .74], [.46, .8], [.52, .86], [.46, .92], [.5, .97]]), .012)
    return icon("kite", [P(tail, "#3a3f48", "plain"),
        P([poly((.44, .82), (.52, .8), (.48, .86)), poly((.46, .9), (.54, .88), (.5, .94))], "#e5333f", "cloth", z=.01),
        P(body, "#f2c230", "cloth", bw=.02), P(poly((.5, .06), (.78, .36), (.5, .36)), "#e5333f", "cloth", z=.01),
        P([stroke(np.array([[.5, .08], [.5, .72]]), .01), stroke(np.array([[.27, .36], [.76, .36]]), .01)], "#6b4a2b", "groove")])

def lock():
    return icon("lock", [P(band(.5, .4, .2, .13, 1, 0, np.pi, 2*np.pi), "#b9c0c8", "metal"),
        P([rrect(.3, .38, .07, .08), rrect(.63, .38, .07, .08)], "#b9c0c8", "metal"),
        P(rrect(.24, .44, .52, .46, .06), "#e2b648", "metal", bw=.03),
        P([ell(.5, .62, .045), poly((.48, .64), (.52, .64), (.54, .76), (.46, .76))], "#000000", "groove")])

def ferry():
    return icon("ferry", [
        P(rrect(.6, .26, .08, .14, .01), "#e5333f", "plain"),
        P(rrect(.26, .36, .5, .16, .03), "#f4f1ea", "plain", bw=.015),
        P([rrect(.3 + k*.09, .4, .05, .05, .01) for k in range(5)], "#000000", "groove"),
        P(poly((.08, .52), (.94, .52), (.82, .72), (.16, .72)), "#3a86d6", "plain", bw=.02),
        P(stroke(np.stack([np.linspace(.02, .98, 30), .76 + .02*np.sin(np.linspace(0, 12, 30))], 1), .025), "#8ec3f2", "plain")])

def maze():
    walls = [rrect(.24, .3, .32, .05), rrect(.44, .46, .32, .05), rrect(.24, .62, .3, .05), rrect(.62, .58, .05, .18)]
    return icon("maze", [P(rrect(.1, .14, .8, .76, .05), "#c98a3e", "wood", bw=.03),
        P(rrect(.16, .2, .68, .64, .02), "#f1e2c4", "plain", z=-.01),
        P(walls, "#a86d32", "wood", z=.01, bw=.01), P(ell(.72, .74, .045), "#000000", "groove"),
        P(ell(.3, .76, .05), "#b9c0c8", "metal", dome=True, z=.02)])

def fold():
    return icon("fold", [P(poly((.14, .2), (.86, .2), (.86, .62), (.56, .9), (.14, .9)), "#f4f1ea", "plain", bw=.015),
        P(poly((.86, .62), (.56, .9), (.6, .62)), "#d8d3c8", "plain", z=.01, bw=.01),
        P([ell(.32, .4, .04), ell(.7, .74, .04)], "#e5333f", "plain", z=.005),
        P(stroke(np.array([[.14, .55], [.86, .55]]), .008), "#000000", "groove")])

def hourglass():
    glass = chaikin(poly((.3, .16), (.7, .16), (.54, .5), (.7, .84), (.3, .84), (.46, .5)), 2)
    return icon("hourglass", [P(glass, "#e3f1f8", "glass", a=.5),
        P(chaikin(poly((.38, .3), (.62, .3), (.52, .46), (.48, .46)), 1), "#e2c065", "plain", z=.01),
        P(chaikin(poly((.36, .82), (.5, .66), (.64, .82)), 1), "#e2c065", "plain", z=.01),
        P([rrect(.22, .1, .56, .07, .02), rrect(.22, .83, .56, .07, .02)], "#8a5a30", "wood", z=.02),
        P([rrect(.25, .16, .04, .68), rrect(.71, .16, .04, .68)], "#8a5a30", "wood", z=.015)])

def bridge():
    return icon("bridge", [P(poly((0, .55), (.22, .55), (.26, .95), (0, .95)), "#a4a8ae", "stone"),
        P(poly((.78, .55), (1, .55), (1, .95), (.74, .95)), "#a4a8ae", "stone"),
        P([rrect(.2 + k*.1, .52, .09, .05, .01) for k in range(6)], "#b07a45", "wood", z=.01),
        P([stroke(np.stack([np.linspace(.2, .8, 30), .5 + .06*np.sin(np.linspace(0, np.pi, 30))], 1), .012)], "#6b4a2b", "plain", z=.02),
        P(rrect(.42, .38, .16, .12, .02), "#e5333f", "plain", z=.03), P([ell(.45, .51, .025), ell(.55, .51, .025)], "#3a3f48", "plain", z=.04, dome=True)])

def camera():
    return icon("camera", [P(rrect(.36, .22, .16, .08, .02), "#3a3f48", "plain"),
        P(rrect(.12, .28, .76, .5, .06), "#5b6270", "leather", bw=.03),
        P(ell(.5, .53, .19), "#2b2f36", "metal", z=.01), P(ell(.5, .53, .13), "#3a86d6", "glass", z=.02, dome=True),
        P(rrect(.68, .32, .12, .06, .01), "#f4f1ea", "plain", z=.01)])

def lighthouse():
    return icon("lighthouse", [P(poly((.56, .2), (.98, .08), (.98, .34)), "#fff3c4", "plain", a=.8),
        P(poly((.36, .9), (.64, .9), (.58, .32), (.42, .32)), "#f4f1ea", "plain", bw=.02),
        P([poly((.385, .74), (.615, .74), (.6, .62), (.4, .62)), poly((.41, .5), (.59, .5), (.58, .42), (.42, .42))], "#e5333f", "plain", z=.01),
        P(rrect(.4, .2, .2, .12, .02), "#f2c230", "glass", z=.01), P(poly((.38, .2), (.62, .2), (.5, .1)), "#3a3f48", "plain", z=.02),
        P(rrect(.26, .88, .48, .06, .02), "#a4a8ae", "stone")])

def icecream():
    cone = poly((.34, .5), (.66, .5), (.5, .95))
    return icon("icecream", [P(cone, "#d9a35a", "wood", bw=.02),
        P([stroke(np.array([[.38 + k*.06, .5], [.5 + k*.03, .9]]), .008) for k in range(-1, 4)], "#8a5a30", "groove"),
        P(ell(.5, .46, .19, .1), "#f3dcae", "plain", dome=True, z=.01),
        P(ell(.5, .32, .16, .1), "#f2a7b8", "plain", dome=True, z=.02),
        P(ell(.5, .19, .13, .09), "#7a4a2a", "plain", dome=True, z=.03), P(ell(.52, .08, .03), "#e5333f", "plain", dome=True, z=.04)])

def fish():
    return icon("fish", [P(poly((.18, .56), (.04, .42), (.06, .72)), "#3a86d6", "plain", bw=.015),
        P(ell(.46, .56, .3, .17), "#5aa6e8", "plain", dome=True), P(ell(.66, .5, .03), "#1d1f24", "plain", z=.03),
        P([stroke(arc(.4, .56, .09, -1.1, 1.1), .01)], "#000000", "groove")])

def vase():
    v = chaikin(poly((.36, .08), (.64, .08), (.6, .2), (.78, .5), (.66, .88), (.34, .88), (.22, .5), (.4, .2)), 3)
    return icon("vase", [P(v, "#c4653d", "plain", bw=.03), P(rrect(.24, .44, .52, .06), "#f4ead2", "plain", z=.01),
        P(ell(.5, .085, .14, .025), "#000000", "groove")])

def cat():
    return icon("cat", [P(ell(.5, .64, .36, .2), "#e2a56a", "cloth", dome=True),
        P(stroke(arc(.5, .64, .36, -.2, 1.5, sy=.6), .07), "#d4904f", "cloth", z=.01),
        P([poly((.2, .44), (.24, .3), (.32, .42)), poly((.36, .4), (.42, .28), (.46, .42))], "#e2a56a", "cloth"),
        P(ell(.32, .5, .16, .13), "#e2a56a", "cloth", dome=True, z=.02),
        P([stroke(arc(.27, .5, .03, .3, np.pi - .3), .012), stroke(arc(.38, .5, .03, .3, np.pi - .3), .012)], "#000000", "groove")])

def bread():
    loaf = chaikin(poly((.1, .66), (.2, .4), (.5, .3), (.8, .4), (.9, .66), (.84, .74), (.16, .74)), 3)
    return icon("bread", [P(loaf, "#d39a52", "plain", dome=True),
        P([rot(rrect(.26 + k*.16, .42, .1, .025, .01), -.5, (.31 + k*.16, .43)) for k in range(4)], "#7a4a2a", "groove")])

def shelf():
    return icon("shelf", [P(rrect(.2, .12, .2, .4, .02), "#3a86d6", "plain", bw=.015),
        P(rrect(.44, .26, .16, .26, .03), "#e3f1f8", "glass", a=.7), P(rrect(.44, .22, .16, .06, .02), "#e5333f", "plain", z=.01),
        P([rrect(.64, .16, .07, .36, .01), rrect(.72, .2, .07, .32, .01)], "#2a9d8f", "cloth"),
        P(rrect(.08, .52, .84, .07, .015), "#b07a45", "wood", z=.01),
        P([poly((.16, .59), (.22, .59), (.22, .72)), poly((.78, .59), (.84, .59), (.78, .72))], "#8d949e", "metal")])

def umbrella():
    can = [(.06, .5)] + [(.06 + k*.88/12, .5 - .02*(k % 2) - .34*np.sin(np.pi*k/12)) for k in range(1, 12)] + [(.94, .5)]
    sc = [(x, .5 + (.04 if k % 2 else 0)) for k, x in enumerate(np.linspace(.94, .06, 7))]
    return icon("umbrella", [P(stroke(np.vstack([np.array([[.5, .48], [.5, .84]]), arc(.58, .84, .08, np.pi, 0, 20)[1:]]), .025), "#3a3f48", "plain"),
        P(chaikin(np.array(can + sc[1:-1]), 2), "#e5333f", "cloth", bw=.02),
        P([stroke(np.array([[.5, .16], [x, .5]]), .008) for x in (.22, .5, .78)], "#000000", "groove")])

def stars():
    S = [(.16, .3), (.36, .18), (.56, .3), (.72, .16), (.84, .44), (.6, .62), (.34, .7)]
    E = [(0, 1), (1, 2), (2, 3), (2, 5), (3, 4), (4, 5), (5, 6)]
    return icon("stars", [P([stroke(np.array([S[a], S[b]]), .012) for a, b in E], "#8b6cf0", "plain"),
        P([ell(x, y, .045) for x, y in S], "#f2c230", "plain", dome=True, z=.01)])

def snowman():
    return icon("snowman", [P(ell(.5, .74, .24), "#f4f6f8", "plain", dome=True), P(ell(.5, .44, .17), "#f4f6f8", "plain", dome=True, z=.01),
        P(ell(.5, .22, .12), "#f4f6f8", "plain", dome=True, z=.02), P([rrect(.38, .02, .24, .1, .01), rrect(.32, .1, .36, .03, .01)], "#2b2f36", "plain", z=.03),
        P(poly((.5, .23), (.66, .26), (.5, .27)), "#f08a2a", "plain", z=.03),
        P([stroke(np.array([[.34, .42], [.14, .3], [.1, .24]]), .015), stroke(np.array([[.66, .42], [.86, .32], [.9, .24]]), .015)], "#6b4a2b", "plain", z=.02),
        P([ell(.46, .2, .012), ell(.55, .2, .012), ell(.5, .42, .016), ell(.5, .5, .016)], "#000000", "groove")])

def watering():
    return icon("watering", [P(stroke(arc(.42, .4, .16, np.pi, 2*np.pi), .035), "#2a9d8f", "metal"),
        P(poly((.56, .54), (.92, .28), (.95, .33), (.6, .66)), "#2a9d8f", "metal"),
        P(rrect(.2, .4, .44, .44, .06), "#3fb6a8", "metal", bw=.03), P(rrect(.2, .5, .44, .05), "#000000", "groove")])

def rope():
    return icon("rope", [P(stroke(np.array([[0, .78], [1, .7]]), .012), "#6b4a2b", "plain"),
        P(stroke(np.array([[.12, .42], [.88, .36]]), .02), "#b07a45", "wood", z=.02),
        P([stroke(np.array([[.5, .6], [.46, .76]]), .025), stroke(np.array([[.52, .6], [.58, .75]]), .025)], "#3a3f48", "plain", z=.01),
        P(rrect(.44, .4, .12, .22, .05), "#e5333f", "cloth", z=.01), P(ell(.5, .32, .07), "#f1d3b8", "plain", dome=True, z=.02),
        P([stroke(np.array([[.45, .45], [.3, .41]]), .02), stroke(np.array([[.55, .45], [.7, .39]]), .02)], "#e5333f", "cloth", z=.03)])

def hide():
    bush = [ell(.3, .58, .2), ell(.52, .46, .24), ell(.74, .58, .2), rrect(.12, .58, .76, .28, .1)]
    return icon("hide", [P(bush, "#4c9a3c", "plain", bw=.03),
        P([ell(.46, .5, .045), ell(.58, .5, .045)], "#f4f1ea", "plain", z=.02), P([ell(.47, .51, .02), ell(.59, .51, .02)], "#000000", "groove"),
        P([poly((.42, .42), (.45, .34), (.48, .43)), poly((.56, .43), (.59, .34), (.62, .42))], "#b9845a", "plain", z=.01)])

def boat():
    return icon("boat", [P(poly((.08, .5), (.92, .5), (.74, .74), (.26, .74)), "#f4f1ea", "plain", bw=.015),
        P(poly((.3, .5), (.5, .14), (.7, .5)), "#e6e2d8", "plain", z=.01, bw=.012),
        P(stroke(np.array([[.5, .16], [.5, .5]]), .008), "#000000", "groove"),
        P(stroke(np.stack([np.linspace(.02, .98, 30), .8 + .025*np.sin(np.linspace(0, 12, 30))], 1), .03), "#8ec3f2", "plain")])

ITEMS = [kite, lock, ferry, maze, fold, hourglass, bridge, camera, lighthouse, icecream, fish, vase, cat, bread, shelf, umbrella, stars, snowman, watering, rope, hide, boat]
