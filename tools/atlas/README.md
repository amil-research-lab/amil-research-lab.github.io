# Research Atlas — build notes

The page is `atlas.html` at the site root. It is standalone: no site header or footer,
no dependencies, and no network calls. Open it directly or link it from the site nav.

Files:

| Path | What it is |
|---|---|
| `atlas.html` | the page shell, guide, index dialog and panel container |
| `assets/css/atlas.css` | all page styles |
| `assets/js/atlas.js` | map engine: camera, labels, search, index, panel |
| `assets/js/atlas-data.js` | generated data: taxonomy + geometry |
| `tools/atlas/taxonomy.py` | the source of truth for names, blurbs and glosses |
| `tools/atlas/details_subfields.txt` | "good fit" + two questions for every subfield |
| `tools/atlas/details_specialisms.txt` | "good fit" + two questions for every specialism |
| `tools/atlas/build.py` | validates everything, builds the map geometry, writes the data file |

Rebuild after editing the taxonomy:

```bash
python3 tools/atlas/build.py
```

The build needs `numpy`, `scipy`, `shapely` and `scikit-learn` (already available in this
environment). It also writes `tools/atlas/preview.html` and `report.txt` as design proofs.
These are not part of the site.

## How the map is made

- The 12 fields are hand-anchored on a 1600 × 1000 sheet. Their borders are the real
  Voronoi borders of 263 specialism points, not drawn shapes.
- Each field's points are spread with maximin sampling and three Lloyd relaxations, then
  divided into subfields by a size-constrained k-means. Every subfield has exactly its
  authored number of specialisms.
- Shared Voronoi vertices are jittered deterministically so the borders read as a survey,
  not a diagram.
- Field and subfield outlines are unions of their member lots; labels are placed in the
  largest clear spot inside each region and collision-checked again in the browser.
- Area is deliberately not a ranking. Density is information: a field with more
  specialisms is drawn denser.

## Editing the taxonomy

`taxonomy.py` is three nested levels:

```python
D("key", "Field name", "Short map label", "#hex", "blurb", "good fit if", [questions], [
    S("Subfield", "one-sentence blurb", [
        L("Specialism", "one-line gloss", ["search", "aliases"]),
    ]),
])
```

Details are one line per name, in `name | good fit if | question 1 | question 2` form.
Every subfield and specialism needs a line; the build refuses to run if one is missing or
if a name does not exist in the taxonomy.

Rules enforced by the build: unique ids and specialism names, at least 3 specialisms per
subfield, at least 4 subfields per field, every leaf has a gloss, and every subfield and
leaf has a fit line and two questions.
