# 🎬 Canvas to Video

Render HTML Canvas animations to MP4/WebM video — two ways:

1. **Browser Recorder** — open `browser/index.html`, draw on canvas, click Record, get `.webm`
2. **Node CLI** — point at any HTML file with a canvas animation, get `output.mp4` via Puppeteer + FFmpeg

---

## 🗂 Project Structure

```
canvas-to-video/
├── browser/
│   └── index.html         # Standalone browser recorder (no deps)
├── cli/
│   ├── render.js           # Node CLI: Puppeteer + FFmpeg renderer
│   ├── package.json
│   └── example/
│       └── animation.html  # Example canvas animation to render
└── README.md
```

---

## 🌐 Browser Recorder

No install needed.

```bash
open browser/index.html
```

- Edit the canvas animation in the `<script>` section
- Click **Start Recording**
- Click **Stop Recording** → `.webm` file downloads automatically

---

## 🖥 Node CLI (Puppeteer + FFmpeg)

### Prerequisites

- Node.js 18+
- FFmpeg installed (`ffmpeg -version` should work)

```bash
# Install FFmpeg on Ubuntu/Debian
sudo apt install ffmpeg

# Install FFmpeg on macOS
brew install ffmpeg

# Install FFmpeg on Windows
winget install ffmpeg
```

### Setup

```bash
cd cli
npm install
```

### Usage

```bash
# Render a local HTML file
node render.js --input ./example/animation.html --output output.mp4 --duration 10 --fps 30

# Render a remote URL
node render.js --input https://example.com/my-canvas-animation.html --output output.mp4 --duration 5 --fps 60
```

### Options

| Flag | Default | Description |
|------|---------|-------------|
| `--input` | required | Path to HTML file or URL |
| `--output` | `output.mp4` | Output video file |
| `--duration` | `10` | Duration in seconds |
| `--fps` | `30` | Frames per second |
| `--width` | `1280` | Viewport width |
| `--height` | `720` | Viewport height |

---

## 📦 Dependencies (CLI only)

- [puppeteer](https://pnpm.io/npmjs/puppeteer) — headless Chromium to open your HTML
- [fluent-ffmpeg](https://github.com/fluent-ffmpeg/node-fluent-ffmpeg) — FFmpeg wrapper
- [yargs](https://yargs.js.org/) — CLI argument parsing

---

## 📄 License

MIT
