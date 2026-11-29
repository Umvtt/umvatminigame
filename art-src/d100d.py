from hdr import *
def telescope(): return icon("telescope", [P([S([[.5,.56],[.3,.9]], .015), S([[.5,.56],[.7,.9]], .015), S([[.5,.56],[.5,.9]], .015)], DB, "wood"),
    P(poly((.16,.62),(.8,.24),(.86,.36),(.22,.74)), "#5b6270", "metal", bw=.02, z=.01), P(rrect(.78,.2,.1,.2,.02), K, "metal", z=.02), P([ell(.2,.16,.02), ell(.4,.1,.015), ell(.68,.06,.02)], Y, "plain")])
def rocket(): return icon("rocket", [P(blob((.5,.06),(.66,.3),(.64,.7),(.36,.7),(.34,.3)), W, "metal", bw=.02), P([poly((.36,.5),(.22,.76),(.36,.7)), poly((.64,.5),(.78,.76),(.64,.7))], R, "metal", z=.01),
    P(ell(.5,.36,.07), SKY, "glass", z=.02), P(drop(.5,.82,.07) if False else poly((.42,.7),(.58,.7),(.5,.94)), OR, "plain", z=-.01)])
def satellite(): return icon("satellite", [P(ell(.5,.5,.18), B, "plain", dome=True), P(annulus(.5,.5,.42,.4,.4,.3), GR, "plain", z=.01), P(rrect(.74,.12,.12,.1,.02), GR, "metal", z=.02),
    P([rrect(.64,.14,.08,.06), rrect(.88,.14,.08,.06)], "#3a6e9c", "metal", z=.02)])
def magnet(): return icon("magnet", [P(band(.5,.44,.3,.14,1,0,np.pi,2*np.pi), R, "metal", bw=.02), P([rrect(.2,.44,.16,.26), rrect(.64,.44,.16,.26)], R, "metal", bw=.02),
    P([rrect(.2,.7,.16,.12), rrect(.64,.7,.16,.12)], GR, "metal", z=.01, bw=.015), P(S([[.44,.9],[.56,.9],[.56,.84],[.46,.84]], .01), GR, "metal")])
def seesaw(): return icon("seesaw", [P(poly((.4,.88),(.6,.88),(.5,.66)), BR, "wood", bw=.015), P(S([[.08,.56],[.92,.74]], .04), R, "wood", z=.01),
    P([ell(.18,.42,.07), ell(.82,.56,.07)], SK, "plain", dome=True, z=.02), P([rrect(.12,.48,.12,.1,.03), rrect(.76,.62,.12,.08,.03)], B, "cloth", z=.02)])
def pendulum(): return icon("pendulum", [P(S([[.1,.1],[.6,.1]], .03), Y, "metal"), P(S([[.5,.1],[.3,.6]], .008), K, "plain"), P(ell(.28,.66,.12), K, "metal", dome=True, z=.01),
    P([rrect(.6,.4,.3,.5,.01)], "#c9a88a", "stone", bw=.015), P([rrect(.64+.1*i,.46+.12*j,.06,.06) for i in range(3) for j in range(3)], K, "plain", z=.01)])
def slingshot(): return icon("slingshot", [P(S([[.5,.92],[.5,.56],[.3,.2]], .05), BR, "wood"), P(S([[.5,.56],[.7,.2]], .05), BR, "wood"), P(S([[.3,.22],[.5,.5],[.7,.22]], .015), K, "plain", z=.01), P(ell(.5,.5,.05), GR, "stone", z=.02)])
def golf(): return icon("golf", [P(ell(.5,.78,.42,.14), G, "plain", bw=.015), P(ell(.66,.78,.06,.025), BL, "groove", z=.01), P(S([[.66,.78],[.66,.24]], .01), K, "plain", z=.02), P(poly((.66,.24),(.86,.3),(.66,.36)), R, "cloth", z=.02),
    P(ell(.3,.74,.04), W, "plain", dome=True, z=.02)])
