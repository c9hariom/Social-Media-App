from fastapi import APIRouter, HTTPException, status, Depends, Query, UploadFile, File
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from database import get_database
from models.user import UserUpdate, UserResponse
from auth.dependencies import get_current_user, get_current_user_optional
from config import settings
from bson import ObjectId
from datetime import datetime
from typing import List, Optional
import os
import uuid
from pathlib import Path

router = APIRouter(prefix="/users", tags=["Users"])

@router.get("/test-auth")
async def test_auth_endpoint(
    current_user: dict = Depends(get_current_user)
):
    """Test authentication endpoint."""
    print(f"===== TEST AUTH ENDPOINT =====")
    print(f"Authentication successful for user: {current_user.get('username')}")
    
    return {
        "success": True,
        "message": "Authentication successful",
        "user_id": str(current_user["_id"]),
        "username": current_user.get("username")
    }

security = HTTPBearer()

# Create uploads directory if it doesn't exist
UPLOADS_DIR = Path("uploads")
PROFILE_IMAGES_DIR = UPLOADS_DIR / "profile_images"
PROFILE_IMAGES_DIR.mkdir(parents=True, exist_ok=True)

@router.get("/search", response_model=List[UserResponse])
async def search_users(
    search: str = Query(..., min_length=1),
    skip: int = Query(0, ge=0),
    limit: int = Query(20, ge=1, le=100),
    current_user: Optional[dict] = Depends(get_current_user_optional)
):
    """Search users by username, full name, or email with pagination."""
    print(f"Backend: search_users called with search='{search}', skip={skip}, limit={limit}")
    print(f"Backend: current_user: {current_user}")
    db = get_database()
    
    # First, let's check if there are any users at all
    total_users = await db.users.count_documents({})
    print(f"Backend: Total users in database: {total_users}")
    
    # Simple search query - search in username, full_name, and email
    query = {
        "$or": [
            {"username": {"$regex": search, "$options": "i"}},
            {"full_name": {"$regex": search, "$options": "i"}},
            {"email": {"$regex": search, "$options": "i"}}
        ]
    }
    
    # Exclude current user after the search if authenticated
    all_matches = await db.users.find(query).to_list(length=100)
    if current_user:
        users = [user for user in all_matches if user["_id"] != current_user["_id"]]
    else:
        users = all_matches
    
    # Apply pagination
    start_index = skip
    end_index = skip + limit
    users = users[start_index:end_index]
    
    print(f"Backend: search_users found {len(users)} users")
    
    # Debug: Print the first few users found
    for i, user in enumerate(users[:3]):
        print(f"Backend: User {i+1}: {user.get('username')} - {user.get('full_name')}")
    
    # Convert to response models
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
        
        # Check if current user is following this user
        is_following = False
        if current_user and current_user["_id"] in user.get("followers", []):
            is_following = True
        
        user_responses.append(UserResponse(
            id=str(user["_id"]),
            email=user["email"],
            username=user["username"],
            full_name=user["full_name"],
            bio=user.get("bio", ""),
            profile_picture=profile_picture,
            followers_count=len(user.get("followers", [])),
            following_count=len(user.get("following", [])),
            is_verified=user.get("is_verified", False),
            created_at=user["created_at"],
            is_following=is_following
        ))
    
    print(f"Backend: search_users returning {len(user_responses)} users")
    return user_responses

@router.get("/", response_model=List[UserResponse])
async def get_users(
    skip: int = Query(0, ge=0),
    limit: int = Query(10, ge=1, le=100),
    current_user: dict = Depends(get_current_user)
):
    """Get all users with pagination."""
    db = get_database()
    
    # Get users
    cursor = db.users.find({}).skip(skip).limit(limit)
    users = await cursor.to_list(length=limit)
    
    # Convert to response models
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
        
        # Check if current user is following this user
        is_following = False
        if current_user and current_user["_id"] in user.get("followers", []):
            is_following = True
        
        user_responses.append(UserResponse(
            id=str(user["_id"]),
            email=user["email"],
            username=user["username"],
            full_name=user["full_name"],
            bio=user.get("bio", ""),
            profile_picture=profile_picture,
            followers_count=len(user.get("followers", [])),
            following_count=len(user.get("following", [])),
            is_verified=user.get("is_verified", False),
            created_at=user["created_at"],
            is_following=is_following
        ))
    
    return user_responses

