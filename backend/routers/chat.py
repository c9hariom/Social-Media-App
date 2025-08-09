from fastapi import APIRouter, Depends, HTTPException, status, Query
from motor.motor_asyncio import AsyncIOMotorDatabase
from bson import ObjectId
from datetime import datetime
from typing import List, Optional
from pydantic import BaseModel

from database import get_database
from auth.dependencies import get_current_user

router = APIRouter(prefix="/chat", tags=["chat"])

# Pydantic models
class MessageCreate(BaseModel):
    content: str
    recipient_id: str

class MessageResponse(BaseModel):
    id: str
    content: str
    sender_id: str
    recipient_id: str
    timestamp: datetime
    is_read: bool

class ChatUser(BaseModel):
    id: str
    username: str
    full_name: str
    profile_picture: str
    is_online: bool
    last_message: Optional[dict] = None
    unread_count: int = 0

class ConversationResponse(BaseModel):
    user: ChatUser
    messages: List[MessageResponse]

@router.get("/conversations", response_model=List[ChatUser])
async def get_conversations(
    current_user: dict = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_database)
):
    """Get all conversations for the current user."""
    try:
        current_user_id = current_user["_id"]
        
        # Get all messages where user is either sender or recipient
        messages_cursor = db.messages.find({
            "$or": [
                {"sender_id": current_user_id},
                {"recipient_id": current_user_id}
            ]
        }).sort("timestamp", -1)
        
        messages = await messages_cursor.to_list(length=None)
        
        # Group by conversation partner
        conversations = {}
        for message in messages:
            other_user_id = message["recipient_id"] if message["sender_id"] == current_user_id else message["sender_id"]
            
            if other_user_id not in conversations:
                conversations[other_user_id] = {
                    "last_message": message,
                    "unread_count": 0
                }
            
            # Count unread messages (received messages that are not read)
            if message["recipient_id"] == current_user_id and not message.get("is_read", False):
                conversations[other_user_id]["unread_count"] += 1
        
        # Get user details for conversation partners
        if not conversations:
            return []
        
        user_ids = [ObjectId(uid) for uid in conversations.keys()]
        users_cursor = db.users.find({"_id": {"$in": user_ids}})
        users = await users_cursor.to_list(length=len(user_ids))
        
        result = []
        for user in users:
            user_id_str = str(user["_id"])
            conv_data = conversations[user_id_str]
            
            # Format profile picture URL
            profile_picture = user.get("profile_picture", "")
            if profile_picture:
                if profile_picture.startswith('http://localhost:8000/uploads/'):
                    profile_picture = profile_picture.replace('http://localhost:8000/uploads/', 'http://localhost:8000/api/uploads/')
                elif not profile_picture.startswith('http'):
                    base_url = "http://localhost:8000/api"
                    profile_picture = f"{base_url}{profile_picture}"
            
            result.append(ChatUser(
                id=user_id_str,
                username=user["username"],
                full_name=user["full_name"],
                profile_picture=profile_picture,
                is_online=user.get("is_online", False),
                last_message={
                    "content": conv_data["last_message"]["content"],
                    "timestamp": conv_data["last_message"]["timestamp"].isoformat(),
                    "is_read": conv_data["last_message"].get("is_read", False),
                    "sender_id": str(conv_data["last_message"]["sender_id"])
                },
                unread_count=conv_data["unread_count"]
            ))
        
        # Sort by last message timestamp
        result.sort(key=lambda x: x.last_message["timestamp"] if x.last_message else "", reverse=True)
        
        return result
        
    except Exception as e:
        print(f"Error getting conversations: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to get conversations"
        )

