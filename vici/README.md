# Vici, copied into this prototype

These files come unchanged from Vici, Victor Pflüger's design system
(<https://victorpflueger.github.io/ViciDesign/index.html>), version 2.0.0, from its main branch at commit **`bc5a0e6c168528a2f8efdf2c28bbffa9fde5f235`**
(7 December 2026, "Two panels say what they are"). ViciDesign had no tag v2.0.0 yet, so every prototype
rebuilt on Vici 2.0 in this batch takes this one commit: `dist/` and `assets/` whole, and the licence.
The prototype loads them from here rather than from a CDN, so every page is served from this site alone.

| File here | What it is |
|---|---|
| `LICENSE` | Vici's licence |
| `dist/vici.css` | Vici's stylesheet, readable |
| `dist/vici.min.css` | The same, minified: the page loads this one |
| `dist/vici.js` | Vici's script: the theme toggle, tooltips, the How it works guide, `Vici.figure` and the behaviours of its components |
| `dist/vici-theme.js` | Sets the theme before the first paint, from the visitor's choice under `vc-theme` |
| `dist/vici-tokens.css` | The tokens alone, as custom properties |
| `dist/vici-icons.svg` | The icons as a sprite |
| `dist/tokens.json` | The token values, light and dark, for scripts and tests |
| `assets/fonts/*` | Source Serif 4, Source Sans 3 and Source Code Pro, with their licences |
| `assets/brand/*` | Victor's portrait for the byline, and the brand's icons |
| `assets/brand/icons/*` | The brand's icons |
| `assets/marks/*` | The platform marks the byline uses, with their terms |
| `assets/logo/*` | Vertex, Victor's logo |
| `assets/logo/*/*` | Vertex's files |
| `assets/logo/*/*/*` | Its earlier concepts, kept by Vici as an archive |
| `assets/docs/*` | Scripts and styles of Vici's own documentation, part of `assets/` as it ships |

Do not edit them here. To move to another Vici, copy `dist/` and `assets/` again from that commit of
ViciDesign and change the commit above and in `.github/workflows/tests.yml`.
