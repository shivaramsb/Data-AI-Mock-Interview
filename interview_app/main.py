import os
from fastapi import FastAPI, HTTPException, Depends, Header
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import HTMLResponse, JSONResponse
from pydantic import BaseModel
from dotenv import load_dotenv
from openai import OpenAI
from typing import Optional, List, Dict, Any
from .backend import sign_up, sign_in, save_interview, get_user_interviews, supabase

# Load environment variables
load_dotenv()

app = FastAPI()
print("Starting server... Using OpenAI GPT-4o model")

# Enable CORS - Restrict origins for production
origins = [
    "http://localhost:8000",
    "http://127.0.0.1:8000",
    # Add your production domain here
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Serve static files (HTML, CSS, JS) from the interview_app/static directory
app.mount("/static", StaticFiles(directory="interview_app/static"), name="static")

# --- Pydantic Models ---
class UserAuth(BaseModel):
    email: str
    password: str
    full_name: Optional[str] = None

class InterviewData(BaseModel):
    role: str
    transcript: List[Dict[str, Any]] # List of message objects
    feedback: Dict[str, Any]
    score: int

class PromptRequest(BaseModel):
    prompt: str
    role: Optional[str] = "Data Scientist"
    experience: Optional[str] = "Mid-Level"
    tech_stack: Optional[str] = "General"
    skills: Optional[List[str]] = []

# --- Dependency ---
async def get_current_user(authorization: Optional[str] = Header(None)):
    if not authorization:
        raise HTTPException(status_code=401, detail="Missing authentication token")
    
    token = authorization.replace("Bearer ", "")
    try:
        user = supabase.auth.get_user(token)
        if not user:
            raise HTTPException(status_code=401, detail="Invalid authentication token")
        return user.user
    except Exception as e:
        raise HTTPException(status_code=401, detail=f"Authentication failed: {str(e)}")

# --- Routes ---

@app.get("/", response_class=HTMLResponse)
async def read_root():
    with open("interview_app/templates/landing.html", "r", encoding="utf-8") as f:
        return f.read()

@app.get("/app", response_class=HTMLResponse)
async def read_app():
    with open("interview_app/templates/app.html", "r", encoding="utf-8") as f:
        return f.read()

@app.get("/dashboard", response_class=HTMLResponse)
async def read_dashboard():
    with open("interview_app/templates/dashboard.html", "r", encoding="utf-8") as f:
        return f.read()

@app.get("/setup", response_class=HTMLResponse)
async def read_setup():
    with open("interview_app/templates/setup.html", "r", encoding="utf-8") as f:
        return f.read()

@app.get("/feedback", response_class=HTMLResponse)
async def read_feedback():
    with open("interview_app/templates/feedback.html", "r", encoding="utf-8") as f:
        return f.read()

@app.get("/questions", response_class=HTMLResponse)
async def read_questions():
    with open("interview_app/templates/questions.html", "r", encoding="utf-8") as f:
        return f.read()

@app.get("/login", response_class=HTMLResponse)
async def read_login():
    with open("interview_app/templates/login.html", "r", encoding="utf-8") as f:
        return f.read()

@app.get("/signup", response_class=HTMLResponse)
async def read_signup():
    with open("interview_app/templates/signup.html", "r", encoding="utf-8") as f:
        return f.read()

@app.get("/pricing", response_class=HTMLResponse)
async def read_pricing():
    with open("interview_app/templates/pricing.html", "r", encoding="utf-8") as f:
        return f.read()

@app.get("/stories", response_class=HTMLResponse)
async def read_stories():
    with open("interview_app/templates/stories.html", "r", encoding="utf-8") as f:
        return f.read()

@app.get("/terms", response_class=HTMLResponse)
async def read_terms():
    with open("interview_app/templates/terms.html", "r", encoding="utf-8") as f:
        return f.read()

@app.get("/privacy", response_class=HTMLResponse)
async def read_privacy():
    with open("interview_app/templates/privacy.html", "r", encoding="utf-8") as f:
        return f.read()

@app.get("/help", response_class=HTMLResponse)
async def read_help():
    with open("interview_app/templates/help.html", "r", encoding="utf-8") as f:
        return f.read()

# --- API Endpoints ---

@app.post("/api/auth/signup")
async def register_user(user: UserAuth):
    res = sign_up(user.email, user.password, user.full_name)
    if res and res.user:
        return {"message": "User created successfully", "user": res.user}
    raise HTTPException(status_code=400, detail="Registration failed. Email might be taken.")

@app.post("/api/auth/login")
async def login_user(user: UserAuth):
    res = sign_in(user.email, user.password)
    if res and res.session:
        return {"access_token": res.session.access_token, "user": res.user}
    raise HTTPException(status_code=401, detail="Invalid credentials")

@app.post("/api/interview/save")
async def save_interview_data(data: InterviewData, user=Depends(get_current_user)):
    # Save to Supabase
    res = save_interview(user.id, data.role, data.transcript, data.feedback, data.score)
    if res:
        return {"message": "Interview saved successfully"}
    raise HTTPException(status_code=500, detail="Failed to save interview")

@app.get("/api/interview/history")
async def get_history(user=Depends(get_current_user)):
    data = get_user_interviews(user.id)
    return {"interviews": data}

# OpenAI Client Initialization (Singleton)
OPENAI_API_KEY = os.getenv("OPENAI_API_KEY")
if not OPENAI_API_KEY:
    print("Warning: OPENAI_API_KEY not found in .env file")
client = OpenAI(api_key=OPENAI_API_KEY)

@app.post("/generate")
async def generate_text(request: PromptRequest, user=Depends(get_current_user)):
    if not client.api_key:
         raise HTTPException(status_code=500, detail="Server misconfiguration: AI API Key missing")
    
    # Specialize system prompt based on tech stack and role
    system_prompt = (
        f"You are a Senior Technical Lead specialized in {request.role}. "
        f"You are conducting a {request.experience} level mock interview. "
    )
    
    if request.tech_stack and request.tech_stack != "General":
        system_prompt += f"The focus of this interview is the {request.tech_stack} stack. "
        system_prompt += "Ask deep technical questions specific to this ecosystem. "

    if request.skills:
        system_prompt += f"Focus on these specific skills: {', '.join(request.skills)}. "

    system_prompt += (
        "Your goal is to conduct a rigorous, professional mock interview. "
        "Focus on technical depth, methodology, and problem-solving. "
        "Ask one clear question at a time. Keep responses concise (max 3 sentences)."
    )
    
    try:
        completion = client.chat.completions.create(
            model="gpt-4o",
            messages=[
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": request.prompt}
            ],
            max_tokens=300,
            temperature=0.7,
        )
        
        return {"text": completion.choices[0].message.content}

    except Exception as e:
        print(f"Error calling OpenAI API: {e}")
        raise HTTPException(status_code=502, detail="AI service temporarily unavailable")

