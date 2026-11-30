import urllib.request
import re
from bs4 import BeautifulSoup

url = "https://www.pib.gov.in/PressReleasePage.aspx?PRID=2147876"
req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'})
with urllib.request.urlopen(req) as r:
    html = r.read().decode('utf-8', errors='ignore')

soup = BeautifulSoup(html, 'html.parser')
# Extract title and release text
title = soup.find('h2') or soup.find('title')
print("Title:", title.text.strip() if title else "None")

text = soup.get_text()
# Find mentions of tonnes, generation, recycling, states
matches = re.findall(r'(\d+[\d,.]*\s*(?:tonnes|metric tonnes|MT|Lakh|Crore|Kg)?)', text, re.IGNORECASE)
print("Text length:", len(text))
for line in text.split('\n'):
    line_s = line.strip()
    if any(k in line_s.lower() for k in ['e-waste', 'cpcb', 'generation', 'recycler', 'extended producer responsibility', 'epr', 'state']):
        if len(line_s) > 30 and len(line_s) < 200:
            print("  >", line_s)
