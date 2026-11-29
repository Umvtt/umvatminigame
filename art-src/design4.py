from art2d import *
from design import stroke, annulus, arc, band, leaf, drop

def icon(slug, parts): return dict(slug=slug, kind="icon", size=(1, 1), parts=parts)

def balloon():
    env = chaikin(poly((.5, .06), (.8, .2), (.82, .42), (.6, .64), (.4, .64), (.18, .42), (.2, .2)), 3)
    return icon("balloon", [
        P([stroke(np.array([[.42, .64], [.42, .76]]), .008), stroke(np.array([[.58, .64], [.58, .76]]), .008)], "#6b4a2b", "plain"),
        P(env, "#e5333f", "cloth", bw=.02),
        P(chaikin(poly((.5, .07), (.6, .2), (.6, .5), (.54, .64), (.46, .64), (.4, .5), (.4, .2)), 3), "#f2c230", "cloth", z=.01),
        P(rrect(.38, .76, .24, .14, .03), "#b07a45", "wood", z=.02, bw=.015)])

def jigsaw():
    a = [rrect(.14, .18, .34, .34, .03), ell(.48, .35, .07)]
    b = [rrect(.52, .18, .34, .34, .03)]
    c = [rrect(.14, .56, .34, .3, .03), ell(.31, .55, .07)]
    d = [rrect(.56, .6, .3, .3, .03)]
    return icon("jigsaw", [P(a, "#3a86d6", "plain", bw=.015), P(b, "#f2c230", "plain", bw=.015, z=-.01),
        P(c, "#4c9a3c", "plain", bw=.015, z=.01), P(d, "#e5333f", "plain", bw=.015, z=.02)])

def darts():
    return icon("darts", [P(ell(.46, .54, .38), "#f4f1ea", "plain", bw=.02),
        P(annulus(.46, .54, .28, .21), "#e5333f", "plain", z=.01), P(annulus(.46, .54, .14, .08), "#4c9a3c", "plain", z=.01),
        P(ell(.46, .54, .04), "#e5333f", "plain", z=.02),
        P(stroke(np.array([[.47, .53], [.78, .22]]), .016), "#5b6270", "metal", z=.03),
        P(poly((.76, .2), (.9, .1), (.86, .26)), "#3a86d6", "cloth", z=.04)])

def bee():
    body = ell(.5, .56, .26, .19)
    return icon("bee", [P([ell(.36, .3, .12, .15, a=.4), ell(.64, .3, .12, .15, a=-.4)], "#e3f1f8", "glass", a=.6),
        P(body, "#f2c230", "plain", bw=.02, z=.01),
        P([rrect(.42, .38, .06, .36, .02), rrect(.56, .4, .06, .32, .02)], "#3a3f48", "plain", z=.02),
        P(ell(.27, .54, .1), "#3a3f48", "plain", z=.03), P(ell(.25, .52, .025), "#f4f1ea", "plain", z=.04),
        P(poly((.76, .54), (.86, .56), (.76, .6)), "#3a3f48", "plain", z=.01)])

def needle():
    return icon("needle", [P(rrect(.08, .3, .84, .56, .04), "#f1e2c4", "cloth", bw=.02),
        P([rrect(.14 + k*.12, .56, .08, .025, .01) for k in range(4)], "#e5333f", "plain", z=.01),
        P(stroke(np.array([[.62, .57], [.7, .5], [.76, .4]]), .01), "#e5333f", "cloth", z=.02),
        P(stroke(np.array([[.6, .74], [.9, .1]]), .022), "#b9c0c8", "metal", z=.03),
        P(ell(.86, .19, .015, .03, a=-1.1), "#000000", "groove")])

def lantern():
    return icon("lantern", [P(stroke(np.array([[.5, .04], [.5, .16]]), .01), "#3a3f48", "plain"),
        P(rrect(.38, .14, .24, .06, .02), "#3a3f48", "plain", z=.01),
        P(chaikin(poly((.5, .18), (.8, .32), (.8, .66), (.5, .82), (.2, .66), (.2, .32)), 3), "#e5333f", "cloth", bw=.02),
        P([stroke(np.array([[.5, .2], [.5, .8]]), .008), stroke(np.stack([.5 + .17*np.sin(np.linspace(0, np.pi, 20)), np.linspace(.2, .8, 20)], 1), .008), stroke(np.stack([.5 - .17*np.sin(np.linspace(0, np.pi, 20)), np.linspace(.2, .8, 20)], 1), .008)], "#8a2028", "groove"),
        P(rrect(.38, .8, .24, .06, .02), "#3a3f48", "plain", z=.01),
        P(stroke(np.array([[.5, .86], [.5, .96]]), .012), "#f2c230", "cloth")])

def cup():
    return icon("cup", [P(ell(.5, .82, .4, .08), "#f4f1ea", "plain", bw=.015),
        P(band(.8, .58, .13, .08, 1, 0, -np.pi/2, np.pi/2), "#f4f1ea", "plain", z=.01),
        P(poly((.18, .4), (.82, .4), (.72, .78), (.28, .78)), "#f4f1ea", "plain", bw=.02, z=.02),
        P(ell(.5, .4, .32, .07), "#6b4a2b", "plain", z=.03),
        P([ell(.42, .4, .03), ell(.56, .38, .02), ell(.6, .42, .025)], "#2e1d10", "plain", z=.04),
        P([rrect(.3, .56, .4, .04, .02)], "#3a86d6", "plain", z=.03)])

ITEMS = [balloon, jigsaw, darts, bee, needle, lantern, cup]
