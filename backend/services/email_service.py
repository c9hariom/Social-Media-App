import requests
import json
from datetime import datetime
from config import settings

class EmailService:
    def __init__(self):
        self.api_token = settings.MAILERSEND_API_TOKEN
        self.base_url = "https://api.mailersend.com/v1"
        self.headers = {
            "Authorization": f"Bearer {self.api_token}",
            "Content-Type": "application/json"
        }
    
    async def send_verification_email(self, email: str, user_id: str):
        """Send email verification."""
        subject = "Verify Your Email - Social Media App"
        html_content = f"""
        <html>
        <body>
            <h2>Welcome to Social Media App!</h2>
            <p>Please verify your email address by clicking the link below:</p>
            <a href="{settings.FRONTEND_URL}/verify-email?token={user_id}">Verify Email</a>
            <p>If you didn't create an account, you can safely ignore this email.</p>
        </body>
        </html>
        """
        
        return await self._send_email(email, subject, html_content)
    
    async def send_password_reset_email(self, email: str, reset_token: str):
        """Send password reset email."""
        subject = "Reset Your Password - Social Media App"
        html_content = f"""
        <html>
        <body>
            <h2>Password Reset Request</h2>
            <p>You requested to reset your password. Click the link below to reset it:</p>
            <a href="{settings.FRONTEND_URL}/reset-password?token={reset_token}">Reset Password</a>
            <p>If you didn't request this, you can safely ignore this email.</p>
            <p>This link will expire in 1 hour.</p>
        </body>
        </html>
        """
        
        return await self._send_email(email, subject, html_content)
    
    async def send_welcome_email(self, email: str, username: str):
        """Send welcome email."""
        subject = "Welcome to Social Media App!"
        html_content = f"""
        <html>
        <body>
            <h2>Welcome {username}!</h2>
            <p>Thank you for joining our social media platform!</p>
            <p>Start sharing your daily activities with friends and family.</p>
            <a href="{settings.FRONTEND_URL}">Get Started</a>
        </body>
        </html>
        """
        
        return await self._send_email(email, subject, html_content)
    
    async def _send_email(self, to_email: str, subject: str, html_content: str):
        """Send email using MailerSend API."""
        payload = {
            "from": {
                "email": "noreply@socialmediaapp.com",
                "name": "Social Media App"
            },
            "to": [
                {
                    "email": to_email
                }
            ],
            "subject": subject,
            "html": html_content
        }
        
        try:
            response = requests.post(
                f"{self.base_url}/email",
                headers=self.headers,
                json=payload
            )
            
            if response.status_code == 202:
                return True
            else:
                print(f"Email sending failed: {response.status_code} - {response.text}")
                return False
                
        except Exception as e:
            print(f"Email sending error: {str(e)}")
            return False

# Create email service instance
email_service = EmailService()
