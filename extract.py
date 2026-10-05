import re
with open('index.html', 'r', encoding='utf-8') as f:
    html = f.read()
match = re.search(r'<script type="module">(.*?)</script>', html, re.DOTALL)
if match:
    with open('test.mjs', 'w', encoding='utf-8') as f2:
        f2.write(match.group(1))
