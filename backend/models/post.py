from datetime import datetime
from typing import Optional, List, Dict, Any
from pydantic import BaseModel, Field
from bson import ObjectId
from .user import PyObjectId

class MediaEmbed(BaseModel):
    type: str = Field(..., description="Type of media: spotify, youtube, netflix, prime, etc.")
    url: str = Field(..., description="URL of the media")
    title: Optional[str] = None
    artist: Optional[str] = None
    platform: Optional[str] = None

class Location(BaseModel):
    latitude: float
    longitude: float
    address: Optional[str] = None
    city: Optional[str] = None
    country: Optional[str] = None

class TaggedUser(BaseModel):
    user_id: PyObjectId
    username: str
    full_name: str

class PostBase(BaseModel):
    content: str = Field(..., max_length=500, description="Post content")
    activity_type: str = Field(..., description="Type of activity: music, video, food, location, thought, car, meeting")
    media_embed: Optional[MediaEmbed] = None
    location: Optional[Location] = None
    tagged_users: List[TaggedUser] = []
    images: List[str] = []
    is_public: bool = True
    mood: Optional[str] = None
    tags: List[str] = []

class PostCreate(BaseModel):
    content: str = Field(..., min_length=1, max_length=1000, description="Post content")
    media_url: Optional[str] = Field(None, description="URL of media (image/video)")
    media_type: Optional[str] = Field(None, description="Type of media (image/video)")
    location: Optional[str] = Field(None, description="Location of the post")
    tags: Optional[List[str]] = Field(default_factory=list, description="Tags for the post")
    is_public: bool = Field(True, description="Whether the post is public")

class PostUpdate(BaseModel):
    content: Optional[str] = Field(None, min_length=1, max_length=1000, description="Post content")
    media_url: Optional[str] = Field(None, description="URL of media (image/video)")
    media_type: Optional[str] = Field(None, description="Type of media (image/video)")
    location: Optional[str] = Field(None, description="Location of the post")
    tags: Optional[List[str]] = Field(None, description="Tags for the post")
    is_public: Optional[bool] = Field(None, description="Whether the post is public")

class PostInDB(PostBase):
    id: PyObjectId = Field(default_factory=PyObjectId, alias="_id")
    user_id: PyObjectId
    username: str
    full_name: str
    user_profile_picture: Optional[str] = None
    likes: List[PyObjectId] = []
    likes_count: int = 0
    comments_count: int = 0
    shares_count: int = 0
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)

    class Config:
        allow_population_by_field_name = True
        arbitrary_types_allowed = True
        json_encoders = {ObjectId: str}

class PostResponse(BaseModel):
    id: str = Field(..., description="Post ID")
    user_id: str = Field(..., description="User ID who created the post")
    username: str = Field(..., description="Username of post creator")
    full_name: str = Field(..., description="Full name of post creator")
    profile_picture: str = Field("", description="Profile picture URL")
    content: str = Field(..., description="Post content")
    media_url: str = Field("", description="URL of media (image/video)")
    media_type: str = Field("", description="Type of media (image/video)")
    location: str = Field("", description="Location of the post")
    tags: List[str] = Field([], description="Tags for the post")
    is_public: bool = Field(True, description="Whether the post is public")
    likes_count: int = Field(0, description="Number of likes")
    comments_count: int = Field(0, description="Number of comments")
    is_liked: bool = Field(False, description="Whether current user has liked this post")
    created_at: datetime = Field(..., description="Post creation timestamp")
    updated_at: datetime = Field(..., description="Post last update timestamp")

    class Config:
        schema_extra = {
            "example": {
                "id": "507f1f77bcf86cd799439011",
                "user_id": "507f1f77bcf86cd799439012",
                "username": "john_doe",
                "full_name": "John Doe",
                "profile_picture": "https://example.com/profile.jpg",
                "content": "Just had an amazing coffee! ☕",
                "media_url": "https://example.com/coffee.jpg",
                "media_type": "image",
                "location": "Starbucks, Downtown",
                "tags": ["coffee", "morning", "goodvibes"],
                "is_public": True,
                "likes_count": 25,
                "comments_count": 5,
                "is_liked": False,
                "created_at": "2024-01-01T12:00:00Z",
                "updated_at": "2024-01-01T12:00:00Z"
            }
        }
