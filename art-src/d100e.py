from hdr import *
def grill(): return icon("grill", [P(poly((.12,.56),(.88,.56),(.8,.86),(.2,.86)), K, "metal", bw=.02),
    P([poly((.3,.56),(.36,.4),(.42,.56)), poly((.48,.56),(.54,.36),(.6,.56)), poly((.64,.56),(.7,.42),(.76,.56))], OR, "plain", z=.01),
    P([S([[.06,.3],[.94,.22]], .012), S([[.06,.44],[.94,.36]], .012)], GR, "metal", z=.02),
    P([rrect(.18+.14*i,.22-.01*i,.1,.1,.03) for i in range(5)], R, "plain", z=.03, bw=.01), P([rrect(.2+.14*i,.36-.01*i,.08,.08,.02) for i in range(5)], G, "plain", z=.03, bw=.01)])
def squeegee(): return icon("squeegee", [P(rrect(.12,.1,.76,.8,.02), BR, "wood", bw=.02), P([rrect(.18,.16,.3,.33), rrect(.52,.16,.3,.33), rrect(.18,.51,.3,.33), rrect(.52,.51,.3,.33)], SKY, "glass", a=.6, z=.01),
    P([S([[.22,.3],[.4,.22]], .012), S([[.58,.66],[.74,.58]], .012)], W, "plain", z=.02), P(S([[.5,.56],[.86,.94]], .03), Y, "plain", z=.03), P(S([[.4,.66],[.6,.46]], .05), K, "plain", z=.04)])
def roller(): return icon("roller", [P(rrect(.14,.14,.6,.22,.1), TE, "cloth", bw=.02), P(S([[.74,.25],[.86,.25],[.86,.46],[.5,.5],[.5,.62]], .025), K, "metal", z=.01),
    P(rrect(.43,.6,.14,.32,.05), R, "wood", z=.02), P([drop(.3,.44,.03), drop(.5,.46,.025)], TE, "plain")])
def pen(): return icon("pen", [P(S([[.12,.74],[.22,.5],[.36,.66],[.48,.36],[.62,.56]], .05), BL, "plain"), P(ell(.66,.3,.03), BL, "plain"),
    P(poly((.62,.94),(.9,.22),(.95,.24),(.68,.96)), BR, "wood", z=.02, bw=.012), P(poly((.9,.22),(.95,.24),(.94,.12)), K, "plain", z=.03)])
def diver(): return icon("diver", [P(wave(.16), SKY, "plain"), P(ell(.42,.42,.1), SK, "plain", dome=True), P(rrect(.32,.36,.2,.08,.03), "#e3f1f8", "glass", z=.01, bw=.012),
    P(rrect(.34,.52,.16,.26,.06), K, "cloth", z=.01), P([poly((.36,.78),(.3,.94),(.4,.92)), poly((.48,.78),(.54,.94),(.44,.92))], Y, "plain"),
    P(band(.72,.8,.12,.0001,.6,0,0,np.pi), W, "plain", bw=.015), P(ell(.72,.78,.04), W, "plain", dome=True, z=.02), P([ell(.56,.26,.03), ell(.6,.18,.02)], W, "plain", bw=.01)])
ITEMS=[grill,squeegee,roller,pen,diver]
