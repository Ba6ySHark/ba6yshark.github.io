# Personal Portfolio Website

A modern, glassmorphism-inspired portfolio website built with HTML, CSS, and JavaScript.

## Sections

- **Home**: Introduction with animated particle background
- **Background**: About Me, Profile, Skills, and Education in a grid layout
- **Experience**: Work experience timeline with interactive markers
- **Projects**: Showcase of personal projects, with a live pathfinding demo
- **Contact**: Contact information

## Technologies Used

- HTML5
- CSS3 (with CSS Grid and Flexbox)
- JavaScript
- [particles.js](https://github.com/VincentGarreau/particles.js/)
- [Simple Icons](https://simpleicons.org/) for skill icons

## Files

- `site.js`: navigation, scroll effects and the copy-email button
- `glass.js`: edge refraction on glass panels (Chromium only; other browsers get a plain blur)
- `pathfinder.js`: the pathfinding demo in the Projects section
- `app.js`: particle settings for `particles.js`

## Getting Started

1. Clone the repository:
```bash
git clone https://github.com/ba6yshark/ba6yshark.github.io.git
```

2. Start a local server (paths are root-relative, so opening the file directly won't load images):
```bash
python3 -m http.server 8000
```

3. Navigate to `http://localhost:8000` in your browser

## License

See [LICENSE](LICENSE) file for details.
