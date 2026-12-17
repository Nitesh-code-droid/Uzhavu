#!/usr/bin/env python3
"""End-to-end verification script for Tamil TTS (Indic-TTS) and Tamil STT (Whisper)."""

from __future__ import annotations

import argparse
from pathlib import Path

from tamil_speech import TamilIndicTTS, TamilSpeechPipeline, TamilWhisperSTT


DEFAULT_TAMIL_TEXT = "நெல் பயிருக்கு பூச்சிக்கொல்லி எப்போது தெளிக்க வேண்டும்? நாளை மழை பெய்ய வாய்ப்பு உள்ளது."


def main() -> None:
    parser = argparse.ArgumentParser(description="Verify Tamil TTS and STT models end-to-end.")
    parser.add_argument("--text", type=str, default=DEFAULT_TAMIL_TEXT, help="Tamil text to synthesize.")
    parser.add_argument("--speaker", type=str, default="female", help="Indic-TTS speaker (e.g. female, male).")
    parser.add_argument("--out", type=Path, default=Path("outputs/test_tamil.wav"), help="Output WAV path for TTS.")
    parser.add_argument("--audio", type=Path, default=None, help="Optional audio file to transcribe with STT.")
    parser.add_argument("--device", type=str, default="auto", help="Whisper device (auto, cpu, mps, cuda:0).")
    parser.add_argument("--skip-stt", action="store_true", help="Only run TTS synthesis.")
    parser.add_argument("--skip-tts", action="store_true", help="Only run STT transcription.")
    args = parser.parse_args()

    if args.skip_stt and args.skip_tts:
        raise SystemExit("Nothing to run: both --skip-stt and --skip-tts were set.")

    if not args.skip_tts and not args.skip_stt and args.audio is None:
        pipeline = TamilSpeechPipeline(stt_device=args.device, default_speaker=args.speaker)
        print("1) Synthesizing Tamil speech (Indic-TTS FastPitch + HiFi-GAN)...")
        wav_path = pipeline.tts.synthesize_to_file(args.text, args.out, speaker=args.speaker)
        print(f"   Saved audio: {wav_path} (sr={pipeline.tts.sample_rate} Hz, speakers={pipeline.tts.available_speakers})")

        print("2) Transcribing generated Tamil speech (Whisper vasista22/whisper-tamil-large-v2)...")
        result = pipeline.speech_to_text(wav_path)
        print(f"   Input text      : {args.text}")
        print(f"   Transcribed text: {result.text}")
        print(f"   Duration: {result.duration_seconds}s | Inference: {result.elapsed_seconds}s | Device: {result.device}")
        return

    if not args.skip_tts:
        tts = TamilIndicTTS(default_speaker=args.speaker)
        wav_path = tts.synthesize_to_file(args.text, args.out, speaker=args.speaker)
        print(f"Saved TTS audio: {wav_path} (sr={tts.sample_rate} Hz, speakers={tts.available_speakers})")

    if not args.skip_stt:
        audio_path = args.audio if args.audio is not None else args.out
        stt = TamilWhisperSTT(device=args.device)
        result = stt.transcribe(audio_path)
        print(f"Transcribed text: {result.text}")
        print(f"Duration: {result.duration_seconds}s | Inference: {result.elapsed_seconds}s | Device: {result.device}")


if __name__ == "__main__":
    main()
