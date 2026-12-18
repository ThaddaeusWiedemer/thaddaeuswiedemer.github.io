# thwiedemer.com

Personal academic website for Thaddäus Wiedemer. Built as a lightweight, zero-build static site (plain HTML, CSS, and JavaScript) deployed directly via GitHub Pages.

## Local Preview

```bash
python3 -m http.server 8000 --bind 127.0.0.1
```

Then open `http://127.0.0.1:8000`.

## Updating Content

- **Publications, talks, media, experience, education, and students**: edit `data.js`.
- **Bio and social links**: edit `index.html`.
- **Pages**: `index.html` (Publications), `talks.html`, `media.html`, `experience.html`, `students.html`.
- **CV**: replace `uploads/cv-thaddaus-wiedemer.pdf`.
- **Hero background**: real Lake Zürich topography in `topo-data.js` and WebGL diffusion shader in `hero-shader.js` (`DEFAULT_MODE`).