@router.get("/following")
async def get_following(
    current_user: dict = Depends(get_current_user),
    skip: int = Query(0, ge=0),
    limit: int = Query(10, ge=1, le=100)
):
    """Get users that current user is following."""
    print(f"===== FOLLOWING ENDPOINT REACHED =====")
    print(f"Current user type: {type(current_user)}")
    print(f"Current user _id: {current_user.get('_id')} (type: {type(current_user.get('_id'))})")
    
    db = get_database()
    
    # Use the same logic as working search - get fresh user data from DB
    user_id = current_user["_id"]
    print(f"Looking up user with ID: {user_id} (type: {type(user_id)})")
    user = await db.users.find_one({"_id": user_id})
    
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )
    
    following_ids = user.get("following", [])
    print(f"User is following {len(following_ids)} users")
    
    # Get following users details with pagination (same as search)
    cursor = db.users.find({"_id": {"$in": following_ids}}).skip(skip).limit(limit)
    following_users = await cursor.to_list(length=limit)
    
    print(f"Retrieved {len(following_users)} following users")
    
    # Convert to response format (same as search)
    user_responses = []
    for followed_user in following_users:
        # Convert relative profile picture URL to absolute URL (same as search)
        profile_picture = followed_user.get("profile_picture", "")
        if profile_picture and not profile_picture.startswith('http'):
            base_url = "http://localhost:8000/api"
            profile_picture = f"{base_url}{profile_picture}"
        
        # Count posts (same as search)
        posts_count = await db.posts.count_documents({"user_id": followed_user["_id"]})
        
        # Convert datetime to ISO format string (same as search)
        created_at = followed_user.get("created_at")
        if hasattr(created_at, 'isoformat'):
            created_at = created_at.isoformat()
        elif created_at:
            created_at = str(created_at)
        else:
            created_at = ""
        
        user_responses.append({
            "id": str(followed_user["_id"]),
            "email": followed_user["email"],
            "username": followed_user["username"],
            "full_name": followed_user["full_name"],
            "bio": followed_user.get("bio", ""),
            "profile_picture": profile_picture,
            "followers_count": len(followed_user.get("followers", [])),
            "following_count": len(followed_user.get("following", [])),
            "posts_count": posts_count,
            "is_verified": followed_user.get("is_verified", False),
            "created_at": created_at,
            "is_following": True  # Obviously true since these are users we're following
        })
    
    return user_responses

@router.get("/suggestions")
async def get_suggestions(
    current_user: dict = Depends(get_current_user),
    skip: int = Query(0, ge=0),
    limit: int = Query(20, ge=1, le=100)
):
    """Get suggested users (users not followed by current user)."""
    print(f"===== SUGGESTIONS ENDPOINT REACHED =====")
    
    db = get_database()
    
    # Use the same logic as working search - get fresh user data from DB
    user_id = current_user["_id"]
    user = await db.users.find_one({"_id": user_id})
    
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )
    
    following_ids = user.get("following", [])
    
    # Exclude current user and users already followed (same logic as search)
    exclude_ids = following_ids + [user_id]
    
    # Get suggested users with pagination (same as search)
    cursor = db.users.find({"_id": {"$nin": exclude_ids}}).skip(skip).limit(limit)
    suggested_users = await cursor.to_list(length=limit)
    
    print(f"Retrieved {len(suggested_users)} suggested users")
    
    # Convert to response format (same as search)
    user_responses = []
    for suggested_user in suggested_users:
        # Convert relative profile picture URL to absolute URL (same as search)
        profile_picture = suggested_user.get("profile_picture", "")
        if profile_picture and not profile_picture.startswith('http'):
            base_url = "http://localhost:8000/api"
            profile_picture = f"{base_url}{profile_picture}"
        
        # Count posts (same as search)
        posts_count = await db.posts.count_documents({"user_id": suggested_user["_id"]})
        
        # Convert datetime to ISO format string (same as search)
        created_at = suggested_user.get("created_at")
        if hasattr(created_at, 'isoformat'):
            created_at = created_at.isoformat()
        elif created_at:
            created_at = str(created_at)
        else:
            created_at = ""
        
        user_responses.append({
            "id": str(suggested_user["_id"]),
            "email": suggested_user["email"],
            "username": suggested_user["username"],
            "full_name": suggested_user["full_name"],
            "bio": suggested_user.get("bio", ""),
            "profile_picture": profile_picture,
            "followers_count": len(suggested_user.get("followers", [])),
            "following_count": len(suggested_user.get("following", [])),
            "posts_count": posts_count,
            "is_verified": suggested_user.get("is_verified", False),
            "created_at": created_at,
            "is_following": False  # These are suggestions, so not following yet
        })
    
    return user_responses

