from fastapi import APIRouter, HTTPException, status, Depends, Query, UploadFile, File
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from database import get_database
from models.story import StoryCreate, StoryResponse
from auth.dependencies import get_current_user, get_current_user_optional
from config import settings
from bson import ObjectId
from datetime import datetime, timedelta
from typing import List, Optional
import cloudinary
import cloudinary.uploader

router = APIRouter(prefix="/stories", tags=["Stories"])

security = HTTPBearer()

# Configure Cloudinary
cloudinary.config(
    cloud_name=settings.CLOUDINARY_CLOUD_NAME,
    api_key=settings.CLOUDINARY_API_KEY,
    api_secret=settings.CLOUDINARY_API_SECRET
)

@router.post("/", response_model=StoryResponse)
async def create_story(
    story_data: StoryCreate,
    current_user: dict = Depends(get_current_user)
):
    """Create a new story."""
    db = get_database()
    
    # Create story document
    story_doc = {
        "user_id": current_user["_id"],
        "content": story_data.content,
        "media_url": story_data.media_url or "",
        "media_type": story_data.media_type or "",
        "is_public": story_data.is_public,
        "views": [],
        "created_at": datetime.utcnow(),
        "expires_at": datetime.utcnow() + timedelta(hours=24)  # Stories expire in 24 hours
    }
    
    # Insert story
    result = await db.stories.insert_one(story_doc)
    story_doc["_id"] = result.inserted_id
    
    # Get user info for response
    user = await db.users.find_one({"_id": current_user["_id"]})
    
    return StoryResponse(
        id=str(story_doc["_id"]),
        user_id=str(story_doc["user_id"]),
        username=user["username"],
        full_name=user["full_name"],
        profile_picture=user.get("profile_picture", ""),
        content=story_doc["content"],
        media_url=story_doc["media_url"],
        media_type=story_doc["media_type"],
        is_public=story_doc["is_public"],
        views_count=len(story_doc["views"]),
        is_viewed=False,
        created_at=story_doc["created_at"],
        expires_at=story_doc["expires_at"]
    )

@router.get("/", response_model=List[StoryResponse])
async def get_stories(
    current_user: Optional[dict] = Depends(get_current_user_optional)
):
    """Get all active stories."""
    db = get_database()
    
    # Build query for active stories
    query = {
        "expires_at": {"$gt": datetime.utcnow()}
    }
    
    if current_user:
        # Get user's following list
        user = await db.users.find_one({"_id": current_user["_id"]})
        following_ids = user.get("following", [])
        
        # Query for public stories or stories from followed users
        query["$or"] = [
            {"is_public": True},
            {"user_id": {"$in": following_ids}},
            {"user_id": current_user["_id"]}  # Include own stories
        ]
    else:
        # Only public stories for non-authenticated users
        query["is_public"] = True
    
    # Get stories
    cursor = db.stories.find(query).sort("created_at", -1)
    stories = await cursor.to_list(length=100)  # Limit to 100 stories
    
    # Get user info for all stories
    user_ids = list(set(story["user_id"] for story in stories))
    users = await db.users.find({"_id": {"$in": user_ids}}).to_list(length=len(user_ids))
    user_map = {str(user["_id"]): user for user in users}
    
    # Convert to response models
    story_responses = []
    for story in stories:
        user = user_map.get(str(story["user_id"]))
        if not user:
            continue
            
        # Check if current user viewed this story
        is_viewed = False
        if current_user:
            is_viewed = current_user["_id"] in story.get("views", [])
        
        story_responses.append(StoryResponse(
            id=str(story["_id"]),
            user_id=str(story["user_id"]),
            username=user["username"],
            full_name=user["full_name"],
            profile_picture=user.get("profile_picture", ""),
            content=story["content"],
            media_url=story.get("media_url", ""),
            media_type=story.get("media_type", ""),
            is_public=story.get("is_public", True),
            views_count=len(story.get("views", [])),
            is_viewed=is_viewed,
            created_at=story["created_at"],
            expires_at=story["expires_at"]
        ))
    
    return story_responses

