import sys
from PIL import Image

src = r'C:\Users\MalharSolanki\.gemini\antigravity\brain\5d74fee5-7a9c-42b3-8434-60acca924695\settleup_feature_graphic_1790683465379.jpg'
dest = r'C:\Users\MalharSolanki\Creation\bhavana_debt_tracker\feature_graphic.png'

img = Image.open(src)
# Resize to 1024 wide
img = img.resize((1024, int(1024 * img.height / img.width)), Image.Resampling.LANCZOS)
# Crop the middle 500 pixels vertically
top = (img.height - 500) // 2
bottom = top + 500
img = img.crop((0, top, 1024, bottom))

img.save(dest, 'PNG')
