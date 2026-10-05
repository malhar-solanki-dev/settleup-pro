import sys
from PIL import Image

src = r'C:\Users\MalharSolanki\.gemini\antigravity\brain\5d74fee5-7a9c-42b3-8434-60acca924695\settleup_app_icon_1790682967202.jpg'
dest = r'C:\Users\MalharSolanki\Creation\bhavana_debt_tracker\icon-512.png'
dest192 = r'C:\Users\MalharSolanki\Creation\bhavana_debt_tracker\icon-192.png'

img = Image.open(src)
img = img.resize((512, 512), Image.Resampling.LANCZOS)
img.save(dest, 'PNG')

img192 = img.resize((192, 192), Image.Resampling.LANCZOS)
img192.save(dest192, 'PNG')
