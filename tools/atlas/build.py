"""Build the Research Atlas geometry and data.

Run:  python3 tools/atlas/build.py

Writes:
  assets/js/atlas-data.js
  tools/atlas/preview.html   (design proof, not linked from the site)
  tools/atlas/report.txt     (validation + layout diagnostics)
"""
from __future__ import annotations

import json
import math
import random
import re
import sys
import zlib
from datetime import date
from pathlib import Path

import numpy as np
from scipy.optimize import linear_sum_assignment
from scipy.spatial import Voronoi
from shapely.geometry import LineString, MultiPolygon, Point, Polygon, box
from shapely.ops import unary_union
from shapely.prepared import prep

ROOT = Path(__file__).resolve().parents[2]
DETAILS_DIR = ROOT / "tools" / "atlas"
sys.path.insert(0, str(ROOT / "tools" / "atlas"))
from taxonomy import DOMAINS  # noqa: E402

OUT_DATA = ROOT / "assets" / "js" / "atlas-data.js"
OUT_DIR = ROOT / "tools" / "atlas"

W, H = 1600.0, 1000.0
FRAME = (34.0, 34.0, 1566.0, 970.0)
PAPER = "#F6F2E9"
INK = "#23221E"
SEED = 20261208

# Hand-placed field anchors. Deliberately not a perfect grid: the final borders
# come from the leaf-level Voronoi, so these only set the broad geography.
ANCHORS = {
    "theory":   (178, 222),
    "data":     (556, 150),
    "ml":       (936, 250),
    "nlp":      (1300, 166),
    "vision":   (1408, 468),
    "robotics": (1300, 800),
    "security": (990, 722),
    "hci":      (708, 832),
    "society":  (372, 804),
    "compsci":  (152, 596),
    "plse":     (438, 438),
    "systems":  (748, 486),
}


# ----------------------------------------------------------------------------- utils
def slugify(s: str) -> str:
    s = s.lower().replace("&", " and ").replace("–", "-").replace("—", "-")
    s = re.sub(r"[^a-z0-9]+", "-", s)
    return s.strip("-")


def hex_rgb(h: str):
    h = h.lstrip("#")
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))


def rgb_hex(rgb):
    return "#%02X%02X%02X" % tuple(max(0, min(255, round(c))) for c in rgb)


def mix(a: str, b: str, t: float) -> str:
    """t=0 -> a, t=1 -> b."""
    ca, cb = np.array(hex_rgb(a), float), np.array(hex_rgb(b), float)
    c = ca * (1 - t) + cb * t
    h = rgb_hex(c)
    # quantise lightly so near-identical colours are identical
    return h


def darken(h: str, t: float) -> str:
    return mix(h, INK, t)


def lighten(h: str, t: float) -> str:
    return mix(h, "#FFFFFF", t)


# ----------------------------------------------------------------------------- build tree
def parse_details(path: Path):
    """name | good fit if | question 1 | question 2"""
    out = {}
    for n, line in enumerate(path.read_text().splitlines(), 1):
        line = line.strip()
        if not line or line.startswith("#"):
            continue
        parts = [p.strip() for p in line.split("|")]
        if len(parts) != 4:
            raise SystemExit(f"{path.name}:{n}: expected 4 fields, got {len(parts)}")
        name, fit, q1, q2 = parts
        if name in out:
            raise SystemExit(f"{path.name}:{n}: duplicate name {name}")
        if not fit or not q1 or not q2:
            raise SystemExit(f"{path.name}:{n}: empty fit or question for {name}")
        out[name] = {"fit": fit, "questions": [q1, q2]}
    return out


SUB_DETAILS = parse_details(DETAILS_DIR / "details_subfields.txt")
LEAF_DETAILS = parse_details(DETAILS_DIR / "details_specialisms.txt")