def pool(): return icon("pool", [P(rrect(.06,.18,.88,.64,.04), BR, "wood", bw=.02), P(rrect(.12,.24,.76,.52,.02), G, "cloth", z=.01), P([ell(x,y,.04) for x in (.12,.5,.88) for y in (.24,.76)], BL, "groove", z=.02),
    P([ell(.36,.5,.04), ell(.62,.42,.04)], [W][0], "plain", dome=True, z=.02), P(ell(.66,.56,.04), R, "plain", dome=True, z=.02)])
def curling(): return icon("curling", [P(ell(.5,.66,.4,.2), GR, "stone", bw=.02), P(ell(.5,.6,.36,.16), "#9aa2ac", "stone", z=.01), P(band(.5,.5,.18,.12,.5,0,np.pi,2*np.pi), R, "plain", z=.02),
    P(rrect(.32,.42,.36,.06,.03), R, "plain", z=.02)])
def bow(): return icon("bow", [P(S([[.24,.08],[.12,.5],[.24,.92]], .03), BR, "wood"), P(S([[.24,.08],[.24,.92]], .006), K, "plain"), P(S([[.24,.5],[.9,.5]], .012), DB, "wood", z=.01),
    P(poly((.86,.44),(.96,.5),(.86,.56)), GR, "metal", z=.02), P([poly((.24,.5),(.3,.44),(.34,.5)), poly((.24,.5),(.3,.56),(.34,.5))], R, "cloth", z=.02)])
def bike(): return icon("bike", [P([annulus(.24,.66,.18,.15), annulus(.76,.66,.18,.15)], K, "plain"), P(S([[.24,.66],[.42,.4],[.68,.4],[.76,.66],[.5,.66],[.42,.4]], .022), B, "metal", z=.01),
    P(S([[.68,.4],[.66,.28],[.76,.26]], .02), K, "metal"), P(rrect(.36,.32,.14,.05,.02), K, "leather", z=.02)])
def wardrobe(): return icon("wardrobe", [P(rrect(.2,.08,.6,.84,.03), BR, "wood", bw=.02), P(S([[.5,.1],[.5,.9]], .008), DB, "groove", z=.01), P([ell(.46,.5,.02), ell(.54,.5,.02)], Y, "metal", z=.02),
    P(rrect(.08,.72,.2,.18,.02), R, "cloth", z=.03, bw=.012), P(poly((.66,.86),(.92,.86),(.9,.92),(.68,.92)), B, "leather", z=.03)])
def laundry(): return icon("laundry", [P(S([[.04,.2],[.5,.28],[.96,.2]], .01), K, "plain"), P(poly((.1,.22),(.4,.27),(.38,.62),(.14,.58)), B, "cloth", bw=.015, z=.01),
    P(poly((.56,.27),(.86,.22),(.84,.48),(.74,.48),(.74,.7),(.64,.7),(.64,.5),(.58,.5)), R, "cloth", bw=.015, z=.01), P([rrect(.2,.18,.03,.08), rrect(.68,.2,.03,.08)], BR, "wood", z=.02)])
def dishes(): return icon("dishes", [P([ell(.5,.82-.1*i,.34,.07) for i in range(4)], W, "plain", bw=.015), P([ell(.3,.3,.06), ell(.44,.2,.05), ell(.66,.26,.07)], "#e3f1f8", "glass", a=.5, bw=.01)])
def iron(): return icon("iron", [P(poly((.08,.74),(.9,.74),(.86,.52),(.5,.4),(.2,.48)), "#5b8def", "metal", bw=.02), P(band(.56,.46,.2,.14,.8,0,np.pi,2*np.pi), K, "plain", z=.01),
    P([S([[.1,.86],[.3,.86]], .008), S([[.4,.88],[.7,.88]], .008)], GR, "plain"), P(ell(.3,.64,.03), R, "plain", z=.02)])
def squeegee(): return icon("squeegee", [P(rrect(.08,.08,.84,.84,.02), SKY, "glass", a=.5, bw=.02), P(S([[.5,.08],[.5,.92]], .015), BR, "wood", z=.01),
    P(S([[.22,.6],[.66,.32]], .03), K, "plain", z=.02), P(S([[.44,.46],[.62,.74]], .025), Y, "plain", z=.02), P([ell(.2,.24,.03), ell(.76,.66,.03)], W, "plain")])
