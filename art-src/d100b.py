from hdr import *
def level(): return icon("level", [P(rrect(.2,.14,.6,.4,.01), BR, "wood", bw=.02), P(rrect(.26,.2,.48,.28), SKY, "plain", z=.01), P(poly((.3,.44),(.46,.3),(.56,.4),(.7,.26),(.7,.44)), G, "plain", z=.02),
    P(rrect(.1,.7,.8,.12,.03), Y, "plain", bw=.015), P(rrect(.42,.72,.16,.08,.04), "#e3f1f8", "glass", z=.01), P(ell(.5,.76,.025), W, "plain", z=.02)])
def knife(): return icon("knife", [P(wedge(.46,.58,.36,-np.pi*.1,np.pi*1.6), PK, "plain", bw=.02), P(wedge(.52,.54,.36,-np.pi*.4,-np.pi*.12), PK, "plain", bw=.02, z=.01),
    P(S([[.46,.58],[.82,.58]], .006), BL, "groove", z=.02), P(poly((.6,.06),(.66,.06),(.64,.42),(.6,.44)), GR, "metal", z=.03), P(rrect(.585,.0,.09,.1,.02), K, "wood", z=.04)])
def jars(): return icon("jars", [P([rrect(.08+.22*i,.34,.18,.5,.04) for i in range(4)], "#e3f1f8", "glass", a=.5, bw=.012),
    P([rrect(.1+.22*i,.5-.04*i,.14,.32+.04*i,.03) for i in range(4)], "#c9b6ef", "plain", z=-.01), P([rrect(.06+.22*i,.28,.22,.07,.02) for i in range(4)], GR, "metal", z=.01)])
def scales(): return icon("scales", [P(S([[.5,.16],[.5,.86]], .025), K, "metal"), P(rrect(.3,.84,.4,.07,.02), BR, "wood"), P(S([[.14,.24],[.86,.24]], .02), K, "metal", z=.01),
    P([S([[.14,.24],[.08,.54]], .006), S([[.14,.24],[.24,.54]], .006), S([[.86,.24],[.78,.48]], .006), S([[.86,.24],[.94,.48]], .006)], K, "plain"),
    P([band(.16,.54,.12,.0001,.4,0,0,np.pi), band(.86,.48,.12,.0001,.4,0,0,np.pi)], "#e2b648", "metal", z=.02), P(ell(.16,.52,.04), Y, "metal", z=.03)])
def raft(): return icon("raft", [P(wave(.8), SKY, "plain"), P(poly((.12,.62),(.88,.62),(.8,.76),(.2,.76)), BR, "wood", bw=.02, z=.01),
    P(blob((.24,.62),(.26,.5),(.34,.44),(.4,.52),(.36,.62)), OR, "plain", z=.02), P(blob((.5,.62),(.48,.46),(.56,.36),(.62,.48),(.6,.62)), W, "plain", z=.02),
    P(rrect(.7,.5,.12,.12,.02), "#e2c065", "cloth", z=.02)])
def tiles(): return icon("tiles", [P(rrect(.1,.1,.8,.8,.03), K, "wood"), P([rrect(.13+.26*i,.13+.26*j,.22,.22,.02) for i in range(3) for j in range(3) if (i,j)!=(2,2)], CR, "wood", z=.01, bw=.01),
    P([S([[.2,.2],[.28,.28]], .01), S([[.46,.2],[.54,.28]], .01)], BR, "groove", z=.02)])
def bulbs(): return icon("bulbs", [P([ell(.22+.28*i,.22+.28*j,.1) for i in range(3) for j in range(3) if (i+j)%2==0], Y, "glass", dome=True),
    P([ell(.22+.28*i,.22+.28*j,.1) for i in range(3) for j in range(3) if (i+j)%2==1], K, "plain")])
def pipes(): return icon("pipes", [P([S([[.08,.3],[.5,.3],[.5,.74],[.92,.74]], .07)], GR, "metal"), P([rrect(.44,.24,.12,.12,.02), rrect(.44,.68,.12,.12,.02)], "#8a9098", "metal", z=.01),
    P(drop(.9,.86,.04), SKY, "plain", z=.02), P(rrect(.04,.22,.06,.16,.02), R, "metal", z=.02)])
