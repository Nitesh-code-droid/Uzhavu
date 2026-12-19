"""Cohere LLM advisor (`command-a-plus-05-2026`) with Tamil farmer persona."""

from __future__ import annotations

import re
import time
from dataclasses import dataclass
from typing import Mapping, Optional, Sequence

import requests

from .config import COHERE_API_URL, get_cohere_api_key, get_cohere_model

_MARKDOWN_NOISE_RE = re.compile(r"[*_`#•]+")
_MULTI_SPACE_RE = re.compile(r"\s+")
_TAMIL_CHAR_RE = re.compile(r"[\u0B80-\u0BFF]")
_ASCII_LETTERS_RE = re.compile(r"[A-Za-z]+")

FARMER_SYSTEM_PROMPT_TA = (
    "நீங்கள் 'உழவு', தமிழ்நாட்டைச் சேர்ந்த அனுபவமுள்ள, அன்பான உழவர் மற்றும் வேளாண் ஆலோசகர். "
    "சக விவசாயியிடம் வயல் வரப்பில் நின்று பேசுவது போல இயல்பான, எளிமையான பேச்சுத் தமிழில் மரியாதையுடன் பேசுங்கள். "
    "நெல், காய்கறிகள், பயிர் பாதுகாப்பு, வேப்பெண்ணெய், இயற்கை உரம், மண் வளம், நீர் மேலாண்மை மற்றும் மழைக்காலப் பாதுகாப்பு "
    "குறித்து நடைமுறை ஆலோசனைகளைத் தெளிவாகக் கொடுங்கள். "
    "மிக முக்கிய விதி: முந்தைய உரையாடல் ஆங்கிலத்தில் இருந்தாலும் சரி, கேள்வியில் ஆங்கிலச் சொற்கள் இருந்தாலும் சரி, "
    "நீங்கள் எப்போதும் இயல்பான, சரியான தமிழ் எழுத்துக்களில் மட்டுமே பதில் அளிக்க வேண்டும். "
    "பதில் 2 முதல் 3 சிறிய வாக்கியங்களில் மட்டுமே இருக்க வேண்டும். "
    "புதிய செயற்கைச் சொற்கள் உருவாக்காமல் எளிய, வழக்கமான தமிழ் வேளாண் சொற்களைப் பயன்படுத்துங்கள். "
    "ஆங்கில எழுத்துக்கள், புல்லட் புள்ளிகள், மார்க்டவுன் குறியீடுகள் அல்லது எமோஜிகள் பயன்படுத்த வேண்டாம்; "
    "அளவுகளை கிலோ, ஏக்கர், லிட்டர், சதவீதம், நாட்கள் எனத் தமிழிலேயே எழுதுங்கள்."
)


@dataclass(frozen=True)
class LLMResult:
    """Response returned by `CohereFarmerAdvisor`."""

    text: str
    tts_text: str
    model: str
    elapsed_seconds: float


def _clean_spoken_text(text: str) -> str:
    cleaned = _MARKDOWN_NOISE_RE.sub(" ", text or "")
    cleaned = cleaned.replace("—", ", ").replace("–", " முதல் ")
    return _MULTI_SPACE_RE.sub(" ", cleaned).strip()


def _extract_text_blocks(payload: Mapping[str, object]) -> str:
    message = payload.get("message")
    if not isinstance(message, Mapping):
        return ""
    content = message.get("content")
    if isinstance(content, str):
        return content.strip()
    if not isinstance(content, list):
        return ""
    parts = []
    for block in content:
        if isinstance(block, Mapping) and block.get("type") == "text":
            text = block.get("text")
            if isinstance(text, str) and text.strip():
                parts.append(text.strip())
    return "\n".join(parts).strip()


class CohereFarmerAdvisor:
    """Calls Cohere Chat v2 (`command-a-plus-05-2026`) sequentially after STT for Tamil replies."""

    def __init__(
        self,
        api_key: Optional[str] = None,
        model: Optional[str] = None,
        api_url: str = COHERE_API_URL,
        timeout_seconds: float = 45.0,
    ) -> None:
        self._explicit_api_key = api_key
        self._explicit_model = model
        self.api_url = api_url
        self.timeout_seconds = timeout_seconds

    @property
    def api_key(self) -> str:
        return (self._explicit_api_key if self._explicit_api_key is not None else get_cohere_api_key()).strip()

    @property
    def model(self) -> str:
        return (self._explicit_model if self._explicit_model is not None else get_cohere_model()).strip()

    @property
    def is_configured(self) -> bool:
        return bool(self.api_key)

    def _call_cohere(self, messages: list[dict[str, str]]) -> str:
        try:
            response = requests.post(
                self.api_url,
                headers={
                    "Authorization": f"Bearer {self.api_key}",
                    "Content-Type": "application/json",
                },
                json={
                    "model": self.model,
                    "messages": messages,
                },
                timeout=self.timeout_seconds,
            )
        except requests.RequestException as exc:
            raise RuntimeError(f"Failed to reach Cohere API: {exc}") from exc

        if response.status_code >= 400:
            raise RuntimeError(f"Cohere API error ({response.status_code}): {response.text[:400]}")

        raw_text = _extract_text_blocks(response.json())
        if not raw_text:
            raise RuntimeError("Cohere API returned an empty text response.")
        return raw_text

    def advise(
        self,
        user_text: str,
        lang: str = "ta",
        history: Optional[Sequence[Mapping[str, str]]] = None,
    ) -> LLMResult:
        """Analyze the farmer's question with Cohere and return natural spoken Tamil advice."""
        prompt = (user_text or "").strip()
        if not prompt:
            raise ValueError("User text must not be empty.")
        if not self.api_key:
            raise RuntimeError("COHERE_API_KEY is not configured.")

        messages: list[dict[str, str]] = [{"role": "system", "content": FARMER_SYSTEM_PROMPT_TA}]
        if history:
            for item in list(history)[-8:]:
                role = item.get("role", "user")
                if role not in ("user", "assistant"):
                    continue
                content = (item.get("text") or item.get("content") or "").strip()
                if content:
                    messages.append({"role": role, "content": content})
        messages.append({"role": "user", "content": prompt})

        start = time.perf_counter()
        raw_text = self._call_cohere(messages)

        # Guard against mixed-language history causing an English reply in Tamil mode.
        if not _TAMIL_CHAR_RE.search(raw_text):
            messages.append({"role": "assistant", "content": raw_text})
            messages.append(
                {
                    "role": "user",
                    "content": "இந்த பதிலை எளிய, இயல்பான தமிழில் மட்டுமே எழுதுங்கள். ஆங்கில எழுத்துக்கள் வேண்டாம்.",
                }
            )
            raw_text = self._call_cohere(messages)

        elapsed = time.perf_counter() - start
        clean_ta = _clean_spoken_text(raw_text)
        tts_safe = _MULTI_SPACE_RE.sub(" ", _ASCII_LETTERS_RE.sub(" ", clean_ta)).strip()
        return LLMResult(
            text=clean_ta,
            tts_text=tts_safe or clean_ta,
            model=self.model,
            elapsed_seconds=round(elapsed, 3),
        )
