# Rock Paper Scissors — vs the Machine

A webcam-based Rock Paper Scissors game powered by your Teachable Machine
image model (`https://teachablemachine.withgoogle.com/models/DeR7vB6xA/`).

## Files
- `index.html` — page structure
- `style.css` — all styling
- `script.js` — model loading, webcam handling, and game logic

## How to run
Because this uses your webcam, most browsers require the page to be served
over `http://localhost` or `https://` (opening `index.html` directly with
`file://` can block camera access in some browsers).

**Easiest option — Python's built-in server:**
```bash
cd rps_game_folder
python3 -m http.server 8000
```
Then open `http://localhost:8000` in **Chrome or Safari** (Teachable Machine
requires one of these) and click **Enable Camera**.

**Alternative — VS Code:** install the "Live Server" extension, right-click
`index.html`, and choose "Open with Live Server."

## How to play
1. Click **Enable Camera** and allow webcam access.
2. Click **Play Round** — a 3-2-1-SHOOT countdown starts.
3. Hold a clear rock, paper, or scissors pose right as it hits "SHOOT!"
4. The machine throws its own random move and the score updates.

## Notes
- The model runs entirely in your browser via TensorFlow.js — no images or
  video are uploaded anywhere.
- If your throw isn't read clearly, make sure you have good lighting and
  your hand fills a good portion of the frame.
