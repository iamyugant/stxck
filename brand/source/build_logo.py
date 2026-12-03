#!/usr/bin/env python3
"""Stxck logo geometry.

Every shape is built from exact primitives (capsules and circular arcs) and written as a filled outline,
so the masters need no stroke settings and scale the same everywhere. Run it to regenerate the masters:

    python3 brand/source/build_logo.py kit brand/logo/svg        # the delivery masters
    python3 brand/source/build_logo.py concepts /tmp/concepts    # the three explored directions
    python3 brand/source/build_logo.py react src/lib/brandMarks.js  # the same geometry for the app

Design notes live in brand/GUIDELINES.md. Change the numbers at the top, not the paths below.
"""
import math
import os
import sys

# Palette (brand/palette.json is the source of truth for the rest of the kit)
BLUE, CORAL, TEAL = "#0A84FF", "#FF6B35", "#32C6B7"
INK, SLATE, IVORY, NEAR_BLACK, WHITE = "#1D2D44", "#3E5C76", "#F5F7FA", "#121212", "#FFFFFF"

# --- Symbol: the crossover x, drawn on a 256 canvas ----------------------------------------------------
X_STROKE = 44  # arm thickness
X_REACH = 46  # arm end-centre, measured from the canvas edge (so the mark spans 24..232)
X_GAP = 9  # clearance where the blue arm passes over the coral one
X_SMALL_STROKE = 52  # heavier, gapless cut for 16-32 px

# --- Wordmark: monoline geometric, all measurements in outer units on a 128 x-height --------------------
W_STROKE = 24
W_XH = 128  # x-height (outer)
W_ASC = 168  # k ascender (outer)
W_T = 144  # t height (outer)
OVERSHOOT = 2  # round letters overshoot the x-height and baseline by this much
GAPS = {"s-t": 12, "t-x": 14, "x-c": 16, "c-k": 8}


def f(n):
    return ("%.2f" % n).rstrip("0").rstrip(".")


def pt(p):
    return f"{f(p[0])} {f(p[1])}"


def bounds(points):
    xs = [p[0] for p in points]
    ys = [p[1] for p in points]
    return (min(xs), min(ys), max(xs), max(ys))


def merge(boxes):
    return (min(b[0] for b in boxes), min(b[1] for b in boxes), max(b[2] for b in boxes), max(b[3] for b in boxes))


def sweep_for(a, b, m):
    """SVG sweep flag for the short arc from a to b that passes through m."""
    c = ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)
    ang = lambda p: math.atan2(p[1] - c[1], p[0] - c[0])
    full = 2 * math.pi
    return 1 if (ang(m) - ang(a)) % full < (ang(b) - ang(a)) % full else 0


def semi(a, b, m, r):
    return f"A{f(r)} {f(r)} 0 0 {sweep_for(a, b, m)} {pt(b)}"


def unit(a, b):
    dx, dy = b[0] - a[0], b[1] - a[1]
    n = math.hypot(dx, dy)
    return dx / n, dy / n


def capsule(a, b, w):
    """Line from a to b with round ends, as a clockwise outline."""
    r = w / 2
    ux, uy = unit(a, b)
    nx, ny = uy, -ux
    p = lambda base, k: (base[0] + nx * r * k, base[1] + ny * r * k)
    tip_b = (b[0] + ux * r, b[1] + uy * r)
    tip_a = (a[0] - ux * r, a[1] - uy * r)
    d = (
        f"M{pt(p(a, 1))}L{pt(p(b, 1))}{semi(p(b, 1), p(b, -1), tip_b, r)}"
        f"L{pt(p(a, -1))}{semi(p(a, -1), p(a, 1), tip_a, r)}Z"
    )
    box = bounds([(a[0] - r, a[1] - r), (a[0] + r, a[1] + r), (b[0] - r, b[1] - r), (b[0] + r, b[1] + r)])
    return d, box


def half_capsule(outer, inner, w):
    """Round at `outer`, flat at `inner`: one arm of a line that is interrupted."""
    r = w / 2
    ux, uy = unit(outer, inner)
    nx, ny = uy, -ux
    p = lambda base, k: (base[0] + nx * r * k, base[1] + ny * r * k)
    tip = (outer[0] - ux * r, outer[1] - uy * r)
    d = (
        f"M{pt(p(outer, 1))}L{pt(p(inner, 1))}L{pt(p(inner, -1))}L{pt(p(outer, -1))}"
        f"{semi(p(outer, -1), p(outer, 1), tip, r)}Z"
    )
    box = bounds([p(inner, 1), p(inner, -1), (outer[0] - r, outer[1] - r), (outer[0] + r, outer[1] + r)])
    return d, box


