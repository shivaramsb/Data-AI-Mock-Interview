# 🚀 InterviewAI - Advanced Mock Interview Platform

**InterviewAI** is a modern, AI-powered mock interview platform designed to help candidates practice technical and behavioral interviews in a realistic environment. It uses **OpenAI's GPT-4o** to generate dynamic questions and simulated voice responses (Text-to-Speech) to create an immersive experience.

## ✨ Key Features

-   **🤖 AI Interviewer**: Conducts realistic voice-based interviews tailored to your selected role (Software Engineer, Product Manager, etc.).
-   **🗣️ Real-time Speech-to-Text**: Transcribes your answers instantly using browser Web Speech API.
-   **🔊 Text-to-Speech (TTS)**: The AI "speaks" its questions and feedback to you.
-   **💻 Integrated Coding Editor**: A dedicated space to write and explain code during technical rounds.
-   **📊 Instant Feedback**: Detailed post-interview report cards analyzing your performance, confidence, and filler words.
-   **💾 Local Session Storage**: Your interview data is saved locally in your browser, allowing you to review your transcript immediately without a database setup.
-   **🎨 Modern UI/UX**: Built with Tailwind CSS for a sleek, dark-mode, glassmorphism aesthetic.

## 🛠️ Tech Stack

-   **Backend**: Python, FastAPI
-   **AI Engine**: OpenAI API (GPT-4o / GPT-3.5-turbo)
-   **Frontend**: HTML5, Vanilla JavaScript, Tailwind CSS
-   **Server**: Uvicorn (ASGI)

## 📂 Project Structure

The project is organized into a standard FastAPI application structure:

```
advanced_mock_interview_platform/
├── interview_app/           # Main application package
│   ├── main.py              # FastAPI server entry point & routes
│   ├── static/              # Static assets (CSS, JS, Images)
│   │   ├── css/
│   │   └── js/
│   └── templates/           # HTML Templates (Jinja2)
│       ├── landing.html
│       ├── app.html
│       ├── dashboard.html
│       ├── setup.html
│       ├── feedback.html
│       └── questions.html
├── .env                     # API Keys (OpenAI)
├── requirements.txt         # Python dependencies
└── README.md                # Project documentation
```

## 🚀 Getting Started

### 1. Prerequisites
-   Python 3.8+ installed.
-   An [OpenAI API Key](https://platform.openai.com/).

### 2. Installation

1.  **Clone or Download** the repository.
2.  **Install Dependencies**:
    Open a terminal in the project folder and run:
    ```bash
    pip install fastapi uvicorn python-dotenv openai
    ```

3.  **Configure Environment**:
    Create a `.env` file in the root directory (if not exists) and add your key:
    ```env
    OPENAI_API_KEY=your_actual_api_key_here
    ```

### 3. Running the Server

**IMPORTANT:** You must run the server using the module path `interview_app.main:app`. Running it as just `app` or `main` will not work due to the folder structure.

Run this exact command in your terminal:

```bash
uvicorn interview_app.main:app --reload
```

### 4. Usage

Once the server is running, open your browser and go to:
**[http://127.0.0.1:8000](http://127.0.0.1:8000)**

-   **Home**: Landing page with quick links (scroll to footer).
-   **Dashboard**: Start a new practice session.
-   **Setup**: Select your role (e.g., "Product Manager") and hit **Launch**.
-   **Interview Room**: 
    -   Allow Microphone permssions.
    -   Click "Mic" button to answer questions.
    -   The AI will respond verbally.
    -   Click **Finish Interview** to see your results.
-   **Feedback**: Review your transcript and AI-generated insights.

## 🤝 Contribution
Feel free to fork this project and submit pull requests for new features like:
-   Database integration (PostgreSQL/SQLite) for permanent history.
-   Video recording storage.
-   More complex code execution sandbox.

---
*Built for the Advanced Agentic Coding Challenge.*


.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn interview_app.main:app --reload
