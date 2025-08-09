from fastapi import APIRouter, Depends, HTTPException, status, Query
from typing import List, Optional
from datetime import datetime
from bson import ObjectId
from pymongo import DESCENDING

from auth.dependencies import get_current_user, get_current_user_optional
from database import get_database
from models.comment import CommentCreate, CommentUpdate, CommentResponse

router = APIRouter(prefix="/comments", tags=["comments"])

@router.post("/{post_id}", response_model=CommentResponse)
async def create_comment(
    post_id: str,
    comment: CommentCreate,
    current_user: dict = Depends(get_current_user)
):
    """Create a new comment on a post."""
    db = get_database()
    
    # Verify the post exists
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
    
    # Verify parent comment exists if this is a reply
    parent_comment = None
    if comment.parent_id:
        try:
            parent_comment = await db.comments.find_one({"_id": ObjectId(comment.parent_id)})
            if not parent_comment:
                raise HTTPException(
                    status_code=status.HTTP_404_NOT_FOUND,
                    detail="Parent comment not found"
                )
            # Verify parent comment belongs to the same post
            if parent_comment["post_id"] != ObjectId(post_id):
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Parent comment does not belong to this post"
                )
        except Exception as e:
            if isinstance(e, HTTPException):
                raise e
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid parent comment ID"
            )

    # Create comment document
    comment_doc = {
        "post_id": ObjectId(post_id),
        "user_id": current_user["_id"],
        "content": comment.content,
        "parent_id": ObjectId(comment.parent_id) if comment.parent_id else None,
        "likes": [],
        "created_at": datetime.utcnow(),
        "updated_at": datetime.utcnow()
    }
    
    # Insert comment
    result = await db.comments.insert_one(comment_doc)
    
    # Update post comments count
    await db.posts.update_one(
        {"_id": ObjectId(post_id)},
        {"$inc": {"comments_count": 1}}
    )
    
    # Update parent comment replies count if this is a reply
    if parent_comment:
        await db.comments.update_one(
            {"_id": ObjectId(comment.parent_id)},
            {"$inc": {"replies_count": 1}}
        )
    
    # Get user info for response
    user = await db.users.find_one({"_id": current_user["_id"]})
    
    return CommentResponse(
        id=str(result.inserted_id),
        post_id=post_id,
        user_id=str(current_user["_id"]),
        username=user.get("username", ""),
        full_name=user.get("full_name", ""),
        profile_picture=user.get("profile_picture", ""),
        content=comment.content,
        parent_id=comment.parent_id,
        replies_count=0,
        likes_count=0,
        is_liked=False,
        created_at=comment_doc["created_at"],
        updated_at=comment_doc["updated_at"]
    )

@router.get("/{post_id}", response_model=List[CommentResponse])
async def get_comments(
    post_id: str,
    skip: int = Query(0, ge=0),
    limit: int = Query(7, ge=1, le=100),
    current_user: Optional[dict] = Depends(get_current_user_optional)
):
    """Get comments for a post."""
    db = get_database()
    
    # Verify the post exists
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
    
    # Get only top-level comments (not replies) with pagination, sorted by creation date (newest first)
    comments = await db.comments.find(
        {"post_id": ObjectId(post_id), "parent_id": None}
    ).sort("created_at", DESCENDING).skip(skip).limit(limit).to_list(length=limit)
    
    if not comments:
        return []
    
    # Get user info for all comment authors
    user_ids = [comment["user_id"] for comment in comments]
    users = await db.users.find({"_id": {"$in": user_ids}}).to_list(length=len(user_ids))
    user_map = {str(user["_id"]): user for user in users}
    
    # Build response
    comment_responses = []
    for comment in comments:
        user = user_map.get(str(comment["user_id"]), {})
        
        # Check if current user liked this comment
        is_liked = False
        if current_user:
            is_liked = current_user["_id"] in comment.get("likes", [])
        
        # Convert profile picture URL
        profile_picture = user.get("profile_picture", "")
        if profile_picture and not profile_picture.startswith('http'):
            base_url = "http://localhost:8000/api"
            profile_picture = f"{base_url}{profile_picture}"
        
        comment_responses.append(CommentResponse(
            id=str(comment["_id"]),
            post_id=post_id,
            user_id=str(comment["user_id"]),
            username=user.get("username", "unknown"),
            full_name=user.get("full_name", "Unknown User"),
            profile_picture=profile_picture,
            content=comment["content"],
            parent_id=str(comment["parent_id"]) if comment.get("parent_id") else None,
            replies_count=comment.get("replies_count", 0),
            likes_count=len(comment.get("likes", [])),
            is_liked=is_liked,
            created_at=comment["created_at"],
            updated_at=comment["updated_at"]
        ))
    
    return comment_responses