@router.get("/{story_id}", response_model=StoryResponse)
async def get_story(
    story_id: str,
    current_user: Optional[dict] = Depends(get_current_user_optional)
):
    """Get a specific story by ID."""
    db = get_database()
    
    try:
        story = await db.stories.find_one({"_id": ObjectId(story_id)})
    except:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid story ID"
        )
    
    if not story:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Story not found"
        )
    
    # Check if story has expired
    if story["expires_at"] < datetime.utcnow():
        raise HTTPException(
            status_code=status.HTTP_410_GONE,
            detail="Story has expired"
        )
    
    # Check if user can view this story
    if not story.get("is_public", True) and current_user and str(story["user_id"]) != str(current_user["_id"]):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access denied"
        )
    
    # Get user info
    user = await db.users.find_one({"_id": story["user_id"]})
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Story author not found"
        )
    
    # Check if current user viewed this story
    is_viewed = False
    if current_user:
        is_viewed = current_user["_id"] in story.get("views", [])
    
    return StoryResponse(
        id=str(story["_id"]),
        user_id=str(story["user_id"]),
        username=user["username"],
        full_name=user["full_name"],
        profile_picture=user.get("profile_picture", ""),
        content=story["content"],
        media_url=story.get("media_url", ""),
        media_type=story.get("media_type", ""),
        is_public=story.get("is_public", True),
        views_count=len(story.get("views", [])),
        is_viewed=is_viewed,
        created_at=story["created_at"],
        expires_at=story["expires_at"]
    )

@router.delete("/{story_id}")
async def delete_story(
    story_id: str,
    current_user: dict = Depends(get_current_user)
):
    """Delete a story."""
    db = get_database()
    
    try:
        story = await db.stories.find_one({"_id": ObjectId(story_id)})
    except:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid story ID"
        )
    
    if not story:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Story not found"
        )
    
    # Check if user owns this story
    if str(story["user_id"]) != str(current_user["_id"]):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You can only delete your own stories"
        )
    
    # Delete story
    result = await db.stories.delete_one({"_id": ObjectId(story_id)})
    
    if result.deleted_count == 0:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Story not found"
        )
    
    return {"message": "Story deleted successfully"}

@router.post("/{story_id}/view")
async def view_story(
    story_id: str,
    current_user: dict = Depends(get_current_user)
):
    """Mark a story as viewed."""
    db = get_database()
    
    try:
        story = await db.stories.find_one({"_id": ObjectId(story_id)})
    except:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid story ID"
        )
    
    if not story:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Story not found"
        )
    
    # Check if story has expired
    if story["expires_at"] < datetime.utcnow():
        raise HTTPException(
            status_code=status.HTTP_410_GONE,
            detail="Story has expired"
        )
    
    # Check if user can view this story
    if not story.get("is_public", True) and str(story["user_id"]) != str(current_user["_id"]):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access denied"
        )
    
    # Check if already viewed
    if current_user["_id"] in story.get("views", []):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Story already viewed"
        )
    
    # Add view
    await db.stories.update_one(
        {"_id": ObjectId(story_id)},
        {"$addToSet": {"views": current_user["_id"]}}
    )
    
    return {"message": "Story viewed successfully"}

@router.post("/upload-media")
async def upload_story_media(
    file: UploadFile = File(...),
    current_user: dict = Depends(get_current_user)
):
    """Upload media file for story to Cloudinary."""
    # Validate file type
    allowed_types = ["image/jpeg", "image/png", "image/gif", "video/mp4", "video/avi"]
    if file.content_type not in allowed_types:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid file type. Only images and videos are allowed."
        )
    
    # Validate file size (10MB limit)
    if file.size > 10 * 1024 * 1024:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="File too large. Maximum size is 10MB."
        )
    
    try:
        # Upload to Cloudinary
        result = cloudinary.uploader.upload(
            file.file,
            folder="social_media_app/stories",
            resource_type="auto"
        )
        
        return {
            "url": result["secure_url"],
            "public_id": result["public_id"],
            "media_type": "image" if result["resource_type"] == "image" else "video"
        }
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to upload file: {str(e)}"
        )

@router.get("/user/{user_id}", response_model=List[StoryResponse])
async def get_user_stories(
    user_id: str,
    current_user: Optional[dict] = Depends(get_current_user_optional)
):
    """Get stories by a specific user."""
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
    
    # Build query for active stories by this user
    query = {
        "user_id": ObjectId(user_id),
        "expires_at": {"$gt": datetime.utcnow()}
    }
    
    # Check if user can view these stories
    if not current_user or str(current_user["_id"]) != user_id:
        query["is_public"] = True
    
    # Get stories
    stories = await db.stories.find(query).sort("created_at", -1).to_list(length=50)
    
    # Convert to response models
    story_responses = []
    for story in stories:
        # Check if current user viewed this story
        is_viewed = False
        if current_user:
            is_viewed = current_user["_id"] in story.get("views", [])
        
        story_responses.append(StoryResponse(
            id=str(story["_id"]),
            user_id=str(story["user_id"]),
            username=user["username"],
            full_name=user["full_name"],
            profile_picture=user.get("profile_picture", ""),
            content=story["content"],
            media_url=story.get("media_url", ""),
            media_type=story.get("media_type", ""),
            is_public=story.get("is_public", True),
            views_count=len(story.get("views", [])),
            is_viewed=is_viewed,
            created_at=story["created_at"],
            expires_at=story["expires_at"]
        ))
    
    return story_responses
