This is a **FastAPI** backend for **SEND IT**, a tone-based text rewriting app.

The backend is focused on speed, safety, and clean request handling. It accepts text + tone and returns a rewritten message without ever blocking the UI.

## Getting Started

First, create and activate a virtual environment (optional but recommended), then install dependencies:

```bash
pip install -r requirements.txt```
Run the development server:
uvicorn main:app --reload --port 8000
Open http://127.0.0.1:8000/docs in your browser to explore the API using Swagger UI.
API Endpoints
POST /rewrite
Rewrite a message into a selected social tone.
Request body
{
  "text": "string",
  "tone": "flirty | ragebait | trash talk | block speedrun"
}
Response
{
  "rewritten": "string"
}
Features
Stateless request handling
One request = one rewrite
Prompt-driven tone control
Timeouts to prevent hanging requests
Safe fallbacks so the frontend never crashes
Project Structure
main.py — FastAPI application and routes
requirements.txt — backend dependencies
.env.example — environment variable template
Learn More
FastAPI Documentation: https://fastapi.tiangolo.com
Uvicorn Documentation: https://www.uvicorn.org
Notes
This backend is designed to run independently of the frontend and communicate over HTTP.
