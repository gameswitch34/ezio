
import os
import time
import hmac
import hashlib
import base64
 

from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException, Header, Request
from fastapi.middleware.cors import CORSMiddleware
from openai import OpenAI
from pydantic import BaseModel
from slowapi import Limiter, _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded
from slowapi.util import get_remote_address

load_dotenv()

app = FastAPI(title="EZIO AI API")

limiter = Limiter(key_func=get_remote_address)
app.state.limiter = limiter
app.add_exception_handler(
    RateLimitExceeded,
    _rate_limit_exceeded_handler
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=False,
    allow_methods=["GET", "POST"],
    allow_headers=["*"],
)

api_key = os.getenv("GROQ_API_KEY")
access_code = os.getenv("EZIO_ACCESS_CODE")
token_secret = os.getenv("EZIO_TOKEN_SECRET")

if not api_key:
    raise RuntimeError("GROQ_API_KEY is missing from .env")

if not access_code:
    raise RuntimeError("EZIO_ACCESS_CODE is missing from .env")

if not token_secret:
    raise RuntimeError("EZIO_TOKEN_SECRET is missing from .env")

client = OpenAI(
    api_key=api_key,
    base_url="https://api.groq.com/openai/v1"
)


class LoginRequest(BaseModel):
    access_code: str


class ChatRequest(BaseModel):
    messages: list[dict[str, str]]


def create_token():
    expires = int(time.time()) + (7 * 24 * 60 * 60)
    payload = str(expires)

    signature = hmac.new(
        token_secret.encode(),
        payload.encode(),
        hashlib.sha256
    ).hexdigest()

    token_data = f"{payload}.{signature}"

    return base64.urlsafe_b64encode(
        token_data.encode()
    ).decode()


def verify_token(token):
    try:
        token_data = base64.urlsafe_b64decode(
            token.encode()
        ).decode()

        expires, signature = token_data.split(".", 1)

        if int(expires) < int(time.time()):
            return False

        expected_signature = hmac.new(
            token_secret.encode(),
            expires.encode(),
            hashlib.sha256
        ).hexdigest()

        return hmac.compare_digest(
            signature,
            expected_signature
        )

    except Exception:
        return False


@app.get("/")
def home():
    return {"message": "EZIO API is running!"}


@app.post("/login")
@limiter.limit("5/minute")
def login(request: Request, credentials: LoginRequest):

    if not hmac.compare_digest(
        credentials.access_code,
        access_code
    ):
        raise HTTPException(
            status_code=401,
            detail="Incorrect access code"
        )

    return {
        "token": create_token(),
        "message": "Access granted"
    }


@app.post("/chat")
def chat(
    request: ChatRequest,
    authorization: str | None = Header(default=None)
):

    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(
            status_code=401,
            detail="Private access required"
        )

    token = authorization[7:]

    if not verify_token(token):
        raise HTTPException(
            status_code=401,
            detail="Your session has expired. Please log in again."
        )

    try:
        response = client.chat.completions.create(
            model="openai/gpt-oss-20b",
            messages=request.messages,
        )

        return {
            "reply": response.choices[0].message.content
        }

    except Exception:
        raise HTTPException(
            status_code=502,
            detail="EZIO could not get a response from its AI service."
        )
if __name__ == "__main__":
    import uvicorn

    uvicorn.run(
        app,
        host="0.0.0.0",
        port=int(os.environ.get("PORT", 8000))
    )