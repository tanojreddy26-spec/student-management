@echo off
cd /d "%~dp0backend"
if not exist .env (
  copy .env.example .env >nul
  echo Created backend\.env. Edit JWT_SECRET before starting the server.
  notepad .env
  pause
)
call npm install
call npm run dev
