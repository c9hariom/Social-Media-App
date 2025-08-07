from datetime import datetime
from typing import Optional, List
from pydantic import BaseModel, Field
from bson import ObjectId
from models.user import PyObjectId

class StoryBase(BaseModel):
    content: str = Field(..., max_length=100, description="Story text content")
    image_url: Optional[str] = None
    background_color: Optional[str] = "#000000"
    text_color: Optional[str] = "#FFFFFF"
    font_size: Optional[int] = 24
    is_public: bool = True

class StoryCreate(BaseModel):
    content: str = Field(..., min_length=1, max_length=500, description="Story content")
    media_url: Optional[str] = Field(None, description="URL of media (image/video)")
    media_type: Optional[str] = Field(None, description="Type of media (image/video)")
    is_public: bool = Field(True, description="Whether the story is public")

class StoryInDB(StoryBase):
    id: PyObjectId = Field(default_factory=PyObjectId, alias="_id")
    user_id: PyObjectId
    username: str
    full_name: str
    user_profile_picture: Optional[str] = None
    views: List[PyObjectId] = []
    views_count: int = 0
    created_at: datetime = Field(default_factory=datetime.utcnow)
    expires_at: datetime = Field(default_factory=lambda: datetime.utcnow().replace(hour=datetime.utcnow().hour + 24))

    class Config:
        allow_population_by_field_name = True
        arbitrary_types_allowed = True
        json_encoders = {ObjectId: str}

class StoryResponse(BaseModel):
    id: str = Field(..., description="Story ID")
    user_id: str = Field(..., description="User ID who created the story")
    username: str = Field(..., description="Username of story creator")
    full_name: str = Field(..., description="Full name of story creator")
    profile_picture: str = Field("", description="Profile picture URL")
    content: str = Field(..., description="Story content")
    media_url: str = Field("", description="URL of media (image/video)")
    media_type: str = Field("", description="Type of media (image/video)")
    is_public: bool = Field(True, description="Whether the story is public")
    views_count: int = Field(0, description="Number of views")
    is_viewed: bool = Field(False, description="Whether current user has viewed this story")
    created_at: datetime = Field(..., description="Story creation timestamp")
    expires_at: datetime = Field(..., description="Story expiration timestamp")

    class Config:
        schema_extra = {
            "example": {
                "id": "507f1f77bcf86cd799439011",
                "user_id": "507f1f77bcf86cd799439012",
                "username": "john_doe",
                "full_name": "John Doe",
                "profile_picture": "https://example.com/profile.jpg",
                "content": "Having a great day! ☀️",
                "media_url": "https://example.com/story.jpg",
                "media_type": "image",
                "is_public": True,
                "views_count": 15,
                "is_viewed": False,
                "created_at": "2024-01-01T12:00:00Z",
                "expires_at": "2024-01-02T12:00:00Z"
            }
        }
