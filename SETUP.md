# EduAI Pro - Full Stack Setup Guide

## Project Structure

```
Major_project/
├── edu-composer-main/        (Frontend - React + TypeScript)
└── edu-composer-backend/     (Backend - Node.js + Express)
```

## Backend Setup

### 1. Navigate to backend directory
```bash
cd edu-composer-backend
```

### 2. Install dependencies
```bash
npm install
```

### 3. Start backend server
```bash
npm run dev
```

Expected output:
```
✅ Server running on http://localhost:5000
🌐 Frontend URL: http://localhost:8080
```

## Frontend Setup

### 1. Navigate to frontend directory
```bash
cd edu-composer-main
```

### 2. Ensure .env is configured
Check `.env` file contains:
```
VITE_API_URL=http://localhost:5000/api
```

### 3. Install dependencies (if not done)
```bash
npm install
# or
bun install
```

### 4. Start frontend dev server
```bash
npm run dev
# or
bun run dev
```

The app will be available at `http://localhost:8080`

## Testing the Integration

### 1. Generate Notes
1. Navigate to "Try Our AI Tools" section
2. Enter a topic (e.g., "Quantum Physics")
3. Click "Generate Notes"
4. Backend will return AI-generated notes

### 2. Search University Questions
1. Go to "Question Bank" tab
2. Select a university (MIT, Stanford, etc.)
3. Click "Search Questions"
4. View questions from that university

### 3. Generate Assignment
1. Go to "Assignments" tab
2. Enter a topic
3. Click "Generate Assignment"
4. View generated MCQs with explanations

## API Endpoints

### Health Check
```bash
curl http://localhost:5000/api/health
```

### Generate Notes
```bash
curl -X POST http://localhost:5000/api/notes/generate \
  -H "Content-Type: application/json" \
  -d '{"topic": "Machine Learning"}'
```

### Search Questions
```bash
curl "http://localhost:5000/api/questions/university/MIT"
```

### Generate Assignment
```bash
curl -X POST http://localhost:5000/api/assignments/generate \
  -H "Content-Type: application/json" \
  -d '{"topic": "Data Structures", "numQuestions": 5}'
```

## Troubleshooting

### Backend won't start
- Check if port 5000 is in use: `lsof -i :5000`
- Kill process if needed: `kill -9 <PID>`
- Ensure Node.js is installed: `node --version`

### Frontend can't connect to backend
- Verify backend is running on port 5000
- Check `VITE_API_URL` in `.env` is correct
- Open browser console (F12) to see error messages

### CORS errors
- Backend has CORS enabled for `http://localhost:8080`
- If using different ports, update `.env` in backend

## Running Both Servers Simultaneously

### Option 1: Two Terminal Windows
**Terminal 1 (Backend):**
```bash
cd edu-composer-backend
npm run dev
```

**Terminal 2 (Frontend):**
```bash
cd edu-composer-main
npm run dev
```

### Option 2: Concurrently (Optional)
Install concurrently globally:
```bash
npm install -g concurrently
```

Then create a root script or use separate terminals.

## Environment Variables

### Backend (.env)
```
PORT=5000
FRONTEND_URL=http://localhost:8080
NODE_ENV=development
MONGODB_URI=mongodb://localhost:27017/edu-composer
JWT_SECRET=your_jwt_secret_key_change_this_in_production
JWT_EXPIRE=7d
```

### Frontend (.env)
```
VITE_API_URL=http://localhost:5000/api
```

## Next Steps

1. **Database Setup**: Install MongoDB and update connection string
2. **AI Integration**: Add OpenAI/Claude API keys
3. **Authentication**: Implement proper JWT tokens
4. **PDF Generation**: Enhance PDF export feature
5. **Deployment**: Prepare for production deployment

## Support

For issues or questions:
- Check server logs for error messages
- Verify all ports are accessible
- Ensure Node.js version is compatible (v14+)
- Check internet connection for API calls