@router.get("/profile")
async def get_current_user_profile(
    current_user: dict = Depends(get_current_user)
):
    """Get current user's profile."""
    print(f"===== PROFILE ENDPOINT REACHED =====")
    
    db = get_database()
    
    # Use the same logic as working search - get fresh user data from DB
    user_id = current_user["_id"]
    user = await db.users.find_one({"_id": user_id})
    
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )
    
    # Convert relative profile picture URL to absolute URL (same as search)
    profile_picture = user.get("profile_picture", "")
    if profile_picture and not profile_picture.startswith('http'):
        base_url = "http://localhost:8000/api"
        profile_picture = f"{base_url}{profile_picture}"
    
    # Count posts (same as search)
    posts_count = await db.posts.count_documents({"user_id": user["_id"]})
    
    # Convert datetime to ISO format string (same as search)
    created_at = user.get("created_at")
    if hasattr(created_at, 'isoformat'):
        created_at = created_at.isoformat()
    elif created_at:
        created_at = str(created_at)
    else:
        created_at = ""
    
    # Convert birth_date to string (same as search)
    birth_date = user.get("birth_date", "")
    if hasattr(birth_date, 'isoformat'):
        birth_date = birth_date.isoformat()
    elif birth_date:
        birth_date = str(birth_date)
    else:
        birth_date = ""
    
    return {
        "id": str(user["_id"]),
        "email": user["email"],
        "username": user["username"],
        "full_name": user["full_name"],
        "bio": user.get("bio", ""),
        "profile_picture": profile_picture,
        "location": user.get("location", ""),
        "website": user.get("website", ""),
        "birth_date": birth_date,
        "is_private": user.get("is_private", False),
        "is_verified": user.get("is_verified", False),
        "followers_count": len(user.get("followers", [])),
        "following_count": len(user.get("following", [])),
        "posts_count": posts_count,
        "created_at": created_at
    }

@router.get("/{user_id}", response_model=UserResponse)
async def get_user(
    user_id: str,
    current_user: dict = Depends(get_current_user)
):
    """Get a specific user by ID."""
    db = get_database()
    
    try:
        user = await db.users.find_one({"_id": ObjectId(user_id)})
    except:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid user ID"
        )
    
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )
    
    return UserResponse(
        id=str(user["_id"]),
        email=user["email"],
        username=user["username"],
        full_name=user["full_name"],
        bio=user.get("bio", ""),
        profile_picture=user.get("profile_picture", ""),
        followers_count=len(user.get("followers", [])),
        following_count=len(user.get("following", [])),
        is_verified=user.get("is_verified", False),
        created_at=user["created_at"]
    )

