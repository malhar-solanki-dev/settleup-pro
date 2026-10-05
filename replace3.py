import re
with open('index.html', 'r', encoding='utf-8') as f:
    text = f.read()

# 1. Inject HTML Modal
modal_html = '''
    <!-- Manage Accounts Modal -->
    <div class="modal" id="manage-accounts-modal">
        <div class="modal-content">
            <h2 style="margin-top:0;">Manage Bank Accounts</h2>
            <div id="manage-accounts-list" style="max-height: 200px; overflow-y: auto; margin-bottom: 15px;">
            </div>
            <div style="display:flex; gap:10px; margin-bottom: 15px;">
                <input type="text" id="new-account-name" placeholder="New Account Name" style="flex:1; padding: 12px; border: 1px solid var(--border); border-radius: 12px; font-family: inherit; font-size: 1rem;">
                <button onclick="addBankAccount()" style="background:var(--success); color:white; border:none; border-radius:12px; padding:0 20px; cursor:pointer; font-weight:bold; font-size: 1rem;"><i class="fa-solid fa-plus"></i></button>
            </div>
            <button class="btn-action" style="width:100%; background:var(--border); color:var(--text-color);" onclick="document.getElementById('manage-accounts-modal').style.display='none'">Close</button>
        </div>
    </div>
    
    <!-- Admin Login Modal -->'''
text = text.replace('<!-- Admin Login Modal -->', modal_html)

# 2. Replace JS manageAccounts function
js_logic = '''window.manageAccounts = function() {
        const list = document.getElementById('manage-accounts-list');
        list.innerHTML = '';
        window.bankAccountsData.forEach(acc => {
            list.innerHTML += 
                <div style="display:flex; justify-content:space-between; align-items:center; padding: 10px; border-bottom: 1px solid var(--border);">
                    <span style="font-weight: 500;"></span>
                    <button onclick="deleteBankAccount('')" style="background: rgba(239, 68, 68, 0.1); color: var(--danger); border: none; padding: 8px 12px; border-radius: 8px; cursor: pointer;"><i class="fa-solid fa-trash"></i></button>
                </div>
            ;
        });
        document.getElementById('manage-accounts-modal').style.display = 'flex';
    };

    window.addBankAccount = async function() {
        const input = document.getElementById('new-account-name');
        const name = input.value.trim();
        if (!name) return;
        const q = query(collection(db, "accounts"), where("name", "==", name));
        const snap = await getDocs(q);
        if (!snap.empty) return showToast("Account already exists!", "error");
        
        await addDoc(collection(db, "accounts"), { name: name, timestamp: Date.now() });
        showToast(${name} added!, "success");
        input.value = '';
        setTimeout(manageAccounts, 300);
    };

    window.deleteBankAccount = async function(name) {
        if(window.bankAccountsData.length <= 1) return showToast("You must have at least one account!", "error");
        if (!confirm(Are you sure you want to remove ? (Past transactions will remain but the wallet will be hidden))) return;
        
        const q = query(collection(db, "accounts"), where("name", "==", name));
        const snap = await getDocs(q);
        snap.forEach(async (d) => await deleteDoc(d.ref));
        showToast(${name} deleted!, "success");
        setTimeout(manageAccounts, 300);
    };'''

text = re.sub(r'window\.manageAccounts = async function\(\) \{.*?\n    \};', js_logic, text, flags=re.DOTALL)

with open('index.html', 'w', encoding='utf-8') as f:
    f.write(text)
