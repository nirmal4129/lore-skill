"""Extract exact duration and word-level timestamps (or phrase boundaries) from voiceover audio."""

import argparse
import json
import os
from pathlib import Path
import re
import subprocess
import sys


def _reexec_venv_if_needed() -> None:
    """If faster_whisper is missing in system Python, transparently re-exec a workspace venv that has it."""
    if os.environ.get("LORE_NO_REEXEC"):
        return
    try:
        import faster_whisper  # noqa: F401
        return
    except ImportError:
        pass
    candidates = [
        Path.home() / ".venv" / "bin" / "python",
        Path.cwd() / ".venv" / "bin" / "python",
        Path.cwd() / "venv" / "bin" / "python",
    ]
    for cand in candidates:
        if cand.exists() and Path(sys.executable) != cand:
            probe = subprocess.run([str(cand), "-c", "import faster_whisper"], capture_output=True)
            if probe.returncode == 0:
                env = dict(os.environ, LORE_NO_REEXEC="1")
                os.execve(str(cand), [str(cand), *sys.argv], env)


def probe_duration(audio_path: Path) -> float:
    out = subprocess.check_output(
        ["ffprobe", "-v", "quiet", "-print_format", "json", "-show_format", str(audio_path)],
        text=True,
    )
    return float(json.loads(out)["format"]["duration"])


def align_with_faster_whisper(audio_path: Path, model_size: str = "small") -> list[dict]:
    from faster_whisper import WhisperModel  # type: ignore
    import numpy as np  # type: ignore

    pcm = subprocess.check_output(
        ["ffmpeg", "-v", "error", "-i", str(audio_path), "-ac", "1", "-ar", "16000", "-f", "f32le", "-"]
    )
    audio_np = np.frombuffer(pcm, dtype=np.float32)
    model = WhisperModel(model_size, device="cpu", compute_type="int8")
    segments, _ = model.transcribe(audio_np, word_timestamps=True)
    words = []
    for seg in segments:
        for w in seg.words or []:
            words.append({"w": w.word.strip(), "s": round(w.start, 3), "e": round(w.end, 3)})
    return words


def detect_pauses_ffmpeg(audio_path: Path, noise_db: str = "-34dB", min_dur: float = 0.22) -> list[dict]:
    out = subprocess.check_output(
        [
            "ffmpeg", "-i", str(audio_path),
            "-af", f"silencedetect=noise={noise_db}:d={min_dur}",
            "-f", "null", "-",
        ],
        stderr=subprocess.STDOUT,
        text=True,
    )
    starts = [float(m.group(1)) for m in re.finditer(r"silence_start:\s*([0-9.]+)", out)]
    ends = [float(m.group(1)) for m in re.finditer(r"silence_end:\s*([0-9.]+)", out)]
    return [{"start": s, "end": e} for s, e in zip(starts, ends)]


def align_sentences_to_pauses(script_path: Path, audio_path: Path, dur: float, pauses: list[dict]) -> list[dict]:
    """Proportional sentence-boundary aligner snapped to nearest ffmpeg silencedetect pause gaps."""
    para = " ".join(p.strip() for p in script_path.read_text().splitlines() if p.strip())
    sents = [s.strip() for s in re.split(r"(?<=[.!?\"”])\s+(?=[A-Z\"“])", para) if s.strip()]
    if not sents:
        return []
    gaps = [(p["start"] + p["end"]) * 0.5 for p in pauses]
    speech_start = pauses[0]["end"] if (pauses and pauses[0]["start"] < 0.05) else 0.0
    speech_end = pauses[-1]["start"] if (pauses and pauses[-1]["end"] > dur - 3.0) else dur
    span = max(0.5, speech_end - speech_start)
    weights = [max(1, len(s.split())) for s in sents]
    tot = sum(weights)
    cum = 0
    bounds = [speech_start]
    for w in weights[:-1]:
        cum += w
        est = speech_start + span * cum / tot
        near = min(gaps, key=lambda g: abs(g - est)) if gaps else est
        bounds.append(near if (abs(near - est) < 2.0 and near > bounds[-1] + 0.5) else est)
    bounds.append(dur)
    return [{"t0": round(bounds[i], 2), "t1": round(bounds[i + 1], 2), "text": sents[i]} for i in range(len(sents))]


def main() -> None:
    _reexec_venv_if_needed()
    ap = argparse.ArgumentParser(description="Analyze voiceover duration and word/pause timestamps.")
    ap.add_argument("--audio", type=Path, required=True)
    ap.add_argument("--script", type=Path, default=None, help="Optional script.txt for sentence-level pause alignment.")
    ap.add_argument("--out", type=Path, default=Path("data/words.json"))
    ap.add_argument("--model", default="small")
    args = ap.parse_args()

    dur = probe_duration(args.audio)
    pauses = detect_pauses_ffmpeg(args.audio)
    sentences = align_sentences_to_pauses(args.script, args.audio, dur, pauses) if (args.script and args.script.exists()) else []
    method = "faster-whisper"
    words: list[dict] = []
    try:
        words = align_with_faster_whisper(args.audio, args.model)
    except ImportError:
        method = "ffmpeg-silencedetect-only (install faster-whisper for millisecond word alignment)"

    payload = {
        "audio": str(args.audio),
        "duration_sec": round(dur, 3),
        "alignment_method": method,
        "pauses": pauses,
        "sentences": sentences,
        "words": words,
    }
    args.out.parent.mkdir(parents=True, exist_ok=True)
    args.out.write_text(json.dumps(payload, indent=2))
    print(f"Analyzed {args.audio} ({dur:.2f}s) via {method}; {len(words)} words, {len(pauses)} pauses -> {args.out}")


if __name__ == "__main__":
    main()
