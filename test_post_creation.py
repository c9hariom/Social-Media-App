#!/usr/bin/env python3
"""
Test script to verify post creation works correctly.
"""

import requests
import json

# Test data for post creation
test_post_data = {
    "content": "This is a test post without media!",
    "location": "Test Location",
    "tags": ["test", "demo"],
    "is_public": True
}

# Test data for post with media
test_post_with_media = {
    "content": "This is a test post with media!",
    "media_url": "/uploads/post_images/test.jpg",
    "media_type": "image",
    "location": "Test Location",
    "tags": ["test", "demo", "media"],
    "is_public": True
}

def test_post_creation():
    """Test post creation with different scenarios."""
    base_url = "http://localhost:8000"
    
    print("🧪 Testing Post Creation...")
    print("=" * 50)
    
    # Test 1: Post without media
    print("\n1️⃣ Testing post creation without media:")
    print(f"Data: {json.dumps(test_post_data, indent=2)}")
    
    try:
        response = requests.post(
            f"{base_url}/api/posts",
            json=test_post_data,
            headers={"Content-Type": "application/json"}
        )
        
        if response.status_code == 200:
            print("✅ Success! Post created without media")
            print(f"Response: {response.json()}")
        else:
            print(f"❌ Failed with status {response.status_code}")
            print(f"Error: {response.text}")
            
    except Exception as e:
        print(f"❌ Error: {e}")
    
    # Test 2: Post with media
    print("\n2️⃣ Testing post creation with media:")
    print(f"Data: {json.dumps(test_post_with_media, indent=2)}")
    
    try:
        response = requests.post(
            f"{base_url}/api/posts",
            json=test_post_with_media,
            headers={"Content-Type": "application/json"}
        )
        
        if response.status_code == 200:
            print("✅ Success! Post created with media")
            print(f"Response: {response.json()}")
        else:
            print(f"❌ Failed with status {response.status_code}")
            print(f"Error: {response.text}")
            
    except Exception as e:
        print(f"❌ Error: {e}")
    
    print("\n" + "=" * 50)
    print("🎉 Test completed!")

if __name__ == "__main__":
    test_post_creation()
