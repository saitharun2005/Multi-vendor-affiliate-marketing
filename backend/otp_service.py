"""OTP Service for email verification using Brevo (Sendinblue)."""
import random
import string
from datetime import datetime, timedelta
from typing import Dict
import sib_api_v3_sdk
from sib_api_v3_sdk.rest import ApiException
from config import settings

# In-memory storage for OTPs (use Redis in production)
otp_storage: Dict[str, Dict] = {}

class OTPService:
    def __init__(self):
        # Configure Brevo API
        configuration = sib_api_v3_sdk.Configuration()
        configuration.api_key['api-key'] = settings.brevo_api_key
        self.api_instance = sib_api_v3_sdk.TransactionalEmailsApi(sib_api_v3_sdk.ApiClient(configuration))
        self.expiry_minutes = settings.otp_expiry_minutes
    
    def generate_otp(self) -> str:
        """Generate a 6-digit OTP code."""
        return ''.join(random.choices(string.digits, k=6))
    
    def send_otp(self, email: str) -> bool:
        """Send OTP code to email address."""
        try:
            # Generate OTP
            otp_code = self.generate_otp()
            
            # Store OTP with expiry
            otp_storage[email] = {
                'code': otp_code,
                'expires_at': datetime.now() + timedelta(minutes=self.expiry_minutes),
                'attempts': 0
            }
            
            # Create email using Brevo
            send_smtp_email = sib_api_v3_sdk.SendSmtpEmail(
                to=[{"email": email}],
                sender={"name": "DealDrop", "email": "noreply@dealdrop.com"},
                subject="Your DealDrop Verification Code",
                html_content=f"""
                <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                    <h2 style="color: #6366f1;">Welcome to DealDrop!</h2>
                    <p>Your verification code is:</p>
                    <div style="background: #f3f4f6; padding: 20px; border-radius: 8px; text-align: center; margin: 20px 0;">
                        <h1 style="color: #6366f1; font-size: 36px; letter-spacing: 8px; margin: 0;">{otp_code}</h1>
                    </div>
                    <p>This code will expire in {self.expiry_minutes} minutes.</p>
                    <p style="color: #6b7280; font-size: 14px;">If you didn't request this code, please ignore this email.</p>
                </div>
                """
            )
            
            print(f"Sending OTP to {email}...")
            api_response = self.api_instance.send_transac_email(send_smtp_email)
            print(f"✅ OTP sent successfully to {email}: {otp_code} (Message ID: {api_response.message_id})")
            return True
            
        except ApiException as e:
            error_msg = f"Brevo API error: {e}"
            print(f"❌ {error_msg}")
            raise Exception(error_msg)
        except Exception as e:
            error_msg = f"Failed to send OTP to {email}: {type(e).__name__}: {str(e)}"
            print(f"❌ {error_msg}")
            import traceback
            traceback.print_exc()
            raise Exception(error_msg)
    
    def verify_otp(self, email: str, code: str) -> bool:
        """Verify OTP code for email address."""
        if email not in otp_storage:
            return False
        
        stored = otp_storage[email]
        
        # Check if expired
        if datetime.now() > stored['expires_at']:
            del otp_storage[email]
            return False
        
        # Check attempts (max 3)
        if stored['attempts'] >= 3:
            del otp_storage[email]
            return False
        
        # Verify code
        if stored['code'] == code:
            del otp_storage[email]  # Remove after successful verification
            return True
        else:
            stored['attempts'] += 1
            return False
    
    def cleanup_expired(self):
        """Remove expired OTPs from storage."""
        now = datetime.now()
        expired = [email for email, data in otp_storage.items() 
                   if now > data['expires_at']]
        for email in expired:
            del otp_storage[email]

# Global instance
otp_service = OTPService()
