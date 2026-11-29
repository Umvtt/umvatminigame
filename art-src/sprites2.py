from art2d import *
from design import stroke, annulus, arc, leaf, drop

def it(slug, parts, size=(1, 1)): return dict(slug=slug, kind="icon", size=size, parts=parts)
K = "#000000"

# ---------- Balance ----------
def broom():  # stick bottom at the bottom centre, brush at the top
    return it("broom", [P(rrect(.48, .3, .04, .7, .02), "#b07a45", "wood", bw=.01),
        P(chaikin(poly((.32, .02), (.68, .02), (.62, .3), (.38, .3)), 1), "#e2c065", "cloth", bw=.02),
        P([stroke(np.array([[.36 + k*.04, .04], [.4 + k*.03, .28]]), .008) for k in range(8)], K, "groove"),
        P(rrect(.36, .27, .28, .06, .015), "#c8443b", "plain", z=.01)])

def hand():
    return it("hand", [P(rrect(.38, .1, .24, .9, .12), "#f0c6a0", "plain", dome=True),
        P(rrect(.42, .14, .16, .12, .06), "#f9e2d2", "plain", z=.01, h=.004, bw=.006),
        P(stroke(np.array([[.42, .5], [.58, .5]]), .012), K, "groove")])

# ---------- Ant Trail ----------
def ant():  # facing right
    legs = [stroke(np.array([[x, .5], [x + dx, .3], [x + dx*1.5, .2]]), .03) for x, dx in [(.4, -.08), (.5, 0), (.6, .08)]]
    legs += [stroke(np.array([[x, .5], [x + dx, .7], [x + dx*1.5, .8]]), .03) for x, dx in [(.4, -.08), (.5, 0), (.6, .08)]]
    return it("ant", [P(legs, "#2a2420", "plain"),
        P([stroke(np.array([[.82, .46], [.92, .34], [.98, .3]]), .022), stroke(np.array([[.82, .54], [.92, .66], [.98, .7]]), .022)], "#2a2420", "plain"),
        P(ell(.24, .5, .16, .12), "#3a2c24", "plain", dome=True), P(ell(.5, .5, .1, .08), "#3e3028", "plain", dome=True),
        P(ell(.76, .5, .11, .1), "#3a2c24", "plain", dome=True)])

def crumb():
    return it("crumb", [P(chaikin(poly((.2, .4), (.46, .2), (.78, .3), (.82, .62), (.56, .8), (.22, .7)), 2), "#f3d99a", "stone", bw=.06)])

def anthill():
    return it("anthill", [P(chaikin(poly((.02, .9), (.3, .4), (.5, .3), (.7, .4), (.98, .9)), 2), "#b98c55", "stone", bw=.05),
        P(ell(.5, .52, .1, .06), K, "groove")])

def puddle():
    return it("puddle", [P(chaikin(poly((.1, .5), (.2, .2), (.5, .08), (.82, .18), (.94, .5), (.8, .82), (.5, .92), (.18, .8)), 3), "#9ec9e8", "liquid", bw=.04),
        P([annulus(.42, .44, .16, .14, sy=.7), annulus(.62, .62, .1, .085, sy=.7)], "#d9ecf8", "plain", z=.01, h=.004, bw=.006)])

def anthouse():
    return it("anthouse", [P(rrect(.2, .46, .6, .46, .02), "#e9ddc4", "wood", bw=.03),
        P(poly((.1, .5), (.5, .1), (.9, .5)), "#c8443b", "plain", z=.01, bw=.03),
        P(chaikin(poly((.42, .92), (.42, .7), (.5, .62), (.58, .7), (.58, .92)), 1), K, "groove")])

def spider():
    legs = []
    for s in (-1, 1):
        for k in range(4):
            y = .36 + k*.09
            legs.append(stroke(np.array([[.5, y], [.5 + s*.22, y - .12 + k*.04], [.5 + s*.42, y + .06 + k*.05]]), .03))
    return it("spider", [P(legs, "#2a2420", "plain"), P(ell(.5, .62, .16, .2), "#2b2f36", "plain", dome=True),
        P(ell(.5, .36, .1, .09), "#2b2f36", "plain", dome=True, z=.01), P([ell(.46, .32, .02), ell(.54, .32, .02)], "#f4f1ea", "plain", z=.02)])

# ---------- Stack It (wide, gets stretched sideways) ----------
def book():
    return it("book", [P(rrect(.02, .08, 2.96, .84, .06), "#3466b0", "cloth", bw=.05),
        P(rrect(.08, .2, 2.84, .12, .02), "#f3ecdc", "plain", z=.01), P(rrect(.08, .68, 2.84, .12, .02), "#f3ecdc", "plain", z=.01)], size=(3, 1))
