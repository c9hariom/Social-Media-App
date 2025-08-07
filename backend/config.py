import os
from dotenv import load_dotenv

load_dotenv()

class Settings:
    def __init__(self):
        # MongoDB
        self.MONGODB_URL = os.getenv("MONGODB_URL", "")
        self.DATABASE_NAME = os.getenv("DATABASE_NAME", "social_media_app")
        
        # JWT
        self.JWT_SECRET = os.getenv("JWT_SECRET", "")
        self.JWT_ALGORITHM = os.getenv("JWT_ALGORITHM", "HS256")
        self.ACCESS_TOKEN_EXPIRE_MINUTES = int(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", "30"))
        self.REFRESH_TOKEN_EXPIRE_DAYS = int(os.getenv("REFRESH_TOKEN_EXPIRE_DAYS", "7"))
        
        # Email
        self.MAILERSEND_API_TOKEN = os.getenv("MAILERSEND_API_TOKEN", "")
        
        # Cloudinary
        self.CLOUDINARY_CLOUD_NAME = os.getenv("CLOUDINARY_CLOUD_NAME", "")
        self.CLOUDINARY_API_KEY = os.getenv("CLOUDINARY_API_KEY", "")
        self.CLOUDINARY_API_SECRET = os.getenv("CLOUDINARY_API_SECRET", "")
        
        # Frontend
        self.FRONTEND_URL = os.getenv("FRONTEND_URL", "")
        
        # App
        self.APP_NAME = "Social Media App"
        self.VERSION = "1.0.0"
        self.DEBUG = os.getenv("DEBUG", "True").lower() == "true"

    def validate_required_settings(self):
        """Validate that all required environment variables are set"""
        required_vars = {
            "MONGODB_URL": self.MONGODB_URL,
            "JWT_SECRET": self.JWT_SECRET,
            "MAILERSEND_API_TOKEN": self.MAILERSEND_API_TOKEN,
            "FRONTEND_URL": self.FRONTEND_URL,
        }
        
        missing_vars = [var for var, value in required_vars.items() if not value]
        
        if missing_vars:
            raise ValueError(f"Missing required environment variables: {', '.join(missing_vars)}")

settings = Settings()
