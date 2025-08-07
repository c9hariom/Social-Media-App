from fastapi import APIRouter, HTTPException, status, Depends, Query
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from database import get_database
from models.user import UserUpdate, UserResponse
from auth.dependencies import get_current_user
from config import settings
from bson import ObjectId
from datetime import datetime
from typing import List, Optional

router = APIRouter(prefix="/users", tags=["Users"])

security = HTTPBearer()

@router.get("/", response_model=List[UserResponse])
async def get_users(
    skip: int = Query(0, ge=0),
    limit: int = Query(10, ge=1, le=100),
    search: Optional[str] = Query(None),
    current_user: dict = Depends(get_current_user)
):
    """Get all users with pagination and search."""
    db = get_database()
    
    # Build query
    query = {}
    if search:
        query["$or"] = [
            {"username": {"$regex": search, "$options": "i"}},
            {"full_name": {"$regex": search, "$options": "i"}},
            {"email": {"$regex": search, "$options": "i"}}
        ]
    
    # Get users
    cursor = db.users.find(query).skip(skip).limit(limit)
    users = await cursor.to_list(length=limit)
    
    # Convert to response models
    user_responses = []
    for user in users:
        user_responses.append(UserResponse(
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
        ))
    
    return user_responses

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
    
    # Build update data
    update_data = {}
    if user_update.full_name is not None:
        update_data["full_name"] = user_update.full_name
    if user_update.bio is not None:
        update_data["bio"] = user_update.bio
    if user_update.profile_picture is not None:
        update_data["profile_picture"] = user_update.profile_picture
    
    if not update_data:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No fields to update"
        )
    
    # Update user
    result = await db.users.update_one(
        {"_id": current_user["_id"]},
        {"$set": update_data}
    )
    
    if result.modified_count == 0:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )
    
    # Get updated user
    updated_user = await db.users.find_one({"_id": current_user["_id"]})
    
    return UserResponse(
        id=str(updated_user["_id"]),
        email=updated_user["email"],
        username=updated_user["username"],
        full_name=updated_user["full_name"],
        bio=updated_user.get("bio", ""),
        profile_picture=updated_user.get("profile_picture", ""),
        followers_count=len(updated_user.get("followers", [])),
        following_count=len(updated_user.get("following", [])),
        is_verified=updated_user.get("is_verified", False),
        created_at=updated_user["created_at"]
    )

@router.post("/follow/{user_id}")
async def follow_user(
    user_id: str,
    current_user: dict = Depends(get_current_user)
):
    """Follow a user."""
    if user_id == str(current_user["_id"]):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot follow yourself"
        )
    
    db = get_database()
    
    try:
        target_user = await db.users.find_one({"_id": ObjectId(user_id)})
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
    if ObjectId(user_id) in current_user.get("following", []):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Already following this user"
        )
    
    # Add to following
    await db.users.update_one(
        {"_id": current_user["_id"]},
        {"$addToSet": {"following": ObjectId(user_id)}}
    )
    
    # Add to target user's followers
    await db.users.update_one(
        {"_id": ObjectId(user_id)},
        {"$addToSet": {"followers": current_user["_id"]}}
    )
    
    return {"message": "Successfully followed user"}

@router.delete("/unfollow/{user_id}")
async def unfollow_user(
    user_id: str,
    current_user: dict = Depends(get_current_user)
):
    """Unfollow a user."""
    if user_id == str(current_user["_id"]):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot unfollow yourself"
        )
    
    db = get_database()
    
    try:
        target_user = await db.users.find_one({"_id": ObjectId(user_id)})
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
    if ObjectId(user_id) not in current_user.get("following", []):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Not following this user"
        )
    
    # Remove from following
    await db.users.update_one(
        {"_id": current_user["_id"]},
        {"$pull": {"following": ObjectId(user_id)}}
    )
    
    # Remove from target user's followers
    await db.users.update_one(
        {"_id": ObjectId(user_id)},
        {"$pull": {"followers": current_user["_id"]}}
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
    
    # Get user with followers
    user = await db.users.find_one({"_id": current_user["_id"]})
    follower_ids = user.get("followers", [])
    
    # Get follower details
    followers = await db.users.find({"_id": {"$in": follower_ids}}).skip(skip).limit(limit).to_list(length=limit)
    
    # Convert to response models
    follower_responses = []
    for follower in followers:
        follower_responses.append(UserResponse(
            id=str(follower["_id"]),
            email=follower["email"],
            username=follower["username"],
            full_name=follower["full_name"],
            bio=follower.get("bio", ""),
            profile_picture=follower.get("profile_picture", ""),
            followers_count=len(follower.get("followers", [])),
            following_count=len(follower.get("following", [])),
            is_verified=follower.get("is_verified", False),
            created_at=follower["created_at"]
        ))
    
    return follower_responses

@router.get("/following", response_model=List[UserResponse])
async def get_following(
    current_user: dict = Depends(get_current_user),
    skip: int = Query(0, ge=0),
    limit: int = Query(10, ge=1, le=100)
):
    """Get users that current user is following."""
    db = get_database()
    
    # Get user with following
    user = await db.users.find_one({"_id": current_user["_id"]})
    following_ids = user.get("following", [])
    
    # Get following details
    following = await db.users.find({"_id": {"$in": following_ids}}).skip(skip).limit(limit).to_list(length=limit)
    
    # Convert to response models
    following_responses = []
    for followed_user in following:
        following_responses.append(UserResponse(
            id=str(followed_user["_id"]),
            email=followed_user["email"],
            username=followed_user["username"],
            full_name=followed_user["full_name"],
            bio=followed_user.get("bio", ""),
            profile_picture=followed_user.get("profile_picture", ""),
            followers_count=len(followed_user.get("followers", [])),
            following_count=len(followed_user.get("following", [])),
            is_verified=followed_user.get("is_verified", False),
            created_at=followed_user["created_at"]
        ))
    
    return following_responses
