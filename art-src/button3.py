from art2d import *
from design import band

def icon(slug, parts): return dict(slug=slug, kind="icon", size=(1, 1), parts=parts)

def base():   # the casing, with a dark opening the cap sits in
    return icon("button-base", [
        P([ell(.5, .8, .44, .14), rrect(.06, .66, .88, .14)], "#5b6270", "metal"),
        P(ell(.5, .66, .44, .14), "#a4adb9", "metal", z=.01),
        P(ell(.5, .655, .3, .092), "#000000", "groove"),
    ])

def cap():    # the red cap; its lower part hides inside the casing
    return icon("button-cap", [
        P([rrect(.22, .38, .56, .3), ell(.5, .68, .28, .086)], "#a51d2a", "plain"),
        P(ell(.5, .38, .28, .086), "#e5333f", "ui", dome=True, z=.03),
    ])

def front():  # the near half of the casing, drawn over the cap
    return icon("button-front", [
        P([rrect(.06, .66, .88, .14), ell(.5, .8, .44, .14)], "#5b6270", "metal"),
        P(band(.5, .66, .44, .3, .315, 0, 0, np.pi), "#a4adb9", "metal", z=.01),
    ])

ITEMS = [base, cap, front]
