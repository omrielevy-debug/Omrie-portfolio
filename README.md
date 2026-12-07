# OMRIE LEVY — portfolio

The playable portfolio: a pilot flies over a night city, catches clips, lands on an
editing timeline, and talks to the control tower. Desktop and phone versions.

Built with React + Vite. Hosted on Vercel.

## Edit the content

Everything the site says is in **`src/content.js`**:

- `tracks` — the four timeline tracks and their clips (name, start, length, text).
- `tower` — the control tower texts in English (`en`) and Hebrew (`he`):
  radio broadcasts during the flight (`bc`) and the questions and answers (`qa`).

Text in `[BRACKETS]` is a placeholder waiting for real content.

## Run it locally

```bash
npm install
npm run dev
```

## Deploy (Vercel)

1. Go to vercel.com → Add New → Project → import this GitHub repo.
2. Framework preset: **Vite** (detected automatically). Build command `npm run build`, output `dist`.
3. Deploy. Every push to `main` redeploys the site.
4. Domain: Project → Settings → Domains → add your domain and follow the DNS instructions.

---

### בעברית בקצרה

- **לשנות טקסטים:** הכול בקובץ `src/content.js`. טקסט בסוגריים מרובעים הוא מקום שמור.
- **להעלות לאוויר:** ב־vercel.com לוחצים Add New → Project, בוחרים את הריפו הזה ולוחצים Deploy. כל שינוי שנדחף לריפו עולה לאתר לבד.
- **דומיין:** ב־Vercel, בהגדרות הפרויקט → Domains, מוסיפים את הדומיין ומעדכנים את ה־DNS לפי ההוראות שם.

## How it is built

`src/boards/*` is generated from the Claude Design prototype (templates, styles and
logic for the desktop and mobile boards). `src/dc/runtime.jsx` renders those templates
with React. Images and the tower video live in `public/assets/`.
