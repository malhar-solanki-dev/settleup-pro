import re
with open('index.html', 'r', encoding='utf-8') as f:
    text = f.read()

pattern = re.compile(r'<div class="header">.*?<div style="display:grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-bottom: 20px;">.*?</div>\s*</div>\s*</div>', re.DOTALL)
replacement = '''<div class="header" style="position:relative;">
            <button class="btn-action" id="btn-manage-accounts" style="position:absolute; top:0; right:0; padding:8px 12px; font-size:0.8rem; width:auto; background:white; color:var(--text-color); border:1px solid var(--border); display:none;" onclick="manageAccounts()"><i class="fa-solid fa-gear"></i> Manage</button>
            <div class="avatar"><i class="fa-solid fa-building-columns"></i></div>
            <h1>My Wallets</h1>
            <p class="subtitle">Live balances across all accounts</p>
        </div>

        <div class="amount-box" style="text-align:center; border-left: 4px solid var(--primary); margin-bottom:15px; padding:15px;">
            <div class="amount-label">Total Net Worth</div>
            <div class="total-amount" id="netWorthDisplay" style="color:var(--primary); font-size:1.8rem;">?0</div>
        </div>

        <div id="wallets-grid" style="display:grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-bottom: 20px;">
            <!-- Generated dynamically -->
        </div>'''

text = re.sub(r'<div class="header">\s*<div class="avatar"><i class="fa-solid fa-building-columns"></i></div>\s*<h1>My Wallets</h1>.*?<div class="wallet-bal" id="bal-cash">.*?</div>\s*</div>\s*</div>', replacement, text, flags=re.DOTALL)
with open('index.html', 'w', encoding='utf-8') as f:
    f.write(text)
