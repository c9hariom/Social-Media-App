# Social Media App Setup Guide

## Prerequisites

- Python 3.8+
- Node.js 16+
- MongoDB Atlas account
- MailerSend account

## Backend Setup

1. **Navigate to backend directory:**
   ```bash
   cd backend
   ```

2. **Create virtual environment:**
   ```bash
   python -m venv venv
   ```

3. **Activate virtual environment:**
   - Windows: `venv\Scripts\activate`
   - macOS/Linux: `source venv/bin/activate`

4. **Install dependencies:**
   ```bash
   pip install -r requirements.txt
   ```

5. **Create .env file:**
   Create a `.env` file in the backend directory with the following variables:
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

   **Important**: Replace the placeholder values with your actual credentials:
   - `MONGODB_URL`: Your MongoDB Atlas connection string
   - `JWT_SECRET`: A strong secret key for JWT token signing
   - `MAILERSEND_API_TOKEN`: Your MailerSend API token

6. **Run the backend:**
   ```bash
   python -m uvicorn main:app --reload --host 0.0.0.0 --port 8000
   ```

The backend will be available at `http://localhost:8000`
API documentation will be available at `http://localhost:8000/docs`

## Frontend Setup

1. **Navigate to frontend directory:**
   ```bash
   cd frontend
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Create .env file:**
   Create a `.env` file in the frontend directory with:
   ```env
   # API Configuration
   REACT_APP_API_URL=http://localhost:8000/api
   
   # Optional: Analytics and other services
   REACT_APP_APP_NAME=Social Media App
   REACT_APP_VERSION=1.0.0
   ```

4. **Start the development server:**
   ```bash
   npm start
   ```

The frontend will be available at `http://localhost:3000`

## Environment Variables Security

**Critical**: All sensitive credentials are now managed exclusively through `.env` files:

- ✅ **No hardcoded credentials** in the codebase
- ✅ **Environment validation** on startup
- ✅ **Required variables** must be set for the app to start
- ✅ **Secure defaults** for non-sensitive configurations

The application will validate all required environment variables on startup and will not start if any are missing.

## Features Implemented

### Backend (FastAPI)
- ✅ User authentication (register, login, email verification)
- ✅ Password reset functionality
- ✅ JWT token management
- ✅ User profile management
- ✅ Follow/unfollow system
- ✅ Post creation and management
- ✅ Story creation and management
- ✅ Like/unlike posts
- ✅ Search users
- ✅ MongoDB integration
- ✅ Email service with MailerSend
- ✅ CORS configuration
- ✅ Environment variable validation

### Frontend (React)
- ✅ Modern, responsive UI with Tailwind CSS
- ✅ Authentication forms (login/register)
- ✅ Dashboard with navigation
- ✅ Post feed with filtering
- ✅ User profile management
- ✅ Search functionality
- ✅ Real-time updates with React Query
- ✅ Smooth animations with Framer Motion
- ✅ Toast notifications
- ✅ Mobile-responsive design
- ✅ Environment variable validation

### Key Features
- **Daily Activity Sharing**: Share what you're listening to, watching, eating, driving, etc.
- **Media Embedding**: Support for Spotify, YouTube, Netflix, Prime Video
- **Location Sharing**: Optional location sharing with privacy controls
- **Story Feature**: Instagram-like stories with photos and text
- **Follow System**: Follow/unfollow other users
- **Modern UI**: Clean, lightweight design with smooth animations
- **Responsive Design**: Optimized for both desktop and mobile

## API Endpoints

### Authentication
- `POST /api/auth/register` - User registration
- `POST /api/auth/login` - User login
- `POST /api/auth/forgot-password` - Forgot password
- `POST /api/auth/reset-password` - Reset password
- `POST /api/auth/verify-email` - Email verification

### Users
- `GET /api/users/profile` - Get user profile
- `PUT /api/users/profile` - Update profile
- `GET /api/users/{user_id}` - Get specific user
- `POST /api/users/follow/{user_id}` - Follow user
- `DELETE /api/users/follow/{user_id}` - Unfollow user
- `GET /api/users/search` - Search users

### Posts
- `POST /api/posts` - Create new post
- `GET /api/posts` - Get posts feed
- `GET /api/posts/{post_id}` - Get specific post
- `PUT /api/posts/{post_id}` - Update post
- `DELETE /api/posts/{post_id}` - Delete post
- `POST /api/posts/{post_id}/like` - Like post
- `DELETE /api/posts/{post_id}/like` - Unlike post

### Stories
- `POST /api/stories` - Create story
- `GET /api/stories` - Get stories feed
- `GET /api/stories/{story_id}` - Get specific story
- `POST /api/stories/{story_id}/view` - View story
- `DELETE /api/stories/{story_id}` - Delete story

## Next Steps

1. **Add more features:**
   - Comments system
   - Direct messaging
   - Push notifications
   - Advanced search filters
   - Post scheduling

2. **Enhance security:**
   - Rate limiting
   - Input validation
   - File upload security
   - Two-factor authentication

3. **Performance optimization:**
   - Image optimization
   - Caching strategies
   - Database indexing
   - CDN integration

4. **Deployment:**
   - Docker containerization
   - CI/CD pipeline
   - Cloud deployment (AWS, GCP, Azure)
   - SSL certificate setup

## Troubleshooting

### Backend Issues
- Ensure MongoDB connection string is correct in `.env`
- Check if all required environment variables are set
- Verify MailerSend API token is valid
- Check startup logs for missing environment variables

### Frontend Issues
- Clear browser cache and local storage
- Check if backend is running on correct port
- Verify `REACT_APP_API_URL` is set correctly in `.env`
- Verify all dependencies are installed

### Database Issues
- Ensure MongoDB Atlas cluster is accessible
- Check network connectivity
- Verify database user permissions

### Environment Variable Issues
- Ensure `.env` files are in the correct directories
- Check that variable names match exactly (case-sensitive)
- Verify no spaces around the `=` sign in `.env` files
- Restart the application after making `.env` changes

## Support

For any issues or questions, please check:
1. Backend logs for error messages
2. Browser console for frontend errors
3. Network tab for API request issues
4. MongoDB Atlas dashboard for database issues
5. Environment variable validation messages on startup
