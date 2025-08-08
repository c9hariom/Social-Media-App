import os
from dotenv import load_dotenv

load_dotenv()

class Settings:
    def __init__(self):
        # MongoDB
        self.MONGODB_URL = os.getenv("MONGODB_URL", "mongodb://localhost:27017")
        self.DATABASE_NAME = os.getenv("DATABASE_NAME", "social_media_app")
        
        # JWT
        self.JWT_SECRET = os.getenv("JWT_SECRET", "your-secret-key-change-this-in-production")
        self.JWT_ALGORITHM = os.getenv("JWT_ALGORITHM", "HS256")
        self.ACCESS_TOKEN_EXPIRE_DAYS = int(os.getenv("ACCESS_TOKEN_EXPIRE_DAYS", "30"))
        self.REFRESH_TOKEN_EXPIRE_DAYS = int(os.getenv("REFRESH_TOKEN_EXPIRE_DAYS", "60"))
        
        # Email
        self.MAILERSEND_API_TOKEN = os.getenv("MAILERSEND_API_TOKEN", "")
        
        # Cloudinary
        self.CLOUDINARY_CLOUD_NAME = os.getenv("CLOUDINARY_CLOUD_NAME", "")
        self.CLOUDINARY_API_KEY = os.getenv("CLOUDINARY_API_KEY", "")
        self.CLOUDINARY_API_SECRET = os.getenv("CLOUDINARY_API_SECRET", "")
        
        # Frontend
        self.FRONTEND_URL = os.getenv("FRONTEND_URL", "http://localhost:3000")
        
        # App
        self.APP_NAME = "Social Media App"
        self.VERSION = "1.0.0"
        self.DEBUG = os.getenv("DEBUG", "True").lower() == "true"

    def validate_required_settings(self):
        """Validate that all required environment variables are set"""
        # For now, we don't require any environment variables since we have defaults
        # This can be changed later when deploying to production
        pass

settings = Settings()
