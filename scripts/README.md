# scripts/

Utility scripts for the Academic Pages template.

## `make-og-image.py`

Generates the default Open Graph / social preview image at
`images/og-image.png` (1200x630 PNG) used by `_includes/seo.html` when a page
does not define its own header image.

```
python3 scripts/make-og-image.py
```

Requirements:

- Python 3 with [Pillow](https://python-pillow.org) (`pip install Pillow`)
- A TrueType font; defaults to DejaVu Sans (`/usr/share/fonts/truetype/dejavu`),
  override with the `FONT_DIR` environment variable
- The site favicon at `images/favicon-512x512.png` (already in the template);
  it is composited as the card logo

The output is byte-reproducible for a given Pillow/font version and is committed
to the repo, so the build itself does not need Pillow.

## `add-form.mjs`

Encrypts files for the private forms page (`/forms/`) into `assets/forms/`.
Everything in this repository is public, so never commit an unencrypted form.

```
node scripts/add-form.mjs "category" path/to/form.docx
```

It uses the public half of `assets/forms/key.json`, so the password is not
needed. `key.json` is created on `/forms/` itself while the file does not exist.
To remove a form, delete its `.form` file; the encrypted copy stays in the git
history. Losing the password makes every form unreadable.