@router.put("/profile", response_model=UserResponse)
async def update_profile(
    user_update: UserUpdate,
    current_user: dict = Depends(get_current_user)
):
    """Update current user's profile."""
    db = get_database()
    
    # Ensure we have a valid ObjectId
    user_id = current_user["_id"]
    if isinstance(user_id, str):
        user_id = ObjectId(user_id)
    elif not isinstance(user_id, ObjectId):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid user ID format"
        )
    
    # Get current user data to check for old profile picture
    old_user = await db.users.find_one({"_id": user_id})
    if not old_user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )
    
    # Build update data
    update_data = {}
    if user_update.full_name is not None:
        update_data["full_name"] = user_update.full_name
    if user_update.bio is not None:
        update_data["bio"] = user_update.bio
    if user_update.profile_picture is not None:
        update_data["profile_picture"] = user_update.profile_picture
    if user_update.location is not None:
        update_data["location"] = user_update.location
    if user_update.website is not None:
        update_data["website"] = user_update.website
    if user_update.birth_date is not None:
        update_data["birth_date"] = user_update.birth_date
    
    if not update_data:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No fields to update"
        )
    
    # If updating profile picture, delete old one
    if user_update.profile_picture is not None and old_user.get("profile_picture"):
        old_profile_picture = old_user.get("profile_picture")
        # Only delete if it's a local file (not external URL)
        if old_profile_picture and not old_profile_picture.startswith('http'):
            try:
                # Extract filename from URL like "/uploads/profile_images/filename.jpg"
                if "/uploads/profile_images/" in old_profile_picture:
                    filename = old_profile_picture.split("/uploads/profile_images/")[-1]
                    
                    # Delete original and resized versions
                    files_to_delete = [
                        PROFILE_IMAGES_DIR / filename,
                        PROFILE_IMAGES_DIR / "large" / filename,
                        PROFILE_IMAGES_DIR / "medium" / filename,
                        PROFILE_IMAGES_DIR / "small" / filename
                    ]
                    
                    for file_path in files_to_delete:
                        if file_path.exists():
                            file_path.unlink()
                            print(f"Deleted old profile image: {file_path}")
            except Exception as e:
                print(f"Error deleting old profile image: {e}")
                # Don't fail the update if file deletion fails
    
    # Update user
    result = await db.users.update_one(
        {"_id": user_id},
        {"$set": update_data}
    )
    
    if result.modified_count == 0:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )
    
    # Get updated user
    updated_user = await db.users.find_one({"_id": user_id})
    
    if not updated_user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )
    
    # Convert relative profile picture URL to absolute URL (like posts do)
    profile_picture = updated_user.get("profile_picture", "")
    if profile_picture and not profile_picture.startswith('http'):
        base_url = "http://localhost:8000/api"
        profile_picture = f"{base_url}{profile_picture}"
    
    # Convert datetime to ISO format string
    created_at = updated_user.get("created_at")
    if isinstance(created_at, datetime):
        created_at = created_at.isoformat()
    
    # Convert birth_date to string if it's a datetime
    birth_date = updated_user.get("birth_date", "")
    if isinstance(birth_date, datetime):
        birth_date = birth_date.isoformat()
    elif birth_date is None:
        birth_date = ""
    
    return UserResponse(
        id=str(updated_user["_id"]),
        email=updated_user["email"],
        username=updated_user["username"],
        full_name=updated_user["full_name"],
        bio=updated_user.get("bio", ""),
        profile_picture=profile_picture,
        location=updated_user.get("location", ""),
        website=updated_user.get("website", ""),
        birth_date=birth_date,
        followers_count=len(updated_user.get("followers", [])),
        following_count=len(updated_user.get("following", [])),
        posts_count=await db.posts.count_documents({"user_id": updated_user["_id"]}),
        is_verified=updated_user.get("is_verified", False),
        created_at=created_at
    )

@router.post("/follow/{user_id}")
async def follow_user(
    user_id: str,
    current_user: dict = Depends(get_current_user)
):
    """Follow a user."""
    # Ensure we have a valid ObjectId for current user
    current_user_id = current_user["_id"]
    if isinstance(current_user_id, str):
        current_user_id = ObjectId(current_user_id)
    elif not isinstance(current_user_id, ObjectId):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid user ID format"
        )
    
    if user_id == str(current_user_id):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot follow yourself"
        )
    
    db = get_database()
    
    try:
        target_user_id = ObjectId(user_id)
        target_user = await db.users.find_one({"_id": target_user_id})
    except:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid user ID"
        )
    
    if not target_user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )
    
    # Check if already following
    if target_user_id in current_user.get("following", []):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Already following this user"
        )
    
    # Add to following
    await db.users.update_one(
        {"_id": current_user_id},
        {"$addToSet": {"following": target_user_id}}
    )
    
    # Add to target user's followers
    await db.users.update_one(
        {"_id": target_user_id},
        {"$addToSet": {"followers": current_user_id}}
    )
    
    return {"message": "Successfully followed user"}