def box():
    return it("box", [P(rrect(.02, .06, 2.96, .88, .03), "#d2a06a", "wood", bw=.05),
        P(rrect(1.38, .06, .24, .88), "#c48a52", "plain", z=.005), P(stroke(np.array([[.08, .5], [2.92, .5]]), .02), K, "groove")], size=(3, 1))
def crate():
    return it("crate", [P(rrect(.02, .06, 2.96, .88, .03), "#b47c46", "wood", bw=.05),
        P([rrect(.06, .32, 2.88, .03), rrect(.06, .64, 2.88, .03)], K, "groove"),
        P([ell(.14, .5, .05), ell(2.86, .5, .05)], "#8b929c", "metal", dome=True, z=.01)], size=(3, 1))

# ---------- cars (top view, facing right) and traffic light ----------
def car(slug, body):
    def f():
        return it(slug, [P(rrect(.06, .22, .88, .56, .14), body, "plain", bw=.05),
            P(rrect(.52, .28, .14, .44, .04), "#1d2733", "glass", z=.02), P(rrect(.18, .3, .1, .4, .04), "#1d2733", "glass", z=.02),
            P(rrect(.3, .3, .22, .4, .04), body, "plain", z=.03, bw=.03),
            P([ell(.92, .3, .03, .04), ell(.92, .7, .03, .04)], "#fff3c4", "plain", z=.03)])
    return f
def trafficlight():
    return it("trafficlight", [P(rrect(.3, .06, .4, .88, .14), "#2a2e36", "plain", bw=.04),
        P([ell(.5, .3, .12), ell(.5, .7, .12)], "#4a4e56", "glass", z=.01)])

# ---------- Feed the Gulls ----------
def gull(slug, up):
    def f():
        wing_y = .08 if up else .62
        return it(slug, [
            P(chaikin(poly((.46, .46), (.3, wing_y), (.08, wing_y + .06), (.3, .52)), 2), "#c7ccd3", "cloth"),
            P(ell(.5, .52, .26, .13), "#f4f4f2", "plain", dome=True),
            P(ell(.76, .44, .1), "#f6f6f4", "plain", dome=True, z=.01),
            P(poly((.84, .44), (.98, .47), (.84, .5)), "#f2b23a", "plain", z=.02), P(ell(.78, .42, .015), K, "groove"),
            P(chaikin(poly((.48, .48), (.62, wing_y), (.86, wing_y + .04), (.66, .52)), 2), "#d5d9de", "cloth", z=.03),
            P(poly((.26, .52), (.12, .46), (.14, .6)), "#c7ccd3", "plain")])
    return f
def simit():
    return it("simit", [P(annulus(.5, .5, .4, .17), "#c98a3e", "plain", bw=.12, h=.08),
        P([ell(.5 + .3*np.cos(a), .5 + .3*np.sin(a), .03, .015, a=a + 1.2) for a in np.linspace(0, 2*np.pi, 14, endpoint=False)], "#f6e6c0", "plain", z=.1, h=.01, bw=.01)])
def ferry():
    return it("ferry", [P(poly((0, .3), (2, .3), (2, 1), (0, 1)), "#f4f1ea", "plain", bw=.03),
        P(rrect(0, .3, 2, .1), "#3a86d6", "plain", z=.01), P([rrect(.04 + k*.2, 0, .03, .32) for k in range(10)], "#8d949e", "metal"),
        P(rrect(0, 0, 2, .05), "#8d949e", "metal", z=.01)], size=(2, 1))

# ---------- Pour the Tea ----------
def teapot():
    return it("teapot", [P(stroke(np.array([[.34, .52], [.2, .42], [.06, .28]]), .075), "#c8443b", "plain"),
        P(stroke(arc(.84, .56, .1, -1.4, 1.4), .05), "#a8332c", "plain"),
        P(ell(.56, .56, .34, .3), "#c8443b", "plain", dome=True),
        P(rrect(.4, .23, .32, .08, .03), "#a8332c", "plain", z=.01), P(ell(.56, .21, .05), "#2b2f36", "plain", dome=True, z=.02),
        P(rrect(.26, .56, .6, .06), "#f4ead2", "plain", z=.02)])
def kettle():
    return it("kettle", [P(stroke(arc(.56, .62, .3, np.pi + .5, 2*np.pi - .5), .05), "#2b2f36", "plain"),
        P(stroke(np.array([[.36, .6], [.2, .48], [.06, .32]]), .075), "#b9c0c8", "metal"),
        P(chaikin(poly((.24, .86), (.3, .4), (.82, .4), (.88, .86)), 2), "#b9c0c8", "metal")])

# ---------- Skip a Stone ----------
def stone(slug, rx, ry, c):
    def f(): return it(slug, [P(ell(.5, .5, rx, ry, a=-.1), c, "stone", dome=True)])
    return f

