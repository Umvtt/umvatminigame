from hdr import *
def simittray(): return icon("simittray", [P(rrect(.12,.52,.76,.08,.03), BR, "wood", bw=.015),
    P([annulus(.3,.44,.12,.06), annulus(.52,.42,.12,.06), annulus(.72,.45,.11,.055)], "#c98a3e", "plain", z=.01, bw=.012),
    P([ell(.26,.4,.015), ell(.33,.46,.015), ell(.5,.38,.015), ell(.56,.45,.015), ell(.7,.42,.015)], W, "plain", z=.02),
    P(S([[.5,.6],[.5,.9]], .03), K, "plain")])
def coffee(): return icon("coffee", [P(poly((.3,.34),(.66,.34),(.62,.84),(.34,.84)), "#c98a3e", "metal", bw=.02),
    P(S([[.64,.44],[.9,.36]], .03), DB, "wood", z=.01), P(ell(.48,.34,.18,.05), "#e9d3b0", "plain", z=.02),
    P([S([[.42,.26],[.44,.16],[.4,.08]], .01), S([[.54,.26],[.56,.16],[.52,.08]], .01)], GR, "plain")])
def skate(): return icon("skate", [P(S([[.12,.78],[.88,.78]], .015), GR, "metal"),
    P(blob((.2,.3),(.5,.3),(.52,.58),(.78,.62),(.8,.72),(.2,.72)), W, "leather", bw=.02, z=.01),
    P([S([[.3,.4],[.44,.38]], .008), S([[.3,.5],[.46,.48]], .008)], BL, "groove"),
    P([S([[.3,.72],[.3,.78]], .015), S([[.7,.72],[.7,.78]], .015)], GR, "metal")])
def bowling(): return icon("bowling", [P(blob((.62,.14),(.7,.2),(.68,.36),(.76,.56),(.74,.86),(.5,.86),(.48,.56),(.56,.36),(.54,.2)), W, "plain", bw=.02),
    P([rrect(.555,.3,.13,.04)], R, "plain", z=.01), P(ell(.3,.66,.2), K, "plain", dome=True, z=.02),
    P([ell(.26,.58,.025), ell(.34,.58,.025), ell(.3,.66,.025)], BL, "groove")])
def jumprope(): return icon("jumprope", [P(S([[.14,.6],[.2,.86],[.5,.94],[.8,.86],[.86,.6]], .014), R, "cloth"),
    P([rrect(.1,.48,.07,.16,.03), rrect(.83,.48,.07,.16,.03)], Y, "wood", z=.01), P(ell(.5,.24,.08), SK, "plain", dome=True),
    P(rrect(.43,.33,.14,.3,.06), B, "cloth", z=.01), P([S([[.46,.62],[.42,.8]], .025), S([[.54,.62],[.6,.78]], .025)], K, "plain")])
def hopscotch(): return icon("hopscotch", [P([rrect(.38,.66,.24,.24,.01), rrect(.14,.4,.24,.24,.01), rrect(.62,.4,.24,.24,.01), rrect(.38,.14,.24,.24,.01)], W, "plain", bw=.015),
    P([S([[.46,.74],[.5,.7],[.5,.84]], .012), S([[.22,.48],[.3,.48],[.22,.58],[.3,.58]], .012)], B, "plain", z=.01), P(ell(.73,.53,.06,.04), GR, "stone", z=.02)])
def marbles(): return icon("marbles", [P(annulus(.5,.56,.4,.38,.55), K, "plain"),
    P(ell(.38,.54,.1), B, "glass", dome=True, z=.01), P(ell(.6,.5,.08), R, "glass", dome=True, z=.01), P(ell(.56,.66,.09), G, "glass", dome=True, z=.01), P(ell(.76,.62,.07), Y, "glass", dome=True, z=.01)])
def top(): return icon("top", [P(blob((.5,.9),(.22,.52),(.3,.36),(.7,.36),(.78,.52)), R, "wood", bw=.02),
    P(band(.5,.46,.27,.2,.35,0,0,np.pi), Y, "wood", z=.01), P(rrect(.46,.18,.08,.2,.02), DB, "wood", z=.02),
    P([S([[.12,.6],[.2,.64]], .01), S([[.84,.66],[.9,.6]], .01)], K, "plain")])
