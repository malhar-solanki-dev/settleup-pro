import re
with open('index.html', 'r', encoding='utf-8') as f:
    text = f.read()

# 1. Update globals
text = re.sub(r'const BANK_ACCOUNTS = \[.*?\];', 'window.bankAccountsData = [];', text)

# 2. Add updateAccountDropdowns
dropdowns_func = '''window.updateAccountDropdowns = function() {
        document.querySelectorAll('.account-dropdown').forEach(select => {
            const currentVal = select.value;
            select.innerHTML = '';
            window.bankAccountsData.forEach(acc => {
                const opt = document.createElement('option');
                opt.value = acc.name; opt.innerText = acc.name;
                select.appendChild(opt);
            });
            if(window.bankAccountsData.some(a => a.name === currentVal)) select.value = currentVal;
        });
    };'''
text = re.sub(r'// Populate Dropdowns.*?}\);', dropdowns_func, text, flags=re.DOTALL)

# 3. Add manageAccounts before switchTab
manage_func = '''window.manageAccounts = async function() {
        const action = prompt("Type 'ADD' to add a new bank account, or 'DEL' to delete an existing one:");
        if (!action) return;
        if (action.toUpperCase() === 'ADD') {
            const name = prompt("Enter the name of the new bank account:");
            if (!name || name.trim() === '') return;
            const cleanName = name.trim();
            const q = query(collection(db, "accounts"), where("name", "==", cleanName));
            const snap = await getDocs(q);
            if (!snap.empty) return showToast("Account already exists!", "error");
            await addDoc(collection(db, "accounts"), { name: cleanName, timestamp: Date.now() });
            showToast(${cleanName} added!, "success");
        } else if (action.toUpperCase() === 'DEL') {
            const name = prompt("Enter the EXACT name of the bank account you want to delete:");
            if (!name || name.trim() === '') return;
            const q = query(collection(db, "accounts"), where("name", "==", name.trim()));
            const snap = await getDocs(q);
            if (snap.empty) return showToast("Account not found!", "error");
            if(window.bankAccountsData.length <= 1) return showToast("You must have at least one account!", "error");
            if (confirm(Are you sure you want to remove ? (Past transactions will remain but the wallet will be hidden))) {
                snap.forEach(async (d) => await deleteDoc(d.ref));
                showToast(${name.trim()} deleted!, "success");
            }
        } else {
            showToast("Invalid action typed.", "error");
        }
    };
    
    window.switchTab = function(tab) {'''
text = text.replace('window.switchTab = function(tab) {', manage_func)

# 4. Update renderWallets
render_wallets = '''window.renderWallets = function() {
        const balances = {};
        window.bankAccountsData.forEach(a => balances[a.name] = 0);
        let nw = 0;
        Object.keys(balances).forEach(acc => {
            let b = 0;
            window.incomesData.forEach(i => { if(i.account === acc) b += i.amount; });
            window.expenseData.forEach(e => { if(e.account === acc) b -= e.amount; });
            window.transfersData.forEach(t => { if(t.to === acc) b += t.amount; if(t.from === acc) b -= t.amount; });
            balances[acc] = b;
            nw += b;
        });
        document.getElementById('netWorthDisplay').innerText = ?;
        const grid = document.getElementById('wallets-grid');
        if (grid) {
            grid.innerHTML = '';
            window.bankAccountsData.forEach(acc => {
                const b = balances[acc.name] || 0;
                grid.innerHTML += 
                    <div class="wallet-card">
                        <div class="wallet-icon" style="background: rgba(79, 70, 229, 0.1); color: var(--primary);"><i class="fa-solid fa-wallet"></i></div>
                        <div class="wallet-name"></div>
                        <div class="wallet-bal">?</div>
                    </div>
                ;
            });
        }
    };'''
text = re.sub(r'window\.renderWallets = function\(\) \{.*?document\.getElementById\(\'netWorthDisplay\'\)\.innerText = \?\\.toLocaleString\(\'en-IN\'\)\;\n    \};', render_wallets, text, flags=re.DOTALL)
text = re.sub(r'window\.renderWallets = function\(\) \{.*?document\.getElementById\(\'netWorthDisplay\'\)\.innerText =.*?;\s*\}', render_wallets, text, flags=re.DOTALL)

# 5. Update fetchData to include accounts
fetch_data = '''window.fetchData = function() {
        if (localStorage.getItem('auth_role') === 'admin') {
            onSnapshot(collection(db, "accounts"), async (snap) => {
                if (snap.empty) {
                    const defaults = ['Kotak (Salary)', 'Kotak (Personal)', 'BOB', 'Cash'];
                    for(let acc of defaults) await addDoc(collection(db, "accounts"), { name: acc, timestamp: Date.now() });
                    return;
                }
                window.bankAccountsData = [];
                snap.forEach(doc => { let d=doc.data(); d.id=doc.id; window.bankAccountsData.push(d); });
                window.bankAccountsData.sort((a,b) => (a.timestamp||0) - (b.timestamp||0));
                updateAccountDropdowns();
                renderWallets();
            });
            onSnapshot(query(collection(db, "expenses"), orderBy("timestamp", "desc")), (snap) => {'''
text = text.replace('''window.fetchData = function() {
        if (localStorage.getItem('auth_role') === 'admin') {
            onSnapshot(query(collection(db, "expenses"), orderBy("timestamp", "desc")), (snap) => {''', fetch_data)

# 6. Make manage button visible for admin
admin_ui = '''if (role === 'admin') {
            document.querySelectorAll('.admin-only').forEach(el => el.style.display = 'block');
            document.getElementById('btn-manage-accounts').style.display = 'block';'''
text = text.replace('''if (role === 'admin') {
            document.querySelectorAll('.admin-only').forEach(el => el.style.display = 'block');''', admin_ui)

with open('index.html', 'w', encoding='utf-8') as f:
    f.write(text)
