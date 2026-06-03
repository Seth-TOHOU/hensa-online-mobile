import pathlib
import re
root = pathlib.Path('d:/HensaOnline/hensa-app')
for path in root.rglob('*.[tj]s*'):
    text = path.read_text(encoding='utf-8')
    for m in re.finditer(r'\b(useEffect|useCallback|useMemo)\s*\(', text):
        i = m.end()
        depth = 1
        while i < len(text) and depth > 0:
            if text[i] == '(':
                depth += 1
            elif text[i] == ')':
                depth -= 1
            i += 1
        call = text[m.start():i]
        if ',' not in call:
            print(path, m.group(1), 'no deps')
            continue
        level = 0
        last_comma = -1
        for idx, ch in enumerate(call):
            if ch == '(':
                level += 1
            elif ch == ')':
                level -= 1
            elif ch == ',' and level == 1:
                last_comma = idx
        if last_comma == -1:
            print(path, m.group(1), 'no top-level deps')
            continue
        deps = call[last_comma+1:-1].strip()
        if not deps.startswith('['):
            print(path, m.group(1), 'deps=', repr(deps))
