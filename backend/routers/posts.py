from fastapi import APIRouter, HTTPException, status, Depends, Query, UploadFile, File
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from database import get_database
from models.post import PostCreate, PostUpdate, PostResponse
from auth.dependencies import get_current_user, get_current_user_optional
from config import settings
from bson import ObjectId
from datetime import datetime
from typing import List, Optional
import os
import uuid
from pathlib import Path

router = APIRouter(prefix="/posts", tags=["Posts"])

security = HTTPBearer()

# Create uploads directory if it doesn't exist
UPLOADS_DIR = Path("uploads")
POST_IMAGES_DIR = UPLOADS_DIR / "post_images"
POST_VIDEOS_DIR = UPLOADS_DIR / "post_videos"
POST_IMAGES_DIR.mkdir(parents=True, exist_ok=True)
POST_VIDEOS_DIR.mkdir(parents=True, exist_ok=True)

@router.post("/", response_model=PostResponse)
async def create_post(
    post_data: PostCreate,
    current_user: dict = Depends(get_current_user)
):
    """Create a new post."""
    db = get_database()
    
    # Create post document
    post_doc = {
        "user_id": current_user["_id"],
        "content": post_data.content,
        "media_url": post_data.media_url or "",
        "media_type": post_data.media_type or "",
        "location": post_data.location or "",
        "tags": post_data.tags or [],
        "is_public": post_data.is_public,
        "likes": [],
        "comments": [],
        "comments_count": 0,
        "created_at": datetime.utcnow(),
        "updated_at": datetime.utcnow()
    }
    
    # Insert post
    result = await db.posts.insert_one(post_doc)
    post_doc["_id"] = result.inserted_id
    
    # Get user info for response
    user = await db.users.find_one({"_id": current_user["_id"]})
    
    return PostResponse(
        id=str(post_doc["_id"]),
        user_id=str(post_doc["user_id"]),
        username=user["username"],
        full_name=user["full_name"],
        profile_picture=user.get("profile_picture", ""),
        content=post_doc["content"],
        media_url=post_doc["media_url"],
        media_type=post_doc["media_type"],
        location=post_doc["location"],
        tags=post_doc["tags"],
        is_public=post_doc["is_public"],
        likes_count=len(post_doc["likes"]),
        comments_count=post_doc.get("comments_count", 0),
        is_liked=False,
        created_at=post_doc["created_at"],
        updated_at=post_doc["updated_at"]
    )

@router.get("/", response_model=List[PostResponse])
async def get_posts(
    skip: int = Query(0, ge=0),
    limit: int = Query(10, ge=1, le=100),
    current_user: Optional[dict] = Depends(get_current_user_optional)
):
    """Get all posts with pagination."""
    print(f"Backend: get_posts called with skip={skip}, limit={limit}, current_user={current_user is not None}")
    db = get_database()
    
    # Build query for public posts or posts from followed users
    if current_user:
        # Get user's following list
        user = await db.users.find_one({"_id": current_user["_id"]})
        following_ids = user.get("following", [])
        print(f"Backend: User following {len(following_ids)} users")
        
        # Query for public posts or posts from followed users
        query = {
            "$or": [
                {"is_public": True},
                {"user_id": {"$in": following_ids}},
                {"user_id": current_user["_id"]}  # Include own posts
            ]
        }
    else:
        # Only public posts for non-authenticated users
        query = {"is_public": True}
    
    print(f"Backend: Query: {query}")
    
    # Get posts
    cursor = db.posts.find(query).sort("created_at", -1).skip(skip).limit(limit)
    posts = await cursor.to_list(length=limit)
    print(f"Backend: Found {len(posts)} posts")
    
    # Get user info for each post
    user_ids = [post["user_id"] for post in posts]
    users = await db.users.find({"_id": {"$in": user_ids}}).to_list(length=len(user_ids))
    user_map = {str(user["_id"]): user for user in users}
    
    print(f"Backend: get_posts - found {len(users)} users")
    for user in users:
        print(f"Backend: get_posts - user {user['username']} profile_picture: {user.get('profile_picture', 'NOT_FOUND')}")
    
    # Convert to response models
    post_responses = []
    for post in posts:
        user = user_map.get(str(post["user_id"]), {})
        # Ensure is_liked is always a boolean
        if current_user is None:
            is_liked = False
        else:
            is_liked = current_user["_id"] in post.get("likes", [])
        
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
        
        post_responses.append(PostResponse(
            id=str(post["_id"]),
            user_id=str(post["user_id"]),
            username=user.get("username", ""),
            full_name=user.get("full_name", ""),
            profile_picture=profile_picture,
            content=post["content"],
            media_url=post.get("media_url", ""),
            media_type=post.get("media_type", ""),
            location=post.get("location", ""),
            tags=post.get("tags", []),
            is_public=post.get("is_public", True),
            likes_count=len(post.get("likes", [])),
            comments_count=post.get("comments_count", 0),
            is_liked=is_liked,
            created_at=post["created_at"],
            updated_at=post["updated_at"]
        ))
    
    print(f"Backend: Returning {len(post_responses)} posts")
    return post_responses