@router.get("/conversation/{user_id}", response_model=ConversationResponse)
async def get_conversation(
    user_id: str,
    page: int = Query(1, ge=1),
    limit: int = Query(50, ge=1, le=100),
    current_user: dict = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_database)
):
    """Get conversation with a specific user."""
    try:
        current_user_id = current_user["_id"]
        target_user_id = ObjectId(user_id)
        
        # Get target user info
        target_user = await db.users.find_one({"_id": target_user_id})
        if not target_user:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="User not found"
            )
        
        # Get messages between current user and target user
        skip = (page - 1) * limit
        messages_cursor = db.messages.find({
            "$or": [
                {"sender_id": current_user_id, "recipient_id": target_user_id},
                {"sender_id": target_user_id, "recipient_id": current_user_id}
            ]
        }).sort("timestamp", -1).skip(skip).limit(limit)
        
        messages = await messages_cursor.to_list(length=limit)
        messages.reverse()  # Show oldest first
        
        # Format profile picture URL
        profile_picture = target_user.get("profile_picture", "")
        if profile_picture:
            if profile_picture.startswith('http://localhost:8000/uploads/'):
                profile_picture = profile_picture.replace('http://localhost:8000/uploads/', 'http://localhost:8000/api/uploads/')
            elif not profile_picture.startswith('http'):
                base_url = "http://localhost:8000/api"
                profile_picture = f"{base_url}{profile_picture}"
        
        # Mark messages as read (messages sent to current user)
        if messages:
            await db.messages.update_many(
                {
                    "sender_id": target_user_id,
                    "recipient_id": current_user_id,
                    "is_read": False
                },
                {"$set": {"is_read": True}}
            )
        
        chat_user = ChatUser(
            id=str(target_user["_id"]),
            username=target_user["username"],
            full_name=target_user["full_name"],
            profile_picture=profile_picture,
            is_online=target_user.get("is_online", False),
            unread_count=0
        )
        
        message_responses = [
            MessageResponse(
                id=str(msg["_id"]),
                content=msg["content"],
                sender_id=str(msg["sender_id"]),
                recipient_id=str(msg["recipient_id"]),
                timestamp=msg["timestamp"],
                is_read=msg.get("is_read", False)
            )
            for msg in messages
        ]
        
        return ConversationResponse(
            user=chat_user,
            messages=message_responses
        )
        
    except Exception as e:
        print(f"Error getting conversation: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to get conversation"
        )

@router.post("/send", response_model=MessageResponse)
async def send_message(
    message_data: MessageCreate,
    current_user: dict = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_database)
):
    """Send a message to another user."""
    try:
        current_user_id = current_user["_id"]
        recipient_id = ObjectId(message_data.recipient_id)
        
        # Check if recipient exists
        recipient = await db.users.find_one({"_id": recipient_id})
        if not recipient:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Recipient not found"
            )
        
        # Create message
        message = {
            "content": message_data.content.strip(),
            "sender_id": current_user_id,
            "recipient_id": recipient_id,
            "timestamp": datetime.utcnow(),
            "is_read": False
        }
        
        result = await db.messages.insert_one(message)
        message["_id"] = result.inserted_id
        
        return MessageResponse(
            id=str(message["_id"]),
            content=message["content"],
            sender_id=str(message["sender_id"]),
            recipient_id=str(message["recipient_id"]),
            timestamp=message["timestamp"],
            is_read=message["is_read"]
        )
        
    except Exception as e:
        print(f"Error sending message: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to send message"
        )

@router.put("/mark-read/{conversation_user_id}")
async def mark_messages_read(
    conversation_user_id: str,
    current_user: dict = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_database)
):
    """Mark all messages from a user as read."""
    try:
        current_user_id = current_user["_id"]
        sender_id = ObjectId(conversation_user_id)
        
        # Mark messages as read
        result = await db.messages.update_many(
            {
                "sender_id": sender_id,
                "recipient_id": current_user_id,
                "is_read": False
            },
            {"$set": {"is_read": True}}
        )
        
        return {"message": f"Marked {result.modified_count} messages as read"}
        
    except Exception as e:
        print(f"Error marking messages as read: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to mark messages as read"
        )
