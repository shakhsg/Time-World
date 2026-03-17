# 🌍 Time World

A clean, live world clock website built with plain HTML, CSS, and JavaScript.

## Features

- **Live Singapore clock** — large, always visible, updates every second
- **Add city clocks** — choose from 10 cities via dropdown
- **Remove clocks** — one click to remove any added card
- **No duplicates** — already-added cities are disabled in the dropdown
- **Persistent** — selected clocks are saved in `localStorage` and survive a page refresh
- **Responsive** — works on laptop and mobile

## Cities Available

| City | Timezone |
|------|----------|
| 🇸🇬 Singapore | Asia/Singapore |
| 🇯🇵 Tokyo | Asia/Tokyo |
| 🇦🇪 Dubai | Asia/Dubai |
| 🇬🇧 London | Europe/London |
| 🇺🇸 New York | America/New_York |
| 🇺🇿 Tashkent | Asia/Tashkent |
| 🇰🇷 Seoul | Asia/Seoul |
| 🇫🇷 Paris | Europe/Paris |
| 🇦🇺 Sydney | Australia/Sydney |
| 🇹🇷 Istanbul | Europe/Istanbul |

## Tech Stack

- HTML5
- CSS3 (custom properties, CSS Grid, Flexbox)
- Vanilla JavaScript (`Intl.DateTimeFormat`, `localStorage`)

> No frameworks. No libraries. No backend.

## Project Structure

```
Time world/
├── index.html   # Page structure
├── style.css    # All styling
├── script.js    # Clock logic
└── README.md
```

## How to Run

### Option 1 — VS Code Live Server (recommended)
1. Open the `Time world` folder in VS Code
2. Install the **Live Server** extension by Ritwick Dey
3. Right-click `index.html` → **Open with Live Server**

### Option 2 — Direct file
Just double-click `index.html` to open it in your browser.

## How to Add a New City

**1. In `script.js`,** add a new entry to `AVAILABLE_CITIES`:

```js
{ key: "berlin", label: "Berlin", flag: "🇩🇪", timezone: "Europe/Berlin", utcLabel: "UTC +1/+2", use12h: false },
```

**2. That's it.** The dropdown, card creation, and localStorage all handle the rest automatically.

---

Built as a beginner frontend project. Clean code, no dependencies.