def arc_band(c, radius, w, a0, a1, cap0=True, cap1=True):
    """Annular sector on a circle, angles in degrees clockwise from +x (SVG y-down), round or flat ends."""
    if a1 < a0:
        a0, a1, cap0, cap1 = a1, a0, cap1, cap0
    r = w / 2
    ro, ri = radius + r, radius - r
    at = lambda rad, a: (c[0] + rad * math.cos(math.radians(a)), c[1] + rad * math.sin(math.radians(a)))
    large = 1 if a1 - a0 > 180 else 0
    end_o, end_i = at(ro, a1), at(ri, a1)
    start_i, start_o = at(ri, a0), at(ro, a0)
    d = f"M{pt(at(ro, a0))}A{f(ro)} {f(ro)} 0 {large} 1 {pt(end_o)}"
    if cap1:
        d += f"A{f(r)} {f(r)} 0 0 1 {pt(end_i)}"
    else:
        d += f"L{pt(end_i)}"
    d += f"A{f(ri)} {f(ri)} 0 {large} 0 {pt(start_i)}"
    d += f"A{f(r)} {f(r)} 0 0 1 {pt(start_o)}" if cap0 else f"L{pt(start_o)}"
    d += "Z"
    pts = [at(ro, a0 + (a1 - a0) * i / 90) for i in range(91)] + [at(ri, a0 + (a1 - a0) * i / 90) for i in range(91)]
    for a, cap, sign in ((a0, cap0, -1), (a1, cap1, 1)):
        if cap:
            ctr = at(radius, a)
            tx, ty = -math.sin(math.radians(a)) * sign, math.cos(math.radians(a)) * sign
            pts += [
                (ctr[0] + r * math.cos(t), ctr[1] + r * math.sin(t))
                for t in [i * math.pi / 36 for i in range(72)]
                if math.cos(t) * tx + math.sin(t) * ty >= 0
            ]
    return d, bounds(pts)


class Shapes:
    """Shapes grouped by fill colour; each colour becomes one path."""

    def __init__(self):
        self.by_fill = {}
        self.boxes = []

    def add(self, fill, shape, rule=None):
        d, box = shape
        self.by_fill.setdefault((fill, rule), []).append(d)
        self.boxes.append(box)

    def extend(self, other):
        for key, ds in other.by_fill.items():
            self.by_fill.setdefault(key, []).extend(ds)
        self.boxes.extend(other.boxes)

    @property
    def box(self):
        return merge(self.boxes)

    def paths(self, indent="    "):
        rule = lambda r: f' fill-rule="{r}"' if r else ""
        return "\n".join(f'{indent}<path fill="{fill}"{rule(r)} d="{"".join(ds)}"/>' for (fill, r), ds in self.by_fill.items())


# --- Symbols ---------------------------------------------------------------------------------------------
def crossover_x(origin=(0, 0), scale=1.0, gap=X_GAP, stroke=X_STROKE, colors=(BLUE, CORAL)):
    """Rising blue arm passes over the falling coral arm. gap=0 gives the gapless small-size cut."""
    s = scale
    ox, oy = origin
    edge = X_REACH if stroke == X_STROKE else 50
    lo, hi, mid = edge, 256 - edge, 128
    T = lambda x, y: (ox + x * s, oy + y * s)
    w = stroke * s
    out = Shapes()
    rise, fall = colors
    if gap:
        d = (stroke / 2 + gap) / math.sqrt(2)
        out.add(rise, capsule(T(lo, hi), T(hi, lo), w))
        out.add(fall, half_capsule(T(lo, lo), T(mid - d, mid - d), w))
        out.add(fall, half_capsule(T(hi, hi), T(mid + d, mid + d), w))
    else:  # coral first, so the blue arm sits on top where they cross
        out.add(fall, capsule(T(lo, lo), T(hi, hi), w))
        out.add(rise, capsule(T(lo, hi), T(hi, lo), w))
    return out


