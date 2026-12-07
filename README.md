# חידון חנוכה – משחק חי מרובה משתתפים

Vite + React + TypeScript · Supabase (Postgres, Realtime, Anonymous Auth) · GitHub Pages

## הגדרת Supabase (פעם אחת)

1. פרויקט חדש ב־Supabase.
2. **Authentication → Sign In / Providers → Anonymous sign-ins → Enable**.
3. **SQL Editor**: להריץ את `supabase/schema.sql`, ואחריו את `supabase/seed.sql` (60 השאלות).
4. **Project Settings → API**: להעתיק Project URL ו־anon public key.

> ה־schema כבר מוסיף את rooms/players/answers ל־publication של Realtime.
> מפתח ה־service_role לא נדרש ולא נכנס לקוד.

## הרצה מקומית

```bash
npm install
cp .env.example .env      # ולמלא את שני הערכים
npm run dev               # נפתח גם ברשת המקומית (--host) לבדיקה מהטלפון
```

## עדכון שאלות

עורכים את `data/questions.json` → `npm run seed` → מריצים שוב את `supabase/seed.sql` ב־SQL Editor.

## פריסה ל־GitHub Pages

1. ריפו בשם `hanukkah-quiz` (אם שם אחר – לעדכן `base` ב־`vite.config.ts`).
2. **Settings → Secrets and variables → Actions**: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`.
3. **Settings → Pages → Source: GitHub Actions**.
4. push ל־main.

## מבנה

- `supabase/schema.sql` – טבלאות, RLS, פונקציות RPC (כל הלוגיקה הרגישה בשרת)
- `src/lib/useRoom.ts` – טעינת חדר + Realtime
- `src/lib/roomApi.ts` – קריאות RPC
- `src/pages/*` – מסכים (מארח: HostRoom → Lobby/Question/Reveal/Final; שחקן: PlayerRoom → ...)

## אבטחה בקצרה

- התשובה הנכונה בטבלה `question_keys` שאין לה הרשאת קריאה; רק הפונקציות ניגשות אליה.
- זמן התגובה והניקוד מחושבים בשרת (`now() - q_started_at`).
- תשובות של אחרים נחשפות רק אחרי reveal; הניקוד ב־players מתעדכן רק ב־reveal.
- פעולות מארח בודקות `host_id = auth.uid()`.