def sandcastle(): return icon("sandcastle", [P(rrect(.06,.78,.88,.12,.04), "#e2c065", "stone"),
    P([rrect(.2,.44,.2,.36,.02), rrect(.6,.44,.2,.36,.02), rrect(.32,.56,.36,.24,.02)], "#e2c065", "stone", bw=.015, z=.01),
    P(rrect(.44,.66,.12,.14,.06), DB, "plain", z=.02), P(S([[.7,.44],[.7,.22]], .008), K, "plain"), P(poly((.7,.22),(.84,.27),(.7,.32)), R, "cloth", z=.01)])
def wand(): return icon("wand", [P(S([[.14,.9],[.42,.6]], .02), PU, "plain"), P(annulus(.48,.52,.09,.06), PU, "plain", z=.01),
    P(ell(.66,.32,.22), "#e3f1f8", "glass", a=.5, z=.02), P(ell(.6,.24,.04), W, "plain", z=.03)])
def crane(): return icon("crane", [P(poly((.1,.6),(.5,.5),(.9,.6),(.5,.7)), W, "plain", bw=.015),
    P(poly((.5,.5),(.3,.14),(.6,.56)), "#e6e2d8", "plain", z=.01, bw=.012), P(poly((.5,.5),(.72,.16),(.56,.56)), W, "plain", z=.02, bw=.012),
    P(poly((.86,.6),(.94,.4),(.98,.42)), W, "plain", z=.01, bw=.01), P(poly((.14,.6),(.04,.46),(.1,.62)), R, "plain", z=.01)])
def tangle(): return icon("tangle", [P(S([[.1,.3],[.4,.7],[.7,.3],[.9,.6],[.5,.86],[.2,.5],[.6,.14],[.86,.4]], .03), BR, "cloth"),
    P([ell(.1,.3,.035), ell(.86,.4,.035)], DB, "plain", z=.01)])
def knight(): return icon("knight", [P([rrect(.1+.2*i,.1+.2*j,.2,.2) for i in range(4) for j in range(4) if (i+j)%2], K, "plain", z=-.01),
    P(rrect(.1,.1,.8,.8,.01), W, "plain", bw=.015, z=-.02),
    P(blob((.36,.82),(.36,.6),(.46,.42),(.4,.3),(.56,.22),(.7,.36),(.6,.5),(.66,.82)), W, "wood", bw=.02, z=.01), P(ell(.56,.32,.015), BL, "groove")])
def cards(): return icon("cards", [P([poly((.18,.88),(.3,.5),(.34,.52),(.24,.9)), poly((.42,.88),(.32,.5),(.36,.48),(.46,.88))], W, "plain", bw=.012),
    P([poly((.54,.88),(.64,.5),(.68,.52),(.58,.9)), poly((.78,.88),(.66,.5),(.7,.48),(.82,.88))], W, "plain", bw=.012),
    P(rrect(.28,.46,.44,.04), "#e6e2d8", "plain", z=.01), P([poly((.42,.44),(.5,.1),(.54,.12),(.46,.46)), poly((.6,.44),(.5,.1),(.54,.08),(.64,.44))], W, "plain", bw=.012, z=.02),
    P([ell(.3,.7,.02), ell(.74,.7,.02)], R, "plain", z=.03)])
def juggle(): return icon("juggle", [P(arc(.5,.62,.32,np.pi*1.1,np.pi*1.9) if False else S([[.2,.8],[.3,.36],[.5,.22],[.7,.36],[.8,.8]], .006), GR, "plain"),
    P(ell(.3,.42,.08), R, "plain", dome=True, z=.01), P(ell(.5,.18,.08), Y, "plain", dome=True, z=.01), P(ell(.72,.46,.08), B, "plain", dome=True, z=.01),
    P([ell(.2,.86,.07,.04), ell(.8,.86,.07,.04)], SK, "plain")])
def typewriter(): return icon("typewriter", [P(rrect(.2,.16,.6,.34,.01), W, "plain", bw=.012),
    P([S([[.28,.26],[.66,.26]], .008), S([[.28,.34],[.56,.34]], .008)], K, "groove"), P(rrect(.08,.44,.84,.14,.04), K, "metal", z=.01),
    P(poly((.1,.58),(.9,.58),(.96,.88),(.04,.88)), "#5b6270", "metal", z=.01, bw=.015),
    P([ell(.18+.1*i,.7,.035) for i in range(8)] + [ell(.24+.1*i,.8,.035) for i in range(6)], W, "plain", z=.02)])