def mirror(): return icon("mirror", [P(S([[.06,.1],[.5,.5]], .02), Y, "plain"), P(S([[.5,.5],[.9,.2]], .02), Y, "plain"),
    P(rrect(.36,.56,.28,.06,.02), "#e3f1f8", "glass", bw=.015, z=.01), P(rrect(.46,.62,.08,.24), BR, "wood"), P(ell(.12,.14,.08), Y, "plain", z=.02)])
def stones(): return icon("stones", [P(ell(.5,.56,.44,.32), SKY, "plain", bw=.02), P([ell(.2,.6,.08,.05), ell(.38,.5,.08,.05), ell(.56,.6,.08,.05), ell(.76,.52,.08,.05)], GR, "stone", bw=.012, z=.01),
    P(S([[.12,.64],[.06,.44]], .01), G, "plain")])
def keys(): return icon("keys", [P(annulus(.5,.22,.12,.09), GR, "metal"), P([S([[.44,.3],[.24,.76]], .035), S([[.56,.3],[.76,.76]], .035)], "#e2b648", "metal", z=.01),
    P([annulus(.24,.8,.08,.035), annulus(.76,.8,.08,.035)], "#e2b648", "metal", z=.02), P([rrect(.28,.48,.08,.04), rrect(.6,.5,.08,.04)], "#e2b648", "metal", z=.01)])
def list_(): return icon("list", [P(rrect(.2,.08,.6,.84,.02), W, "plain", bw=.015), P([S([[.32,.24+.12*i],[.7-.06*(i%2),.24+.12*i]], .008) for i in range(6)], K, "groove", z=.01),
    P([S([[.26,.24],[.28,.27],[.31,.21]], .008), S([[.26,.36],[.28,.39],[.31,.33]], .008)], G, "plain", z=.02)])
list_.__name__ = "list"
def faces(): return icon("faces", [P([ell(.3,.4,.16), ell(.7,.4,.16)], SK, "plain", dome=True), P([band(.3,.4,.17,.0001,1,0,np.pi,2*np.pi), band(.7,.4,.17,.0001,1,0,np.pi,2*np.pi)], DB, "plain", z=.01),
    P([rrect(.14,.7,.32,.14,.02), rrect(.54,.7,.32,.14,.02)], W, "plain", bw=.012, z=.02), P([S([[.2,.77],[.38,.77]], .008), S([[.6,.77],[.8,.77]], .008)], R, "plain", z=.03)])
def cups(): return icon("cups", [P([poly((.06+.31*i,.72),(.3+.31*i,.72),(.26+.31*i,.36),(.1+.31*i,.36)) for i in range(3)], R, "plain", bw=.015),
    P(ell(.49,.84,.05), W, "plain", dome=True), P([S([[.26,.24],[.36,.18],[.46,.24]], .008)], K, "plain")])
def pairs(): return icon("pairs", [P([rrect(.1+.28*i,.12+.4*j,.22,.32,.03) for i in range(3) for j in range(2)], B, "plain", bw=.015),
    P([rrect(.38,.12,.22,.32,.03), rrect(.66,.52,.22,.32,.03)], W, "plain", bw=.015, z=.01), P([ell(.49,.28,.05), ell(.77,.68,.05)], R, "plain", z=.02)])
def pot(): return icon("pot", [P([S([[.36,.3],[.38,.16]], .01), S([[.5,.3],[.52,.14]], .01), S([[.64,.3],[.62,.18]], .01)], GR, "plain"),
    P(rrect(.16,.36,.68,.46,.06), K, "metal", bw=.02), P(rrect(.1,.32,.8,.08,.03), "#5b6270", "metal", z=.01), P([rrect(.04,.46,.12,.06,.02), rrect(.84,.46,.12,.06,.02)], K, "metal")])
def map_(): return icon("map", [P(poly((.08,.2),(.36,.12),(.64,.2),(.92,.12),(.92,.8),(.64,.88),(.36,.8),(.08,.88)), CR, "plain", bw=.015),
    P([S([[.36,.12],[.36,.8]], .006), S([[.64,.2],[.64,.88]], .006)], BR, "groove", z=.01), P(S([[.16,.74],[.3,.5],[.5,.6],[.7,.36]], .012), R, "plain", z=.02), P(drop(.74,.3,.06), R, "plain", z=.03)])
