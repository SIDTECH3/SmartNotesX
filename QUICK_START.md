# 🚀 Quick Start Reference

## Starting the Project

### Terminal 1 - Start Backend
```bash
cd edu-composer-backend
npm run dev
```
✅ Runs on: `http://localhost:3001`

### Terminal 2 - Start Frontend
```bash
cd edu-composer-main
npm run dev
```
✅ Runs on: `http://localhost:8080`

---

## Accessing the Application

Open browser and go to: **http://localhost:8080**

---

## Testing Features

### 1️⃣ Generate Notes
- Scroll to "Try Our AI Tools"
- Enter topic: "Machine Learning"
- Click "Generate Notes"
- ✅ See AI-generated structured notes

### 2️⃣ Search Questions
- Go to "Question Bank" tab
- Click "MIT" or "Stanford"
- Click "Search Questions"
- ✅ See university questions

### 3️⃣ Create Assignment
- Go to "Assignments" tab
- Enter "Data Structures"
- Click "Generate Assignment"
- ✅ See MCQ questions

### 4️⃣ Download Notes
- After generating notes
- Click "Text" to download .txt file
- PDF feature coming soon

---

## API Health Check

```bash
curl http://localhost:3001/api/health
```

Expected response:
```json
{
  "status": "Server is running",
  "timestamp": "2026-02-16T..."
}
```

---

## File Locations

| Component | Path |
|-----------|------|
| Frontend | `/edu-composer-main/` |
| Backend | `/edu-composer-backend/` |
| Frontend .env | `/edu-composer-main/.env` |
| Backend .env | `/edu-composer-backend/.env` |
| Setup Guide | `/SETUP.md` |
| Project Status | `/PROJECT_STATUS.md` |

---

## Common Commands

| Command | What it does |
|---------|-------------|
| `npm install` | Install dependencies |
| `npm run dev` | Start dev server |
| `npm run build` | Build for production |
| `npm run lint` | Check code quality |

---

## Ports Used

- Frontend: **8080**
- Backend: **3001**
- MongoDB (if installed): **27017**

---

## Environment Variables

### Frontend (.env)
```
VITE_API_URL=http://localhost:3001/api
```

### Backend (.env)
```
PORT=3001
FRONTEND_URL=http://localhost:8080
NODE_ENV=development
```

---

## Useful Links

- Frontend runs at: http://localhost:8080
- Backend API: http://localhost:3001/api
- Health check: http://localhost:3001/api/health
- GitHub Copilot: Always available for help!

---

## Keyboard Shortcuts in Terminal

- `Ctrl + C` - Stop running server
- `Ctrl + Z` - Pause (then `fg` to resume)
- `rs` - Restart in nodemon (backend dev mode)

---

## Need Help?

1. Check terminal output for error messages
2. Look at `PROJECT_STATUS.md` for detailed info
3. Check `SETUP.md` for troubleshooting
4. Use browser console (F12) for frontend errors

---

**Last Updated**: 16 February 2026  
**Status**: ✅ Both servers running  
**Ready to**: Code, test, and deploy! 🎉