def sofa(): return icon("sofa", [P(rrect(.12,.34,.76,.3,.06), TE, "cloth", bw=.02), P([rrect(.04,.46,.16,.3,.05), rrect(.8,.46,.16,.3,.05)], TE, "cloth", bw=.02, z=.01), P(rrect(.18,.56,.64,.18,.04), TE, "cloth", z=.005, bw=.015),
    P([rrect(.14,.76,.05,.08), rrect(.81,.76,.05,.08)], DB, "wood")])
def parcel(): return icon("parcel", [P(poly((.14,.36),(.5,.2),(.86,.36),(.86,.76),(.5,.92),(.14,.76)), "#c98a3e", "plain", bw=.02), P(poly((.14,.36),(.5,.52),(.86,.36),(.5,.2)), "#d9a35b", "plain", z=.01, bw=.012),
    P(S([[.5,.52],[.5,.92]], .008), DB, "groove", z=.02), P([S([[.3,.28],[.66,.44]], .03)], CR, "plain", z=.02)])
def letter(): return icon("letter", [P(rrect(.1,.24,.8,.52,.02), W, "plain", bw=.02), P(poly((.1,.24),(.5,.54),(.9,.24)), "#e6e2d8", "plain", z=.01, bw=.012), P(rrect(.72,.3,.12,.14), R, "plain", z=.02)])
def scissors(): return icon("scissors", [P([annulus(.22,.72,.12,.07), annulus(.42,.82,.12,.07)], R, "plain"), P([poly((.3,.64),(.9,.16),(.36,.7)), poly((.48,.72),(.9,.2),(.42,.76))], GR, "metal", bw=.012, z=.01), P(ell(.4,.66,.02), K, "metal", z=.02)])
def roller(): return icon("roller", [P(rrect(.06,.4,.88,.5,.02), TE, "plain", z=-.01), P(rrect(.2,.14,.56,.18,.08), W, "cloth", bw=.02), P(S([[.76,.22],[.86,.22],[.86,.42],[.5,.46],[.5,.9]], .025), K, "metal", z=.01),
    P(rrect(.44,.66,.12,.26,.04), R, "wood", z=.02)])
def pen(): return icon("pen", [P(rrect(.06,.06,.88,.88,.02), CR, "plain", bw=.015), P(S([[.2,.72],[.3,.44],[.44,.62],[.56,.3],[.72,.5]], .04), BL, "plain", z=.01),
    P(poly((.62,.9),(.9,.3),(.94,.32),(.68,.92)), BR, "wood", z=.02, bw=.012)])
def photo(): return icon("photo", [P(rrect(.06,.5,.88,.36,.04), "#c94a4a", "plain", bw=.02), P(rrect(.12,.56,.76,.24,.02), "#e88a8a", "plain", a=.8, z=.01), P(rrect(.28,.16,.44,.5,.01), W, "plain", bw=.015, z=.02),
    P(poly((.32,.56),(.44,.4),(.52,.5),(.6,.36),(.68,.56)), K, "plain", z=.03), P(S([[.5,.04],[.5,.16]], .01), K, "plain"), P(rrect(.46,.12,.08,.06), GR, "metal", z=.03)])
def gift(): return icon("gift", [P(rrect(.14,.4,.72,.48,.02), B, "cloth", bw=.02), P(rrect(.1,.3,.8,.14,.02), B, "cloth", bw=.02, z=.01), P([rrect(.45,.3,.1,.58)], Y, "cloth", z=.02),
    P([ell(.38,.24,.12,.07,a=.4), ell(.62,.24,.12,.07,a=-.4)], Y, "cloth", bw=.015, z=.03)])
def leaf(): return icon("leafy2", [])
ITEMS=[telescope,rocket,satellite,magnet,seesaw,pendulum,slingshot,golf,pool,curling,bow,bike,wardrobe,laundry,dishes,iron,squeegee,sofa,parcel,letter,scissors,roller,pen,photo,gift]
