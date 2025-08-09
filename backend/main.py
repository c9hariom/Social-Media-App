from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles
from contextlib import asynccontextmanager
import uvicorn
from pathlib import Path
from fastapi import Request
import traceback

from database import connect_to_mongo, close_mongo_connection, get_database
from config import settings

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup
    try:
        # Validate required environment variables
        settings.validate_required_settings()
        await connect_to_mongo()
    except ValueError as e:
        print(f"Configuration Error: {e}")
        raise
    except Exception as e:
        print(f"Startup Error: {e}")
        raise
    yield
    # Shutdown
    await close_mongo_connection()

app = FastAPI(
    title=settings.APP_NAME,
    version=settings.VERSION,
    description="A modern social media application API",
    lifespan=lifespan
)

# Global exception handler
@app.exception_handler(HTTPException)
async def http_exception_handler(request: Request, exc: HTTPException):
    print(f"===== HTTP EXCEPTION =====")
    print(f"Status Code: {exc.status_code}")
    print(f"Detail: {exc.detail}")
    print(f"Request URL: {request.url}")
    print(f"Request Method: {request.method}")
    print(f"Request Headers: {dict(request.headers)}")
    print(f"Request Cookies: {dict(request.cookies)}")
    print(f"=========================")
    
    return JSONResponse(
        status_code=exc.status_code,
        content={"detail": exc.detail}
    )

@app.exception_handler(Exception)
async def general_exception_handler(request: Request, exc: Exception):
    print(f"===== GENERAL EXCEPTION =====")
    print(f"Exception Type: {type(exc).__name__}")
    print(f"Exception Message: {str(exc)}")
    print(f"Request URL: {request.url}")
    print(f"Request Method: {request.method}")
    print(f"Traceback: {traceback.format_exc()}")
    print(f"=============================")
    
    return JSONResponse(
        status_code=500,
        content={"detail": "Internal server error"}
    )

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        settings.FRONTEND_URL,
        "http://localhost:3000",
        "http://localhost:5173",
        "http://127.0.0.1:3000",
        "http://127.0.0.1:5173"
    ] if settings.FRONTEND_URL else [
        "http://localhost:3000",
        "http://localhost:5173",
        "http://127.0.0.1:3000",
        "http://127.0.0.1:5173"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Import routers after app creation to avoid circular imports
from routers import auth, users, posts, stories, chat

# Include routers
app.include_router(auth.router, prefix="/api")
app.include_router(users.router, prefix="/api")
app.include_router(posts.router, prefix="/api")
app.include_router(stories.router, prefix="/api")
app.include_router(chat.router, prefix="/api")

# Import and include comment router
from routers import comments
app.include_router(comments.router, prefix="/api")

@app.get("/test-search")
async def test_search_endpoint(search: str):
    """Test search endpoint without authentication."""
    db = get_database()
    
    print(f"Test search called with: {search}")
    
    # Simple search query
    query = {
        "$or": [
            {"username": {"$regex": search, "$options": "i"}},
            {"full_name": {"$regex": search, "$options": "i"}},
            {"email": {"$regex": search, "$options": "i"}}
        ]
    }
    
    print(f"Test search query: {query}")
    
    # Get total count first
    total_count = await db.users.count_documents({})
    print(f"Total users in database: {total_count}")
    
    users = await db.users.find(query).limit(10).to_list(length=10)
    
    print(f"Found {len(users)} users matching search")
    
    return {
        "search_term": search,
        "total_found": len(users),
        "total_users_in_db": total_count,
        "users": [
            {
                "id": str(user["_id"]),
                "username": user.get("username"),
                "full_name": user.get("full_name"),
                "email": user.get("email")
            }
            for user in users
        ]
    }

@app.get("/api/search-users")
async def search_users_endpoint(
    search: str, 
    skip: int = 0, 
    limit: int = 20,
    request: Request = None
):
    """Search users endpoint with optional authentication."""
    db = get_database()
    
    print(f"Search endpoint called with: {search}, skip: {skip}, limit: {limit}")
    
    # Try to get current user if authenticated
    current_user = None
    try:
        from auth.dependencies import get_current_user_optional
        current_user = await get_current_user_optional(request, None)
    except:
        pass
    
    print(f"Current user: {current_user}")
    
    # Simple search query
    query = {
        "$or": [
            {"username": {"$regex": search, "$options": "i"}},
            {"full_name": {"$regex": search, "$options": "i"}},
            {"email": {"$regex": search, "$options": "i"}}
        ]
    }
    
    # Get users with pagination
    cursor = db.users.find(query).skip(skip).limit(limit)
    users = await cursor.to_list(length=limit)
    
    print(f"Found {len(users)} users")
    
    # Convert to response format
    user_responses = []
    for user in users:
        # Convert profile picture URL to correct absolute URL with /api prefix
        profile_picture = user.get("profile_picture", "")
        if profile_picture:
            if profile_picture.startswith('http://localhost:8000/uploads/'):
                # Fix old absolute URLs that don't have /api prefix
                profile_picture = profile_picture.replace('http://localhost:8000/uploads/', 'http://localhost:8000/api/uploads/')
            elif not profile_picture.startswith('http'):
                # Convert relative URLs to absolute URLs
                base_url = "http://localhost:8000/api"
                profile_picture = f"{base_url}{profile_picture}"
        
        # Check if this is the current user
        is_myself = current_user and str(user["_id"]) == str(current_user["_id"])
        
        # Check if current user is following this user
        is_following = False
        if current_user and not is_myself:
            is_following = current_user["_id"] in user.get("followers", [])
        
        user_responses.append({
            "id": str(user["_id"]),
            "email": user["email"],
            "username": user["username"],
            "full_name": user["full_name"],
            "bio": user.get("bio", ""),
            "profile_picture": profile_picture,
            "followers_count": len(user.get("followers", [])),
            "following_count": len(user.get("following", [])),
            "posts_count": await db.posts.count_documents({"user_id": user["_id"]}),
            "is_verified": user.get("is_verified", False),
            "created_at": user["created_at"],
            "is_following": is_following,
            "is_myself": is_myself
        })
    
    return user_responses

# Mount static files for uploaded images
uploads_dir = Path("uploads")
uploads_dir.mkdir(exist_ok=True)  # Create uploads directory if it doesn't exist
app.mount("/api/uploads", StaticFiles(directory="uploads"), name="uploads")

@app.get("/")
async def root():
    """Root endpoint."""
    return {
        "message": "Welcome to Social Media App API",
        "version": settings.VERSION,
        "docs": "/docs"
    }



@app.get("/health")
async def health_check():
    """Health check endpoint."""
    return {"status": "healthy", "message": "API is running"}

if __name__ == "__main__":
    uvicorn.run(
        "main:app",
        host="0.0.0.0",
        port=8000,
        reload=settings.DEBUG
    )
