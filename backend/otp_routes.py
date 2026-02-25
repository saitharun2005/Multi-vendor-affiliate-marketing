"""OTP authentication routes."""
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, EmailStr
from otp_service import otp_service
from supabase import create_client
from config import settings

router = APIRouter(prefix="/api/auth", tags=["auth"])

# Supabase client for user creation
supabase = create_client(
    settings.supabase_url,
    settings.supabase_key
)

class SendOTPRequest(BaseModel):
    email: EmailStr

class VerifyOTPRequest(BaseModel):
    email: EmailStr
    code: str

class SignupRequest(BaseModel):
    email: EmailStr
    password: str
    otp_verified: bool = True

@router.post("/send-otp")
async def send_otp(request: SendOTPRequest):
    """Send OTP code to email address."""
    try:
        success = otp_service.send_otp(request.email)
        if success:
            return {"message": "OTP sent successfully", "email": request.email}
        else:
            raise HTTPException(status_code=500, detail="Failed to send OTP")
    except HTTPException:
        raise
    except Exception as e:
        print(f"Send OTP endpoint error: {e}")
        raise HTTPException(status_code=500, detail=f"Failed to send OTP: {str(e)}")

@router.post("/verify-otp")
async def verify_otp(request: VerifyOTPRequest):
    """Verify OTP code."""
    try:
        is_valid = otp_service.verify_otp(request.email, request.code)
        if is_valid:
            return {"message": "OTP verified successfully", "verified": True}
        else:
            raise HTTPException(status_code=400, detail="Invalid or expired OTP code")
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

@router.post("/signup")
async def signup(request: SignupRequest):
    """Complete signup after OTP verification."""
    try:
        # Try to sign up the user
        # Supabase will automatically reject if email already exists
        response = supabase.auth.sign_up({
            "email": request.email,
            "password": request.password,
            "options": {
                "data": {
                    "email_verified": True  # Mark as verified since we did OTP
                }
            }
        })
        
        # Check if signup was successful
        if response.user:
            # If user already exists, Supabase returns the existing user
            # Check if this is a new signup or existing user
            if response.user.created_at == response.user.updated_at:
                # New user
                return {
                    "message": "Signup successful",
                    "user": {
                        "id": response.user.id,
                        "email": response.user.email
                    }
                }
            else:
                # Existing user - reject
                raise HTTPException(
                    status_code=400,
                    detail="An account with this email already exists. Please login instead."
                )
        else:
            raise HTTPException(status_code=400, detail="Failed to create user")
            
    except HTTPException:
        raise
    except Exception as e:
        error_msg = str(e)
        print(f"Signup error: {error_msg}")
        
        # Check for duplicate user error
        if "already registered" in error_msg.lower() or "already exists" in error_msg.lower():
            raise HTTPException(
                status_code=400,
                detail="An account with this email already exists. Please login instead."
            )
        
        raise HTTPException(status_code=400, detail=error_msg)
