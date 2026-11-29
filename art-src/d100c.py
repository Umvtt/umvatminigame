from hdr import *
def pan(): return icon("pan", [P(S([[.66,.72],[.96,.66]], .05), K, "wood"), P(ell(.4,.72,.34,.1), K, "metal", bw=.02, z=.01), P(ell(.42,.3,.2,.08), "#e8c27a", "plain", bw=.015, z=.02),
    P([S([[.3,.5],[.32,.42]], .006), S([[.54,.5],[.52,.42]], .006)], K, "plain")])
def grill(): return icon("grill", [P(rrect(.1,.6,.8,.24,.03), K, "metal", bw=.02), P([S([[.12,.56],[.88,.56]], .012)], GR, "metal", z=.01),
    P([S([[.08,.4+.08*i],[.92,.36+.08*i]], .012) for i in range(2)], GR, "metal", z=.02), P([rrect(.2+.16*i,.38-.01*i,.08,.1,.02) for i in range(4)], [R,G][0], "plain", z=.03),
    P([S([[.3,.28],[.32,.14]], .01), S([[.6,.26],[.58,.12]], .01)], GR, "plain")])
def popcorn(): return icon("popcorn", [P(poly((.22,.4),(.78,.4),(.68,.9),(.32,.9)), W, "plain", bw=.02), P([poly((.3,.4),(.38,.4),(.4,.9),(.35,.9)), poly((.5,.4),(.58,.4),(.56,.9),(.5,.9)), poly((.7,.4),(.76,.4),(.66,.9),(.63,.9))], R, "plain", z=.01),
    P([ell(.3,.34,.08), ell(.44,.28,.09), ell(.58,.3,.08), ell(.7,.36,.07), ell(.5,.18,.07)], "#fff4cc", "plain", bw=.012, z=.02)])
def dough(): return icon("dough", [P(rrect(.06,.74,.88,.12,.03), BR, "wood"), P(blob((.2,.76),(.24,.5),(.5,.42),(.76,.5),(.8,.76)), "#f3dfb9", "plain", bw=.02, z=.01),
    P([ell(.36,.36,.12,.08), ell(.64,.36,.12,.08)], SK, "plain", z=.02, bw=.015)])
def lemon(): return icon("lemon", [P(poly((.24,.3),(.62,.3),(.58,.86),(.28,.86)), "#fff6b0", "glass", a=.6, bw=.015), P(rrect(.27,.48,.32,.36), "#f6e46a", "plain", z=-.01),
    P(ell(.72,.34,.16,.12,a=-.4), Y, "plain", bw=.02, z=.01), P(S([[.48,.3],[.56,.08]], .02), R, "plain", z=.02)])
def bus(): return icon("bus", [P(rrect(.06,.26,.88,.5,.06), Y, "metal", bw=.02), P([rrect(.12+.16*i,.32,.12,.16,.02) for i in range(5)], SKY, "glass", z=.01),
    P(rrect(.8,.32,.1,.36,.02), SKY, "glass", z=.01), P([ell(.26,.78,.08), ell(.74,.78,.08)], K, "plain", dome=True, z=.02)])
def train(): return icon("train", [P(S([[.04,.86],[.96,.86]], .02), K, "metal"), P(rrect(.12,.4,.56,.38,.04), R, "metal", bw=.02), P(rrect(.5,.22,.26,.56,.04), R, "metal", bw=.02, z=.01),
    P(rrect(.56,.3,.14,.14,.02), SKY, "glass", z=.02), P(rrect(.18,.26,.1,.14,.01), K, "metal"), P([ell(.26,.8,.07), ell(.48,.8,.07), ell(.66,.8,.07)], K, "plain", dome=True, z=.02)])
def tower(): return icon("tower", [P(poly((.4,.9),(.44,.36),(.56,.36),(.6,.9)), W, "stone", bw=.02), P(poly((.3,.36),(.7,.36),(.64,.16),(.36,.16)), SKY, "glass", bw=.02, z=.01),
    P(rrect(.28,.12,.44,.05,.02), K, "metal", z=.02), P(S([[.04,.86],[.96,.86]], .015), K, "plain"), P([S([[.44,.52],[.56,.52]], .008), S([[.44,.66],[.56,.66]], .008)], R, "plain", z=.02)])