@router.delete("/follow/{user_id}")
async def unfollow_user(
    user_id: str,
    current_user: dict = Depends(get_current_user)
):
    """Unfollow a user."""
    # Ensure we have a valid ObjectId for current user
    current_user_id = current_user["_id"]
    if isinstance(current_user_id, str):
        current_user_id = ObjectId(current_user_id)
    elif not isinstance(current_user_id, ObjectId):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid user ID format"
        )
    
    if user_id == str(current_user_id):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot unfollow yourself"
        )
    
    db = get_database()
    
    try:
        target_user_id = ObjectId(user_id)
        target_user = await db.users.find_one({"_id": target_user_id})
    except:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid user ID"
        )
    
    if not target_user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )
    
    # Check if not following
    if target_user_id not in current_user.get("following", []):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Not following this user"
        )
    
    # Remove from following
    await db.users.update_one(
        {"_id": current_user_id},
        {"$pull": {"following": target_user_id}}
    )
    
    # Remove from target user's followers
    await db.users.update_one(
        {"_id": target_user_id},
        {"$pull": {"followers": current_user_id}}
    )
    
    return {"message": "Successfully unfollowed user"}

@router.get("/followers", response_model=List[UserResponse])
async def get_followers(
    current_user: dict = Depends(get_current_user),
    skip: int = Query(0, ge=0),
    limit: int = Query(10, ge=1, le=100)
):
    """Get current user's followers."""
    db = get_database()
    
    # Ensure we have a valid ObjectId
    user_id = current_user["_id"]
    if isinstance(user_id, str):
        user_id = ObjectId(user_id)
    elif not isinstance(user_id, ObjectId):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid user ID format"
        )
    
    # Get user with followers
    user = await db.users.find_one({"_id": user_id})
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )
    
    follower_ids = user.get("followers", [])
    
    # Get follower details
    followers = await db.users.find({"_id": {"$in": follower_ids}}).skip(skip).limit(limit).to_list(length=limit)
    
    # Convert to response models
    follower_responses = []
    for follower in followers:
        # Convert relative profile picture URL to absolute URL
        profile_picture = follower.get("profile_picture", "")
        if profile_picture and not profile_picture.startswith('http'):
            base_url = "http://localhost:8000/api"
            profile_picture = f"{base_url}{profile_picture}"
        
        # Convert datetime to ISO format string
        created_at = follower.get("created_at")
        if isinstance(created_at, datetime):
            created_at = created_at.isoformat()
        
        follower_responses.append(UserResponse(
            id=str(follower["_id"]),
            email=follower["email"],
            username=follower["username"],
            full_name=follower["full_name"],
            bio=follower.get("bio", ""),
            profile_picture=profile_picture,
            followers_count=len(follower.get("followers", [])),
            following_count=len(follower.get("following", [])),
            is_verified=follower.get("is_verified", False),
            created_at=created_at
        ))
    
    return follower_responses

@router.get("/username/{username}")
async def get_user_by_username(
    username: str,
    current_user: Optional[dict] = Depends(get_current_user_optional)
):
    """Get user by username."""
    db = get_database()
    
    user = await db.users.find_one({"username": username})
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )
    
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
    
    # Check if current user is following this user
    is_following = False
    if current_user:
        # Ensure we have a valid ObjectId for comparison
        current_user_id = current_user["_id"]
        if isinstance(current_user_id, str):
            current_user_id = ObjectId(current_user_id)
        is_following = current_user_id in user.get("followers", [])
    
    # Convert datetime to ISO format string
    created_at = user.get("created_at")
    if isinstance(created_at, datetime):
        created_at = created_at.isoformat()
    
    # Convert birth_date to string if it's a datetime
    birth_date = user.get("birth_date", "")
    if isinstance(birth_date, datetime):
        birth_date = birth_date.isoformat()
    elif birth_date is None:
        birth_date = ""
    
    return {
        "id": str(user["_id"]),
        "username": user["username"],
        "email": user["email"],
        "full_name": user["full_name"],
        "bio": user.get("bio", ""),
        "profile_picture": profile_picture,
        "location": user.get("location", ""),
        "website": user.get("website", ""),
        "birth_date": birth_date,
        "is_private": user.get("is_private", False),
        "is_verified": user.get("is_verified", False),
        "followers_count": len(user.get("followers", [])),
        "following_count": len(user.get("following", [])),
        "posts_count": await db.posts.count_documents({"user_id": user["_id"]}),
        "is_following": is_following,
        "created_at": created_at
    }