def metronome(): return icon("metronome", [P(poly((.36,.1),(.64,.1),(.84,.88),(.16,.88)), BR, "wood", bw=.02),
    P(poly((.42,.24),(.58,.24),(.68,.72),(.32,.72)), CR, "plain", z=.01), P(S([[.5,.74],[.66,.2]], .016), K, "metal", z=.02), P(rrect(.58,.36,.1,.06,.01), Y, "metal", z=.03)])
def piano(): return icon("piano", [P(rrect(.08,.26,.84,.52,.02), W, "plain", bw=.015),
    P([S([[.08+.12*i,.26],[.08+.12*i,.78]], .006) for i in range(1,7)], K, "groove", z=.01),
    P([rrect(.165+.12*i,.26,.07,.3,.01) for i in [0,1,3,4,5]], K, "plain", z=.02)])
def bird(): return icon("bird", [P(S([[.08,.78],[.92,.74]], .025), DB, "wood"), P(blob((.3,.7),(.28,.46),(.46,.34),(.64,.42),(.7,.58),(.56,.72)), Y, "plain", bw=.02, z=.01),
    P(blob((.4,.52),(.56,.5),(.5,.64)), "#e2a820", "plain", z=.02), P(poly((.66,.44),(.78,.46),(.66,.5)), OR, "plain", z=.01), P(ell(.6,.43,.018), BL, "groove"),
    P([S([[.8,.3],[.86,.24]], .008), S([[.82,.38],[.9,.36]], .008)], K, "plain")])
def chime(): return icon("chime", [P(rrect(.2,.1,.6,.06,.03), BR, "wood"),
    P([S([[.28+.11*i,.16],[.28+.11*i,.3]], .006) for i in range(5)], K, "plain"),
    P([rrect(.25+.11*i,.3,.06,.24+.08*(i%3),.02) for i in range(5)], GR, "metal", z=.01, bw=.01), P(S([[.5,.16],[.5,.8]], .006), K, "plain"), P(ell(.5,.84,.06), R, "cloth", z=.02)])
def radio(): return icon("radio", [P(S([[.3,.3],[.66,.08]], .01), GR, "metal"), P(rrect(.1,.3,.8,.54,.08), R, "plain", bw=.02, z=.01),
    P(ell(.32,.57,.15), W, "plain", z=.02), P([S([[.22,.52+.04*i],[.42,.52+.04*i]], .006) for i in range(3)], K, "groove", z=.03),
    P(rrect(.56,.42,.26,.1,.02), CR, "plain", z=.02), P(ell(.69,.68,.07), K, "metal", dome=True, z=.02)])
def sheep(): return icon("sheep", [P([rrect(.16,.74,.04,.16), rrect(.84,.74,.04,.16), S([[.1,.78],[.92,.78]], .02)], BR, "wood"),
    P([ell(.36,.5,.12), ell(.5,.44,.13), ell(.64,.5,.12), ell(.5,.58,.14)], W, "cloth", bw=.02, z=.01),
    P(ell(.74,.38,.07,.09), K, "plain", z=.02), P([S([[.42,.66],[.4,.78]], .02), S([[.58,.66],[.6,.78]], .02)], K, "plain")])
def crowd(): return icon("crowd", [P([ell(.2+.15*i,.44+.05*(i%2),.07) for i in range(5)], SK, "plain", dome=True),
    P([rrect(.12+.15*i,.54+.05*(i%2),.16,.36,.07) for i in range(5)], [R,B,G,Y,PU][0], "cloth", bw=.012, z=-.01)])
def magnifier(): return icon("magnifier", [P(S([[.62,.62],[.88,.88]], .05), DB, "wood"), P(ell(.42,.42,.28), K, "metal", z=.01), P(ell(.42,.42,.22), SKY, "glass", a=.6, z=.02), P(ell(.34,.34,.05), W, "plain", z=.03)])
def clockface(): return icon("clockface", [P(ell(.5,.52,.38), W, "plain", bw=.03), P([ell(.5+.3*np.cos(a),.52+.3*np.sin(a),.02) for a in np.linspace(0,2*np.pi,13)[:-1]], K, "plain", z=.01),
    P([S([[.5,.52],[.5,.28]], .02), S([[.5,.52],[.66,.6]], .025)], K, "plain", z=.02), P(ell(.5,.52,.03), R, "plain", z=.03)])
ITEMS=[simittray,coffee,skate,bowling,jumprope,hopscotch,marbles,top,sandcastle,wand,crane,tangle,knight,cards,juggle,typewriter,metronome,piano,bird,chime,radio,sheep,crowd,magnifier,clockface]
