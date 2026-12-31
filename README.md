# PK XP — Pradipta Khan's Interactive Windows XP Room Portfolio

An interactive 3D bedroom & Windows XP desktop portfolio built for **Pradipta Khan (PK)** — **Data · AI · Engineering** (*Howrah, West Bengal, India*).

> **Motto:** *"Be Happy & Kind"*

## Live Links
- **Main Portfolio:** https://pradiptakhan.engineer
- **GitHub Archive:** https://github.com/pradipta2005
- **LinkedIn:** https://www.linkedin.com/in/pradipta-khan

## Local Development
```bash
python -m http.server 7500 --directory site
```
Then open:
- **3D Room + CRT:** `http://127.0.0.1:7500/room`
- **Desktop Directly:** `http://127.0.0.1:7500/`

## Feature Overview
- **3D Room (`site/room/`):** Baked dusk desk lighting, 11 custom wall art zine/risograph posters, clickable props with personal notes, and a smooth live WebGL camera tween onto the CRT monitor.
- **PK-XP Boot Manager (`NTLDR`):** Minimalist dual-boot selector triggered by *"In a hurry?"* that randomly picks between `pradiptakhan.engineer` and `pradipta2005.github.io` with a 4-second countdown and keyboard controls.
- **My Music (`PK's Late-Night Desk`):** Audio-first 22-track YouTube Music player organized into nested folders (`Bengali` → `Rabindra Sangeet` / `Others`, `Hindi`, `English`) with live seek bar & thumbnails.
- **3D Room FM Radio:** Independent boombox tuner with 3 nostalgic stations (`Bengali`, `Hindi`, `English`).
- **Command Prompt (`cmd.exe`):** Authentic `C:\Users\Pradipta>` terminal with history, Tab completion, `skills`, `projects`, `play <station>`, `matrix`, and `bsod`.
- **PK Assistant:** Text-only bilingual companion (English, বাংলা, Banglish) with stem-based intent routing and smooth word-by-word streaming.
- **Command Guide:** Windows XP Help & Support Center reference window with interactive **`Try`** buttons for Run, CMD, PK Assistant, and Easter eggs.
- **Classic XP Apps & Games:** My Resume (PDF download), My Projects, PK Explorer, Contact Me, Notepad, Paint, Recycle Bin, Guestbook, Mines, Solitaire, Pinball, Snake, Reversi, Typer, and Inbox Zero.

## Deployment
Deploy from `site/` on Vercel (uses `site/vercel.json` for `/room` rewrites, security headers, and static asset caching). Root `.vercelignore` excludes heavy local backups and upstream media without deleting them locally.
