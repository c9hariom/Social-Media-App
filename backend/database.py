from config import settings
import motor.motor_asyncio
from pymongo import MongoClient
import asyncio

# MongoDB connection
client = None
database = None

async def connect_to_mongo():
    """Connect to MongoDB."""
    global client, database
    try:
        client = motor.motor_asyncio.AsyncIOMotorClient(settings.MONGODB_URL)
        database = client[settings.DATABASE_NAME]
        # Test the connection
        await client.admin.command('ping')
        print("✅ Connected to MongoDB!")
    except Exception as e:
        print(f"❌ Failed to connect to MongoDB: {e}")
        raise

async def close_mongo_connection():
    """Close MongoDB connection."""
    global client
    if client:
        client.close()
        print("✅ MongoDB connection closed!")

def get_database():
    """Get database instance."""
    return database
