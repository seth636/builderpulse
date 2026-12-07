# Command Center desktop app

A small Electron window around `/command`. Same data, its own app icon, stays logged in.

```bash
cd desktop && npm install && npm start
```

- `Cmd/Ctrl + Shift + Space` shows or hides it from anywhere.
- Point it somewhere else with `COMMAND_URL=http://localhost:3000/command npm start`.
- Build an installer: `npm run build:mac` or `npm run build:win`.