@router.post("/upload-profile-image")
async def upload_profile_image(
    file: UploadFile = File(...),
    current_user: dict = Depends(get_current_user)
):
    """Upload profile image to local storage with multiple sizes."""
    # Validate file type
    allowed_types = ["image/jpeg", "image/png", "image/gif", "image/webp"]
    if file.content_type not in allowed_types:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid file type. Only images are allowed."
        )
    
    # Validate file size (5MB limit)
    if file.size > 5 * 1024 * 1024:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="File too large. Maximum size is 5MB."
        )
    
    try:
        # Generate unique filename
        file_extension = file.filename.split('.')[-1] if file.filename else 'jpg'
        unique_filename = f"{uuid.uuid4()}.{file_extension}"
        
        # Create different size directories
        profile_large_dir = PROFILE_IMAGES_DIR / "large"
        profile_medium_dir = PROFILE_IMAGES_DIR / "medium"
        profile_small_dir = PROFILE_IMAGES_DIR / "small"
        
        # Ensure all directories exist
        PROFILE_IMAGES_DIR.mkdir(parents=True, exist_ok=True)
        profile_large_dir.mkdir(parents=True, exist_ok=True)
        profile_medium_dir.mkdir(parents=True, exist_ok=True)
        profile_small_dir.mkdir(parents=True, exist_ok=True)
        
        # Read the uploaded file content
        content = await file.read()
        
        # Save original file
        original_path = PROFILE_IMAGES_DIR / unique_filename
        with open(original_path, "wb") as buffer:
            buffer.write(content)
        
        # Create different sizes using PIL
        try:
            from PIL import Image
            import io
            
            # Open the image
            img = Image.open(io.BytesIO(content))
            
            # Convert to RGB if necessary
            if img.mode in ('RGBA', 'LA', 'P'):
                img = img.convert('RGB')
            
            # Create different sizes
            sizes = {
                'large': (400, 400),
                'medium': (200, 200),
                'small': (100, 100)
            }
            
            for size_name, (width, height) in sizes.items():
                # Resize image maintaining aspect ratio
                resized_img = img.copy()
                resized_img.thumbnail((width, height), Image.Resampling.LANCZOS)
                
                # Create a new image with the target size and paste the resized image
                new_img = Image.new('RGB', (width, height), (255, 255, 255))
                paste_x = (width - resized_img.width) // 2
                paste_y = (height - resized_img.height) // 2
                new_img.paste(resized_img, (paste_x, paste_y))
                
                # Save the resized image
                size_path = PROFILE_IMAGES_DIR / size_name / unique_filename
                new_img.save(size_path, 'JPEG', quality=85)
            
            # Return relative URLs that will be converted to absolute URLs by the profile fetch logic
            file_url = f"/uploads/profile_images/{unique_filename}"
            return {
                "url": file_url,
                "large_url": f"/uploads/profile_images/large/{unique_filename}",
                "medium_url": f"/uploads/profile_images/medium/{unique_filename}",
                "small_url": f"/uploads/profile_images/small/{unique_filename}",
                "filename": unique_filename
            }
        
        except ImportError:
            # If PIL is not available, just save the original
            file_url = f"/uploads/profile_images/{unique_filename}"
            return {
                "url": file_url,
                "filename": unique_filename
            }
        
        except Exception as e:
            print(f"Profile image upload error: {str(e)}")
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail=f"Failed to upload profile image: {str(e)}"
            )
    
    except Exception as e:
        print(f"Profile image upload error: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to upload profile image: {str(e)}"
        )

@router.get("/debug/users")
async def debug_users(
    current_user: dict = Depends(get_current_user)
):
    """Debug endpoint to check users in database."""
    db = get_database()
    
    # Get all users
    all_users = await db.users.find({}).to_list(length=100)
    
    # Get current user
    current_user_data = await db.users.find_one({"_id": current_user["_id"]})
    
    return {
        "total_users": len(all_users),
        "current_user_id": str(current_user["_id"]),
        "current_user_username": current_user_data.get("username") if current_user_data else None,
        "sample_users": [
            {
                "id": str(user["_id"]),
                "username": user.get("username"),
                "full_name": user.get("full_name"),
                "email": user.get("email")
            }
            for user in all_users[:5]  # Show first 5 users
        ]
    }

@router.get("/test-search")
async def test_search(search: str = Query(..., min_length=1)):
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
