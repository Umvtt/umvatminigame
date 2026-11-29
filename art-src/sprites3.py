from art2d import *
from design import stroke, annulus, arc, leaf, drop

def it(slug, parts, size=(1, 1)): return dict(slug=slug, kind="icon", size=size, parts=parts)
K = "#000000"

def walker():  # a person seen from the side, facing right, standing at the bottom centre
    return it("walker", [P([stroke(np.array([[.46, .62], [.42, .97]]), .05), stroke(np.array([[.54, .62], [.6, .97]]), .05)], "#3a3f48", "plain"),
        P(rrect(.38, .3, .24, .36, .08), "#3a86d6", "cloth", bw=.03), P(ell(.5, .2, .1), "#f1d3b8", "plain", dome=True, z=.02),
        P(chaikin(poly((.4, .16), (.44, .08), (.58, .08), (.61, .15), (.5, .13)), 1), "#5a4636", "plain", z=.03),
        P(ell(.55, .19, .012), K, "groove")])
def tiptoe():  # sneaking, leaning forward
    return it("tiptoe", [P([stroke(np.array([[.44, .62], [.34, .8], [.38, .97]]), .05), stroke(np.array([[.54, .62], [.64, .82], [.62, .97]]), .05)], "#3a3f48", "plain"),
        P(rot(rrect(.38, .3, .24, .36, .08), .25, (.5, .48)), "#7a8ba8", "cloth", bw=.03), P(ell(.6, .22, .1), "#f1d3b8", "plain", dome=True, z=.02),
        P(stroke(np.array([[.56, .42], [.74, .36], [.78, .3]]), .045), "#7a8ba8", "cloth", z=.03), P(ell(.65, .21, .012), K, "groove")])
def cone():
    return it("cone", [P(poly((.2, .08), (.8, .08), (.5, .96)), "#d9a35a", "wood", bw=.03),
        P([stroke(np.array([[.28 + k*.12, .08], [.5 + k*.05 - .1, .8]]), .012) for k in range(5)], "#8a5a30", "groove")])
def scoop(slug, c):
    def f(): return it(slug, [P(chaikin(poly((.1, .62), (.18, .3), (.5, .14), (.82, .3), (.9, .62), (.76, .74), (.6, .66), (.44, .76), (.26, .68)), 2), c, "plain", dome=True)])
    return f
def bobber():
    return it("bobber", [P(stroke(np.array([[.5, 0], [.5, .3]]), .03), "#3a3f48", "plain"), P(ell(.5, .55, .2, .26), "#f4f1ea", "plain", dome=True), P(arc_chord(.5, .55, .2, .55), "#e5333f", "plain", z=.01)])
def fishside():
    return it("fishside", [P(poly((.2, .5), (.02, .3), (.06, .7)), "#3a86d6", "plain", bw=.02), P(ell(.52, .5, .36, .2), "#5aa6e8", "plain", dome=True),
        P(poly((.4, .32), (.56, .16), (.6, .34)), "#3a86d6", "plain"), P(ell(.76, .44, .03), K, "groove"), P(stroke(arc(.62, .5, .1, -1.1, 1.1), .012), K, "groove")])
def plank():
    return it("plank", [P(rrect(.02, .3, 2.96, .4, .06), "#b07a45", "wood", bw=.05), P([ell(.2, .5, .04), ell(2.8, .5, .04)], "#5a3a26", "groove")], size=(3, 1))
def cart():
    return it("cart", [P(poly((.12, .3), (.88, .3), (.8, .66), (.2, .66)), "#e5333f", "plain", bw=.03),
        P([ell(.3, .74, .12), ell(.7, .74, .12)], "#3a3f48", "plain", dome=True, z=.01), P([ell(.3, .74, .04), ell(.7, .74, .04)], "#b9c0c8", "metal", z=.02)])
def rock():
    return it("rock", [P(chaikin(poly((.08, .7), (.16, .36), (.4, .16), (.7, .2), (.9, .46), (.92, .74), (.6, .86), (.3, .84)), 3), "#8d9198", "stone", bw=.05)])
def shiptop():  # a small boat seen from above, facing right
    return it("shiptop", [P(chaikin(poly((.06, .32), (.7, .32), (.96, .5), (.7, .68), (.06, .68)), 2), "#f4f1ea", "plain", bw=.04),
        P(rrect(.24, .4, .3, .2, .03), "#e5333f", "plain", z=.02), P(ell(.66, .5, .04), "#3a3f48", "plain", z=.03)])