@router.get("/{comment_id}/replies", response_model=List[CommentResponse])
async def get_comment_replies(
    comment_id: str,
    skip: int = Query(0, ge=0),
    limit: int = Query(7, ge=1, le=100),
    current_user: Optional[dict] = Depends(get_current_user_optional)
):
    """Get replies for a specific comment."""
    print(f"===== GET COMMENT REPLIES =====")
    print(f"Comment ID: {comment_id}")
    print(f"Skip: {skip}, Limit: {limit}")
    print(f"Current user: {current_user is not None}")
    
    db = get_database()
    
    # Verify the parent comment exists
    try:
        parent_comment = await db.comments.find_one({"_id": ObjectId(comment_id)})
        print(f"Parent comment found: {parent_comment is not None}")
    except Exception as e:
        print(f"Error finding parent comment: {e}")
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid comment ID"
        )
    
    if not parent_comment:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Comment not found"
        )
    
    # Get replies sorted by creation date (oldest first for replies)
    print(f"Searching for replies with parent_id: {comment_id}")
    replies = await db.comments.find(
        {"parent_id": ObjectId(comment_id)}
    ).sort("created_at", 1).skip(skip).limit(limit).to_list(length=limit)
    
    print(f"Found {len(replies)} replies")
    
    if not replies:
        print("No replies found, returning empty list")
        return []
    
    # Get user info for all reply authors
    user_ids = [reply["user_id"] for reply in replies]
    users = await db.users.find({"_id": {"$in": user_ids}}).to_list(length=len(user_ids))
    user_map = {str(user["_id"]): user for user in users}
    
    # Build response
    reply_responses = []
    for reply in replies:
        user = user_map.get(str(reply["user_id"]), {})
        
        # Check if current user liked this reply
        is_liked = False
        if current_user:
            is_liked = current_user["_id"] in reply.get("likes", [])
        
        # Convert profile picture URL
        profile_picture = user.get("profile_picture", "")
        if profile_picture and not profile_picture.startswith('http'):
            base_url = "http://localhost:8000/api"
            profile_picture = f"{base_url}{profile_picture}"
        
        reply_responses.append(CommentResponse(
            id=str(reply["_id"]),
            post_id=str(reply["post_id"]),
            user_id=str(reply["user_id"]),
            username=user.get("username", "unknown"),
            full_name=user.get("full_name", "Unknown User"),
            profile_picture=profile_picture,
            content=reply["content"],
            parent_id=str(reply["parent_id"]) if reply.get("parent_id") else None,
            replies_count=reply.get("replies_count", 0),
            likes_count=len(reply.get("likes", [])),
            is_liked=is_liked,
            created_at=reply["created_at"],
            updated_at=reply["updated_at"]
        ))
    
    return reply_responses

@router.put("/{comment_id}", response_model=CommentResponse)
async def update_comment(
    comment_id: str,
    comment_update: CommentUpdate,
    current_user: dict = Depends(get_current_user)
):
    """Update a comment (only by the author)."""
    db = get_database()
    
    # Get the comment
    try:
        comment = await db.comments.find_one({"_id": ObjectId(comment_id)})
    except:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid comment ID"
        )
    
    if not comment:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Comment not found"
        )
    
    # Check if user owns the comment
    if comment["user_id"] != current_user["_id"]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Cannot update other users' comments"
        )
    
    # Update comment
    await db.comments.update_one(
        {"_id": ObjectId(comment_id)},
        {
            "$set": {
                "content": comment_update.content,
                "updated_at": datetime.utcnow()
            }
        }
    )
    
    # Get updated comment
    updated_comment = await db.comments.find_one({"_id": ObjectId(comment_id)})
    user = await db.users.find_one({"_id": comment["user_id"]})
    
    # Check if current user liked this comment
    is_liked = current_user["_id"] in updated_comment.get("likes", [])
    
    # Convert profile picture URL
    profile_picture = user.get("profile_picture", "")
    if profile_picture and not profile_picture.startswith('http'):
        base_url = "http://localhost:8000/api"
        profile_picture = f"{base_url}{profile_picture}"
    
    return CommentResponse(
        id=str(updated_comment["_id"]),
        post_id=str(updated_comment["post_id"]),
        user_id=str(updated_comment["user_id"]),
        username=user.get("username", "unknown"),
        full_name=user.get("full_name", "Unknown User"),
        profile_picture=profile_picture,
        content=updated_comment["content"],
        parent_id=str(updated_comment["parent_id"]) if updated_comment.get("parent_id") else None,
        replies_count=updated_comment.get("replies_count", 0),
        likes_count=len(updated_comment.get("likes", [])),
        is_liked=is_liked,
        created_at=updated_comment["created_at"],
        updated_at=updated_comment["updated_at"]
    )

