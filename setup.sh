#!/bin/bash

echo "🚀 EduAI Pro - Full Stack Startup Script"
echo "========================================="
echo ""

# Check if backend directory exists
if [ ! -d "edu-composer-backend" ]; then
    echo "❌ Backend directory not found!"
    exit 1
fi

# Check if frontend directory exists
if [ ! -d "edu-composer-main" ]; then
    echo "❌ Frontend directory not found!"
    exit 1
fi

echo "📦 Installing backend dependencies..."
cd edu-composer-backend
npm install
cd ..

echo ""
echo "📦 Installing frontend dependencies..."
cd edu-composer-main
npm install
cd ..

echo ""
echo "✅ Setup complete!"
echo ""
echo "To start the application:"
echo "1. Backend: cd edu-composer-backend && npm run dev"
echo "2. Frontend: cd edu-composer-main && npm run dev"
echo ""
echo "Frontend: http://localhost:8080"
echo "Backend: http://localhost:5000"