def bush():
    return it("bush", [P([ell(.28, .62, .22), ell(.5, .46, .28), ell(.74, .62, .22), rrect(.08, .6, .84, .3, .1)], "#4c9a3c", "plain", bw=.04),
        P([stroke(arc(.4, .5, .1, 3.6, 5.4), .012), stroke(arc(.66, .66, .08, 3.6, 5.4), .012)], "#2f5e28", "groove")])
def eyes():
    return it("eyes", [P([ell(.32, .5, .16, .2), ell(.68, .5, .16, .2)], "#f4f1ea", "plain", bw=.03), P([ell(.36, .54, .07), ell(.72, .54, .07)], K, "groove")])
def leafy():
    return it("leafy", [P(leaf(.12, .6, -.45, .82, .2), "#5cae47", "plain", dome=True), P(stroke(np.array([[.14, .6], [.8, .26]]), .012), "#2f5e28", "groove")])
def whirl():
    t = np.linspace(0, 5*np.pi, 120); r = .04 + t/(5*np.pi)*.4
    return it("whirl", [P(stroke(np.stack([.5 + r*np.cos(t), .5 + r*np.sin(t)*.8], 1), .025), "#6ea8d8", "plain")])
def pin():
    return it("pin", [P(rrect(.36, .04, .28, .56, .06), "#c9a33a", "metal", bw=.02), P(rrect(.38, .58, .24, .38, .04), "#b9c0c8", "metal")])
def marble():
    return it("marble", [P(ell(.5, .5, .4), "#5aa6e8", "glass", dome=True), P(ell(.36, .36, .1, .06, a=-.6), "#ffffff", "shine", a=.8)])
def pier():
    return it("pier", [P(rrect(.02, .2, .96, .3, .02), "#b07a45", "wood", bw=.04), P([rrect(.1 + k*.2, .48, .07, .5) for k in range(5)], "#8a5a30", "wood")])
def loaf(slug, c):
    def f(): return it(slug, [P(chaikin(poly((.08, .7), (.18, .38), (.5, .28), (.82, .38), (.92, .7), (.84, .78), (.16, .78)), 3), c, "plain", dome=True),
        P([rot(rrect(.26 + k*.16, .42, .1, .025, .01), -.5, (.31 + k*.16, .43)) for k in range(4)], K, "groove")])
    return f
def snowball():
    return it("snowball", [P(ell(.5, .5, .44), "#f4f6f8", "plain", dome=True), P([stroke(arc(.42, .44, .18, 3.4, 4.6), .012)], "#9fb3c8", "groove")])
def plantpot():
    return it("plantpot", [P(poly((.3, .62), (.7, .62), (.64, .96), (.36, .96)), "#c4653d", "plain", bw=.03), P(rrect(.26, .56, .48, .09, .02), "#d97a4e", "plain", z=.01),
        P(rrect(.488, .16, .024, .42), "#3f7a33", "plain"), P([leaf(.5, .44, np.pi + .5, .24, .06), leaf(.5, .34, -.5, .26, .065), leaf(.5, .22, -np.pi/2 - .3, .14, .04)], "#4c9a3c", "plain", dome=True)])
def wiltpot():
    return it("wiltpot", [P(poly((.3, .62), (.7, .62), (.64, .96), (.36, .96)), "#c4653d", "plain", bw=.03), P(rrect(.26, .56, .48, .09, .02), "#d97a4e", "plain", z=.01),
        P(stroke(np.array([[.5, .58], [.5, .4], [.58, .3], [.66, .34]]), .024), "#7a7a3a", "plain"), P([leaf(.5, .46, np.pi + 1.2, .2, .05), leaf(.6, .32, 1.3, .18, .05)], "#a6a05a", "plain", dome=True)])

ITEMS = [walker, tiptoe, cone, scoop("scoop-pink", "#f2a7b8"), scoop("scoop-cream", "#f3dcae"), scoop("scoop-choc", "#7a4a2a"), scoop("scoop-mint", "#9fd8b8"),
         bobber, fishside, plank, cart, rock, shiptop, bush, eyes, leafy, whirl, pin, marble, pier,
         loaf("loaf-raw", "#f1e2c4"), loaf("loaf-gold", "#d39a52"), loaf("loaf-burnt", "#5a3a26"), snowball, plantpot, wiltpot]
