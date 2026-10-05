import re
with open('index.html', 'r', encoding='utf-8') as f:
    text = f.read()

correct_js = '''
    window.manageAccounts = function() {
        const list = document.getElementById('manage-accounts-list');
        list.innerHTML = '';
        window.bankAccountsData.forEach(acc => {
            list.innerHTML += <div style="display:flex; justify-content:space-between; align-items:center; padding: 10px; border-bottom: 1px solid var(--border);">
                    <span style="font-weight: 500;">\</span>
                    <button onclick="deleteBankAccount('\')" style="background: rgba(239, 68, 68, 0.1); color: var(--danger); border: none; padding: 8px 12px; border-radius: 8px; cursor: pointer;"><i class="fa-solid fa-trash"></i></button>
                </div>;
        });
        document.getElementById('manage-accounts-modal').style.display = 'flex';
    };

    window.addBankAccount = async function() {
        const input = document.getElementById('new-account-name');
        const name = input.value.trim();
        if (!name) return;
        const q = query(collection(db, getCol("accounts")), where("name", "==", name));
        const snap = await getDocs(q);
        if (!snap.empty) return showToast("Account already exists!", "error");
        
        await addDoc(collection(db, getCol("accounts")), { name: name, timestamp: Date.now() });
        showToast(\ added!, "success");
        input.value = '';
        setTimeout(manageAccounts, 300);
    };

    window.deleteBankAccount = async function(name) {
        if(window.bankAccountsData.length <= 1) return showToast("You must have at least one account!", "error");
        if (!confirm(Are you sure you want to remove \?)) return;
        
        const q = query(collection(db, getCol("accounts")), where("name", "==", name));
        const snap = await getDocs(q);
        snap.forEach(async (d) => await deleteDoc(d.ref));
        showToast(\ deleted!, "success");
        setTimeout(manageAccounts, 300);
    };
'''

# Delete all everything between syncTopDropdown and switchTab
pattern = re.compile(r'(window\.syncTopDropdown = function\(\) \{.*?\n    \};).*?(window\.switchTab = function\(tab\))', re.DOTALL)
text = pattern.sub(r'\1\n' + correct_js + r'\n    \2', text)

with open('index.html', 'w', encoding='utf-8') as f:
    f.write(text)
