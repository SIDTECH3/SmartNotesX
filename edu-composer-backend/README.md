# EduComposer Backend

Node.js + Express backend API for the EduAI Pro education platform.

## Features

- ✅ AI Note Generation
- ✅ University Question Bank
- ✅ Assignment Generation
- ✅ User Authentication
- ✅ PDF Export
- ✅ CORS enabled for frontend integration

## Setup Instructions

### 1. Install Dependencies
\`\`\`bash
npm install
\`\`\`

### 2. Environment Variables
Configure \`.env\` file:
\`\`\`
PORT=5000
FRONTEND_URL=http://localhost:8080
NODE_ENV=development
MONGODB_URI=mongodb://localhost:27017/edu-composer
JWT_SECRET=your_jwt_secret_key_change_this_in_production
JWT_EXPIRE=7d
\`\`\`

### 3. Start Development Server
\`\`\`bash
npm run dev
\`\`\`

Server will run on \`http://localhost:5000\`

## API Endpoints

### Notes API
- \`POST /api/notes/generate\` - Generate AI notes
- \`GET /api/notes\` - Get user notes (authenticated)
- \`GET /api/notes/:id\` - Get specific note
- \`DELETE /api/notes/:id\` - Delete note

### Question Bank API
- \`GET /api/questions/search\` - Search questions
- \`GET /api/questions/university/:university\` - Get questions by university
- \`POST /api/questions/save\` - Save question (authenticated)

### Assignments API
- \`POST /api/assignments/generate\` - Generate assignment
- \`GET /api/assignments\` - Get user assignments (authenticated)
- \`GET /api/assignments/:id\` - Get specific assignment

### Authentication API
- \`POST /api/auth/register\` - Register new user
- \`POST /api/auth/login\` - Login user
- \`GET /api/auth/me\` - Get current user (authenticated)
- \`POST /api/auth/logout\` - Logout user

### Health Check
- \`GET /api/health\` - Server health status

## Example API Calls

### Generate Notes
\`\`\`bash
curl -X POST http://localhost:5000/api/notes/generate \\
  -H "Content-Type: application/json" \\
  -d '{"topic": "Quantum Physics"}'
\`\`\`

### Search Questions
\`\`\`bash
curl http://localhost:5000/api/questions/search?subject=Physics
\`\`\`

### Generate Assignment
\`\`\`bash
curl -X POST http://localhost:5000/api/assignments/generate \\
  -H "Content-Type: application/json" \\
  -d '{"topic": "Machine Learning", "numQuestions": 5}'
\`\`\`

## Next Steps

1. **Database Integration**: Connect MongoDB for persistent storage
2. **AI Integration**: Integrate OpenAI/Claude API for better note generation
3. **Authentication**: Implement proper JWT token management
4. **PDF Export**: Enhance PDF generation with better formatting
5. **Testing**: Add comprehensive unit and integration tests

## Technologies Used

- Express.js - Web framework
- CORS - Cross-origin requests
- PDFKit - PDF generation
- Dotenv - Environment variables
- Nodemon - Development server

## License

ISC