def attach_details(domains):
    sub_names, leaf_names = set(), set()
    for d in domains:
        for s in d["subs"]:
            if s["name"] in sub_names:
                raise SystemExit(f"duplicate subfield name {s['name']}")
            sub_names.add(s["name"])
            for lf in s["leaves"]:
                leaf_names.add(lf["name"])
    for label, names, details in (("subfield", sub_names, SUB_DETAILS),
                                  ("specialism", leaf_names, LEAF_DETAILS)):
        missing = names - set(details)
        extra = set(details) - names
        if missing:
            raise SystemExit(f"{len(missing)} {label}s missing details: {sorted(missing)[:8]}")
        if extra:
            raise SystemExit(f"{len(extra)} unknown {label} details: {sorted(extra)[:8]}")
    for d in domains:
        for s in d["subs"]:
            s.update(SUB_DETAILS[s["name"]])
            for lf in s["leaves"]:
                lf.update(LEAF_DETAILS[lf["name"]])
    return domains


def build_tree():
    domains = []
    seen_ids, seen_names = set(), {}
    for di, d in enumerate(DOMAINS):
        d = dict(d)
        d["level"] = 0
        d["num"] = di + 1
        d["slug"] = d.pop("key")
        d["id"] = d["slug"]
        d["parent"] = None
        subs = d.pop("subs")
        d["subs"] = []
        seen_ids.add(d["id"])
        for s in subs:
            s = dict(s)
            s["level"] = 1
            s["slug"] = slugify(s["name"])
            s["id"] = f'{d["id"]}/{s["slug"]}'
            s["parent"] = d["id"]
            s["domain"] = d["id"]
            s["subs"] = []
            if s["id"] in seen_ids:
                raise SystemExit(f"duplicate subfield id {s['id']}")
            if len(s["leaves"]) < 3:
                raise SystemExit(f'{s["id"]} has fewer than 3 specialisms')
            seen_ids.add(s["id"])
            leaves = []
            for lf in s["leaves"]:
                lf = dict(lf)
                lf["level"] = 2
                lf["slug"] = slugify(lf["name"])
                lf["id"] = f'{s["id"]}/{lf["slug"]}'
                lf["parent"] = s["id"]
                lf["domain"] = d["id"]
                lf["sub"] = s["id"]
                if lf["id"] in seen_ids:
                    raise SystemExit(f"duplicate specialism id {lf['id']}")
                if not lf.get("gloss"):
                    raise SystemExit(f'{lf["id"]} has no gloss')
                if len(lf["gloss"]) > 130:
                    raise SystemExit(f'{lf["id"]} gloss too long ({len(lf["gloss"])})')
                seen_ids.add(lf["id"])
                seen_names.setdefault(lf["name"], []).append(lf["id"])
                leaves.append(lf)
            s["leaves"] = leaves
            d["subs"].append(s)
        if len(d["subs"]) < 4:
            raise SystemExit(f'{d["id"]} has fewer than 4 subfields')
        domains.append(d)

    dupes = {k: v for k, v in seen_names.items() if len(v) > 1}
    if dupes:
        raise SystemExit(f"duplicate specialism names: {dupes}")
    if len({d["color"] for d in domains}) != len(domains):
        raise SystemExit("domain colours are not unique")
    return attach_details(domains)


# ----------------------------------------------------------------------------- geometry helpers
def bounded_voronoi(points: np.ndarray, rect) -> list[Polygon | None]:
    """Voronoi cells for `points`, clipped to rect. Adds far points so real cells are finite."""
    x0, y0, x1, y1 = rect
    far = np.array([[-2 * x1, -2 * y1], [3 * x1, -2 * y1],
                    [-2 * x1, 3 * y1], [3 * x1, 3 * y1]], float)
    allp = np.vstack([points, far])
    vor = Voronoi(allp)
    frame = box(x0, y0, x1, y1)
    cells = []
    for i in range(len(points)):
        reg = vor.regions[vor.point_region[i]]
        if -1 in reg or len(reg) < 3:
            cells.append(None)
            continue
        poly = Polygon([vor.vertices[j] for j in reg])
        if not poly.is_valid:
            poly = poly.buffer(0)
        clipped = poly.intersection(frame)
        if clipped.is_empty:
            cells.append(None)
        elif isinstance(clipped, MultiPolygon):
            cells.append(max(clipped.geoms, key=lambda g: g.area))
        else:
            cells.append(clipped)
    return cells