def buoy(): return icon("buoy", [P(annulus(.5,.5,.36,.18), W, "plain", bw=.02), P([wedge(.5,.5,.36,a,a+.6) for a in [0,np.pi/2,np.pi,np.pi*1.5]], R, "plain", z=.01), P(ell(.5,.5,.18), "#ffffff", "plain", z=.02, a=0)])
def dog(): return icon("dog", [P(blob((.18,.44),(.66,.42),(.72,.64),(.2,.64)), W, "cloth", bw=.02), P(blob((.64,.28),(.84,.3),(.88,.48),(.68,.5)), W, "cloth", bw=.02, z=.01),
    P(ell(.66,.36,.05,.09), K, "plain", z=.02), P([S([[.26,.64],[.26,.86]], .03), S([[.6,.64],[.6,.86]], .03)], W, "plain"), P(S([[.2,.46],[.08,.32]], .03), K, "plain"), P(ell(.36,.5,.1,.07), K, "plain", z=.01), P(ell(.88,.42,.02), BL, "groove", z=.02)])
def hen(): return icon("hen", [P(blob((.2,.6),(.3,.4),(.56,.4),(.62,.24),(.76,.24),(.78,.44),(.7,.72),(.36,.78)), W, "cloth", bw=.02), P(poly((.66,.2),(.7,.12),(.74,.2)), R, "plain", z=.01),
    P(poly((.78,.3),(.88,.33),(.78,.36)), OR, "plain"), P(ell(.72,.3,.015), BL, "groove", z=.02), P([S([[.44,.78],[.42,.9]], .012), S([[.54,.78],[.56,.9]], .012)], OR, "plain"), P(ell(.18,.84,.06,.08), CR, "plain", bw=.012)])
