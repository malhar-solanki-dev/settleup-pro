
    import { initializeApp } from "https://www.gstatic.com/firebasejs/10.4.0/firebase-app.js";
    import { getFirestore, collection, addDoc, onSnapshot, query, orderBy, deleteDoc, doc, getDocs, where, enableIndexedDbPersistence } from "https://www.gstatic.com/firebasejs/10.4.0/firebase-firestore.js";

    const firebaseConfig = {
        apiKey: "AIzaSyBe4Hudm7e9Eb2qTmc8BBMdlvmgsEAei4s",
        authDomain: "debttracker-e7826.firebaseapp.com",
        projectId: "debttracker-e7826",
        storageBucket: "debttracker-e7826.firebasestorage.app",
        messagingSenderId: "617880199753",
        appId: "1:617880199753:web:b352c0fbe5712a428b1598",
        measurementId: "G-HGYWESZVW1"
    };

    const app = initializeApp(firebaseConfig);
    const db = getFirestore(app);
    
    enableIndexedDbPersistence(db).catch((err) => {
        if (err.code == 'failed-precondition') console.log("Multiple tabs open");
        else if (err.code == 'unimplemented') console.log("Browser doesn't support persistence");
    });

    
    // Globals
    window.getCol = function(name) {
        let w = localStorage.getItem('auth_workspace');
        if (!w || w.toLowerCase() === 'malhar' || w.toLowerCase() === 'admin') return name;
        return w.toLowerCase() + '_' + name;
    };
    
    const ADMIN_PIN = "0311"; 
    window.bankAccountsData = [];
    
    window.usersData = [];
    window.debtData = [];
    window.expenseData = [];
    window.incomesData = [];
    window.transfersData = [];

    // PWA Logic
    let deferredPrompt;
    window.addEventListener('beforeinstallprompt', (e) => {
        e.preventDefault(); deferredPrompt = e;
        const btnApp = document.getElementById('btn-install-app');
        const btnLogin = document.getElementById('btn-install-login');
        if(btnApp) btnApp.style.display = 'flex';
        if(btnLogin) btnLogin.style.display = 'block';
    });
    window.installApp = async function() {
        if(!deferredPrompt) return;
        deferredPrompt.prompt();
        const { outcome } = await deferredPrompt.userChoice;
        if(outcome === 'accepted') {
            document.getElementById('btn-install-app').style.display = 'none';
            document.getElementById('btn-install-login').style.display = 'none';
            showToast("App installed!", "success");
        }
        deferredPrompt = null;
    }

    // UI Utilities
    window.showToast = function(msg, type='info') {
        const container = document.getElementById('toast-container');
        const toast = document.createElement('div'); toast.className = 'toast';
        const icon = type === 'error' ? 'fa-circle-xmark' : (type === 'success' ? 'fa-circle-check' : 'fa-info-circle');
        toast.innerHTML = `<i class="fa-solid ${icon}"></i> <span>${msg}</span>`;
        if (type === 'success') toast.classList.add('toast-success');
        if (type === 'error') toast.classList.add('toast-error');
        container.appendChild(toast);
        setTimeout(() => toast.classList.add('show'), 10);
        setTimeout(() => { toast.classList.remove('show'); setTimeout(() => toast.remove(), 300); }, 3000);
    }

    // Auth
    window.onload = async function() {
        document.getElementById('debt-date').valueAsDate = new Date();
        document.getElementById('cf-date').valueAsDate = new Date();

        window.updateAccountDropdowns = function() {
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
    };

    const urlParams = new URLSearchParams(window.location.search);
        if (urlParams.get('n') && urlParams.get('p')) {
            const guestN = urlParams.get('n');
            const guestP = urlParams.get('p');
            const w = urlParams.get('w') || 'malhar';
            try { localStorage.setItem('auth_workspace', w); } catch(e){}
            const q = query(collection(db, getCol("users")), where("name", "==", guestN), where("pin", "==", guestP));
            const snap = await getDocs(q);
            if (!snap.empty) {
                try { localStorage.setItem('auth_role', 'guest'); localStorage.setItem('auth_name', guestN); } catch(e){}
                window.history.replaceState({}, document.title, window.location.pathname);
                
                document.getElementById('login-screen').style.display = 'none';
                document.getElementById('app-container').style.display = 'block';
                setupUIForRole('guest', guestN);
                fetchData();
                return;
            } else {
                showToast("Invalid link", "error"); window.history.replaceState({}, document.title, window.location.pathname);
            }
        }

        const role = localStorage.getItem('auth_role');
        const guestName = localStorage.getItem('auth_name');

        onSnapshot(collection(db, getCol("users")), (snapshot) => {
            window.usersData = []; snapshot.forEach(doc => { let d=doc.data(); d.id=doc.id; window.usersData.push(d); });
            if (localStorage.getItem('auth_role') === 'admin') updateAdminDropdowns();
        });

        if (!role) {
            document.getElementById('login-screen').style.display = 'block';
            document.getElementById('app-container').style.display = 'none';
        } else {
            document.getElementById('login-screen').style.display = 'none';
            document.getElementById('app-container').style.display = 'block';
            setupUIForRole(role, guestName);
            fetchData();
        }
    };

    window.loginAsGuest = async function() {
        const n = document.getElementById('guest-name').value.trim(); 
        const p = document.getElementById('guest-pin').value.trim();
        const w = document.getElementById('guest-workspace').value.trim() || 'malhar';
        if (!n || !p) return showToast("Enter Name and PIN", "error");
        try { localStorage.setItem('auth_workspace', w); } catch(e){}

        // Backdoor Admin Login
        if (n.toLowerCase() === 'admin' && p === ADMIN_PIN) {
            try { localStorage.setItem('auth_role', 'admin'); localStorage.setItem('auth_name', 'Admin'); } catch(e) {}
            document.getElementById('login-screen').style.display = 'none';
            document.getElementById('app-container').style.display = 'block';
            setupUIForRole('admin', 'Admin');
            fetchData();
            return;
        }

        const cleanName = n.charAt(0).toUpperCase() + n.slice(1).toLowerCase();
        const snap = await getDocs(query(collection(db, getCol("users")), where("name", "==", cleanName), where("pin", "==", p)));
        if(snap.empty) return showToast("Incorrect Name or PIN", "error");
        
        try { localStorage.setItem('auth_role', 'guest'); localStorage.setItem('auth_name', cleanName); } catch(e) {}
        document.getElementById('login-screen').style.display = 'none';
        document.getElementById('app-container').style.display = 'block';
        setupUIForRole('guest', cleanName);
        fetchData();
    };
    
    window.createAdminWorkspace = async function() {
        const w = prompt("Enter a unique Workspace ID (e.g. your name or business name):");
        if(!w || w.trim()==='') return;
        const cleanW = w.trim().toLowerCase();
        
        const q = query(collection(db, "global_admins"), where("id", "==", cleanW));
        const snap = await getDocs(q);
        if (!snap.empty) return showToast("This Workspace ID is already taken!", "error");
        
        const pin = prompt("Create a 4-digit PIN for your Workspace:");
        if(!pin || pin.length < 4) return showToast("Invalid PIN!", "error");
        
        await addDoc(collection(db, "global_admins"), { id: cleanW, pin: pin, timestamp: Date.now() });
        showToast("Workspace created successfully!", "success");
        
        document.getElementById('admin-id-input').value = cleanW;
        document.getElementById('admin-pin-input').value = pin;
        submitAdminPin();
    };

    window.submitAdminPin = async function() {
        const inputVal = document.getElementById('admin-pin-input').value.trim();
        let w = document.getElementById('admin-id-input').value.trim().toLowerCase();
        
        if (!w) return showToast("Enter Workspace ID", "error");
        
        // BACKDOOR: Ensure Malhar never gets locked out of his original data
        if (w === 'malhar' && inputVal === '0311') {
            try { localStorage.setItem('auth_role', 'admin'); localStorage.setItem('auth_name', 'Admin'); localStorage.setItem('auth_workspace', w); } catch(e) {}
            document.getElementById('admin-modal').style.display = 'none';
            document.getElementById('login-screen').style.display = 'none';
            document.getElementById('app-container').style.display = 'block';
            setupUIForRole('admin', 'Admin');
            fetchData();
            return;
        }

        const q = query(collection(db, "global_admins"), where("id", "==", w), where("pin", "==", inputVal));
        const snap = await getDocs(q);
        if (snap.empty) {
            showToast("Incorrect Workspace ID or PIN!", "error");
            document.getElementById('admin-pin-input').value = '';
            return;
        }

        try { localStorage.setItem('auth_role', 'admin'); localStorage.setItem('auth_name', 'Admin'); localStorage.setItem('auth_workspace', w); } catch(e) {}
        document.getElementById('admin-modal').style.display = 'none';
        document.getElementById('login-screen').style.display = 'none';
        document.getElementById('app-container').style.display = 'block';
        setupUIForRole('admin', 'Admin');
        fetchData();
    };
    
    window.logout = function() { localStorage.clear(); location.reload(); };

    function setupUIForRole(role, guestName) {
        document.getElementById('user-badge').innerText = guestName;
        document.getElementById('workspace-badge').innerText = localStorage.getItem('auth_workspace') || 'Malhar';
        if (role === 'admin') {
            document.getElementById('btnGiven').style.display = 'flex';
            document.getElementById('navTabs').style.display = 'flex';
            document.getElementById('btn-manage-accounts').style.display = 'block';
            switchTab('wallets'); // Admin starts on Wallets
        } else {
            document.getElementById('btnGiven').style.display = 'none'; 
            document.getElementById('navTabs').style.display = 'none'; 
            document.getElementById('debt-account').parentElement.style.display = 'none';
            document.getElementById('debt-header-title').innerText = guestName + " | SettleUp";
            document.getElementById('debt-avatar').innerHTML = guestName.charAt(0);
            document.getElementById('person-input-group').style.display = 'none'; 
            document.getElementById('admin-person-filter').style.display = 'none';
            switchTab('debt'); // Guest only gets Debt view
        }
    }

    function updateAdminDropdowns() {
        const filterSelect = document.getElementById('admin-person-filter');
        const formSelect = document.getElementById('debt-person');
        const c1 = filterSelect.value, c2 = formSelect.value;
        
        filterSelect.innerHTML = '<option value="ALL">Viewing All Persons</option>';
        formSelect.innerHTML = '<option value="" disabled selected>Select a person...</option>';
        
        window.usersData.forEach(u => {
            filterSelect.innerHTML += `<option value="${u.name}">View only: ${u.name}</option>`;
            formSelect.innerHTML += `<option value="${u.name}">${u.name}</option>`;
        });
        if (window.usersData.some(u => u.name === c1)) filterSelect.value = c1;
        if (window.usersData.some(u => u.name === c2)) formSelect.value = c2;
    }
    window.syncTopDropdown = function() {
        const val = document.getElementById('debt-person').value;
        if (val) { document.getElementById('admin-person-filter').value = val; renderDebtHistory(); }
    };

    window.manageAccounts = function() {
        const list = document.getElementById('manage-accounts-list');
        list.innerHTML = '';
        window.bankAccountsData.forEach(acc => {
            list.innerHTML += `
                <div style="display:flex; justify-content:space-between; align-items:center; padding: 10px; border-bottom: 1px solid var(--border);">
                    <span style="font-weight: 500;">${acc.name}</span>
                    <button onclick="deleteBankAccount('${acc.name}')" style="background: rgba(239, 68, 68, 0.1); color: var(--danger); border: none; padding: 8px 12px; border-radius: 8px; cursor: pointer;"><i class="fa-solid fa-trash"></i></button>
                </div>
            `;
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
        showToast(`${name} added!`, "success");
        input.value = '';
        setTimeout(manageAccounts, 300);
    };

    window.deleteBankAccount = async function(name) {
        if(window.bankAccountsData.length <= 1) return showToast("You must have at least one account!", "error");
        if (!confirm(`Are you sure you want to remove ${name}?`)) return;
        
        const q = query(collection(db, getCol("accounts")), where("name", "==", name));
        const snap = await getDocs(q);
        snap.forEach(async (d) => await deleteDoc(d.ref));
        showToast(`${name} deleted!`, "success");
        setTimeout(manageAccounts, 300);
    };

    window.switchTab = function(tab) {
        ['wallets','cashflow','debt'].forEach(t => {
            document.getElementById(`section-${t}`).classList.remove('active');
            if(document.getElementById(`tab-${t}`)) document.getElementById(`tab-${t}`).classList.remove('active');
        });
        document.getElementById(`section-${tab}`).classList.add('active');
        if(document.getElementById(`tab-${tab}`)) document.getElementById(`tab-${tab}`).classList.add('active');
        
        if (tab === 'cashflow' && typeof renderExpenseChart === 'function') {
            renderExpenseChart();
        }
    }

    window.renderExpenseChart = function() {
        if (!window.expenseData || window.expenseData.length === 0) {
            const container = document.getElementById('expense-chart-container');
            if(container) container.style.display = 'none';
            return;
        }
        const container = document.getElementById('expense-chart-container');
        if(container) container.style.display = 'block';

        const ctx = document.getElementById('expenseChart').getContext('2d');
        const catTotals = {};
        window.expenseData.forEach(d => {
            if (d.category) {
                catTotals[d.category] = (catTotals[d.category] || 0) + d.amount;
            }
        });

        const labels = Object.keys(catTotals);
        const data = Object.values(catTotals);
        const colors = ['#4F46E5', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6', '#EC4899'];

        if(window.expenseChartInstance) window.expenseChartInstance.destroy();
        
        window.expenseChartInstance = new Chart(ctx, {
            type: 'doughnut',
            data: { labels: labels, datasets: [{ data: data, backgroundColor: colors, borderWidth: 0 }] },
            options: { 
                responsive: true, maintainAspectRatio: false, 
                plugins: { legend: { position: 'right', labels: { boxWidth: 12, font: { family: 'Inter' } } } },
                cutout: '70%'
            }
        });
    }

    // --- DATA FETCHING ---
    function fetchData() {
        if (localStorage.getItem('auth_role') === 'admin') {
            onSnapshot(collection(db, getCol("accounts")), async (snap) => {
                if (snap.empty) {
                    const defaults = ['Kotak (Salary)', 'Kotak (Personal)', 'BOB', 'Cash'];
                    for(let acc of defaults) await addDoc(collection(db, getCol("accounts")), { name: acc, timestamp: Date.now() });
                    return;
                }
                window.bankAccountsData = [];
                snap.forEach(doc => { let d=doc.data(); d.id=doc.id; window.bankAccountsData.push(d); });
                window.bankAccountsData.sort((a,b) => (a.timestamp||0) - (b.timestamp||0));
                updateAccountDropdowns();
                renderWallets();
            });
        }
        
        onSnapshot(query(collection(db, getCol("transactions")), orderBy("timestamp", "desc")), (snap) => {
            window.debtData = []; snap.forEach(doc => { let d=doc.data(); d.id=doc.id; window.debtData.push(d); });
            renderDebtHistory(); calculateWallets();
        });
        
        if (localStorage.getItem('auth_role') === 'admin') {
            onSnapshot(query(collection(db, getCol("expenses")), orderBy("timestamp", "desc")), (snap) => {
                window.expenseData = []; snap.forEach(doc => { let d=doc.data(); d.id=doc.id; window.expenseData.push(d); });
                renderCashflowHistory(); calculateWallets();
                if (typeof renderExpenseChart === 'function' && document.getElementById('section-cashflow').classList.contains('active')) {
                    renderExpenseChart();
                }
            });
            onSnapshot(query(collection(db, getCol("incomes")), orderBy("timestamp", "desc")), (snap) => {
                window.incomesData = []; snap.forEach(doc => { let d=doc.data(); d.id=doc.id; window.incomesData.push(d); });
                renderCashflowHistory(); calculateWallets();
            });
            onSnapshot(query(collection(db, getCol("transfers")), orderBy("timestamp", "desc")), (snap) => {
                window.transfersData = []; snap.forEach(doc => { let d=doc.data(); d.id=doc.id; window.transfersData.push(d); });
                renderCashflowHistory(); calculateWallets();
            });
        }
    }

    window.deleteRecord = async function(id, colName) {
        if(confirm("Permanently delete this record?")) {
            await deleteDoc(doc(db, colName, id)); showToast("Deleted", "success");
        }
    }

    // --- WALLETS LOGIC ---
    window.calculateWallets = function() {
        if (!window.bankAccountsData || !window.incomesData || !window.expenseData || !window.transfersData || !window.debtData) return;
        
        const balances = {};
        window.bankAccountsData.forEach(a => balances[a.name] = 0);
        let nw = 0;
        
        window.incomesData.forEach(inc => {
            if(balances[inc.account] !== undefined) balances[inc.account] += inc.amount;
            nw += inc.amount;
        });
        window.expenseData.forEach(exp => {
            if(balances[exp.account] !== undefined) balances[exp.account] -= exp.amount;
            nw -= exp.amount;
        });
        window.transfersData.forEach(t => {
            if(balances[t.from] !== undefined) balances[t.from] -= t.amount;
            if(balances[t.to] !== undefined) balances[t.to] += t.amount;
        });
        window.debtData.forEach(d => {
            if(balances[d.account] !== undefined) {
                if(d.type === 'given') balances[d.account] -= d.amount;
                else if(d.type === 'received') balances[d.account] += d.amount;
            }
        });

        // Also update Cashflow Summary Totals
        let totalInc = 0; window.incomesData.forEach(i => totalInc += i.amount);
        let totalExp = 0; window.expenseData.forEach(e => totalExp += e.amount);
        const elInc = document.getElementById('totalIncomeDisplay');
        const elExp = document.getElementById('totalExpenseDisplay');
        if(elInc) elInc.innerText = `₹${totalInc.toLocaleString('en-IN')}`;
        if(elExp) elExp.innerText = `₹${totalExp.toLocaleString('en-IN')}`;

        return { balances, nw };
    };

    window.renderWallets = function() {
        const calcs = calculateWallets();
        if (!calcs) return;
        
        const grid = document.getElementById('wallets-grid');
        if (grid) {
            grid.innerHTML = '';
            const colors = ['#4F46E5', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6'];
            window.bankAccountsData.forEach((acc, i) => {
                const b = calcs.balances[acc.name] || 0;
                const color = colors[i % colors.length];
                grid.innerHTML += `
                    <div class="wallet-card" style="border-left: 4px solid ${color};">
                        <h3>${acc.name}</h3>
                        <div class="amount" style="color: ${b < 0 ? 'var(--danger)' : 'var(--text-main)'}">₹${b.toLocaleString('en-IN')}</div>
                    </div>
                `;
            });
        }
        const nwDisplay = document.getElementById('netWorthDisplay');
        if(nwDisplay) nwDisplay.innerText = `₹${calcs.nw.toLocaleString('en-IN')}`;
    };

    window.toggleTransferForm = () => {
        const el = document.getElementById('transfer-form');
        el.style.display = el.style.display === 'none' ? 'block' : 'none';
    }
    window.executeTransfer = async function() {
        const from = document.getElementById('tf-from').value;
        const to = document.getElementById('tf-to').value;
        const amt = parseFloat(document.getElementById('tf-amount').value);
        if(from === to) return showToast("Cannot transfer to same account", "error");
        if(!amt || amt <= 0) return showToast("Enter a valid amount", "error");
        
        await addDoc(collection(db, getCol("transfers")), { from, to, amount: amt, dateStr: new Date().toLocaleDateString('en-IN'), timestamp: Date.now() });
        showToast("Transfer complete!", "success");
        document.getElementById('tf-amount').value = '';
        toggleTransferForm();
    }

    // --- CASHFLOW LOGIC ---
    window.setCashflowType = function(type) {
        document.getElementById('cf-type').value = type;
        const btnExp = document.getElementById('btn-tab-expense');
        const btnInc = document.getElementById('btn-tab-income');
        const btnSub = document.getElementById('btn-submit-cf');
        
        if(type === 'expense') {
            btnExp.style.background = 'var(--danger)'; btnExp.style.color = 'white';
            btnInc.style.background = '#f1f5f9'; btnInc.style.color = 'var(--text-main)';
            document.getElementById('cat-container').style.display = 'block';
            btnSub.innerHTML = '<i class="fa-solid fa-minus"></i> Log Expense';
            btnSub.className = 'btn-action btn-expense';
        } else {
            btnInc.style.background = 'var(--success)'; btnInc.style.color = 'white';
            btnExp.style.background = '#f1f5f9'; btnExp.style.color = 'var(--text-main)';
            document.getElementById('cat-container').style.display = 'none';
            btnSub.innerHTML = '<i class="fa-solid fa-plus"></i> Add Income';
            btnSub.className = 'btn-action btn-received';
        }
    }

    window.addCashflow = async function() {
        const type = document.getElementById('cf-type').value;
        const amt = parseFloat(document.getElementById('cf-amount').value);
        const date = document.getElementById('cf-date').value;
        const acc = document.getElementById('cf-account').value;
        const note = document.getElementById('cf-note').value;
        const cat = document.getElementById('cf-category').value;
        
        if(!amt || !date) return showToast("Enter valid amount and date", "error");
        const dateStr = new Date(date).toLocaleDateString('en-IN');
        
        if(type === 'expense') {
            await addDoc(collection(db, getCol("expenses")), { amount: amt, note: note||cat, category: cat, account: acc, dateStr, rawDate: date, timestamp: Date.now() });
        } else {
            await addDoc(collection(db, getCol("incomes")), { amount: amt, note: note||'Income', account: acc, dateStr, rawDate: date, timestamp: Date.now() });
        }
        showToast("Saved successfully", "success");
        document.getElementById('cf-amount').value = ''; document.getElementById('cf-note').value = '';
    }

    function renderCashflowHistory() {
        const container = document.getElementById('cashflow-history');
        let combined = [
            ...window.expenseData.map(e => ({...e, _type: 'exp', _icon: 'fa-tag', _cls: 'icon-exp', _valCls: 'amount-expense', _sign: '-'})),
            ...window.incomesData.map(i => ({...i, _type: 'inc', _icon: 'fa-arrow-down', _cls: 'icon-inc', _valCls: 'amount-received', _sign: '+'})),
            ...window.transfersData.map(t => ({...t, _type: 'tf', note: `Transfer to ${t.to}`, account: t.from, _icon: 'fa-money-bill-transfer', _cls: 'icon-tf', _valCls: '', _sign: '⇄'}))
        ];
        combined.sort((a,b) => b.timestamp - a.timestamp);
        
        if (!combined.length) return container.innerHTML = `<div class="empty-state">No cashflow history.</div>`;
        
        container.innerHTML = '';
        combined.forEach(item => {
            const col = item._type === 'exp' ? 'expenses' : (item._type === 'inc' ? 'incomes' : 'transfers');
            container.innerHTML += `
                <div class="history-item">
                    <div class="history-info">
                        <div class="method-icon ${item._cls}"><i class="fa-solid ${item._icon}"></i></div>
                        <div class="details">
                            <span class="item-method">${item.note}</span>
                            <span class="item-date">${item.dateStr || ''} ${item.account ? '&bull; ' + item.account : ''}</span>
                        </div>
                    </div>
                    <div style="display:flex; align-items:center; gap:10px;">
                        <div class="item-amount ${item._valCls}">${item._sign} ₹${item.amount.toLocaleString('en-IN')}</div>
                        <button class="btn-delete-row" onclick="deleteRecord('${item.id}', '${col}')"><i class="fa-solid fa-trash"></i></button>
                    </div>
                </div>`;
        });
    }

    // --- DEBT LOGIC ---
    window.addNewPerson = async function() {
        const name = prompt("Enter new person's name:");
        if (!name || name.trim() === '') return;
        const cleanName = name.trim().charAt(0).toUpperCase() + name.trim().slice(1).toLowerCase();
        
        const q = query(collection(db, getCol("users")), where("name", "==", cleanName));
        const snap = await getDocs(q);
        if (!snap.empty) return showToast("Person already exists!", "error");
        
        const tempPin = Math.floor(1000 + Math.random() * 9000).toString();
        await addDoc(collection(db, getCol("users")), { name: cleanName, pin: tempPin });
        showToast(`${cleanName} added!`, "success");
    };

    window.deletePerson = async function() {
        const p = document.getElementById('debt-person').value;
        if (!p || p === 'ALL') return;
        if (!confirm(`Are you sure you want to completely delete ${p} and ALL their transactions? This cannot be undone.`)) return;
        
        const q1 = query(collection(db, getCol("users")), where("name", "==", p));
        const snap1 = await getDocs(q1);
        snap1.forEach(async (d) => await deleteDoc(d.ref));
        
        const q2 = query(collection(db, getCol("transactions")), where("person", "==", p));
        const snap2 = await getDocs(q2);
        snap2.forEach(async (d) => await deleteDoc(d.ref));
        
        showToast(`${p} deleted successfully.`, "success");
        document.getElementById('admin-person-filter').value = 'ALL';
        renderDebtHistory();
    };

    window.copyShareLink = async function() {
        const p = document.getElementById('debt-person').value;
        if (!p || p === 'ALL') return showToast("Select a person first!", "error");
        
        const q = query(collection(db, getCol("users")), where("name", "==", p));
        const snap = await getDocs(q);
        if (snap.empty) return showToast("User not found!", "error");
        
        const userDoc = snap.docs[0].data();
        const w = localStorage.getItem('auth_workspace') || 'malhar';
        const link = `${window.location.origin}${window.location.pathname}?w=${encodeURIComponent(w)}&n=${encodeURIComponent(userDoc.name)}&p=${userDoc.pin}`;
        
        try {
            if (navigator.clipboard && window.isSecureContext) {
                await navigator.clipboard.writeText(link);
            } else {
                const textArea = document.createElement("textarea");
                textArea.value = link;
                document.body.appendChild(textArea);
                textArea.select();
                document.execCommand("copy");
                textArea.remove();
            }
            showToast("Link copied to clipboard!", "success");
        } catch (err) {
            prompt("Copy this link manually:", link);
        }

        if (navigator.share && /Mobi|Android/i.test(navigator.userAgent)) {
            try { await navigator.share({ title: 'SettleUp Link', text: `Here is your personal link to track our balances:`, url: link }); } catch(e) {}
        }
    };
    window.addDebt = async function(type) {
        const amt = parseFloat(document.getElementById('debt-amount').value);
        const date = document.getElementById('debt-date').value;
        const acc = document.getElementById('debt-account').value;
        const role = localStorage.getItem('auth_role');
        const person = role === 'guest' ? localStorage.getItem('auth_name') : document.getElementById('debt-person').value;

        if(!person) return showToast("Select a person", "error");
        if(!amt || !date) return showToast("Enter amount and date", "error");
        
        await addDoc(collection(db, getCol("transactions")), { person, amount: amt, type, account: acc, dateStr: new Date(date).toLocaleDateString('en-IN'), rawDate: date, timestamp: Date.now() });
        showToast("Transaction saved!", "success"); document.getElementById('debt-amount').value = '';
    };

    window.renderDebtHistory = function() {
        const container = document.getElementById('debt-history');
        const role = localStorage.getItem('auth_role');
        const adminFilter = document.getElementById('admin-person-filter') ? document.getElementById('admin-person-filter').value : 'ALL';
        
        let filteredData = window.debtData;
        if (role === 'guest') {
            filteredData = filteredData.filter(d => d.person.toLowerCase() === localStorage.getItem('auth_name').toLowerCase());
        } else {
            if (adminFilter !== 'ALL') {
                filteredData = filteredData.filter(d => d.person === adminFilter);
                document.getElementById('btn-share-link').style.display = 'block';
                document.getElementById('btn-delete-person').style.display = 'block';
                document.getElementById('debt-person').value = adminFilter;
            } else {
                document.getElementById('btn-share-link').style.display = 'none';
                document.getElementById('btn-delete-person').style.display = 'none';
                document.getElementById('debt-person').value = "";
            }
        }

        const balances = {};
        window.debtData.forEach(d => {
            if (!balances[d.person]) balances[d.person] = 0;
            balances[d.person] += (d.type === 'given' ? d.amount : -d.amount);
        });

        const amountContainer = document.getElementById('debt-amount-container');
        if (role === 'admin' && adminFilter === 'ALL') {
            let owedToMe = 0, iOwe = 0;
            Object.values(balances).forEach(b => { if(b>0) owedToMe+=b; if(b<0) iOwe+=Math.abs(b); });
            amountContainer.innerHTML = `
                <div style="display:flex; gap:10px; margin-bottom: 25px;">
                    <div class="amount-box" style="flex:1; margin-bottom:0; padding:15px; border-left: 4px solid var(--primary);">
                        <div class="amount-label" style="font-size:0.7rem;">People Owe You</div>
                        <div class="total-amount" style="color:var(--primary); font-size:1.4rem;">₹${owedToMe.toLocaleString('en-IN')}</div>
                    </div>
                    <div class="amount-box" style="flex:1; margin-bottom:0; padding:15px; border-left: 4px solid var(--danger);">
                        <div class="amount-label" style="font-size:0.7rem;">You Owe Others</div>
                        <div class="total-amount" style="color:var(--danger); font-size:1.4rem;">₹${iOwe.toLocaleString('en-IN')}</div>
                    </div>
                </div>`;
        } else {
            const p = role === 'guest' ? localStorage.getItem('auth_name') : adminFilter;
            const bal = balances[p] || 0;
            if(bal > 0) amountContainer.innerHTML = `<div class="amount-box" style="text-align:center; border-left: 4px solid var(--primary);"><div class="amount-label">${p} Owes You</div><div class="total-amount" style="color:var(--primary);">₹${bal.toLocaleString('en-IN')}</div></div>`;
            else if(bal < 0) amountContainer.innerHTML = `<div class="amount-box" style="text-align:center; border-left: 4px solid var(--danger);"><div class="amount-label">You Owe ${p}</div><div class="total-amount" style="color:var(--danger);">₹${Math.abs(bal).toLocaleString('en-IN')}</div></div>`;
            else amountContainer.innerHTML = `<div class="amount-box" style="text-align:center; border-left: 4px solid var(--success);"><div class="amount-label">Account Settled</div><div class="total-amount" style="color:var(--success);">₹0</div></div>`;
        }

        if (!filteredData.length) return container.innerHTML = `<div class="empty-state">No transactions yet.</div>`;
        
        container.innerHTML = '';
        filteredData.forEach(item => {
            const isGiven = item.type === 'given';
            const showName = (role === 'admin' && adminFilter === 'ALL') ? `<div class="item-person">${item.person}</div>` : '';
            const delBtn = role === 'admin' ? `<button class="btn-delete-row" onclick="deleteRecord('${item.id}', 'transactions')"><i class="fa-solid fa-trash"></i></button>` : '';
            const accName = item.account || 'Cash';

            container.innerHTML += `
                <div class="history-item">
                    <div class="history-info">
                        <div class="method-icon"><i class="fa-solid fa-receipt"></i></div>
                        <div class="details">
                            ${showName}
                            <span class="item-method">${isGiven ? 'You Gave' : 'You Got'}</span>
                            <span class="item-date">${item.dateStr} &bull; ${accName}</span>
                        </div>
                    </div>
                    <div style="display:flex; align-items:center; gap:10px;">
                        <div class="item-amount ${isGiven ? 'amount-given' : 'amount-received'}">${isGiven ? '+' : '-'} ₹${item.amount.toLocaleString('en-IN')}</div>
                        ${delBtn}
                    </div>
                </div>`;
        });
    };

    // === EXPORTS ===
    window.exportDebtPDF = function() {
        if (!window.debtData || !window.debtData.length) return showToast("No data to export.", "error");
        const role = localStorage.getItem('auth_role');
        const adminFilter = document.getElementById('admin-person-filter') ? document.getElementById('admin-person-filter').value : 'ALL';
        let exportData = window.debtData;
        if (role === 'guest') exportData = exportData.filter(d => d.person.toLowerCase() === localStorage.getItem('auth_name').toLowerCase());
        else if (adminFilter !== 'ALL') exportData = exportData.filter(d => d.person === adminFilter);
        
        if (!exportData.length) return showToast("No data to export.", "error");

        const isSinglePerson = role === 'guest' || adminFilter !== 'ALL';
        const titleStr = isSinglePerson ? `${exportData[0].person}'s Debt Report` : "Global Debt Report";

        const { jsPDF } = window.jspdf;
        const doc = new jsPDF();
        
        doc.setFontSize(20); doc.setTextColor(17, 24, 39); doc.text(titleStr, 14, 22);
        
        let total = 0;
        exportData.forEach(d => total += (d.type === 'given' ? d.amount : -d.amount));

        doc.setFontSize(12);
        if (total < 0) {
            doc.setTextColor(239, 68, 68);
            doc.text(`Total You Owe: Rs. ${Math.abs(total).toLocaleString('en-IN')}`, 14, 30);
        } else {
            doc.setTextColor(79, 70, 229);
            doc.text(`Total Owed to You: Rs. ${total.toLocaleString('en-IN')}`, 14, 30);
        }
        
        doc.setFontSize(10); doc.setTextColor(107, 114, 128); 
        doc.text(`Generated On: ${new Date().toLocaleDateString('en-IN')}`, 14, 36);

        let tableColumn, tableRows;
        if (!isSinglePerson) {
            tableColumn = ["Date", "Person", "Type", "Account", "Amount (Rs)"];
            tableRows = exportData.map(row => [row.rawDate, row.person, row.type === 'given' ? 'Given (+)' : 'Received (-)', row.account || row.method || 'Cash', row.amount.toLocaleString('en-IN')]);
        } else {
            tableColumn = ["Date", "Type", "Account", "Amount (Rs)"];
            tableRows = exportData.map(row => [row.rawDate, row.type === 'given' ? 'Given (+)' : 'Received (-)', row.account || row.method || 'Cash', row.amount.toLocaleString('en-IN')]);
        }

        const amountColIndex = isSinglePerson ? 3 : 4;
        doc.autoTable({
            startY: 42, head: [tableColumn], body: tableRows, theme: 'striped', headStyles: { fillColor: [79, 70, 229] },
            didParseCell: function(data) {
                if (data.section === 'body' && data.column.index === amountColIndex) {
                    data.cell.styles.textColor = exportData[data.row.index].type === 'given' ? [79, 70, 229] : [16, 185, 129];
                    data.cell.styles.halign = 'right';
                    data.cell.styles.fontStyle = 'bold';
                }
            }
        });
        doc.save("SettleUp_Debt_Report.pdf");
    };

    window.exportCashflowPDF = function() {
        if (!window.expenseData.length && !window.incomesData.length) return showToast("No data to export.", "error");

        const { jsPDF } = window.jspdf;
        const doc = new jsPDF();
        
        doc.setFontSize(20);
        doc.text("SettleUp - Cashflow Report", 14, 22);
        
        let totalInc = 0, totalExp = 0;
        const allData = [];
        window.incomesData.forEach(i => { totalInc += i.amount; allData.push({...i, cfType: 'Income'}); });
        window.expenseData.forEach(e => { totalExp += e.amount; allData.push({...e, cfType: 'Expense'}); });
        
        allData.sort((a,b) => b.timestamp - a.timestamp);

        doc.setFontSize(11);
        doc.text(`Total Income: Rs ${totalInc.toLocaleString('en-IN')}`, 14, 32);
        doc.text(`Total Expenses: Rs ${totalExp.toLocaleString('en-IN')}`, 100, 32);

        const tableColumn = ["Date", "Type", "Category/Note", "Account", "Amount (Rs)"];
        const tableRows = allData.map(row => [
            row.dateStr || row.rawDate, 
            row.cfType, 
            row.category || row.note || '-', 
            row.account || 'Cash', 
            row.amount.toLocaleString('en-IN')
        ]);

        doc.autoTable({
            startY: 42, head: [tableColumn], body: tableRows, theme: 'striped', headStyles: { fillColor: [79, 70, 229] },
            didParseCell: function(data) {
                if (data.section === 'body' && data.column.index === 4) {
                    data.cell.styles.textColor = allData[data.row.index].cfType === 'Income' ? [16, 185, 129] : [239, 68, 68];
                    data.cell.styles.halign = 'right';
                    data.cell.styles.fontStyle = 'bold';
                }
            }
        });
        doc.save("SettleUp_Cashflow_Report.pdf");
    };

