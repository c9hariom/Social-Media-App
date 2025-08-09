#!/usr/bin/env python3

"""
Script to check what's actually stored in the database for profile pictures
"""

import asyncio
from database import get_database, connect_to_mongo
from bson import ObjectId

async def main():
    await connect_to_mongo()
    db = get_database()
    
    # Get the test user
    user_id = ObjectId("689715622314b2fb187fe035")
    user = await db.users.find_one({"_id": user_id})
    
    if user:
        print(f"User found: {user['username']}")
        print(f"Raw profile_picture in DB: '{user.get('profile_picture', 'None')}'")
        print(f"Type: {type(user.get('profile_picture', 'None'))}")
        
        profile_pic = user.get('profile_picture', '')
        print(f"Starts with 'http': {profile_pic.startswith('http') if profile_pic else False}")
        
        if profile_pic and not profile_pic.startswith('http'):
            converted_url = f"http://localhost:8000/api{profile_pic}"
            print(f"Would be converted to: '{converted_url}'")
        else:
            print(f"Already absolute URL or empty")
    else:
        print("User not found")

if __name__ == "__main__":
    asyncio.run(main())
