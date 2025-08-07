#!/usr/bin/env python3
"""
Debug script to test post creation with location and media.
"""

import requests
import json

def test_post_creation():
    """Test post creation with location and media."""
    base_url = "http://localhost:8000"
    
    print("🧪 Testing Post Creation with Location and Media...")
    print("=" * 60)
    
    # Test data with location and media
    test_post_data = {
        "content": "Testing post with location and media!",
        "location": "Starbucks, Downtown",
        "tags": ["test", "debug", "location"],
        "media_url": "/uploads/post_images/test.jpg",
        "media_type": "image",
        "is_public": True
    }
    
    print(f"📤 Sending data: {json.dumps(test_post_data, indent=2)}")
    
    try:
        response = requests.post(
            f"{base_url}/api/posts",
            json=test_post_data,
            headers={"Content-Type": "application/json"}
        )
        
        print(f"📥 Response Status: {response.status_code}")
        print(f"📥 Response Headers: {dict(response.headers)}")
        
        if response.status_code == 200:
            result = response.json()
            print("✅ Success! Post created")
            print(f"📄 Response: {json.dumps(result, indent=2)}")
            
            # Check if location and media are in response
            if result.get('location'):
                print(f"📍 Location found: {result['location']}")
            else:
                print("❌ Location missing in response")
                
            if result.get('media_url'):
                print(f"🖼️ Media URL found: {result['media_url']}")
            else:
                print("❌ Media URL missing in response")
                
        else:
            print(f"❌ Failed with status {response.status_code}")
            print(f"❌ Error: {response.text}")
            
    except Exception as e:
        print(f"❌ Error: {e}")

if __name__ == "__main__":
    test_post_creation()