def balance_s(origin=(0, 0), scale=1.0, colors=(BLUE, CORAL)):
    """Two stacked arcs: one S, one stroke per colour."""
    s = scale
    ox, oy = origin
    R, w = 40, 40
    upper, lower = (128, 88), (128, 168)
    P = lambda c: (ox + c[0] * s, oy + c[1] * s)
    out = Shapes()
    out.add(colors[0], arc_band(P(upper), R * s, w * s, -30, -270, cap0=True, cap1=False))
    out.add(colors[1], arc_band(P(lower), R * s, w * s, -90, 150, cap0=False, cap1=True))
    return out


def answer_bubble(origin=(0, 0), scale=1.0, colors=(BLUE, CORAL)):
    """Speech bubble with three rising bars cut out of it, the tallest filled coral."""
    s = scale
    ox, oy = origin
    T = lambda x, y: (ox + x * s, oy + y * s)
    L, Rt, Tp, Bt, rr = 24, 232, 28, 196, 52
    corner = lambda x, y: pt(T(x, y))
    a = f"{f(rr * s)} {f(rr * s)} 0 0 1"
    bubble = (
        f"M{corner(L + rr, Tp)}H{f(T(Rt - rr, 0)[0])}A{a} {corner(Rt, Tp + rr)}V{f(T(0, Bt - rr)[1])}"
        f"A{a} {corner(Rt - rr, Bt)}H{f(T(136, 0)[0])}L{corner(63.22, 232)}L{corner(84, Bt)}H{f(T(L + rr, 0)[0])}"
        f"A{a} {corner(L, Bt - rr)}V{f(T(0, Tp + rr)[1])}A{a} {corner(L + rr, Tp)}Z"
    )
    bars = [(88, 136), (128, 108), (168, 76)]  # x, top of each bar; all stand on y=156
    cuts = [capsule(T(x, 156), T(x, top), 28 * s) for x, top in bars]
    out = Shapes()
    out.add(colors[0], (bubble + "".join(d for d, _ in cuts), (T(L, Tp)[0], T(L, Tp)[1], T(Rt, Bt)[0], T(63.22, 232)[1])), rule="evenodd")
    out.add(colors[1], cuts[-1])  # the tallest bar is filled coral
    return out


# --- Wordmark ---------------------------------------------------------------------------------------------
def letters(x0, base, color):
    """Return ({letter: Shapes}, {letter: left edge}, right edge) for "stxck" with the baseline at `base`.

    The x is left to the caller (plain ink, or the two-colour crossover).
    """
    r = W_STROKE / 2
    lo, hi = base - r, base - W_XH + r  # bottom / top centre-lines of flat letters
    out, pos = {}, {}
    x = x0

    # s: two stacked circles, overshooting the x-height and baseline
    R = 27
    top_outer = base - W_XH - OVERSHOOT
    s_ = Shapes()
    s_.add(color, arc_band((x + R + r, top_outer + R + r), R, W_STROKE, -25, -270))
    s_.add(color, arc_band((x + R + r, base + OVERSHOOT - R - r), R, W_STROKE, -90, 155))
    out["s"], pos["s"] = s_, x
    x = s_.box[2] + GAPS["s-t"]

    # t: stem, crossbar and a curved foot
    xs = x + 34
    t = Shapes()
    t.add(color, capsule((xs, base - W_T + r), (xs, lo - 26), W_STROKE))
    t.add(color, capsule((xs - 22, hi), (xs + 30, hi), W_STROKE))
    t.add(color, arc_band((xs + 26, lo - 26), 26, W_STROKE, 180, 90))
    t.add(color, capsule((xs + 26, lo), (xs + 38, lo), W_STROKE))
    out["t"], pos["t"] = t, x
    x = t.box[2] + GAPS["t-x"]

    pos["x"] = x
    x += W_XH + GAPS["x-c"]

    # c: open circle, aperture on the right
    Rc = 53
    c = Shapes()
    c.add(color, arc_band((x + Rc + r, base - W_XH / 2), Rc, W_STROKE, 40, 320))
    out["c"], pos["c"] = c, x
    x = c.box[2] + GAPS["c-k"]

    # k: stem with a "<" at x-height
    xk = x + r
    k = Shapes()
    k.add(color, capsule((xk, base - W_ASC + r), (xk, lo), W_STROKE))
    mid = (xk, base - W_XH / 2)
    k.add(color, capsule(mid, (xk + 52, hi), W_STROKE))
    k.add(color, capsule(mid, (xk + 52, lo), W_STROKE))
    out["k"], pos["k"] = k, x
    return out, pos, k.box[2]


