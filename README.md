# Rohit Puri — Portfolio

Personal portfolio website with an AI-powered Digital Twin chat widget.

---

## Running Locally

```bash
python3 -m http.server 8765
# open http://localhost:8765
```

The Digital Twin will call `/.netlify/functions/chat` in production.  
For local development without Netlify CLI, install the Netlify CLI to emulate functions:

```bash
npm install -g netlify-cli
netlify dev          # serves on http://localhost:8888 with functions active
```

---

## Project Structure

```
rohit-portfolio/
├── index.html               # Full portfolio (HTML + CSS + client JS)
├── netlify.toml             # Netlify hosting + security headers config
├── netlify/
│   └── functions/
│       └── chat.js          # Server-side proxy for OpenRouter API (hides key)
├── assets/
│   └── Rohit_Puri_Resume.pdf  # ← add your resume PDF here
├── .env                     # Real credentials — git-ignored, never commit
├── .env.example             # Template for .env — safe to commit
├── .gitignore
└── README.md
```

---

## Environment Variables

Copy `.env.example` to `.env` and fill in:

| Variable | Description |
|---|---|
| `OPENROUTER_API_KEY` | From https://openrouter.ai/keys — keep secret, never put in HTML |

In Netlify: **Site Settings → Environment Variables → Add variable** — add `OPENROUTER_API_KEY` there.

---

## Digital Twin

The 🤖 chat widget in the bottom-right corner lets visitors ask Rohit career questions.

**How it works:**
1. JS scrapes the portfolio sections at page load to build the AI context automatically.
2. User question → `/.netlify/functions/chat` (proxy) → OpenRouter → DeepSeek V4 Flash (free).
3. Falls back to Llama 3.3 70B if DeepSeek is unavailable.
4. Conversation is persisted in `localStorage` across page refreshes.

**To update what the AI knows:** Edit the visible portfolio content in `index.html`. The system prompt auto-refreshes from the rendered text — no separate prompt to maintain.

**To swap models:** Edit `PRIMARY_MODEL` / `FALLBACK_MODEL` in `netlify/functions/chat.js`.

---

## Contact Form (Formspree)

1. Sign up at https://formspree.io and create a form linked to `rohit.puri89@outlook.com`.
2. Copy your form ID (looks like `xabcdefg`).
3. In `index.html`, replace `YOUR_FORMSPREE_ID` with your real ID in `handleForm()`.

---

## Deploying to Netlify

1. Push repo to GitHub.
2. Connect repo in Netlify dashboard → **New site from Git**.
3. Netlify auto-detects `netlify.toml`. Build command: *(none)*, Publish directory: `.`.
4. Add `OPENROUTER_API_KEY` in **Site Settings → Environment Variables**.
5. Deploy.

---

## Resume PDF

Drop `Rohit_Puri_Resume.pdf` into the `assets/` folder. The "Download Resume" button in the hero already points to `assets/Rohit_Puri_Resume.pdf`.

---

## OG / Social Preview Image

Add a 1200×630px image as `assets/og-image.png`. The Open Graph tags already reference this path.