@router.delete("/{comment_id}")
async def delete_comment(
    comment_id: str,
    current_user: dict = Depends(get_current_user)
):
    """Delete a comment (by the author or post owner)."""
    print(f"===== DELETE COMMENT =====")
    print(f"Comment ID: {comment_id}")
    print(f"Current user: {current_user.get('username', 'unknown')} (ID: {current_user['_id']})")
    
    db = get_database()
    
    # Get the comment
    try:
        comment = await db.comments.find_one({"_id": ObjectId(comment_id)})
    except:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid comment ID"
        )
    
    if not comment:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Comment not found"
        )
    
    # Get the post to check if current user is the post owner
    post = await db.posts.find_one({"_id": comment["post_id"]})
    if not post:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Post not found"
        )
    
    # Check if user owns the comment OR owns the post
    is_comment_owner = comment["user_id"] == current_user["_id"]
    is_post_owner = post["user_id"] == current_user["_id"]
    
    print(f"Comment owner: {comment['user_id']}")
    print(f"Post owner: {post['user_id']}")
    print(f"Is comment owner: {is_comment_owner}")
    print(f"Is post owner: {is_post_owner}")
    
    if not (is_comment_owner or is_post_owner):
        print("Permission denied: User cannot delete this comment")
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Cannot delete this comment"
        )
    
    # Count total comments to be deleted (parent + all replies)
    total_deleted = 1  # The comment itself
    
    # If this is a parent comment, also delete all its replies
    if not comment.get("parent_id"):
        replies = await db.comments.find({"parent_id": ObjectId(comment_id)}).to_list(length=None)
        total_deleted += len(replies)
        
        # Delete all replies
        if replies:
            await db.comments.delete_many({"parent_id": ObjectId(comment_id)})
    else:
        # If this is a reply, update parent's replies count
        await db.comments.update_one(
            {"_id": comment["parent_id"]},
            {"$inc": {"replies_count": -1}}
        )
    
    # Delete the main comment
    await db.comments.delete_one({"_id": ObjectId(comment_id)})
    
    # Update post comments count (subtract all deleted comments)
    await db.posts.update_one(
        {"_id": comment["post_id"]},
        {"$inc": {"comments_count": -total_deleted}}
    )
    
    print(f"Delete completed. Total deleted: {total_deleted}")
    return {"message": f"Comment and {total_deleted - 1 if total_deleted > 1 else 0} replies deleted successfully"}

@router.post("/{comment_id}/like")
async def like_comment(
    comment_id: str,
    current_user: dict = Depends(get_current_user)
):
    """Like a comment."""
    db = get_database()
    
    # Get the comment
    try:
        comment = await db.comments.find_one({"_id": ObjectId(comment_id)})
    except:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid comment ID"
        )
    
    if not comment:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Comment not found"
        )
    
    # Check if already liked
    if current_user["_id"] in comment.get("likes", []):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Comment already liked"
        )
    
    # Add like
    await db.comments.update_one(
        {"_id": ObjectId(comment_id)},
        {"$push": {"likes": current_user["_id"]}}
    )
    
    return {"message": "Comment liked successfully"}

@router.delete("/{comment_id}/like")
async def unlike_comment(
    comment_id: str,
    current_user: dict = Depends(get_current_user)
):
    """Unlike a comment."""
    db = get_database()
    
    # Get the comment
    try:
        comment = await db.comments.find_one({"_id": ObjectId(comment_id)})
    except:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid comment ID"
        )
    
    if not comment:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Comment not found"
        )
    
    # Check if not liked
    if current_user["_id"] not in comment.get("likes", []):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Comment not liked"
        )
    
    # Remove like
    await db.comments.update_one(
        {"_id": ObjectId(comment_id)},
        {"$pull": {"likes": current_user["_id"]}}
    )
    
    return {"message": "Comment unliked successfully"}
