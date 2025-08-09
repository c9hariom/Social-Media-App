from fastapi import APIRouter, HTTPException, status, Depends, Response, Request
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from typing import Optional
from database import get_database
from models.user import UserCreate, UserResponse
from auth.jwt_handler import get_password_hash, verify_password, create_tokens_with_cookies, clear_auth_cookies, verify_token, create_access_token
from services.email_service import email_service
from config import settings
from datetime import datetime, timedelta
from bson import ObjectId
import re

router = APIRouter(prefix="/auth", tags=["Authentication"])

security = HTTPBearer()

@router.post("/register", response_model=UserResponse)
async def register(user_data: UserCreate):
    """Register a new user."""
    db = get_database()
    
    # Check if user already exists
    existing_user = await db.users.find_one({"email": user_data.email})
    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Email already registered"
        )
    
    # Validate email format
    email_pattern = r'^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$'
    if not re.match(email_pattern, user_data.email):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid email format"
        )
    
    # Validate password strength
    if len(user_data.password) < 8:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Password must be at least 8 characters long"
        )
    
    # Hash password
    hashed_password = get_password_hash(user_data.password)
    
    # Create user document
    user_doc = {
        "email": user_data.email,
        "username": user_data.username,
        "hashed_password": hashed_password,
        "full_name": user_data.full_name,
        "bio": user_data.bio or "",
        "profile_picture": user_data.profile_picture or "",
        "followers": [],
        "following": [],
        "created_at": datetime.utcnow(),
        "is_verified": False,
        "verification_token": None
    }
    
    # Insert user
    result = await db.users.insert_one(user_doc)
    user_doc["_id"] = result.inserted_id
    
    # Send verification email
    try:
        await email_service.send_verification_email(user_data.email, user_doc["_id"])
    except Exception as e:
        print(f"Failed to send verification email: {e}")
    
    # Return user without password
    user_response = UserResponse(
        id=str(user_doc["_id"]),
        email=user_doc["email"],
        username=user_doc["username"],
        full_name=user_doc["full_name"],
        bio=user_doc["bio"],
        profile_picture=user_doc["profile_picture"],
        followers_count=len(user_doc["followers"]),
        following_count=len(user_doc["following"]),
        is_verified=user_doc["is_verified"],
        created_at=user_doc["created_at"]
    )
    
    return user_response

from pydantic import BaseModel

class LoginRequest(BaseModel):
    username: str
    password: str

@router.post("/login")
async def login(login_data: LoginRequest, response: Response):
    """Login user."""
    db = get_database()
    
    # Find user by email or username
    user = await db.users.find_one({
        "$or": [
            {"email": login_data.username},
            {"username": login_data.username}
        ]
    })
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid username or password"
        )
    
    # Verify password
    if not verify_password(login_data.password, user["hashed_password"]):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid username or password"
        )
    
    # Create tokens with cookies
    tokens = create_tokens_with_cookies(response, data={"sub": str(user["_id"])})
    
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
    
    return {
        "access_token": tokens["access_token"],
        "refresh_token": tokens["refresh_token"],
        "token_type": "bearer",
        "user": {
            "id": str(user["_id"]),
            "email": user["email"],
            "username": user["username"],
            "full_name": user["full_name"],
            "profile_picture": profile_picture,
            "is_verified": user["is_verified"]
        }
    }

@router.post("/logout")
async def logout(response: Response):
    """Logout user by clearing cookies."""
    clear_auth_cookies(response)
    return {"message": "Logged out successfully"}

@router.post("/refresh")
async def refresh_token(request: Request, response: Response):
    """Refresh access token using refresh token from cookies."""
    # Get refresh token from cookies
    refresh_token = request.cookies.get("refresh_token")
    
    if not refresh_token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="No refresh token found"
        )
    
    payload = verify_token(refresh_token)
    if payload is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid refresh token"
        )
    
    user_id = payload.get("sub")
    if user_id is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid refresh token"
        )
    
    # Create new tokens with cookies
    tokens = create_tokens_with_cookies(response, data={"sub": user_id})
    
    return {
        "access_token": tokens["access_token"],
        "token_type": "bearer"
    }

@router.post("/forgot-password")
async def forgot_password(email: str):
    """Send password reset email."""
    db = get_database()
    
    # Find user by email
    user = await db.users.find_one({"email": email})
    if not user:
        # Don't reveal if email exists or not
        return {"message": "If the email exists, a password reset link has been sent"}
    
    # Generate reset token
    reset_token = create_access_token(
        data={"sub": str(user["_id"]), "type": "password_reset"},
        expires_delta=timedelta(hours=1)
    )
    
    # Send reset email
    try:
        await email_service.send_password_reset_email(email, reset_token)
        return {"message": "Password reset email sent"}
    except Exception as e:
        print(f"Failed to send password reset email: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to send password reset email"
        )

@router.post("/reset-password")
async def reset_password(token: str, new_password: str):
    """Reset password using token."""
    payload = verify_token(token)
    if payload is None or payload.get("type") != "password_reset":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid or expired reset token"
        )
    
    user_id = payload.get("sub")
    db = get_database()
    
    # Hash new password
    hashed_password = get_password_hash(new_password)
    
    # Update user password
    result = await db.users.update_one(
        {"_id": ObjectId(user_id)},
        {"$set": {"hashed_password": hashed_password}}
    )
    
    if result.modified_count == 0:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )
    
    return {"message": "Password reset successfully"}

@router.post("/verify-email")
async def verify_email(token: str):
    """Verify email using token."""
    payload = verify_token(token)
    if payload is None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid or expired verification token"
        )
    
    user_id = payload.get("sub")
    db = get_database()
    
    # Update user verification status
    result = await db.users.update_one(
        {"_id": ObjectId(user_id)},
        {"$set": {"is_verified": True, "verification_token": None}}
    )
    
    if result.modified_count == 0:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )
    
    return {"message": "Email verified successfully"}

@router.get("/me", response_model=UserResponse)
async def get_current_user_info(request: Request, credentials: Optional[HTTPAuthorizationCredentials] = Depends(security)):
    """Get current user information."""
    from auth.dependencies import get_current_user
    
    user = await get_current_user(request, credentials)
    
    return UserResponse(
        id=str(user["_id"]),
        email=user["email"],
        username=user["username"],
        full_name=user["full_name"],
        bio=user["bio"],
        profile_picture=user["profile_picture"],
        followers_count=len(user["followers"]),
        following_count=len(user["following"]),
        is_verified=user["is_verified"],
        created_at=user["created_at"]
    )