@router.get("/user/{user_id}", response_model=List[PostResponse])
async def get_user_posts(
    user_id: str,
    page: int = Query(1, ge=1),
    limit: int = Query(20, ge=1, le=100),
    current_user: Optional[dict] = Depends(get_current_user_optional)
):
    """Get posts by a specific user."""
    db = get_database()
    
    try:
        # Verify the user exists
        target_user = await db.users.find_one({"_id": ObjectId(user_id)})
        if not target_user:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="User not found"
            )
        
        skip = (page - 1) * limit
        
        # Get posts by this user
        posts_cursor = db.posts.find({"user_id": ObjectId(user_id)}).sort("created_at", -1).skip(skip).limit(limit)
        posts = await posts_cursor.to_list(length=limit)
        
        if not posts:
            return []
        
        # Get all unique user IDs from posts
        user_ids = list(set([str(post["user_id"]) for post in posts]))
        users_cursor = db.users.find({"_id": {"$in": [ObjectId(uid) for uid in user_ids]}})
        users = await users_cursor.to_list(length=len(user_ids))
        
        # Create user lookup dictionary
        users_dict = {}
        for user in users:
            profile_picture = user.get("profile_picture", "")
            if profile_picture:
                if profile_picture.startswith('http://localhost:8000/uploads/'):
                    profile_picture = profile_picture.replace('http://localhost:8000/uploads/', 'http://localhost:8000/api/uploads/')
                elif not profile_picture.startswith('http'):
                    base_url = "http://localhost:8000/api"
                    profile_picture = f"{base_url}{profile_picture}"
            
            users_dict[str(user["_id"])] = {
                "id": str(user["_id"]),
                "username": user["username"],
                "full_name": user["full_name"],
                "profile_picture": profile_picture,
                "is_verified": user.get("is_verified", False)
            }
        
        # Build response
        post_responses = []
        for post in posts:
            user_id_str = str(post["user_id"])
            user_info = users_dict.get(user_id_str, {})
            
            # Check if current user liked this post
            is_liked = False
            if current_user and "likes" in post:
                is_liked = ObjectId(current_user["_id"]) in post["likes"]
            
            # Convert media URLs
            media_url = post.get("media_url", "")
            if media_url and not media_url.startswith('http'):
                base_url = "http://localhost:8000/api"
                media_url = f"{base_url}{media_url}"
            
            post_responses.append(PostResponse(
                id=str(post["_id"]),
                content=post["content"],
                media_url=media_url,
                media_type=post.get("media_type"),
                user_id=user_id_str,
                username=user_info.get("username", "unknown"),
                full_name=user_info.get("full_name", "Unknown User"),
                profile_picture=user_info.get("profile_picture", ""),
                is_verified=user_info.get("is_verified", False),
                likes_count=len(post.get("likes", [])),
                comments_count=post.get("comments_count", 0),
                is_liked=is_liked,
                created_at=post["created_at"],
                updated_at=post["updated_at"]
            ))
        
        return post_responses
        
    except Exception as e:
        print(f"Error getting user posts: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to get user posts"
        )

