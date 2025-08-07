#!/usr/bin/env python3
"""
Script to create uploads directory structure for the social media app.
"""

import os
from pathlib import Path

def create_uploads_directories():
    """Create the necessary upload directories."""
    base_dir = Path("uploads")
    profile_images_dir = base_dir / "profile_images"
    post_images_dir = base_dir / "post_images"
    post_videos_dir = base_dir / "post_videos"
    
    # Create main directories
    profile_images_dir.mkdir(parents=True, exist_ok=True)
    post_images_dir.mkdir(parents=True, exist_ok=True)
    post_videos_dir.mkdir(parents=True, exist_ok=True)
    
    # Create profile image size directories
    profile_large_dir = profile_images_dir / "large"
    profile_medium_dir = profile_images_dir / "medium"
    profile_small_dir = profile_images_dir / "small"
    
    profile_large_dir.mkdir(parents=True, exist_ok=True)
    profile_medium_dir.mkdir(parents=True, exist_ok=True)
    profile_small_dir.mkdir(parents=True, exist_ok=True)
    
    # Create .gitkeep files to ensure directories are tracked by git
    (profile_images_dir / ".gitkeep").touch(exist_ok=True)
    (profile_large_dir / ".gitkeep").touch(exist_ok=True)
    (profile_medium_dir / ".gitkeep").touch(exist_ok=True)
    (profile_small_dir / ".gitkeep").touch(exist_ok=True)
    (post_images_dir / ".gitkeep").touch(exist_ok=True)
    (post_videos_dir / ".gitkeep").touch(exist_ok=True)
    
    print("✅ Upload directories created successfully!")
    print(f"📁 Profile images: {profile_images_dir}")
    print(f"  ├── Large (400x400): {profile_large_dir}")
    print(f"  ├── Medium (200x200): {profile_medium_dir}")
    print(f"  └── Small (100x100): {profile_small_dir}")
    print(f"📁 Post images: {post_images_dir}")
    print(f"📁 Post videos: {post_videos_dir}")

if __name__ == "__main__":
    create_uploads_directories()
