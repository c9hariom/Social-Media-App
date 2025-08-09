from pydantic import BaseModel, Field
from typing import Optional, List
from datetime import datetime

class CommentCreate(BaseModel):
    content: str = Field(..., min_length=1, max_length=1000, description="Comment content")
    parent_id: Optional[str] = Field(None, description="ID of parent comment for replies")
    
    class Config:
        json_schema_extra = {
            "example": {
                "content": "Great post! Love the sunset view 🌅",
                "parent_id": None
            }
        }

class CommentUpdate(BaseModel):
    content: str = Field(..., min_length=1, max_length=1000, description="Updated comment content")

class CommentResponse(BaseModel):
    id: str = Field(..., description="Comment ID")
    post_id: str = Field(..., description="ID of the post this comment belongs to")
    user_id: str = Field(..., description="ID of the user who created the comment")
    username: str = Field(..., description="Username of comment creator")
    full_name: str = Field(..., description="Full name of comment creator")
    profile_picture: str = Field("", description="Profile picture URL of comment creator")
    content: str = Field(..., description="Comment content")
    parent_id: Optional[str] = Field(None, description="ID of parent comment for replies")
    replies_count: int = Field(0, description="Number of replies to this comment")
    likes_count: int = Field(0, description="Number of likes on this comment")
    is_liked: bool = Field(False, description="Whether current user has liked this comment")
    created_at: datetime = Field(..., description="Comment creation timestamp")
    updated_at: datetime = Field(..., description="Comment last update timestamp")
    
    class Config:
        json_schema_extra = {
            "example": {
                "id": "60f1b2b4b3f4b3f4b3f4b3f4",
                "post_id": "60f1b2b4b3f4b3f4b3f4b3f4",
                "user_id": "60f1b2b4b3f4b3f4b3f4b3f4",
                "username": "johndoe",
                "full_name": "John Doe",
                "profile_picture": "/uploads/profile_images/johndoe.jpg",
                "content": "Great post! Love the sunset view 🌅",
                "likes_count": 5,
                "is_liked": False,
                "created_at": "2024-01-01T12:00:00Z",
                "updated_at": "2024-01-01T12:00:00Z"
            }
        }