def seeds(): return icon("seeds", [P(poly((.24,.14),(.76,.14),(.8,.86),(.2,.86)), CR, "plain", bw=.02), P(S([[.3,.62],[.3,.4]], .012), G, "plain", z=.01), P([ell(.36,.36,.07,.04,a=-.5), ell(.24,.38,.07,.04,a=.5)], G, "plain", z=.02),
    P([ell(.56+.06*(i%3),.44+.08*(i//3),.02,.03) for i in range(6)], DB, "plain", z=.01)])
def bonsai(): return icon("bonsai", [P(rrect(.2,.72,.6,.16,.03), "#3a6e9c", "plain", bw=.015), P(S([[.5,.72],[.44,.56],[.56,.42],[.48,.3]], .04), DB, "wood", z=.01),
    P([ell(.3,.36,.16,.1), ell(.62,.28,.18,.11), ell(.5,.18,.12,.08)], G, "plain", bw=.015, z=.02)])
def rake(): return icon("rake", [P(ell(.5,.6,.44,.32), CR, "plain", bw=.015), P([annulus(.38,.58,.1+.06*k,.09+.06*k) for k in range(3)], "#d9c49f", "plain", z=.01), P(ell(.38,.58,.08), GR, "stone", z=.02),
    P(S([[.74,.08],[.66,.6]], .02), BR, "wood", z=.03), P(rrect(.58,.6,.18,.04,.01), BR, "wood", z=.03)])
def firefly(): return icon("firefly", [P(rrect(.26,.28,.48,.6,.08), "#e3f1f8", "glass", a=.45, bw=.015), P(rrect(.3,.18,.4,.12,.03), GR, "metal", z=.01),
    P([ell(.42,.5,.04), ell(.58,.64,.04), ell(.46,.74,.04)], Y, "plain", z=.02), P(ell(.8,.26,.04), Y, "plain")])
def cloudy(): return icon("cloudy", [P([ell(.3,.5,.18), ell(.5,.4,.22), ell(.72,.5,.18), rrect(.14,.5,.72,.18,.09)], W, "cloth", bw=.02), P([ell(.36,.3,.06,.1), ell(.62,.28,.06,.1)], W, "cloth", bw=.015, z=-.01), P([ell(.42,.48,.02), ell(.58,.48,.02)], BL, "groove", z=.01)])
def candle(): return icon("candle", [P(rrect(.38,.42,.24,.48,.03), PK, "plain", bw=.02), P(S([[.5,.42],[.5,.34]], .01), K, "plain"), P(drop(.5,.24,.08), Y, "plain", z=.01), P(drop(.5,.27,.035), OR, "plain", z=.02),
    P([S([[.2,.3],[.3,.34]], .008), S([[.16,.4],[.28,.4]], .008)], GR, "plain")])
def leaves(): return icon("leaves", [P(blob((.12,.86),(.3,.56),(.6,.52),(.86,.86)), "#e29a4a", "plain", bw=.02), P([ell(.36,.66,.07,.04,a=.5), ell(.6,.7,.07,.04,a=-.4), ell(.48,.6,.07,.04)], R, "plain", z=.01),
    P(S([[.86,.1],[.7,.7]], .02), BR, "wood", z=.02), P(poly((.6,.66),(.8,.7),(.86,.82),(.62,.8)), Y, "plain", z=.03, bw=.012)])
def boots(): return icon("boots", [P(ell(.5,.84,.44,.1), SKY, "plain"), P(blob((.22,.2),(.42,.2),(.44,.62),(.6,.66),(.62,.82),(.2,.82)), Y, "leather", bw=.02, z=.01),
    P(blob((.5,.16),(.68,.16),(.7,.56),(.86,.6),(.88,.76),(.5,.76)), Y, "leather", bw=.02, z=.02)])
def sled(): return icon("sled", [P(poly((.04,.4),(.96,.8),(.96,.92),(.04,.92)), W, "plain"), P(rrect(.26,.5,.48,.1,.03), R, "wood", bw=.015, z=.01),
    P(S([[.22,.68],[.78,.68],[.86,.6]], .015), GR, "metal", z=.01), P([S([[.34,.6],[.34,.68]], .012), S([[.66,.6],[.66,.68]], .012)], GR, "metal"), P(ell(.86,.24,.05), W, "plain"), P(ell(.68,.14,.04), W, "plain")])
def icicle(): return icon("icicle", [P(rrect(.04,.08,.92,.14,.02), BR, "wood", bw=.015), P([poly((.12+.16*i,.22),(.22+.16*i,.22),(.17+.16*i,.48+.2*(i%2))) for i in range(5)], "#e3f1f8", "glass", a=.6, bw=.012, z=.01),
    P(drop(.33,.84,.03), SKY, "plain")])
def sailboat(): return icon("sailboat", [P(wave(.84), SKY, "plain"), P(poly((.14,.66),(.86,.66),(.74,.8),(.26,.8)), BR, "wood", bw=.02), P(poly((.5,.1),(.5,.62),(.82,.62)), W, "cloth", bw=.015, z=.01),
    P(poly((.46,.2),(.46,.62),(.22,.62)), R, "cloth", bw=.015, z=.01), P(S([[.48,.08],[.48,.66]], .012), DB, "wood", z=.02)])
def wave_(): return icon("wave", [P(blob((.04,.9),(.04,.5),(.3,.2),(.66,.18),(.8,.36),(.6,.36),(.5,.5),(.6,.7),(.96,.72),(.96,.9)), SKY, "plain", bw=.02), P(S([[.3,.36],[.46,.3],[.58,.36]], .012), W, "plain", z=.01),
    P(rrect(.58,.58,.3,.05,.025), Y, "plain", z=.02)])
wave_.__name__="wave"
def diver(): return icon("diver", [P(rrect(.04,.04,.92,.92,.04), SKY, "plain", z=-.02), P(ell(.42,.4,.1), SK, "plain", dome=True), P(rrect(.32,.34,.2,.08,.03), "#e3f1f8", "glass", z=.01, bw=.012),
    P(rrect(.34,.5,.16,.28,.06), K, "cloth", z=.01), P(annulus(.72,.78,.1,.06), W, "plain", z=.01), P(ell(.72,.78,.04), W, "plain", dome=True, z=.02), P([ell(.56,.22,.03), ell(.62,.12,.02)], W, "plain")])
def sonar(): return icon("sonar", [P(ell(.5,.5,.42), "#2b5a4a", "plain", bw=.02), P([annulus(.5,.5,.12+.1*k,.11+.1*k) for k in range(3)], "#6fd0a0", "plain", z=.01), P(wedge(.5,.5,.4,-.9,-.3), "#6fd0a0", "plain", z=.02, a=.6),
    P(ell(.68,.38,.03), Y, "plain", z=.03)])
ITEMS=[pan,grill,popcorn,dough,lemon,bus,train,tower,buoy,dog,hen,seeds,bonsai,rake,firefly,cloudy,candle,leaves,boots,sled,icicle,sailboat,wave_,diver,sonar]
