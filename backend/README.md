# SEND IT — Backend

FastAPI service that rewrites text into different social tones.

## Endpoint

POST /rewrite  
Input:
{
  "text": "string",
  "tone": "flirty | ragebait | trash talk | block speedrun"
}

Output:
{
  "rewritten": "string"
}

## Notes
- Stateless
- One request = one rewrite
- Safe fallbacks
- Timeouts to avoid UI freeze

## Run
uvicorn main:app --reload --port 8000