@router.get("/{post_id}", response_model=PostResponse)
async def get_post(
    post_id: str,
    current_user: Optional[dict] = Depends(get_current_user_optional)
):
    """Get a specific post by ID."""
    db = get_database()
    
    try:
        post = await db.posts.find_one({"_id": ObjectId(post_id)})
    except:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid post ID"
        )
    
    if not post:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Post not found"
        )
    
    # Check if user can view this post
    if not post.get("is_public", True) and current_user and str(post["user_id"]) != str(current_user["_id"]):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Cannot view this post"
        )
    
    # Get user info
    try:
        user = await db.users.find_one({"_id": post["user_id"]})
        if not user:
            print(f"Warning: User not found for post {post_id}, user_id: {post['user_id']}")
            # Use default values if user not found
            user = {
                "username": "unknown",
                "full_name": "Unknown User",
                "profile_picture": ""
            }
    except Exception as e:
        print(f"Error fetching user for post {post_id}: {e}")
        user = {
            "username": "unknown", 
            "full_name": "Unknown User",
            "profile_picture": ""
        }
    
    try:
        # Ensure is_liked is always a boolean
        if current_user is None:
            is_liked = False
        else:
            is_liked = current_user["_id"] in post.get("likes", [])
    except Exception as e:
        print(f"Error checking likes for post {post_id}: {e}")
        is_liked = False
    
    try:
        return PostResponse(
            id=str(post["_id"]),
            user_id=str(post["user_id"]),
            username=user.get("username", "unknown"),
            full_name=user.get("full_name", "Unknown User"),
            profile_picture=user.get("profile_picture", ""),
            content=post.get("content", ""),
            media_url=post.get("media_url", ""),
            media_type=post.get("media_type", ""),
            location=post.get("location", ""),
            tags=post.get("tags", []),
            is_public=post.get("is_public", True),
            likes_count=len(post.get("likes", [])),
            comments_count=post.get("comments_count", 0),
            is_liked=is_liked,
            created_at=post.get("created_at"),
            updated_at=post.get("updated_at")
        )
    except Exception as e:
        print(f"Error creating PostResponse for post {post_id}: {e}")
        print(f"Post data: {post}")
        print(f"User data: {user}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error processing post data: {str(e)}"
        )

@router.put("/{post_id}", response_model=PostResponse)
async def update_post(
    post_id: str,
    post_update: PostUpdate,
    current_user: dict = Depends(get_current_user)
):
    """Update a post."""
    db = get_database()
    
    try:
        post = await db.posts.find_one({"_id": ObjectId(post_id)})
    except:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid post ID"
        )
    
    if not post:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Post not found"
        )
    
    # Check if user owns this post
    if str(post["user_id"]) != str(current_user["_id"]):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Cannot update this post"
        )
    
    # Build update data
    update_data = {}
    if post_update.content is not None:
        update_data["content"] = post_update.content
    if post_update.media_url is not None:
        update_data["media_url"] = post_update.media_url
    if post_update.media_type is not None:
        update_data["media_type"] = post_update.media_type
    if post_update.location is not None:
        update_data["location"] = post_update.location
    if post_update.tags is not None:
        update_data["tags"] = post_update.tags
    if post_update.is_public is not None:
        update_data["is_public"] = post_update.is_public
    
    if not update_data:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No fields to update"
        )
    
    update_data["updated_at"] = datetime.utcnow()
    
    # Update post
    await db.posts.update_one(
        {"_id": ObjectId(post_id)},
        {"$set": update_data}
    )
    
    # Get updated post
    updated_post = await db.posts.find_one({"_id": ObjectId(post_id)})
    user = await db.users.find_one({"_id": updated_post["user_id"]})
    
    return PostResponse(
        id=str(updated_post["_id"]),
        user_id=str(updated_post["user_id"]),
        username=user.get("username", ""),
        full_name=user.get("full_name", ""),
        profile_picture=user.get("profile_picture", ""),
        content=updated_post["content"],
        media_url=updated_post.get("media_url", ""),
        media_type=updated_post.get("media_type", ""),
        location=updated_post.get("location", ""),
        tags=updated_post.get("tags", []),
        is_public=updated_post.get("is_public", True),
        likes_count=len(updated_post.get("likes", [])),
        comments_count=updated_post.get("comments_count", 0),
        is_liked=False,
        created_at=updated_post["created_at"],
        updated_at=updated_post["updated_at"]
    )

