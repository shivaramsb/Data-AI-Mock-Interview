import os
from supabase import create_client, Client
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

SUPABASE_URL = os.getenv("SUPABASE_URL")
SUPABASE_KEY = os.getenv("SUPABASE_KEY")

if not SUPABASE_URL or not SUPABASE_KEY:
    print("Warning: SUPABASE_URL or SUPABASE_KEY not found in .env file")

# Initialize Supabase client
supabase: Client = create_client(SUPABASE_URL, SUPABASE_KEY)

def sign_up(email, password, full_name):
    try:
        res = supabase.auth.sign_up({
            "email": email,
            "password": password,
            "options": {
                "data": {
                    "full_name": full_name
                }
            }
        })
        return res
    except Exception as e:
        print(f"Sign up error: {e}")
        return None

def sign_in(email, password):
    try:
        res = supabase.auth.sign_in_with_password({
            "email": email,
            "password": password
        })
        return res
    except Exception as e:
        print(f"Sign in error: {e}")
        return None

def get_user_session(access_token):
    try:
        res = supabase.auth.get_user(access_token)
        return res
    except Exception as e:
        return None

def save_interview(user_id, role, transcript, feedback, score):
    try:
        data = {
            "user_id": user_id,
            "role": role,
            "transcript": transcript,  # Assuming this is a list of dicts or string
            "feedback": feedback,      # Assuming this is a dict
            "score": score
        }
        res = supabase.table("interviews").insert(data).execute()
        return res
    except Exception as e:
        print(f"Save interview error: {e}")
        return None

def get_user_interviews(user_id):
    try:
        res = supabase.table("interviews").select("*").eq("user_id", user_id).order("created_at", desc=True).execute()
        return res.data
    except Exception as e:
        print(f"Get interviews error: {e}")
        return []