def ink_x(x0, base, color):
    r = W_STROKE / 2
    lo, hi = base - r, base - W_XH + r
    out = Shapes()
    out.add(color, capsule((x0 + r, lo), (x0 + W_XH - r, hi), W_STROKE))
    out.add(color, capsule((x0 + r, hi), (x0 + W_XH - r, lo), W_STROKE))
    return out


def wordmark(x0, base, ink=INK, x_style="ink"):
    parts, pos, end = letters(x0, base, ink)
    word = Shapes()
    for ch in "st":
        word.extend(parts[ch])
    if x_style == "color":
        sc = W_XH / 208
        word.extend(crossover_x(origin=(pos["x"] - 24 * sc, base - W_XH - 24 * sc), scale=sc))
    else:
        word.extend(ink_x(pos["x"], base, ink))
    for ch in "ck":
        word.extend(parts[ch])
    return word, end


# --- Assembly ----------------------------------------------------------------------------------------------
def svg(title, shapes, pad=24, groups=None, bg=None, view=None):
    if view:
        x0, y0, x1, y1 = view
    else:  # integer canvas, so the lockups sit on a clean grid
        b = shapes.box
        x0, y0, x1, y1 = math.floor(b[0] - pad), math.floor(b[1] - pad), math.ceil(b[2] + pad), math.ceil(b[3] + pad)
    w, h = x1 - x0, y1 - y0
    body = groups if groups else f'  <g id="logo">\n{shapes.paths()}\n  </g>'
    back = f'  <rect x="{f(x0)}" y="{f(y0)}" width="{f(w)}" height="{f(h)}" fill="{bg}"/>\n' if bg else ""
    return (
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{f(x0)} {f(y0)} {f(w)} {f(h)}" width="{f(w)}" height="{f(h)}" '
        f'role="img" aria-labelledby="title">\n  <title id="title">{title}</title>\n{back}{body}\n</svg>\n'
    )


def square_symbol(title, shapes):
    """Symbol on the 256 canvas exactly as designed (24 px padding)."""
    return svg(title, shapes, view=(0, 0, 256, 256))


def horizontal_parts(symbol_fn, ink=INK, mark_fit=(24, 192)):
    """The symbol and the wordmark of the horizontal lockup, in lockup coordinates."""
    top, bottom = mark_fit
    nb = symbol_fn((0, 0), 1.0).box
    scale = (bottom - top) / (nb[3] - nb[1])
    mark = symbol_fn((24 - nb[0] * scale, top - nb[1] * scale), scale)
    word, _ = wordmark(24 + (nb[2] - nb[0]) * scale + 40, 192, ink)
    return mark, word


def lockups(symbol_fn, label, ink=INK, mark_fit=(24, 192)):
    """Return (horizontal, stacked) SVG strings for a symbol builder."""
    base = 192
    mark, word = horizontal_parts(symbol_fn, ink, mark_fit)
    h = Shapes()
    h.extend(mark)
    h.extend(word)
    horizontal = svg(f"{label} logo", h, groups=f'  <g id="symbol">\n{mark.paths()}\n  </g>\n  <g id="wordmark">\n{word.paths()}\n  </g>')

    word_only, wend = wordmark(0, base, ink)
    word_w = wend
    nat2 = symbol_fn((0, 0), 1.0)
    nb2 = nat2.box
    mark2 = symbol_fn((word_w / 2 - (nb2[0] + nb2[2]) / 2, -(nb2[3] - nb2[1]) - 48 - nb2[1]), 1.0)
    st = Shapes()
    st.extend(mark2)
    st.extend(word_only)
    stacked = svg(f"{label} logo", st, groups=f'  <g id="symbol">\n{mark2.paths()}\n  </g>\n  <g id="wordmark">\n{word_only.paths()}\n  </g>')
    return horizontal, stacked


def write(path, text):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w") as fh:
        fh.write(text)


