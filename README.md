# Whisper Local

**100% Offline AI Transcription Tool** — No API keys, no subscriptions, no data leaving your machine.

![License](https://img.shields.io/badge/license-MIT-blue.svg)
![Platform](https://img.shields.io/badge/platform-Windows%20%7C%20macOS%20%7C%20Linux-lightgrey)

---

## 🎯 What This Is

A lightweight desktop app that transcribes audio and video files using OpenAI's Whisper model, running entirely on your computer. Built for content creators who are tired of:

- Monthly transcription subscriptions (Otter.ai, Descript)
- Uploading sensitive audio to cloud services
- Waiting for API rate limits
- Paying per-minute transcription fees

**One download. One price. Works forever.**

---

## ✨ Features

- 🔒 **100% Offline** — Your audio never leaves your computer
- ⚡ **GPU Accelerated** — Fast transcription with CUDA/Metal support
- 🎚️ **5 Model Sizes** — From "tiny" (75MB, fastest) to "large" (2.9GB, most accurate)
- 📁 **Drag & Drop** — Just drop your file and go
- 🌍 **99 Languages** — Transcribe or translate to English
- 📋 **One-Click Copy** — Paste directly into YouTube, Discord, docs
- 💾 **Export Options** — TXT, SRT subtitles, VTT

---

## 🚀 Quick Start

### Prerequisites

1. **whisper.cpp** — The engine that does the actual transcription
   ```bash
   # Clone and build whisper.cpp
   git clone https://github.com/ggerganov/whisper.cpp.git
   cd whisper.cpp
   make
   ```

2. **FFmpeg** — For audio format conversion
   ```bash
   # Windows (winget)
   winget install ffmpeg

   # macOS
   brew install ffmpeg

   # Linux
   sudo apt install ffmpeg
   ```

3. **Node.js 18+** and **Rust** (for building from source)

### Download a Model

```bash
# Inside whisper.cpp directory
# Choose one:
./models/download-ggml-model.sh tiny    # 75 MB  - Fastest
./models/download-ggml-model.sh base    # 142 MB - Good balance ⭐
./models/download-ggml-model.sh small   # 466 MB - Better accuracy
./models/download-ggml-model.sh medium  # 1.5 GB - Great accuracy
./models/download-ggml-model.sh large   # 2.9 GB - Best accuracy
```

### Build & Run

```bash
# Install dependencies
npm install

# Development mode
npm run tauri:dev

# Build for distribution
npm run tauri:build
```

The built `.exe` / `.dmg` / `.AppImage` will be in `src-tauri/target/release/bundle/`.

---

## 📁 Project Structure

```
whisper-tool/
├── src/                    # React frontend
│   ├── App.jsx            # Main UI component
│   ├── hooks/
│   │   └── useWhisper.js  # Tauri integration hook
│   └── index.css          # Tailwind styles
├── src-tauri/              # Tauri/Rust backend
│   ├── src/main.rs        # Whisper process management
│   └── tauri.conf.json    # App configuration
├── package.json
└── README.md
```

---

## 💰 Monetization Strategy

### Pricing Tiers

| Tier | Price | Includes |
|------|-------|----------|
| **Free Demo** | $0 | Tiny model, 5-min limit, watermark |
| **Creator** | $12 | Base + Small models, unlimited |
| **Pro** | $25 | All models + batch processing + presets |

### Where to Sell

1. **Gumroad** — Best for digital products, handles payments
2. **Itch.io** — Good for tools, gaming audience overlap
3. **Your own site** — Use Stripe/Paddle for payments

### Marketing Channels

- **YouTube** — "Free Transcription Tool for Creators" tutorial
- **Reddit** — r/NewTubers, r/Twitch, r/podcasting
- **Discord servers** — Content creator communities
- **Twitter/X** — Post clips, tag small creators

### Suggested Launch Post

> 🎙️ Tired of paying $15/month for transcription?
>
> I built a tool that runs Whisper AI locally on your computer.
> - No subscriptions
> - No API keys
> - Your audio stays private
>
> $12 one-time. Works offline forever.
> [link]

---

## 🔧 Customization Ideas

### Add-on Features (for Pro tier)

- **Batch Processing** — Transcribe entire folders
- **Speaker Diarization** — "Speaker 1:", "Speaker 2:"
- **YouTube Preset** — Auto-format for video descriptions
- **Discord Preset** — Formatted for Discord message limits
- **SRT/VTT Export** — For video subtitles

### Integration Ideas

- **OBS Plugin** — Live transcription overlay
- **Stream Deck Button** — One-click transcribe last recording
- **Webhook** — Auto-post to Discord channel

---

## 🛠️ Development

### Tech Stack

- **Frontend**: React 18 + Tailwind CSS + Vite
- **Backend**: Tauri (Rust) + whisper.cpp sidecar
- **Transcription**: whisper.cpp (OpenAI Whisper port)

### Key Files to Modify

| File | Purpose |
|------|---------|
| `src/App.jsx` | Main UI, add features here |
| `src/hooks/useWhisper.js` | Tauri API calls |
| `src-tauri/src/main.rs` | Backend commands |
| `tailwind.config.js` | Theme customization |

### Adding a New Feature

1. Add Tauri command in `src-tauri/src/main.rs`
2. Update allowlist in `tauri.conf.json` if needed
3. Call from React via `invoke('command_name', { args })`

---

## 📋 Roadmap

- [x] Basic transcription UI
- [x] Model selection
- [x] Copy/download transcript
- [ ] Progress with time estimate
- [ ] Batch file processing
- [ ] SRT/VTT subtitle export
- [ ] Language selection dropdown
- [ ] Translation mode
- [ ] Auto-updater
- [ ] License key validation (for paid tiers)

---

## 📄 License

MIT — Use it, sell it, modify it. Just don't claim you wrote Whisper.

---

## 🙏 Credits

- [whisper.cpp](https://github.com/ggerganov/whisper.cpp) by Georgi Gerganov
- [OpenAI Whisper](https://github.com/openai/whisper) — The original model
- [Tauri](https://tauri.app/) — Lightweight desktop framework

---

## Support

Questions? Issues? Open a GitHub issue or DM on Discord.

**Built by creators, for creators.** 🎬