@router.delete("/{post_id}")
async def delete_post(
    post_id: str,
    current_user: dict = Depends(get_current_user)
):
    """Delete a post."""
    db = get_database()
    
    try:
        post = await db.posts.find_one({"_id": ObjectId(post_id)})
    except:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid post ID"
        )
    
    if not post:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Post not found"
        )
    
    # Check if user owns this post
    if str(post["user_id"]) != str(current_user["_id"]):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Cannot delete this post"
        )
    
    # Delete associated media file if it exists
    if post.get("media_url"):
        media_url = post["media_url"]
        if media_url.startswith("/uploads/"):
            # Extract the file path
            file_path = Path("." + media_url)  # Convert /uploads/... to ./uploads/...
            try:
                if file_path.exists():
                    os.remove(file_path)
                    print(f"Deleted media file: {file_path}")
            except Exception as e:
                print(f"Error deleting media file {file_path}: {e}")
                # Continue with post deletion even if file deletion fails
    
    # Delete post from database
    result = await db.posts.delete_one({"_id": ObjectId(post_id)})
    
    if result.deleted_count == 0:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to delete post"
        )
    
    return {"message": "Post deleted successfully"}

@router.post("/{post_id}/like")
async def like_post(
    post_id: str,
    current_user: dict = Depends(get_current_user)
):
    """Like a post."""
    db = get_database()
    
    try:
        post = await db.posts.find_one({"_id": ObjectId(post_id)})
    except:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid post ID"
        )
    
    if not post:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Post not found"
        )
    
    # Check if already liked
    if current_user["_id"] in post.get("likes", []):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Post already liked"
        )
    
    # Add like
    await db.posts.update_one(
        {"_id": ObjectId(post_id)},
        {"$addToSet": {"likes": current_user["_id"]}}
    )
    
    return {"message": "Post liked successfully"}

@router.delete("/{post_id}/like")
async def unlike_post(
    post_id: str,
    current_user: dict = Depends(get_current_user)
):
    """Unlike a post."""
    db = get_database()
    
    try:
        post = await db.posts.find_one({"_id": ObjectId(post_id)})
    except:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid post ID"
        )
    
    if not post:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Post not found"
        )
    
    # Check if not liked
    if current_user["_id"] not in post.get("likes", []):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Post not liked"
        )
    
    # Remove like
    await db.posts.update_one(
        {"_id": ObjectId(post_id)},
        {"$pull": {"likes": current_user["_id"]}}
    )
    
    return {"message": "Post unliked successfully"}

@router.delete("/{post_id}/unlike")
async def unlike_post_legacy(
    post_id: str,
    current_user: dict = Depends(get_current_user)
):
    """Unlike a post (legacy endpoint)."""
    return await unlike_post(post_id, current_user)

@router.post("/upload-media")
async def upload_media(
    file: UploadFile = File(...),
    current_user: dict = Depends(get_current_user)
):
    """Upload media file to local storage."""
    # Validate file type
    allowed_image_types = ["image/jpeg", "image/png", "image/gif", "image/webp"]
    allowed_video_types = ["video/mp4", "video/avi", "video/mov", "video/wmv"]
    allowed_types = allowed_image_types + allowed_video_types
    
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
        # Generate unique filename
        file_extension = file.filename.split('.')[-1] if file.filename else 'jpg'
        unique_filename = f"{uuid.uuid4()}.{file_extension}"
        
        # Determine if it's an image or video
        is_image = file.content_type in allowed_image_types
        upload_dir = POST_IMAGES_DIR if is_image else POST_VIDEOS_DIR
        file_path = upload_dir / unique_filename
        
        # Save file locally
        with open(file_path, "wb") as buffer:
            content = await file.read()
            buffer.write(content)
        
        # Return the file URL (relative to the API base URL)
        file_url = f"/uploads/post_images/{unique_filename}" if is_image else f"/uploads/post_videos/{unique_filename}"
        media_type = "image" if is_image else "video"
        
        return {
            "url": file_url,
            "filename": unique_filename,
            "media_type": media_type
        }
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to upload file: {str(e)}"
        )