# ---------- Dominoes ----------
def bell():
    return it("bell", [P(stroke(arc(.5, .24, .07, np.pi, 2*np.pi), .04), "#8d949e", "metal"),
        P(chaikin(poly((.18, .78), (.26, .36), (.5, .16), (.74, .36), (.82, .78)), 2), "#e2b648", "metal"),
        P(rrect(.12, .76, .76, .08, .04), "#c99a2e", "metal", z=.01), P(ell(.5, .88, .07), "#8d949e", "metal", dome=True, z=.02)])

# ---------- Moth ----------
def moth(slug, open_):
    def f():
        s = 1 if open_ else .6
        up = chaikin(poly((.5, .44), (.5 - .2*s, .14), (.5 - .42*s, .14), (.5 - .44*s, .34), (.28, .5)), 3)
        lo = chaikin(poly((.5, .52), (.26, .56), (.5 - .34*s, .76), (.3, .84), (.46, .66)), 3)
        return it(slug, [P(up, "#cbb894", "cloth", bw=.02), P(mirror(up), "#cbb894", "cloth", bw=.02),
            P(lo, "#b09d78", "cloth", bw=.02), P(mirror(lo), "#b09d78", "cloth", bw=.02),
            P(ell(.5, .52, .05, .2), "#7c6b50", "cloth", dome=True, z=.03),
            P([stroke(np.array([[.48, .32], [.42, .16]]), .012), stroke(np.array([[.52, .32], [.58, .16]]), .012)], "#5a4c38", "plain", z=.02)])
    return f
def bat():
    return it("bat", [P(chaikin(poly((.5, .5), (.3, .3), (.04, .34), (.14, .5), (.2, .62), (.32, .56), (.4, .64)), 1), "#2b2f36", "plain"),
        P(mirror(chaikin(poly((.5, .5), (.3, .3), (.04, .34), (.14, .5), (.2, .62), (.32, .56), (.4, .64)), 1)), "#2b2f36", "plain"),
        P(ell(.5, .52, .1, .13), "#3a3f48", "plain", dome=True, z=.01), P([poly((.44, .4), (.46, .3), (.49, .4)), poly((.51, .4), (.54, .3), (.56, .4))], "#3a3f48", "plain", z=.01),
        P([ell(.46, .5, .015), ell(.54, .5, .015)], "#f2c230", "plain", z=.02)])
def lamp():
    return it("lamp", [P(ell(.5, .5, .46), "#ffe7a3", "glow", a=.8), P(poly((.3, .34), (.7, .34), (.62, .2), (.38, .2)), "#2b2f36", "plain"),
        P(ell(.5, .38, .15, .13), "#fff3c4", "glass", z=-.01)])
def branch():  # tall, gets stretched vertically
    return it("branch", [P([stroke(np.array([[.25, .3], [.4, .24]]), .03), stroke(np.array([[.25, .7], [.1, .64]]), .03)], "#6b4a2b", "wood"),
        P(chaikin(poly((.17, 0), (.33, 0), (.31, 1), (.19, 1)), 1), "#6b4a2b", "wood", bw=.02),
        P([leaf(.4, .24, -.5, .09, .03), leaf(.1, .64, np.pi + .5, .09, .03)], "#4c9a3c", "plain", dome=True)], size=(.5, 1))

# ---------- Bubble Wrap, Mix to Match ----------
def bubble():
    return it("bubble", [P(ell(.5, .5, .42), "#e3eef6", "glass", a=.8, dome=True)])
def bubble_tough():
    return it("bubble-tough", [P(ell(.5, .5, .44), "#c7d9e8", "glass", a=.9, dome=True), P(annulus(.5, .5, .32, .28), "#9fb8cc", "plain", z=.03, h=.004, bw=.006)])
def potjar():
    return it("potjar", [P(rrect(.2, .26, .6, .66, .1), "#e9e4da", "glass", a=.6), P(rrect(.16, .12, .68, .16, .05), "#8d949e", "metal", z=.01)])

ITEMS = [broom, hand, ant, crumb, anthill, puddle, anthouse, spider, book, box, crate,
         car("car-a", "#e3a13a"), car("car-b", "#e9ecef"), car("car-c", "#7fb2ee"), trafficlight,
         gull("gull-up", True), gull("gull-down", False), simit, ferry, teapot, kettle,
         stone("stone-flat", .4, .14, "#8d9198"), stone("stone-lumpy", .34, .22, "#9a948a"), stone("stone-round", .28, .27, "#a4a8ae"),
         bell, moth("moth-a", True), moth("moth-b", False), bat, lamp, branch, bubble, bubble_tough, potjar]
