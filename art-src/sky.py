from art2d import *

def cloud(slug, blobs, base_y=.72):
    def f():
        shape = [ell(x, y, r, r*.82) for x, y, r in blobs] + [rrect(min(b[0] for b in blobs), base_y - .14, max(b[0] for b in blobs) - min(b[0] for b in blobs), .14, .07)]
        return dict(slug=slug, kind="icon", size=(2, 1), parts=[P(shape, "#f4f6f8", "plain", bw=.04)])
    return f

def tuft():
    blades = [poly((x - .03, .95), (x + lean, .95 - h), (x + .03, .95)) for x, lean, h in [(.3, -.08, .5), (.42, -.02, .7), (.52, .04, .62), (.64, .1, .48), (.36, .02, .4), (.58, -.04, .38)]]
    return dict(slug="tuft", kind="icon", size=(1, 1), parts=[P(chaikin(b, 1), "#6aa864", "plain", bw=.01) for b in blades])

ITEMS = [
    cloud("cloud-1", [(.55, .55, .25), (.95, .4, .34), (1.4, .52, .26)]),
    cloud("cloud-2", [(.6, .5, .3), (1.05, .45, .28), (1.4, .58, .2)]),
    cloud("cloud-3", [(.7, .55, .22), (1.05, .42, .3), (1.35, .58, .18)]),
    tuft,
]
