import re
with open('index.html', 'r', encoding='utf-8') as f:
    text = f.read()
# Let's completely wipe out all copies of window.manageAccounts, window.addBankAccount, window.deleteBankAccount
pattern = re.compile(r'window\.manageAccounts =.*?setTimeout\(manageAccounts, 300\);\n    \};', re.DOTALL)
text = pattern.sub('', text)
with open('index.html', 'w', encoding='utf-8') as f:
    f.write(text)
