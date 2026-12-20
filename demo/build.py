"""Build demo/tripwire-demo.mp4 from the screenshots in demo/shots.

Narration uses the local Windows SAPI voice; nothing leaves the machine.
Run: python demo/build.py
"""
import json
import subprocess
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).parent
SHOTS = ROOT / "shots"
WORK = ROOT / "build"
OUT = ROOT / "tripwire-demo.mp4"
W, H = 1920, 1080
FONT = "C:/Windows/Fonts/segoeui.ttf"
FONT_BOLD = "C:/Windows/Fonts/seguisb.ttf"
VOICE = "Microsoft Hazel Desktop"
LEAD, TAIL = 0.4, 0.7

SCENES = [
    {"card": ("Tripwire", "Decision guardrails for Jira and Confluence"),
     "say": "Tripwire. Decision guardrails for Jira and Confluence."},
    {"shot": "01-register-page.png", "caption": "Decisions live in Confluence as Tripwire Decision macros",
     "say": "This is a payments team's decision register in Confluence. Decision nine says: no new datastores "
            "without platform review. The team agreed it months ago. Then someone writes a story to cache payment "
            "lookups in Redis. Nobody remembers decision nine, and platform finds out in code review, or in an "
            "incident. Tripwire catches it when the work is first written down."},
    {"shot": "03-register-dec10.png", "caption": "Synced into Jira: rule, owner, status and open conflicts",
     "say": "Each decision is a Tripwire Decision macro: a rule, an owner, a status and a scope. Tripwire syncs them "
            "into the Tripwire Decisions tab of the Jira project. Decision ten is still proposed, so it is not enforced."},
    {"shot": "04-create.png", "caption": "A new story: cache payment lookups in Redis",
     "say": "Now a new story: cache payment lookups in Redis, in services slash payments."},
    {"shot": "05-comment.png", "caption": "Tripwire comments within seconds",
     "say": "Within seconds, Tripwire comments on the story. It names decision nine, the rule, the owner, and the "
            "words in the story that matched."},
    {"shot": "06-panel.png", "caption": "A scope index, then a model verdict that must quote the issue",
     "say": "The Tripwire panel explains the result. A deterministic index picks only the decisions whose scope "
            "matches. Then the Claude model, hosted on Forge, judges each one, and it must quote the story. If the "
            "quote is not in the story, Tripwire drops the conflict. If the model cannot run, the panel says the "
            "check is unavailable, never clear."},
    {"shot": "07-clean.png", "caption": "Unrelated work stays quiet: \"Tidy payments README\"",
     "say": "A story to tidy the payments read-me matches no decision. No comment, no noise."},
    {"shot": "08-request.png", "caption": "Warn, never block: request an exception",
     "say": "Tripwire warns. It never blocks. The team can change the plan, or request an exception with a reason "
            "and an optional end date."},
    {"shot": "11-approved.png", "caption": "An admin approves the exception on the register",
     "say": "An admin approves it on the register, and the approval is recorded with the conflict."},
    {"shot": "12-covered.png", "caption": "Covered by an exception, until its end date",
     "say": "The story now shows that it is covered by an exception. When the end date passes, the daily rescan "
            "reopens the conflict."},
    {"shot": "13-rovo-b.png", "caption": "Ask the Tripwire agent in Rovo",
     "say": "Developers can also ask the Tripwire agent in Rovo before they write anything. It runs the same check, "
            "cites the decision, the rule and the owner, and lists the options."},
    {"card": ("Tripwire", "Recorded in Confluence. Checked in Jira. Explained in Rovo.",
              "github.com/mukeshkbj/tripwire"),
     "say": "Tripwire. Decisions recorded in Confluence, checked in Jira, and explained in Rovo. One Forge app, with "
            "no external services. The model runs on Atlassian."},
]


def run(*args):
    subprocess.run(args, check=True)


def speak(texts):
    """Write one wav per scene with System.Speech in a single PowerShell call."""
    jobs = [{"text": t, "path": str(WORK / f"say{i:02}.wav")} for i, t in enumerate(texts)]
    (WORK / "say.json").write_text(json.dumps(jobs), encoding="utf-8")
    script = (
        "Add-Type -AssemblyName System.Speech;"
        "$s = New-Object System.Speech.Synthesis.SpeechSynthesizer;"
        f"$s.SelectVoice('{VOICE}'); $s.Rate = 0;"
        f"foreach ($j in (Get-Content -Raw -Encoding UTF8 '{WORK / 'say.json'}' | ConvertFrom-Json)) "
        "{ $s.SetOutputToWaveFile($j.path); $s.Speak($j.text) }; $s.Dispose()"
    )
    run("powershell", "-NoProfile", "-Command", script)
    return [Path(j["path"]) for j in jobs]


def duration(path):
    out = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(path)],
                         check=True, capture_output=True, text=True).stdout
    return float(out.strip())


def card(lines):
    img = Image.new("RGB", (W, H), (9, 30, 66))
    d = ImageDraw.Draw(img)
    title = ImageFont.truetype(FONT_BOLD, 132)
    body = ImageFont.truetype(FONT, 52)
    small = ImageFont.truetype(FONT, 30)
    d.text((W / 2, 430), lines[0], font=title, fill="white", anchor="mm")
    for i, line in enumerate(lines[1:]):
        d.text((W / 2, 580 + i * 80), line, font=body, fill=(200, 215, 240), anchor="mm")
    d.text((W / 2, H - 60), "Codegeist 2026 · Narration uses a synthetic voice", font=small, fill=(140, 160, 200),
           anchor="mm")
    return img


def captioned(shot, caption):
    band = 96
    shot_h = H - band
    shot_w = round(shot_h * 16 / 9)
    img = Image.new("RGB", (W, H), (9, 30, 66))
    img.paste(Image.open(SHOTS / shot).convert("RGB").resize((shot_w, shot_h), Image.LANCZOS), ((W - shot_w) // 2, 0))
    d = ImageDraw.Draw(img)
    d.text((W / 2, H - 48), caption, font=ImageFont.truetype(FONT, 42), fill="white", anchor="mm")
    return img


def main():
    WORK.mkdir(exist_ok=True)
    wavs = speak([s["say"] for s in SCENES])
    parts = []
    for i, (scene, wav) in enumerate(zip(SCENES, wavs)):
        frame = WORK / f"frame{i:02}.png"
        (card(scene["card"]) if "card" in scene else captioned(scene["shot"], scene["caption"])).save(frame)
        seconds = LEAD + duration(wav) + TAIL
        part = WORK / f"part{i:02}.mp4"
        run("ffmpeg", "-v", "error", "-y", "-loop", "1", "-framerate", "30", "-i", str(frame), "-i", str(wav),
            "-filter_complex", f"[1:a]adelay={int(LEAD * 1000)}:all=1,apad,aresample=48000[a]",
            "-map", "0:v", "-map", "[a]", "-t", f"{seconds:.2f}",
            "-c:v", "libx264", "-preset", "medium", "-crf", "18", "-pix_fmt", "yuv420p", "-tune", "stillimage",
            "-c:a", "aac", "-b:a", "160k", "-ac", "2", str(part))
        parts.append(part)
    (WORK / "list.txt").write_text("".join(f"file '{p.as_posix()}'\n" for p in parts), encoding="utf-8")
    run("ffmpeg", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", str(WORK / "list.txt"),
        "-c", "copy", "-movflags", "+faststart", str(OUT))
    print(f"{OUT} {duration(OUT):.1f}s")


if __name__ == "__main__":
    main()