def polygon_centroid(poly: Polygon):
    c = poly.centroid
    return (c.x, c.y)


def sample_points(poly: Polygon, n: int, rng: random.Random) -> list[tuple[float, float]]:
    """Maximin (best-candidate) points inside poly. Even, deterministic, no grid artefact."""
    minx, miny, maxx, maxy = poly.bounds
    pts = []
    first = poly.representative_point()
    pts.append((first.x, first.y))
    for _ in range(n - 1):
        best, bestd = None, -1.0
        for _ in range(80):
            p = (rng.uniform(minx, maxx), rng.uniform(miny, maxy))
            if not poly.contains(Point(p)):
                continue
            d = min((p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 for q in pts)
            if d > bestd:
                bestd, best = d, p
        if best is None:
            for _ in range(5000):
                p = (rng.uniform(minx, maxx), rng.uniform(miny, maxy))
                if poly.contains(Point(p)):
                    best = p
                    break
        pts.append(best)
    return pts


def balanced_kmeans(X: np.ndarray, sizes: list[int], rng: np.random.Generator):
    """K-means with exact cluster sizes (assignment with duplicated slots)."""
    k = len(sizes)
    centers = [X[rng.integers(len(X))]]
    for _ in range(k - 1):
        d2 = np.min(((X[:, None, :] - np.array(centers)[None, :, :]) ** 2).sum(-1), axis=1)
        if d2.sum() <= 0:
            centers.append(X[rng.integers(len(X))])
        else:
            p = d2 / d2.sum()
            centers.append(X[rng.choice(len(X), p=p)])
    centers = np.array(centers, float)
    slots = np.repeat(np.arange(k), np.array(sizes))
    labels = None
    for _ in range(20):
        cost = ((X[:, None, :] - centers[None, :, :]) ** 2).sum(-1)
        big = cost[:, slots]
        _, cols = linear_sum_assignment(big - big.min())
        new_labels = slots[cols]
        new_centers = np.array([X[new_labels == j].mean(0) for j in range(k)])
        if labels is not None and np.array_equal(labels, new_labels):
            centers = new_centers
            break
        labels, centers = new_labels, new_centers
    # order clusters by angle around the domain centre, so author order reads clockwise
    return labels, centers


def fmt(v: float) -> str:
    return f"{v:.1f}".rstrip("0").rstrip(".")


def path_from_poly(poly) -> str:
    pts = list(poly.exterior.coords)[:-1]
    return "M" + "L".join(f"{fmt(x)} {fmt(y)}" for x, y in pts) + "Z"


def geom_path(geom) -> str:
    if geom.is_empty:
        return ""
    polys = [geom] if geom.geom_type == "Polygon" else list(geom.geoms)
    out = []
    for p in polys:
        rings = [p.exterior] + list(p.interiors)
        for ring in rings:
            pts = list(ring.coords)[:-1]
            out.append("M" + "L".join(f"{fmt(x)} {fmt(y)}" for x, y in pts) + "Z")
    return "".join(out)


def offset_for(x: float, y: float) -> tuple[float, float]:
    """Deterministic, shared vertex jitter: breaks perfectly straight Voronoi edges."""
    h = (int(round(x * 10)) * 73856093) ^ (int(round(y * 10)) * 19349663) ^ SEED
    h &= 0xFFFFFFFF
    ang = (h % 3600) / 3600 * math.tau
    r = 0.7 + ((h >> 12) % 100) / 100 * 1.1
    return math.cos(ang) * r, math.sin(ang) * r


# ----------------------------------------------------------------------------- main
def main():
    domains = build_tree()
    n_leaves = sum(len(s["leaves"]) for d in domains for s in d["subs"])
    n_subs = sum(len(d["subs"]) for d in domains)
    print(f"{len(domains)} fields, {n_subs} subfields, {n_leaves} specialisms")

    rng = random.Random(SEED)
    rect = FRAME
    # 1. field territories: Voronoi of anchors, clipped to the sheet
    anchors = np.array([ANCHORS[d["id"]] for d in domains], float)
    d_cells = bounded_voronoi(anchors, rect)
    for d, cell in zip(domains, d_cells):
        if cell is None:
            raise SystemExit(f"no territory for {d['id']}")
        d["_cell"] = cell

    # 2. leaves: even points inside each territory
    for d in domains:
        guide = d["_cell"].buffer(-22)
        if guide.is_empty or guide.area < 2000:
            guide = d["_cell"].buffer(-6)
        d["_guide"] = guide
        d["_points"] = sample_points(guide, sum(len(s["leaves"]) for s in d["subs"]), rng)

    # 2b. Lloyd relaxation inside each territory: evens out the lot sizes and
    # pushes points towards the coast, so the mosaic has no giant corner lots.
    for _ in range(3):
        order = [p for d in domains for p in d["_points"]]
        cells = bounded_voronoi(np.array(order), rect)
        k = 0
        for d in domains:
            guide = d["_guide"]
            new = []
            for i in range(len(d["_points"])):
                cell = cells[k]
                k += 1
                if cell is None or cell.is_empty:
                    new.append(d["_points"][i])
                    continue
                clipped = cell.intersection(guide)
                if clipped.is_empty or clipped.area < 30:
                    new.append(d["_points"][i])
                    continue
                c = clipped.centroid
                if not guide.contains(c):
                    c = clipped.representative_point()
                new.append((c.x, c.y))
            d["_points"] = new

    # 3. assign points to subfields with exact sizes, compact within the territory
    for d in domains:
        X = np.array(d["_points"])
        sizes = [len(s["leaves"]) for s in d["subs"]]
        rng_np = np.random.default_rng(SEED + d["num"])
        labels, _centers = balanced_kmeans(X, sizes, rng_np)
        for sub_i, s in enumerate(d["subs"]):
            s["_pts"] = [tuple(X[i]) for i in range(len(X)) if labels[i] == sub_i]
            if len(s["_pts"]) != len(s["leaves"]):
                raise SystemExit(f"cluster size mismatch in {s['id']}")

    # 4. one global leaf Voronoi = the visible mosaic. Point order must match the
    # taxonomy order, so take the balanced clusters' points, not the raw samples.
    pts = np.array([p for d in domains for s in d["subs"] for p in s["_pts"]], float)
    leaf_order = [lf for d in domains for s in d["subs"] for lf in s["leaves"]]
    assert len(pts) == len(leaf_order), (len(pts), len(leaf_order))
    cells = bounded_voronoi(pts, rect)
    if any(c is None or c.area <= 0 for c in cells):
        raise SystemExit("some leaf cells are empty")

    # 5. jitter shared vertices (not on the frame)
    jitter = {}
    for poly in cells:
        for x, y in poly.exterior.coords:
            key = (round(x * 10), round(y * 10))
            if key in jitter:
                continue
            on_frame = min(abs(x - rect[0]), abs(x - rect[2]), abs(y - rect[1]), abs(y - rect[3])) < 3
            jitter[key] = (x, y) if on_frame else (x + offset_for(x, y)[0], y + offset_for(x, y)[1])

    def jpoly(poly):
        pts2 = []
        for x, y in list(poly.exterior.coords)[:-1]:
            key = (round(x * 10), round(y * 10))
            pts2.append(jitter[key])
        p = Polygon(pts2)
        if not p.is_valid:
            p = p.buffer(0)
            if isinstance(p, MultiPolygon):
                p = max(p.geoms, key=lambda g: g.area)
        return p

    jcells = [jpoly(c) for c in cells]
    for lf, cell in zip(leaf_order, jcells):
        lf["_cell"] = cell
        lf["d"] = path_from_poly(cell)
        lf["cx"], lf["cy"] = polygon_centroid(cell)
        lf["area"] = cell.area

    # 6. borders by classifying each Voronoi ridge
    x0, y0, x1, y1 = rect
    box_shape = box(x0, y0, x1, y1)
    allp = np.vstack([pts, np.array([[-2 * x1, -2 * y1], [3 * x1, -2 * y1],
                                     [-2 * x1, 3 * y1], [3 * x1, 3 * y1]])])
    vor = Voronoi(allp)
    dom_segs, sub_segs, grid_segs = [], [], []
    sub_by_dom = {}
    dom_adj = {}
    for d in domains:
        sub_by_dom[d["id"]] = []
        dom_adj[d["id"]] = {}
    for (a, b), (va, vb) in zip(vor.ridge_points, vor.ridge_vertices):
        if a >= len(pts) or b >= len(pts) or va < 0 or vb < 0:
            continue
        la, lb = leaf_order[a], leaf_order[b]
        xa, ya = vor.vertices[va]
        xb, yb = vor.vertices[vb]
        ka = (round(xa * 10), round(ya * 10))
        kb = (round(xb * 10), round(yb * 10))
        if ka not in jitter or kb not in jitter:
            continue
        seg = LineString([jitter[ka], jitter[kb]]).intersection(box_shape)
        if seg.is_empty:
            continue
        lines = [seg] if seg.geom_type == "LineString" else list(getattr(seg, "geoms", []))
        for ln in lines:
            if ln.length < 0.6:
                continue
            (sx, sy), (ex, ey) = list(ln.coords)[0], list(ln.coords)[-1]
            target = dom_segs if la["domain"] != lb["domain"] else (sub_segs if la["sub"] != lb["sub"] else grid_segs)
            seg_d = f"M{fmt(sx)} {fmt(sy)}L{fmt(ex)} {fmt(ey)}"
            target.append(seg_d)
            if la["domain"] == lb["domain"] and la["sub"] != lb["sub"]:
                sub_by_dom[la["domain"]].append(seg_d)
            if la["domain"] != lb["domain"]:
                dom_adj[la["domain"]][lb["domain"]] = dom_adj[la["domain"]].get(lb["domain"], 0) + ln.length
                dom_adj[lb["domain"]][la["domain"]] = dom_adj[lb["domain"]].get(la["domain"], 0) + ln.length

    # 7. labels + bboxes + fills
    tints = [0.545, 0.665, 0.590, 0.705, 0.560, 0.625, 0.725]
    for d in domains:
        members = [lf for s in d["subs"] for lf in s["leaves"]]
        d["bbox"] = bbox_of([lf["_cell"] for lf in members])
        d["_label_shape"] = unary_union([lf["_cell"] for lf in members])
        d["label"] = label_point(d["_label_shape"], members, 80, 25)
        d["outline"] = geom_path(d["_label_shape"])
        d["n_leaves"] = len(members)
        d["n_subs"] = len(d["subs"])
        d["ink"] = darken(d["color"], 0.42)
        d["fill"] = mix(d["color"], PAPER, 0.72)
        d["color_dark"] = darken(d["color"], 0.28)
        d["neighbours"] = [k for k, _ in sorted(dom_adj[d["id"]].items(), key=lambda kv: -kv[1])][:3]
        for si, s in enumerate(d["subs"]):
            members = s["leaves"]
            s["bbox"] = bbox_of([lf["_cell"] for lf in members])
            s["fill"] = mix(d["color"], PAPER, tints[si % len(tints)])
            s["border"] = darken(mix(d["color"], PAPER, tints[si % len(tints)]), 0.30)
            s["_shape"] = unary_union([lf["_cell"] for lf in members])
            s["label"] = label_point(s["_shape"], members,
                                     min(72, max(32, len(s["name"]) * 2.9)), 8)
            s["outline"] = geom_path(s["_shape"])
            s["n"] = len(members)
        for s in d["subs"]:
            base_t = tints[d["subs"].index(s) % len(tints)]
            for lf in s["leaves"]:
                lf["fill"] = mix(d["color"], PAPER, base_t + ((zlib.crc32(lf["id"].encode()) % 5) - 2) * 0.007)
                lf["ink"] = darken(d["color"], 0.42)
                lf["bbox"] = bbox_of([lf["_cell"]])
                lf["label"] = (lf["cx"], lf["cy"])

    # 8. emit
    counts = {"domains": len(domains), "subs": n_subs, "leaves": n_leaves}
    out_domains = []
    for d in domains:
        subs_out = []
        for s in d["subs"]:
            leaves_out = [{
                "id": lf["id"], "slug": lf["slug"], "name": lf["name"], "gloss": lf["gloss"],
                "aka": lf["aka"], "level": 2, "parent": lf["parent"], "domain": lf["domain"],
                "sub": lf["sub"], "d": lf["d"], "label": [round(lf["label"][0], 1), round(lf["label"][1], 1)],
                "bbox": [round(v, 1) for v in lf["bbox"]], "fill": lf["fill"], "ink": lf["ink"],
                "area": round(lf["area"], 1), "fit": lf["fit"], "questions": lf["questions"],
            } for lf in s["leaves"]]
            subs_out.append({
                "id": s["id"], "slug": s["slug"], "name": s["name"], "blurb": s["blurb"],
                "aka": s["aka"], "level": 1, "parent": s["parent"], "domain": s["domain"],
                "label": [round(s["label"][0], 1), round(s["label"][1], 1)],
                "bbox": [round(v, 1) for v in s["bbox"]], "fill": s["fill"], "n": s["n"],
                "fit": s["fit"], "questions": s["questions"], "outline": s["outline"],
                "leaves": leaves_out,
            })
        out_domains.append({
            "id": d["id"], "slug": d["slug"], "num": d["num"], "name": d["name"], "short": d["short"],
            "color": d["color"], "ink": d["ink"], "fill": d["fill"], "color_dark": d["color_dark"],
            "blurb": d["blurb"], "fit": d["fit"], "questions": d["questions"], "aka": d["aka"],
            "level": 0, "parent": None,
            "label": [round(d["label"][0], 1), round(d["label"][1], 1)],
            "bbox": [round(v, 1) for v in d["bbox"]], "n_leaves": d["n_leaves"], "n_subs": d["n_subs"],
            "neighbours": d["neighbours"], "outline": d["outline"],
            "subs": subs_out,
        })

    data = {
        "meta": {
            "title": "The Research Atlas",
            "subtitle": "A map of computer science",
            "generated": str(date.today()),
            "w": W, "h": H, "frame": list(FRAME),
            "counts": counts,
        },
        "domains": out_domains,
        "borders": {
            "domain": "".join(dom_segs),
            "sub": "".join(sub_segs),
            "subByDomain": {k: "".join(v) for k, v in sub_by_dom.items()},
            "grid": "".join(grid_segs),
        },
    }
    OUT_DATA.parent.mkdir(parents=True, exist_ok=True)
    OUT_DATA.write_text("/* generated by tools/atlas/build.py - do not edit */\nwindow.ATLAS = "
                        + json.dumps(data, ensure_ascii=False, separators=(",", ":")) + ";\n")

    # 9. design proof
    preview = build_preview(data)
    (OUT_DIR / "preview.html").write_text(preview)

    # 10. report
    lines = [f"{len(domains)} fields / {n_subs} subfields / {n_leaves} specialisms",
             f"data: {OUT_DATA.stat().st_size/1024:.1f} KB",
             "", "field                subs leaves  area(px2)"]
    for d, cell in zip(domains, d_cells):
        lines.append(f'{d["short"][:20]:20s} {len(d["subs"]):4d} {sum(len(s["leaves"]) for s in d["subs"]):6d}  {cell.area:9.0f}')
    lines += ["", f"border segments: domain={len(dom_segs)} sub={len(sub_segs)} grid={len(grid_segs)}"]
    lens = [len(s["leaves"]) for d in domains for s in d["subs"]]
    lines.append(f"leaves per subfield: min={min(lens)} median={np.median(lens):.0f} max={max(lens)}")
    (OUT_DIR / "report.txt").write_text("\n".join(lines) + "\n")
    print("\n".join(lines))


def bbox_of(cells):
    x0 = min(c.bounds[0] for c in cells)
    y0 = min(c.bounds[1] for c in cells)
    x1 = max(c.bounds[2] for c in cells)
    y1 = max(c.bounds[3] for c in cells)
    return (x0, y0, x1, y1)


def anchor_for(members, cell):
    """Area-weighted centroid of the member cells, then snapped to a cell centre."""
    total = sum(lf["area"] for lf in members)
    x = sum(lf["cx"] * lf["area"] for lf in members) / total
    y = sum(lf["cy"] * lf["area"] for lf in members) / total
    # snap toward the nearest member-cell centre (keeps labels off borders)
    best = min(members, key=lambda lf: (lf["cx"] - x) ** 2 + (lf["cy"] - y) ** 2)
    return (x * 0.65 + best["cx"] * 0.35, y * 0.65 + best["cy"] * 0.35)


def label_point(shape, members, half_w, half_h):
    """A spot inside a region where a horizontal label of the given half-size fits,
    as far from the region's edges as possible. Falls back to the most central lot."""
    minx, miny, maxx, maxy = shape.bounds
    best, best_score = None, -1.0
    if maxx - minx > 2 * half_w + 6 and maxy - miny > 2 * half_h + 6:
        for x in np.linspace(minx + half_w, maxx - half_w, 22):
            for y in np.linspace(miny + half_h, maxy - half_h, 14):
                corners = [(x - half_w, y - half_h), (x + half_w, y - half_h),
                           (x - half_w, y + half_h), (x + half_w, y + half_h),
                           (x, y)]
                if not all(shape.contains(Point(cx, cy)) for cx, cy in corners):
                    continue
                d = min(shape.boundary.distance(Point(cx, cy)) for cx, cy in corners)
                if d > best_score:
                    best_score, best = d, (x, y)
    if best is not None:
        return best
    x = sum(lf["cx"] for lf in members) / len(members)
    y = sum(lf["cy"] for lf in members) / len(members)
    best = min(members, key=lambda lf: (lf["cx"] - x) ** 2 + (lf["cy"] - y) ** 2)
    return (best["cx"], best["cy"])


def build_preview(data):
    doms = []
    for d in data["domains"]:
        for s in d["subs"]:
            for lf in s["leaves"]:
                doms.append(
                    f'<path d="{lf["d"]}" fill="{lf["fill"]}" stroke="{lf["fill"]}" stroke-width="0.7"/>')
    labels = []
    for d in data["domains"]:
        x, y = d["label"]
        labels.append(f'<text class="dl" x="{x}" y="{y}">{d["num"]:02d} · {d["short"].upper()}</text>')
    for d in data["domains"]:
        for s in d["subs"]:
            x, y = s["label"]
            labels.append(f'<text class="sl" x="{x}" y="{y}">{s["name"]}</text>')
    labels_html = "\n".join(labels)
    return f"""<!DOCTYPE html><html><head><meta charset="utf-8"><style>
@font-face {{ font-family: Inter; src: url('../../assets/fonts/inter-latin-wght-normal.woff2') format('woff2'); }}
html,body{{margin:0;background:#1b1b1b}}
.sheet{{width:1600px;height:1000px;background:{PAPER};position:relative}}
svg{{display:block;width:1600px;height:1000px}}
text{{font-family:Inter,sans-serif;text-anchor:middle;paint-order:stroke;stroke:{PAPER};stroke-width:3.5px;stroke-linejoin:round}}
.dl{{font-size:15px;font-weight:650;letter-spacing:2.2px;fill:#2a2823}}
.sl{{font-size:10.5px;font-weight:550;fill:#3b382f;opacity:.9}}
</style></head><body><div class="sheet"><svg viewBox="0 0 {W} {H}">
<rect x="0" y="0" width="{W}" height="{H}" fill="{PAPER}"/>
{''.join(doms)}
<path d="{data['borders']['sub']}" fill="none" stroke="#3b382f" stroke-opacity=".28" stroke-width="1"/>
<path d="{data['borders']['domain']}" fill="none" stroke="{PAPER}" stroke-width="7"/>
<path d="{data['borders']['domain']}" fill="none" stroke="#2a2823" stroke-width="1.5"/>
{labels_html}
</svg></div></body></html>"""


if __name__ == "__main__":
    main()