map_.__name__ = "map"
def rings(): return icon("rings", [P(rrect(.08,.84,.84,.06,.02), BR, "wood"), P([rrect(.2,.3,.04,.54), rrect(.48,.3,.04,.54), rrect(.76,.3,.04,.54)], DB, "wood"),
    P(rrect(.08,.74,.28,.1,.04), R, "wood", z=.01, bw=.012), P(rrect(.12,.64,.2,.1,.04), Y, "wood", z=.01, bw=.012), P(rrect(.16,.54,.12,.1,.04), B, "wood", z=.01, bw=.012)])
def mole(): return icon("mole", [P(ell(.5,.82,.4,.1), DB, "plain"), P(blob((.28,.82),(.3,.46),(.5,.32),(.7,.46),(.72,.82)), "#8a6a50", "cloth", bw=.02, z=.01),
    P(ell(.5,.56,.06,.04), PK, "plain", z=.02), P([ell(.42,.48,.018), ell(.58,.48,.018)], BL, "groove"), P(rrect(.44,.62,.12,.06,.02), W, "plain", z=.02)])
def flyswat(): return icon("flyswat", [P(S([[.86,.92],[.56,.5]], .025), R, "plain"), P(rrect(.26,.14,.34,.4,.04), R, "plain", bw=.015, z=.01),
    P([S([[.3,.2+.07*i],[.56,.2+.07*i]], .006) for i in range(5)], BL, "groove", z=.02), P(ell(.2,.74,.05), K, "plain"), P([ell(.15,.68,.05,.03), ell(.25,.68,.05,.03)], "#e3f1f8", "glass", a=.6)])
def glove(): return icon("glove", [P(blob((.3,.9),(.22,.5),(.2,.24),(.3,.2),(.36,.42),(.38,.14),(.48,.12),(.5,.38),(.56,.12),(.66,.14),(.64,.4),(.74,.22),(.82,.28),(.74,.6),(.7,.9)), G, "leather", bw=.02),
    P(rrect(.28,.76,.44,.12,.03), W, "cloth", z=.01)])
def paddle(): return icon("paddle", [P(S([[.66,.66],[.86,.9]], .06), DB, "wood"), P(ell(.44,.42,.3,.28), R, "plain", bw=.02, z=.01), P(ell(.86,.2,.07), W, "plain", dome=True)])
def egg(): return icon("egg", [P(blob((.5,.12),(.7,.3),(.74,.6),(.5,.84),(.26,.6),(.3,.3)), W, "plain", bw=.02), P([S([[.3,.5],[.4,.44],[.48,.52],[.58,.44],[.7,.5]], .008)], K, "plain", z=.01)])
def cookie(): return icon("cookie", [P(blob((.5,.12),(.62,.38),(.9,.4),(.68,.58),(.76,.86),(.5,.7),(.24,.86),(.32,.58),(.1,.4),(.38,.38)), "#d9a35b", "plain", bw=.02),
    P([ell(.44,.46,.03), ell(.58,.56,.03), ell(.48,.66,.03)], DB, "plain", z=.01)])
def cake(): return icon("cake", [P(rrect(.14,.48,.72,.38,.04), PK, "plain", bw=.02), P(stroke(np.stack([np.linspace(.14,.86,30), .5+.04*np.abs(np.sin(np.linspace(0,9,30)))],1), .04), W, "plain", z=.01),
    P(poly((.6,.06),(.78,.24),(.68,.3),(.56,.16)), W, "cloth", bw=.012, z=.02), P(S([[.66,.28],[.56,.42]], .015), W, "plain", z=.02), P(ell(.36,.4,.05), R, "plain", dome=True, z=.02)])
ITEMS=[level,knife,jars,scales,raft,tiles,bulbs,pipes,mirror,stones,keys,list_,faces,cups,pairs,pot,map_,rings,mole,flyswat,glove,paddle,egg,cookie,cake]
