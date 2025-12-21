from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from dotenv import load_dotenv
import os
import asyncio
from openai import OpenAI

# Load .env in the backend folder (safe even if missing)
load_dotenv()

app = FastAPI()

# CORS (keep permissive for local dev)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ---- OpenAI client (DO NOT crash if missing key) ----
API_KEY = os.getenv("OPENAI_API_KEY", "").strip()
client = OpenAI(api_key=API_KEY) if API_KEY else None

MODEL = "gpt-4o-mini"


class RewriteRequest(BaseModel):
    text: str
    tone: str


class PerceptionRequest(BaseModel):
    text: str


TONE_RULES = {
    "flirty": """
You are playful, confident, teasing, and smooth.
Sound human and charming.
""",
    "ragebait": """
You are intentionally annoying and provocative.
Say something that makes the reader want to reply.
Be subtle but irritating.
""",
    "trash talk": """
You are dismissive, mocking, and disrespectful.
Not friendly.
Not polite.
No slurs.
Make it sting.
""",
    "block speedrun": """
You want this conversation to END immediately.
Be cold, short, and final.
No follow-up energy.
""",
}

EXAMPLES = {
    "trash talk": """
Input: what's good?
Output: Relax, you’re not that important.
""",
    "block speedrun": """
Input: hey
Output: Not interested.
""",
    "ragebait": """
Input: what's up
Output: That’s really what you decided to say?
""",
}


def build_prompt(user_text: str, tone: str) -> str:
    tone = (tone or "").strip().lower()
    tone_block = TONE_RULES.get(tone, "")
    example_block = EXAMPLES.get(tone, "")

    rules = """
RULES:
- NEVER repeat the input text.
- ALWAYS rewrite it completely.
- Output ONE message only.
- No explanations.
- No quotes.
- Keep the same intent/meaning, but rephrase fully.
- Keep roughly similar length unless the tone demands shorter.
"""

    # Add a small anti-echo instruction: avoid reusing distinctive words.
    anti_echo = """
Extra rule: Avoid copying any uncommon words/phrases from the input. Reword aggressively.
"""

    return f"""
You are a text rewriting engine.

Tone target: {tone}

{tone_block}

{rules}
{anti_echo}

Example (if relevant):
{example_block}

Now rewrite this input (do NOT repeat it):
{user_text}
""".strip()


async def call_openai_rewrite(text: str, tone: str) -> str:
    if client is None:
        # Friendly message if key not loaded
        return "⚠️ Backend missing OPENAI_API_KEY. Add it to .env and restart."

    prompt = build_prompt(text, tone)

    # Run blocking OpenAI call in a thread + protect with timeout
    def _do():
        resp = client.chat.completions.create(
            model=MODEL,
            messages=[
                {"role": "system", "content": "Return only the rewritten message. No extra text."},
                {"role": "user", "content": prompt},
            ],
            temperature=0.95,
        )
        return (resp.choices[0].message.content or "").strip()

    try:
        out = await asyncio.wait_for(asyncio.to_thread(_do), timeout=12)
        if not out:
            return "⚠️ Couldn't rewrite. Try again."
        # final guard: if model echoes input, force a fallback
        if out.strip().lower() == text.strip().lower():
            return "⚠️ Couldn't rewrite. Try again."
        return out
    except asyncio.TimeoutError:
        return "⚠️ Rewrite timed out. Try again."
    except Exception:
        # Keep UI safe; don't leak internals
        return "⚠️ Couldn't rewrite. Try again."


@app.get("/")
def root():
    return {"ok": True}


@app.post("/rewrite")
async def rewrite(req: RewriteRequest):
    text = (req.text or "").strip()
    tone = (req.tone or "").strip()

    if not text:
        return {"rewritten": "⚠️ Type something first."}
    if not tone:
        return {"rewritten": "⚠️ Pick a vibe first."}

    rewritten = await call_openai_rewrite(text, tone)
    return {"rewritten": rewritten}


# You said you're turning perception OFF for now — keeping route optional (safe)
@app.post("/perception")
async def perception(req: PerceptionRequest):
    return {"perception": "off"}
