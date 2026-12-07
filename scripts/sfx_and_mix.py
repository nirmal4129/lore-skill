"""Generate Borninlore-style SFX bank (with Linnea CC0 reuse) and mix VO + SFX + BGM to -14 LUFS."""

import argparse
import json
import math
from pathlib import Path
import random
import shutil
import struct
import subprocess
import wave

SR = 44100
LINNEA_SFX_DIR = Path("/home/nirmal/.local/share/linnea/library/sfx")


def _write_mono_wav(path: Path, samples: list[float]) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    with wave.open(str(path), "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        buf = bytearray()
        for s in samples:
            val = max(-0.98, min(0.98, s))
            buf += struct.pack("<h", int(val * 32767))
        wf.writeframes(buf)


def generate_lore_sfx_bank(sfx_dir: Path) -> dict[str, Path]:
    """Ensure all core Borninlore SFX exist (synthesized + Linnea CC0 copy when available)."""
    sfx_dir.mkdir(parents=True, exist_ok=True)
    rng = random.Random(101)
    files: dict[str, Path] = {}

    # Copy high-quality CC0 sounds from Linnea library if installed
    cc0_map = {
        "deep_boom.wav": "cc0-deep-boom.wav",
        "paper_flip.wav": "cc0-paper-flip.wav",
        "paper_riffle.wav": "cc0-paper-riffle.wav",
        "rew_glitch.wav": "cc0-glitch-hit.wav",
        "whoosh_reverse.wav": "cc0-whoosh-reverse.wav",
        "dark_sting.wav": "cc0-dark-sting.wav",
        "error_beep.wav": "cc0-error-beep.wav",
        "tada.wav": "cc0-tada.wav",
        "piano_sting.wav": "cc0-piano-sting.wav",
        "riser_short.wav": "cc0-riser-short.wav",
        "vinyl_scratch.wav": "cc0-vinyl-scratch.wav",
        "whip_crack.wav": "cc0-whip-crack.wav",
        "glass_break.wav": "cc0-glass-break.wav",
    }
    for out_name, src_name in cc0_map.items():
        src = LINNEA_SFX_DIR / src_name
        dst = sfx_dir / out_name
        if src.exists() and not dst.exists():
            shutil.copy2(src, dst)
            files[out_name] = dst

    # 1. pop.wav — dashed outline vanish / speech bubble pop (95 ms)
    n = int(0.095 * SR)
    pop, phase = [], 0.0
    for i in range(n):
        t, u = i / SR, i / n
        freq = 185.0 - 70.0 * (u ** 0.6)
        phase += math.tau * freq / SR
        env = math.sin(min(1.0, t / 0.005) * math.pi * 0.5) * math.exp(-u * 6.5)
        pop.append((0.8 * math.sin(phase) + 0.2 * math.sin(phase * 2.0)) * env * 0.85)
    _write_mono_wav(sfx_dir / "pop.wav", pop)
    files["pop.wav"] = sfx_dir / "pop.wav"

    # 2. tick.wav — UI / typewriter / date stamp (55 ms)
    n = int(0.055 * SR)
    tick = []
    for i in range(n):
        t, u = i / SR, i / n
        env = math.sin(min(1.0, t / 0.002) * math.pi * 0.5) * math.exp(-u * 10.5)
        tick.append((0.65 * math.sin(math.tau * 1180 * t) + 0.35 * math.sin(math.tau * 2360 * t)) * env * 0.75)
    _write_mono_wav(sfx_dir / "tick.wav", tick)
    files["tick.wav"] = sfx_dir / "tick.wav"

    # 3. stamp_thud.wav — heavy red stamp / dossier slam (190 ms)
    n = int(0.190 * SR)
    thud, phase = [], 0.0
    for i in range(n):
        t, u = i / SR, i / n
        freq = 145.0 * math.exp(-u * 5.2) + 48.0
        phase += math.tau * freq / SR
        env = math.sin(min(1.0, t / 0.003) * math.pi * 0.5) * math.exp(-u * 7.5)
        click = rng.uniform(-0.3, 0.3) * math.exp(-u * 28.0)
        thud.append((math.sin(phase) + click) * env * 0.90)
    _write_mono_wav(sfx_dir / "stamp_thud.wav", thud)
    files["stamp_thud.wav"] = sfx_dir / "stamp_thud.wav"

    # 4. marker_scribble.wav — red marker underline / X cross-out (210 ms)
    n = int(0.210 * SR)
    marker, lp = [], 0.0
    for i in range(n):
        u = i / n
        env = (math.sin(math.pi * u) ** 1.3) * (0.7 + 0.3 * math.sin(u * 22.0))
        noise = rng.uniform(-1.0, 1.0)
        lp = lp + 0.32 * (noise - lp)
        marker.append((noise - lp) * env * 0.65)
    _write_mono_wav(sfx_dir / "marker_scribble.wav", marker)
    files["marker_scribble.wav"] = sfx_dir / "marker_scribble.wav"

    # 5. whoosh.wav — scene / camera sweep (320 ms)
    n = int(0.320 * SR)
    whoosh, lp = [], 0.0
    for i in range(n):
        u = i / n
        env = (math.sin(math.pi * u) ** 1.6) * (1.0 - 0.25 * u)
        alpha = 0.04 + 0.15 * math.sin(math.pi * u)
        lp = lp + alpha * (rng.uniform(-1.0, 1.0) - lp)
        whoosh.append(lp * env * 1.15)
    _write_mono_wav(sfx_dir / "whoosh.wav", whoosh)
    files["whoosh.wav"] = sfx_dir / "whoosh.wav"

    # 6. rew_screech.wav — VHS tape rewind sound if no CC0 glitch used (700 ms)
    n = int(0.700 * SR)
    rew, phase = [], 0.0
    for i in range(n):
        u = i / n
        freq = 320.0 + 780.0 * math.sin(math.pi * u) + 120.0 * math.sin(u * 48.0)
        phase += math.tau * freq / SR
        env = math.sin(math.pi * u) ** 0.7
        hiss = rng.uniform(-0.25, 0.25)
        rew.append((0.45 * math.sin(phase) + hiss) * env * 0.75)
    _write_mono_wav(sfx_dir / "rew_screech.wav", rew)
    files["rew_screech.wav"] = sfx_dir / "rew_screech.wav"

    # 7. keyboard_type.wav — rapid mechanical keyboard burst for editing/coding beats (900 ms)
    n = int(0.900 * SR)
    kbd = [0.0] * n
    for k in range(11):
        start_i = int((0.02 + k * 0.078 + (rng.random() - 0.5) * 0.015) * SR)
        cl_n = int(0.032 * SR)
        f_base = 820.0 + (k % 4) * 140.0
        for j in range(cl_n):
            if start_i + j >= n:
                break
            u = j / cl_n
            env = math.exp(-u * 14.0)
            click = (0.55 * math.sin(math.tau * f_base * (j / SR)) + 0.45 * rng.uniform(-1.0, 1.0)) * env * 0.65
            kbd[start_i + j] += click
    _write_mono_wav(sfx_dir / "keyboard_type.wav", kbd)
    files["keyboard_type.wav"] = sfx_dir / "keyboard_type.wav"

    # 8. camera_click.wav — crisp REC tally / camera shutter snap (110 ms)
    n = int(0.110 * SR)
    cam = []
    for i in range(n):
        t, u = i / SR, i / n
        env1 = math.exp(-u * 26.0)
        env2 = math.exp(-max(0.0, u - 0.35) * 24.0) if u > 0.35 else 0.0
        s = (0.7 * math.sin(math.tau * 1650 * t) + 0.3 * rng.uniform(-1, 1)) * (env1 + 0.8 * env2) * 0.8
        cam.append(s)
    _write_mono_wav(sfx_dir / "camera_click.wav", cam)
    files["camera_click.wav"] = sfx_dir / "camera_click.wav"

    # 9. ding.wav — star rating / checklist check chime (550 ms)
    n = int(0.550 * SR)
    ding = []
    for i in range(n):
        t, u = i / SR, i / n
        env = math.sin(min(1.0, t / 0.002) * math.pi * 0.5) * math.exp(-u * 6.0)
        ding.append((0.65 * math.sin(math.tau * 1320 * t) + 0.35 * math.sin(math.tau * 1980 * t)) * env * 0.55)
    _write_mono_wav(sfx_dir / "ding.wav", ding)
    files["ding.wav"] = sfx_dir / "ding.wav"

    # 10. coins.wav — cascading counter / payout chime (900 ms)
    n = int(0.900 * SR)
    coins = [0.0] * n
    for k in range(8):
        s_i = int(k * 0.085 * SR)
        fr = 2400.0 + (k * 230.0) % 1600.0
        cn = int(0.140 * SR)
        for j in range(cn):
            if s_i + j >= n:
                break
            env = math.exp(-(j / cn) * 5.0)
            coins[s_i + j] += 0.35 * math.sin(math.tau * fr * (j / SR)) * env
    _write_mono_wav(sfx_dir / "coins.wav", coins)
    files["coins.wav"] = sfx_dir / "coins.wav"

    # 11. room_tone.wav — subtle warm ambience bed (4.0 s loopable)
    n = int(4.0 * SR)
    rt, lp = [], 0.0
    for i in range(n):
        lp = lp + 0.015 * (rng.uniform(-1.0, 1.0) - lp)
        rt.append(lp * 0.12)
    _write_mono_wav(sfx_dir / "room_tone.wav", rt)
    files["room_tone.wav"] = sfx_dir / "room_tone.wav"

    # 12. step_foley.wav — crisp shoe/footstep tap (60 ms, Lemo-Opuscar style)
    n = int(0.060 * SR)
    step = []
    for i in range(n):
        t, u = i / SR, i / n
        env = math.exp(-u * 14.0)
        s = (0.55 * math.sin(math.tau * 2100 * t) * math.exp(-u * 10.0) + 0.45 * rng.uniform(-1, 1)) * env * 0.6
        step.append(s)
    _write_mono_wav(sfx_dir / "step_foley.wav", step)
    files["step_foley.wav"] = sfx_dir / "step_foley.wav"

    # 13. quindar_beep.wav — NASA/HUD 2525 Hz telemetry lock pip (220 ms)
    n = int(0.220 * SR)
    qdr = []
    fade = min(200, n // 4)
    for i in range(n):
        w = min(1.0, i / fade, (n - 1 - i) / fade)
        qdr.append(math.sin(math.tau * 2525 * (i / SR)) * w * 0.48)
    _write_mono_wav(sfx_dir / "quindar_beep.wav", qdr)
    files["quindar_beep.wav"] = sfx_dir / "quindar_beep.wav"

    # 14. rumble_bed.wav — low dramatic buildup swell (1.4 s)
    n = int(1.400 * SR)
    rb, lp_r = [], 0.0
    for i in range(n):
        u = i / n
        lp_r = lp_r + 0.03 * (rng.uniform(-1.0, 1.0) - lp_r)
        env = math.sin(math.pi * u) ** 1.5
        rb.append((lp_r * 1.4 + 0.35 * math.sin(math.tau * 48 * (i / SR))) * env * 0.65)
    _write_mono_wav(sfx_dir / "rumble_bed.wav", rb)
    files["rumble_bed.wav"] = sfx_dir / "rumble_bed.wav"

    # 15. heartbeat.wav — double thump tension cue (520 ms)
    n = int(0.520 * SR)
    hb = []
    for i in range(n):
        t = i / SR
        b1 = math.sin(math.tau * 56 * t) * math.exp(-t * 16.0)
        b2 = (math.sin(math.tau * 50 * (t - 0.22)) * math.exp(-(t - 0.22) * 16.0) * 0.72) if t >= 0.22 else 0.0
        hb.append((b1 + b2) * 0.85)
    _write_mono_wav(sfx_dir / "heartbeat.wav", hb)
    files["heartbeat.wav"] = sfx_dir / "heartbeat.wav"

    # Fallback deep_boom if Linnea CC0 wasn't present
    if "deep_boom.wav" not in files:
        n = int(0.800 * SR)
        boom, phase = [], 0.0
        for i in range(n):
            t, u = i / SR, i / n
            freq = 95.0 * math.exp(-u * 3.0) + 38.0
            phase += math.tau * freq / SR
            env = math.sin(min(1.0, t / 0.008) * math.pi * 0.5) * math.exp(-u * 4.2)
            boom.append(math.sin(phase) * env * 0.90)
        _write_mono_wav(sfx_dir / "deep_boom.wav", boom)
        files["deep_boom.wav"] = sfx_dir / "deep_boom.wav"

    return files


def mix_audio(
    vo_path: Path,
    events_json: Path | None,
    sfx_dir: Path,
    out_wav: Path,
    bgm_path: Path | None = None,
    bgm_db: float = -20.0,
    outro_pad: float = 0.0,
    room_tone: bool = False,
    duck_bgm: bool = False,
) -> None:
    """Mix VO + timed/J-cut/L-cut SFX + optional ducked BGM/room tone, then normalize to -14 LUFS."""
    generate_lore_sfx_bank(sfx_dir)
    events = json.loads(events_json.read_text()) if (events_json and events_json.exists()) else []

    inputs = ["-i", str(vo_path)]
    pad_filter = f",apad=pad_dur={outro_pad:.3f}" if outro_pad > 0 else ""
    vo_split = ",asplit=2[vo][vo_sc]" if (duck_bgm and bgm_path and bgm_path.exists()) else "[vo]"
    filter_parts = [f"[0:a]aresample=44100{pad_filter},loudnorm=I=-15.5:TP=-1.5{vo_split}"]
    mix_labels = ["[vo]"]
    idx = 1

    if room_tone and (sfx_dir / "room_tone.wav").exists():
        inputs += ["-stream_loop", "-1", "-i", str(sfx_dir / "room_tone.wav")]
        filter_parts.append(f"[{idx}:a]aresample=44100,volume=-26dB[rt]")
        mix_labels.append("[rt]")
        idx += 1

    if bgm_path and bgm_path.exists():
        inputs += ["-stream_loop", "-1", "-i", str(bgm_path)]
        if duck_bgm:
            filter_parts.append(f"[{idx}:a]aresample=44100,volume={bgm_db}dB[bgm_raw]")
            filter_parts.append("[bgm_raw][vo_sc]sidechaincompress=threshold=0.03:ratio=4:attack=15:release=280[bgm]")
        else:
            filter_parts.append(f"[{idx}:a]aresample=44100,volume={bgm_db}dB[bgm]")
        mix_labels.append("[bgm]")
        idx += 1

    for ev in events:
        sname = ev.get("sound", "pop")
        if not sname.endswith(".wav"):
            sname += ".wav"
        spath = sfx_dir / sname
        if not spath.exists():
            continue
        # Support J-cut audio pre-lap (`pre_lap` seconds before cut) and optional radio bandpass / stereo pan
        at_sec = max(0.0, float(ev["at"]) - float(ev.get("pre_lap", 0.0)))
        delay_ms = int(round(at_sec * 1000))
        gain_db = float(ev.get("db", -14.0))
        inputs += ["-i", str(spath)]
        lbl = f"s{idx}"
        fx_chain = f"[{idx}:a]aresample=44100"
        if ev.get("radio"):
            fx_chain += ",highpass=f=380,lowpass=f=2800"
        fx_chain += f",volume={gain_db}dB,adelay={delay_ms}|{delay_ms}"
        if "pan" in ev:
            p = max(-1.0, min(1.0, float(ev["pan"])))
            l_g, r_g = round(min(1.0, 1.0 - p), 3), round(min(1.0, 1.0 + p), 3)
            fx_chain += f",pan=stereo|c0={l_g}*c0|c1={r_g}*c0"
        fx_chain += f"[{lbl}]"
        filter_parts.append(fx_chain)
        mix_labels.append(f"[{lbl}]")
        idx += 1

    mix_str = "".join(mix_labels)
    filter_parts.append(
        f"{mix_str}amix=inputs={len(mix_labels)}:duration=first:normalize=0,"
        "loudnorm=I=-13.8:TP=-1.4:LRA=7[out]"
    )
    out_wav.parent.mkdir(parents=True, exist_ok=True)
    cmd = [
        "ffmpeg", "-y", *inputs,
        "-filter_complex", ";".join(filter_parts),
        "-map", "[out]", "-ar", "44100", "-ac", "2", str(out_wav),
    ]
    subprocess.run(cmd, check=True)


def main() -> None:
    ap = argparse.ArgumentParser(description="Generate Borninlore SFX bank and mix audio to -14 LUFS.")
    ap.add_argument("--sfx-only", action="store_true", help="Only generate SFX WAV bank and exit.")
    ap.add_argument("--sfx-dir", type=Path, default=Path("sfx"))
    ap.add_argument("--vo", type=Path, help="Voiceover WAV/MP3 path.")
    ap.add_argument("--events", type=Path, default=None, help="JSON list of {sound, at, db, pre_lap, pan, radio}.")
    ap.add_argument("--bgm", type=Path, default=None, help="Optional background music file.")
    ap.add_argument("--bgm-db", type=float, default=-20.0, help="BGM gain in dB relative to VO.")
    ap.add_argument("--outro-pad", type=float, default=0.0, help="Extra trailing BGM seconds after VO ends.")
    ap.add_argument("--room-tone", action="store_true", help="Layer subtle warm ambient room-tone bed.")
    ap.add_argument("--duck-bgm", action="store_true", help="Sidechain-duck BGM cleanly under VO dialogue.")
    ap.add_argument("--out", type=Path, default=Path("audio/final_mix.wav"))
    args = ap.parse_args()

    if args.sfx_only:
        bank = generate_lore_sfx_bank(args.sfx_dir)
        print(f"Generated {len(bank)} SFX files in {args.sfx_dir}")
        return
    if not args.vo:
        raise SystemExit("--vo is required unless --sfx-only is set")
    mix_audio(args.vo, args.events, args.sfx_dir, args.out, args.bgm, args.bgm_db, args.outro_pad, args.room_tone, args.duck_bgm)
    print(f"Mixed final audio -> {args.out}")


if __name__ == "__main__":
    main()
