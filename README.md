# Sunrise Valley Public School – Full Stack

## Run
```
npm run install-all
npm start            # http://localhost:3000
```
Node 18+. Copy `server/.env.example` to `server/.env` and add `ANTHROPIC_API_KEY` for AI chatbot answers (without it, a built-in FAQ bot answers).

## Structure
```
client/                 Frontend (all original code, split into files)
  index.html            Shell: top bar + view container
  css/style.css         Original styles        css/chatbot.css  Chatbot widget
  pages/public.html     Public website (was the PUB string)
  pages/admin.html      Admin portal   (was the ADM string)
  js/core.js            Helpers, seed data, shared DB, view shell
  js/teacher.js         Teacher portal         js/student.js  Student / Parent portal
  js/services.js        Holidays, messaging, greetings, exams (FA/SA)
  js/teacher-extras.js  Exams & marks, grades, sent messages
  js/student-extras.js  Calendar attendance, events, live now, timetable export
  js/attendance-report.js  Teacher attendance report   js/theme.js  Dark mode
  js/documents.js       Fees (UPI), scorecard, receipt, bonafide
  js/sync.js            Loads/saves state via the API     js/boot.js  Startup
  js/chatbot.js         Floating school assistant
server/                 Express backend
  server.js             Serves client + API      store.js  JSON file persistence (data/db.json)
  routes/api.js         REST API                 routes/chat.js  Chatbot (Claude API or FAQ fallback)
  data/knowledge.json   Holidays, events, exam & fee facts for the chatbot
tools/verify.js         Proves every original line is present (`npm run verify`)
original/               Your uploaded file, unchanged
```

## API
| Method | Path | Purpose |
|---|---|---|
| GET/PUT | /api/state | Load / save the whole school database |
| POST | /api/state/reset | Wipe saved data (reseeds on next load) |
| POST | /api/auth/teacher | `{id,password}` – t1–t5 / demo123 |
| POST | /api/auth/student | `{cls,roll,key}` |
| GET | /api/students?cls=5, /api/students/:id | Students (with exam marks) |
| GET | /api/teachers, /api/notices, /api/diary, /api/timetable, /api/messages | Data |
| POST | /api/chat | `{messages:[{role,content}],user}` → `{reply}` |

All edits made in any portal are saved to `server/data/db.json` automatically every few seconds.
