import json, base64, urllib.request, os, subprocess, time
key = open(os.path.expanduser('~/.config/gemini/key')).read().strip()
lines = [l.strip() for l in open('lines.txt', encoding='utf-8') if l.strip()]
for i, text in enumerate(lines, 1):
    out = f"vo{i}"
    if os.path.exists(out + ".wav"): continue
    body = {"contents": [{"parts": [{"text": text}]}], "generationConfig": {"responseModalities": ["AUDIO"],
            "speechConfig": {"voiceConfig": {"prebuiltVoiceConfig": {"voiceName": "Puck"}}}}}
    while True:
        req = urllib.request.Request("https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash-lite-tts:generateContent",
              data=json.dumps(body).encode(), headers={"Content-Type": "application/json", "x-goog-api-key": key})
        try: r = json.load(urllib.request.urlopen(req, timeout=180)); break
        except urllib.error.HTTPError as e:
            if e.code == 429: time.sleep(30); continue
            raise SystemExit(f"{out} HTTP {e.code} {e.read()[:300]}")
    open(out + ".wav", "wb").write(base64.b64decode(r["candidates"][0]["content"]["parts"][0]["inlineData"]["data"]))
    d = subprocess.run(["ffprobe","-v","error","-show_entries","format=duration","-of","csv=p=0",out+".wav"],capture_output=True,text=True).stdout.strip()
    print(out, d, flush=True)
