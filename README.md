# Social Media App

A modern social media application built with React frontend and FastAPI backend, featuring daily activity sharing, following system, and multimedia content support.

## Features

### Core Features
- **User Authentication**: Sign up, login, forgot password with email verification
- **Daily Activity Sharing**: Share what you're listening to, watching, eating, driving, and more
- **Follow System**: Follow/unfollow other users
- **Story Feature**: Instagram-like stories with photos and text
- **Media Embedding**: Spotify, YouTube, Netflix, Prime Video integration
- **Location Sharing**: Optional location sharing with privacy controls
- **Thoughts & Quotes**: Share daily thoughts with images (max 60 words)
- **Modern UI**: Clean, lightweight design with smooth animations

### Technical Stack
- **Frontend**: React with TypeScript, Tailwind CSS, Framer Motion
- **Backend**: FastAPI with Python
- **Database**: MongoDB
- **Authentication**: JWT tokens
- **Email**: MailerSend integration
- **File Storage**: Cloudinary for images

## Project Structure
```
social-media-app/
├── frontend/          # React application
├── backend/           # FastAPI application
├── docs/             # Documentation
└── README.md
```

## Quick Start

### Backend Setup
```bash
cd backend
pip install -r requirements.txt
# Create .env file with required environment variables
python main.py
```

### Frontend Setup
```bash
cd frontend
npm install
# Create .env file with required environment variables
npm start
```

## Environment Variables

### Backend (.env)
Create a `.env` file in the `backend/` directory with the following variables:

```env
# MongoDB Configuration
MONGODB_URL=mongodb+srv://username:password@cluster.mongodb.net/
DATABASE_NAME=social_media_app

# JWT Configuration
JWT_SECRET=your_super_secret_jwt_key_change_this_in_production
JWT_ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=30
REFRESH_TOKEN_EXPIRE_DAYS=7

# Email Configuration (MailerSend)
MAILERSEND_API_TOKEN=your_mailersend_api_token_here

# Cloudinary Configuration (Optional - for image uploads)
CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=

# Frontend URL
FRONTEND_URL=http://localhost:3000

# App Configuration
DEBUG=True
```

### Frontend (.env)
Create a `.env` file in the `frontend/` directory with the following variables:

```env
# API Configuration
REACT_APP_API_URL=http://localhost:8000/api

# Optional: Analytics and other services
REACT_APP_APP_NAME=Social Media App
REACT_APP_VERSION=1.0.0
```

**Important**: All sensitive credentials (MongoDB URL, JWT Secret, MailerSend API Token) must be set in the `.env` files. The application will not start without these required environment variables.

## API Endpoints

### Authentication
- `POST /auth/register` - User registration
- `POST /auth/login` - User login
- `POST /auth/forgot-password` - Forgot password
- `POST /auth/reset-password` - Reset password

### Users
- `GET /users/profile` - Get user profile
- `PUT /users/profile` - Update profile
- `GET /users/{user_id}` - Get specific user
- `POST /users/follow/{user_id}` - Follow user
- `DELETE /users/follow/{user_id}` - Unfollow user

### Posts
- `POST /posts` - Create new post
- `GET /posts` - Get posts feed
- `GET /posts/{post_id}` - Get specific post
- `DELETE /posts/{post_id}` - Delete post

### Stories
- `POST /stories` - Create story
- `GET /stories` - Get stories feed
- `DELETE /stories/{story_id}` - Delete story
```

## Design Philosophy

- **Modern & Clean**: Minimalist design with subtle animations
- **Responsive**: Optimized for both desktop and mobile
- **Accessible**: WCAG compliant design
- **Performance**: Fast loading with optimized assets
- **User Experience**: Intuitive navigation and interactions
