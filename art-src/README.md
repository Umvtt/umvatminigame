# Game pictures

The pictures in `public/art/` are drawn with code.

- `design.py` describes every picture (shapes, colours, materials).
- `art2d.py` renders them (needs numpy, scipy, Pillow, contourpy).

To change one, edit its function in `design.py`, then:

```
python3 art2d.py design.py --mode color --out out --size 512
```

and convert `out/color/<name>.png` to `public/art/<name>.webp`.