# --- Icons ---------------------------------------------------------------------------------------------------
def tile_icon(title, symbol_scale, rounded=True, tile=INK):
    """Gapless crossover x on a solid tile. Rounded for the app icon and favicon, full-bleed for maskable/apple-touch."""
    nat = crossover_x(gap=0, stroke=X_SMALL_STROKE)
    nb = nat.box
    mark = crossover_x(
        origin=(128 - (nb[0] + nb[2]) / 2 * symbol_scale, 128 - (nb[1] + nb[3]) / 2 * symbol_scale),
        scale=symbol_scale,
        gap=0,
        stroke=X_SMALL_STROKE,
    )
    rx = ' rx="56"' if rounded else ""
    return (
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256" width="256" height="256" role="img" aria-labelledby="title">\n'
        f'  <title id="title">{title}</title>\n  <rect width="256" height="256"{rx} fill="{tile}"/>\n'
        f'  <g id="symbol">\n{mark.paths()}\n  </g>\n</svg>\n'
    )


def build_kit(out):
    write(f"{out}/stxck-symbol.svg", square_symbol("Stxck symbol", crossover_x()))
    write(f"{out}/stxck-symbol-small.svg", square_symbol("Stxck symbol, small-size cut", crossover_x(gap=0, stroke=X_SMALL_STROKE)))

    for suffix, ink in (("", INK), ("-dark", WHITE)):
        word, _ = wordmark(0, 192, ink, x_style="color")
        write(f"{out}/stxck-wordmark{suffix}.svg", svg("Stxck", word))
        horizontal, stacked = lockups(crossover_x, "Stxck", ink=ink)
        write(f"{out}/stxck-horizontal{suffix}.svg", horizontal)
        write(f"{out}/stxck-stacked{suffix}.svg", stacked)

    write(f"{out}/stxck-app-icon.svg", tile_icon("Stxck app icon", 0.70))
    write(f"{out}/stxck-favicon.svg", tile_icon("Stxck", 0.80))
    write(f"{out}/stxck-maskable.svg", tile_icon("Stxck maskable icon", 0.62, rounded=False))
    write(f"{out}/stxck-apple-touch.svg", tile_icon("Stxck", 0.66, rounded=False))
    print("kit written to", out)


def view_of(shapes, pad=2):
    b = shapes.box
    x0, y0, x1, y1 = math.floor(b[0] - pad), math.floor(b[1] - pad), math.ceil(b[2] + pad), math.ceil(b[3] + pad)
    return f"{x0} {y0} {x1 - x0} {y1 - y0}"


def parts(shapes, ink=INK):
    """Split a lockup into its blue arm, coral arms and ink letters, as path strings."""
    get = lambda fill: shapes.by_fill.get((fill, None), [])
    return {"blue": "".join(get(BLUE)), "coral": get(CORAL), "ink": "".join(get(ink))}


def build_react(out):
    """Write the marks as a JS module so the app draws exactly the geometry in the kit."""
    import json

    symbol = parts(crossover_x())
    small = parts(crossover_x(gap=0, stroke=X_SMALL_STROKE))
    word, _ = wordmark(0, 192, INK, x_style="color")
    mark, letters = horizontal_parts(crossover_x)
    horizontal = Shapes()
    horizontal.extend(mark)
    horizontal.extend(letters)

    def entry(view, p):
        return {"viewBox": view, **p}

    data = {
        "SYMBOL": entry("0 0 256 256", symbol),
        "SYMBOL_SMALL": entry("0 0 256 256", small),
        "WORDMARK": entry(view_of(word), parts(word)),
        "HORIZONTAL": entry(view_of(horizontal), parts(horizontal)),
    }
    lines = ["// Generated by brand/source/build_logo.py (react mode). Edit the generator, not this file.", ""]
    for name, value in data.items():
        lines.append(f"export const {name} = {json.dumps(value, indent=2)}")
        lines.append("")
    write(out, "\n".join(lines))
    print("react marks written to", out)


def build_concepts(out):
    concepts = {"a": ("Crossover", crossover_x), "b": ("Balance", balance_s), "c": ("Answer", answer_bubble)}
    for key, (name, fn) in concepts.items():
        write(f"{out}/{key}-symbol.svg", square_symbol(f"Stxck {name} symbol", fn()))
        horizontal, stacked = lockups(fn, f"Stxck {name}")
        write(f"{out}/{key}-lockup.svg", horizontal)
        write(f"{out}/{key}-stacked.svg", stacked)
    print("concepts written to", out)


if __name__ == "__main__":
    mode, out = (sys.argv[1], sys.argv[2]) if len(sys.argv) > 2 else ("kit", "brand/logo/svg")
    {"kit": build_kit, "concepts": build_concepts, "react": build_react}[mode](out)
