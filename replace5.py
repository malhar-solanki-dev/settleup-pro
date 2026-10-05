import re
with open('index.html', 'r', encoding='utf-8') as f:
    text = f.read()

# 1. Update Admin Modal HTML
old_modal = '''<button class="btn-login" style="background:var(--danger);" onclick="submitAdminPin()">Unlock</button>
    </div>'''
new_modal = '''<button class="btn-login" style="background:var(--danger); margin-bottom: 15px;" onclick="submitAdminPin()">Unlock</button>
        <div style="text-align:center;">
            <a href="#" onclick="createAdminWorkspace()" style="color:var(--primary); font-weight:600; text-decoration:none;">Or Create New Workspace</a>
        </div>
    </div>'''
text = text.replace(old_modal, new_modal)

# Also update the placeholder of admin-id-input to be lowercase friendly
text = text.replace('id="admin-id-input" placeholder="Workspace ID (e.g. malhar)"', 'id="admin-id-input" placeholder="Workspace ID" style="text-transform:lowercase;"')


# 2. Update submitAdminPin and inject createAdminWorkspace
old_js = '''window.submitAdminPin = function() {
        const inputVal = document.getElementById('admin-pin-input').value.trim();
        const w = document.getElementById('admin-id-input').value.trim() || 'malhar';
        if(inputVal === ADMIN_PIN) {
            try { localStorage.setItem('auth_role', 'admin'); localStorage.setItem('auth_name', 'Admin'); localStorage.setItem('auth_workspace', w); } catch(e) {}
            document.getElementById('admin-modal').style.display = 'none';
            document.getElementById('login-screen').style.display = 'none';
            document.getElementById('app-container').style.display = 'block';
            setupUIForRole('admin', 'Admin');
            fetchData();
        } else {
            showToast("Incorrect PIN!", "error");
            document.getElementById('admin-pin-input').value = '';
        }
    };'''
new_js = '''window.createAdminWorkspace = async function() {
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
    };'''
text = text.replace(old_js, new_js)

# 3. Update the Guest backdoor login just in case!
old_guest_backdoor = '''// Backdoor Admin Login
        if (n.toLowerCase() === 'admin' && p === ADMIN_PIN) {
            try { localStorage.setItem('auth_role', 'admin'); localStorage.setItem('auth_name', 'Admin'); localStorage.setItem('auth_workspace', w); } catch(e) {}
            document.getElementById('login-screen').style.display = 'none';
            document.getElementById('app-container').style.display = 'block';
            setupUIForRole('admin', 'Admin');
            fetchData();
            return;
        }'''
# Let's completely remove the guest backdoor because admins should use the lock icon. 
text = text.replace(old_guest_backdoor, '')

with open('index.html', 'w', encoding='utf-8') as f:
    f.write(text)
