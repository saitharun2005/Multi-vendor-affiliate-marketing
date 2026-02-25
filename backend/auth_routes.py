"""Authentication routes using Supabase."""
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, EmailStr
from supabase import create_client
from config import settings

router = APIRouter(prefix="/api/auth", tags=["auth"])

# Supabase client
supabase = create_client(
    settings.supabase_url,
    settings.supabase_key
)

class SignupRequest(BaseModel):
    email: EmailStr
    password: str
    username: str
    mobile_number: str

class LoginRequest(BaseModel):
    email: EmailStr
    password: str

@router.post("/signup")
async def signup(request: SignupRequest):
    """Signup with email, password, username, and mobile number."""
    try:
        # Validate password length
        if len(request.password) < 6:
            raise HTTPException(
                status_code=400,
                detail="Password must be at least 6 characters long"
            )
        
        # Create user in Supabase
        # We store username and mobile_number in user_metadata
        response = supabase.auth.sign_up({
            "email": request.email,
            "password": request.password,
            "options": {
                "data": {
                    "username": request.username,
                    "mobile_number": request.mobile_number,
                    # We explicitly set these to avoid email confirmation issues if the project allows it
                    # (Note: You still need to disable 'Confirm Email' in Supabase dashboard)
                }
            }
        })
        
        if response.user:
            return {
                "message": "Signup successful! You can now login.",
                "user": {
                    "id": response.user.id,
                    "email": response.user.email,
                    "metadata": response.user.user_metadata
                }
            }
        else:
            # If no user returned but no exception, something is wrong (maybe email confirm required)
            # But usually sign_up returns the user object even if unconfirmed
            raise HTTPException(status_code=400, detail="Failed to create account. Please check if email confirmation is disabled in Supabase.")
            
    except Exception as e:
        error_msg = str(e)
        print(f"Signup error: {error_msg}")
        
        if "already registered" in error_msg.lower() or "already exists" in error_msg.lower() or "unique constraint" in error_msg.lower():
             raise HTTPException(
                status_code=400,
                detail="An account with this email already exists."
            )
            
        raise HTTPException(status_code=400, detail=f"Signup failed: {error_msg}")

@router.post("/login")
async def login(request: LoginRequest):
    """Login with email and password."""
    try:
        response = supabase.auth.sign_in_with_password({
            "email": request.email,
            "password": request.password
        })
        
        if response.user and response.session:
            return {
                "message": "Login successful",
                "user": {
                    "id": response.user.id,
                    "email": response.user.email,
                    "metadata": response.user.user_metadata
                },
                "session": {
                    "access_token": response.session.access_token,
                    "refresh_token": response.session.refresh_token
                }
            }
        else:
            raise HTTPException(status_code=401, detail="Invalid credentials")
            
    except Exception as e:
        error_msg = str(e)
        print(f"Login error: {error_msg}")
        
        if "invalid" in error_msg.lower() or "credentials" in error_msg.lower():
            raise HTTPException(
                status_code=401,
                detail="Invalid email or password"
            )
        elif "email not confirmed" in error_msg.lower():
             raise HTTPException(
                status_code=400,
                detail="Please confirm your email address before logging in. (Or disable email confirmation in Supabase dashboard)"
            )
            
        raise HTTPException(status_code=400, detail=f"Login failed: {error_msg}")
