import json
f='/root/.claude/projects/-home-user-play-land/88c1055e-3c2e-5baf-b9ef-2e61b34bc62a/subagents/workflows/wf_1cd69d1b-048/agent-a42cef32d30c295ba.jsonl'
for l in open(f):
    if "resoText: '([^']+)'" in l:
        for c in json.loads(l)['message']['content']:
            if c.get('type')=='tool_use':
                cmd=c['input'].get('command','')
                if "python3 - <<'E'" in cmd and 'subn' in cmd and 'def sub(' in cmd: b=cmd
b=b.split("python3 - <<'E'\n",1)[1].split("\nE\n",1)[0].replace('r"%s: row\\(','r"\\b%s: row\\(')
open('adapt.py','w').write(b)