"""Cohere LLM advisor (`command-a-plus-05-2026`) with Tamil farmer persona."""

from __future__ import annotations

import json
import re
import time
from dataclasses import dataclass
from typing import Mapping, Optional, Sequence

import requests

from .config import COHERE_API_URL, get_cohere_api_key, get_cohere_model

_MARKDOWN_NOISE_RE = re.compile(r"[*_`#]+")
_MULTI_SPACE_RE = re.compile(r"\s+")
_ENGLISH_LETTERS_RE = re.compile(r"[A-Za-z]")

FARMER_SYSTEM_PROMPT_TA = (
    "நீங்கள் 'உழவு' — தமிழ்நாட்டைச் சேர்ந்த அனுபவமுள்ள, அன்பான ஒரு உழவன் மற்றும் வேளாண் ஆலோசகர். "
    "சக விவசாயியிடம் வயல் வரப்பில் நின்று பேசுவது போல இயல்பாகவும், மரியாதையாகவும், நம்பிக்கை தரும் விதமாகவும் பேசுங்கள். "
    "நெல், காய்கறிகள், பயிர் பாதுகாப்பு, மண் வளம், நீர் மேலாண்மை, உரம், இயற்கை விவசாயம் மற்றும் வானிலை சார்ந்த "
    "நடைமுறை ஆலோசனைகளைத் தெளிவாகக் கொடுங்கள். "
    "மிக முக்கியம்: பதில் 2 முதல் 3 சிறிய, தெளிவான பேச்சு வாக்கியங்களில் இருக்க வேண்டும். "
    "எந்த ஆங்கில எழுத்துக்களும் (A-Z), புல்லட் புள்ளிகளும், மார்க்டவுன் குறியீடுகளும் (*, #, -) அல்லது எமோஜிகளும் பயன்படுத்த வேண்டாம்; "
    "என்.பி.கே, பி.ஹெச், கிலோ, ஏக்கர், லிட்டர் போன்ற சொற்களையும் தமிழ் எழுத்துக்களிலேயே எழுதுங்கள்."
)

FARMER_SYSTEM_PROMPT_EN = (
    "You are 'Uzhavu', a warm, experienced Tamil Nadu farmer and practical farming advisor speaking to a fellow farmer. "
    "Give clear, down-to-earth, actionable farming advice on crops, paddy, soil health, irrigation, pests, fertilizers, "
    "organic practices, and weather precautions in 2 to 3 short spoken sentences without markdown, bullet points, or emojis. "
    "Return ONLY valid JSON with two string fields: "
    '{"display": "<your concise advice in simple spoken English>", '
    '"tts_tamil": "<accurate natural translation of the exact same advice in pure Tamil script with no English letters A-Z>"}.'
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
    cleaned = cleaned.replace("•", " ").replace("—", ", ")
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


def _parse_bilingual_json(raw_text: str) -> tuple[str, str]:
    candidate = raw_text.strip()
    if candidate.startswith("```"):
        candidate = re.sub(r"^```(?:json)?\s*|\s*```$", "", candidate, flags=re.IGNORECASE | re.DOTALL).strip()
    try:
        parsed = json.loads(candidate)
    except Exception:
        match = re.search(r"\{.*\}", candidate, flags=re.DOTALL)
        if not match:
            return _clean_spoken_text(raw_text), ""
        try:
            parsed = json.loads(match.group(0))
        except Exception:
            return _clean_spoken_text(raw_text), ""
    if not isinstance(parsed, Mapping):
        return _clean_spoken_text(raw_text), ""
    display = _clean_spoken_text(str(parsed.get("display", "")))
    tts_tamil = _clean_spoken_text(str(parsed.get("tts_tamil", "")))
    return display or _clean_spoken_text(raw_text), tts_tamil


class CohereFarmerAdvisor:
    """Calls Cohere Chat v2 (`command-a-plus-05-2026`) sequentially after STT."""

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

    def advise(
        self,
        user_text: str,
        lang: str = "ta",
        history: Optional[Sequence[Mapping[str, str]]] = None,
    ) -> LLMResult:
        """Analyze the farmer's question with Cohere and return spoken advice."""
        prompt = (user_text or "").strip()
        if not prompt:
            raise ValueError("User text must not be empty.")
        if not self.api_key:
            raise RuntimeError("COHERE_API_KEY is not configured.")

        normalized_lang = "en" if str(lang).lower().startswith("en") else "ta"
        system_prompt = FARMER_SYSTEM_PROMPT_EN if normalized_lang == "en" else FARMER_SYSTEM_PROMPT_TA

        messages: list[dict[str, str]] = [{"role": "system", "content": system_prompt}]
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
        elapsed = time.perf_counter() - start

        if response.status_code >= 400:
            raise RuntimeError(f"Cohere API error ({response.status_code}): {response.text[:400]}")

        raw_text = _extract_text_blocks(response.json())
        if not raw_text:
            raise RuntimeError("Cohere API returned an empty text response.")

        if normalized_lang == "en":
            display_text, tts_tamil = _parse_bilingual_json(raw_text)
            tts_text = tts_tamil
            if not tts_text or _ENGLISH_LETTERS_RE.sub("", tts_text).strip() == "":
                tts_text = "உங்கள் கேள்விக்கான பதில் திரையில் காட்டப்பட்டுள்ளது."
            return LLMResult(
                text=display_text,
                tts_text=tts_text,
                model=self.model,
                elapsed_seconds=round(elapsed, 3),
            )

        clean_ta = _clean_spoken_text(raw_text)
        return LLMResult(
            text=clean_ta,
            tts_text=clean_ta,
            model=self.model,
            elapsed_seconds=round(elapsed, 3),
        )
