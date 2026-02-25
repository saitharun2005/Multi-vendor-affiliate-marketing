"""Local authentication service using file storage."""
import json
import os
import bcrypt
import uuid
from datetime import datetime, timedelta
from typing import Optional, Dict

USERS_FILE = "users.json"
SESSIONS_FILE = "sessions.json"

class LocalAuthService:
    def __init__(self):
        self.users_file = USERS_FILE
        self.sessions_file = SESSIONS_FILE
        self._ensure_files_exist()
    
    def _ensure_files_exist(self):
        """Create user and session files if they don't exist."""
        if not os.path.exists(self.users_file):
            with open(self.users_file, 'w') as f:
                json.dump({}, f)
        if not os.path.exists(self.sessions_file):
            with open(self.sessions_file, 'w') as f:
                json.dump({}, f)
    
    def _load_users(self) -> Dict:
        """Load users from file."""
        with open(self.users_file, 'r') as f:
            return json.load(f)
    
    def _save_users(self, users: Dict):
        """Save users to file."""
        with open(self.users_file, 'w') as f:
            json.dump(users, f, indent=2)
    
    def _load_sessions(self) -> Dict:
        """Load sessions from file."""
        with open(self.sessions_file, 'r') as f:
            return json.load(f)
    
    def _save_sessions(self, sessions: Dict):
        """Save sessions to file."""
        with open(self.sessions_file, 'w') as f:
            json.dump(sessions, f, indent=2)
    
    def _hash_password(self, password: str) -> str:
        """Hash a password using bcrypt."""
        salt = bcrypt.gensalt()
        hashed = bcrypt.hashpw(password.encode('utf-8'), salt)
        return hashed.decode('utf-8')
    
    def _verify_password(self, password: str, hashed: str) -> bool:
        """Verify a password against its hash."""
        return bcrypt.checkpw(password.encode('utf-8'), hashed.encode('utf-8'))
    
    def _generate_token(self) -> str:
        """Generate a random session token."""
        return str(uuid.uuid4())
    
    def signup(self, email: str, password: str) -> Dict:
        """Create a new user account."""
        users = self._load_users()
        
        # Check if user already exists
        if email in users:
            raise ValueError("User already exists")
        
        # Create new user
        user_id = str(uuid.uuid4())
        users[email] = {
            "id": user_id,
            "email": email,
            "password_hash": self._hash_password(password),
            "created_at": datetime.now().isoformat()
        }
        
        self._save_users(users)
        
        return {
            "id": user_id,
            "email": email
        }
    
    def login(self, email: str, password: str) -> Dict:
        """Authenticate user and create session."""
        users = self._load_users()
        
        # Check if user exists
        if email not in users:
            raise ValueError("Invalid credentials")
        
        user = users[email]
        
        # Verify password
        if not self._verify_password(password, user["password_hash"]):
            raise ValueError("Invalid credentials")
        
        # Create session
        access_token = self._generate_token()
        refresh_token = self._generate_token()
        
        sessions = self._load_sessions()
        sessions[access_token] = {
            "user_id": user["id"],
            "email": email,
            "created_at": datetime.now().isoformat(),
            "expires_at": (datetime.now() + timedelta(days=7)).isoformat()
        }
        self._save_sessions(sessions)
        
        return {
            "user": {
                "id": user["id"],
                "email": email
            },
            "session": {
                "access_token": access_token,
                "refresh_token": refresh_token
            }
        }
    
    def verify_token(self, token: str) -> Optional[Dict]:
        """Verify a session token."""
        sessions = self._load_sessions()
        
        if token not in sessions:
            return None
        
        session = sessions[token]
        
        # Check if expired
        expires_at = datetime.fromisoformat(session["expires_at"])
        if datetime.now() > expires_at:
            del sessions[token]
            self._save_sessions(sessions)
            return None
        
        return {
            "user_id": session["user_id"],
            "email": session["email"]
        }

# Global instance
auth_service = LocalAuthService()
