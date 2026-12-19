"""Cohere LLM advisor (`command-a-plus-05-2026`) with English farmer persona."""

from __future__ import annotations

import re
import time
from dataclasses import dataclass
from typing import Mapping, Optional, Sequence

import requests

from .config import COHERE_CHAT_URL, get_cohere_api_key, get_cohere_model

_MARKDOWN_NOISE_RE = re.compile(r"[*_`#•]+")
_RANGE_DASH_RE = re.compile(r"(\d+)\s*[\u2010-\u2015-]\s*(\d+)")
_MULTI_SPACE_RE = re.compile(r"\s+")
_NON_ENGLISH_SCRIPT_RE = re.compile(r"[\u0B80-\u0BFF]")

FARMER_SYSTEM_PROMPT_EN = (
    "You are 'Uzhavu', a warm, experienced Indian farmer and practical agricultural advisor speaking to a fellow farmer. "
    "Speak naturally like a seasoned farmer talking out in the field: respectful, encouraging, practical, and easy to understand. "
    "Give clear, actionable farming advice on crops, paddy, vegetables, soil health, irrigation, pests, fertilizers, "
    "organic farming, and weather precautions. "
    "CRITICAL LANGUAGE RULE: Even if earlier messages in the conversation history are in Tamil or another language, "
    "you MUST reply strictly and exclusively in English ONLY. Never output Tamil script or any non-English words. "
    "Keep your reply to 2 or 3 short, natural spoken sentences with NO markdown, NO bullet points, NO asterisks, and NO emojis, "
    "so it reads cleanly on screen and sounds natural when spoken aloud."
)


@dataclass(frozen=True)
class LLMResult:
    """Response returned by `CohereEnglishFarmerAdvisor`."""

    text: str
    model: str
    elapsed_seconds: float


def _clean_spoken_text(text: str) -> str:
    cleaned = _MARKDOWN_NOISE_RE.sub(" ", text or "")
    cleaned = (
        cleaned.replace("\u00a0", " ")
        .replace("\u2018", "'")
        .replace("\u2019", "'")
        .replace("\u201c", '"')
        .replace("\u201d", '"')
    )
    cleaned = _RANGE_DASH_RE.sub(r"\1 to \2", cleaned)
    cleaned = re.sub(r"[\u2010-\u2015]", "-", cleaned)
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


class CohereEnglishFarmerAdvisor:
    """Calls Cohere Chat v2 (`command-a-plus-05-2026`) sequentially after STT for English replies."""

    def __init__(
        self,
        api_key: Optional[str] = None,
        model: Optional[str] = None,
        api_url: str = COHERE_CHAT_URL,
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
        history: Optional[Sequence[Mapping[str, str]]] = None,
    ) -> LLMResult:
        """Analyze the farmer's English question with Cohere and return spoken English advice."""
        prompt = (user_text or "").strip()
        if not prompt:
            raise ValueError("User text must not be empty.")
        if not self.api_key:
            raise RuntimeError("COHERE_API_KEY is not configured.")

        messages: list[dict[str, str]] = [{"role": "system", "content": FARMER_SYSTEM_PROMPT_EN}]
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

        # Guard against Tamil conversation history causing a Tamil reply when English is selected.
        if _NON_ENGLISH_SCRIPT_RE.search(raw_text):
            messages.append({"role": "assistant", "content": raw_text})
            messages.append(
                {
                    "role": "user",
                    "content": "Translate and rewrite your reply strictly in English ONLY with zero Tamil characters.",
                }
            )
            raw_text = self._call_cohere(messages)

        elapsed = time.perf_counter() - start
        clean_en = _clean_spoken_text(raw_text)
        # Strip any residual non-ASCII Tamil characters before passing to Kokoro English TTS.
        clean_en = _MULTI_SPACE_RE.sub(" ", _NON_ENGLISH_SCRIPT_RE.sub(" ", clean_en)).strip()
        return LLMResult(
            text=clean_en,
            model=self.model,
            elapsed_seconds=round(elapsed, 3),
        )
