from art2d import *
from design import stroke, annulus, arc, band, drop, wedge
R="#e5333f"; Y="#f2c230"; B="#3a86d6"; G="#4c9a3c"; W="#f4f1ea"; K="#3a3f48"; BR="#b07a45"; DB="#6b4a2b"
GR="#b9c0c8"; SKY="#8ec3f2"; PK="#f29bb0"; OR="#f08a2a"; PU="#8a63d2"; TE="#2fa39a"; SK="#f1d3b8"; BL="#000000"; CR="#f1e2c4"
def icon(slug, parts): return dict(slug=slug, kind="icon", size=(1, 1), parts=parts)
def S(pts, w=.012): return stroke(np.array(pts, float), w)
def wave(y, a=.02, x0=.02, x1=.98, f=12, w=.025): return stroke(np.stack([np.linspace(x0, x1, 40), y + a*np.sin(np.linspace(0, f, 40))], 1), w)
def blob(*pts, it=3): return chaikin(poly(*pts), it)
