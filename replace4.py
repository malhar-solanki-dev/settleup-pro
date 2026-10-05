import re
with open('index.html', 'r', encoding='utf-8') as f:
    text = f.read()

# 1. Add getCol globally
global_funcs = '''
    // Globals
    window.getCol = function(name) {
        let w = localStorage.getItem('auth_workspace');
        if (!w || w.toLowerCase() === 'malhar' || w.toLowerCase() === 'admin') return name;
        return ${w.toLowerCase()}_;
    };
    
    const ADMIN_PIN = "0311";'''
text = text.replace('// Globals\n    const ADMIN_PIN = "0311";', global_funcs)

# 2. Replace collection(db, "...") with collection(db, getCol("..."))
text = re.sub(r'collection\(db, "(.*?)"\)', r'collection(db, getCol("\1"))', text)

# 3. Update magic link logic
magic_link_old = '''const guestN = urlParams.get('n');
            const guestP = urlParams.get('p');
            const q = query(collection'''
magic_link_new = '''const guestN = urlParams.get('n');
            const guestP = urlParams.get('p');
            const w = urlParams.get('w') || 'malhar';
            try { localStorage.setItem('auth_workspace', w); } catch(e){}
            const q = query(collection'''
text = text.replace(magic_link_old, magic_link_new)

# 4. Update loginAsGuest backdoor and guest login to store workspace
# For guest login, they provide Name and PIN. Workspace isn't typed, it's assumed 'malhar' for legacy guests unless they use the link.
# But wait, if they go to the login screen and type Guest name, how do they specify workspace?
# They can't. The guest login form only has Name and PIN. 
# Let's add a Workspace field to Guest login too! But hide it or default it? No, add it!

login_guest_html = '''<input type="text" id="guest-name" placeholder="Your Name" style="width:100%; padding:14px; margin-bottom:15px; border: 1px solid var(--border); border-radius: 12px; font-size: 1rem; font-family: inherit;">
            <input type="password" id="guest-pin" placeholder="PIN" style="width:100%; padding:14px; margin-bottom:20px; border: 1px solid var(--border); border-radius: 12px; font-size: 1rem; font-family: inherit;">'''
login_guest_new = '''<input type="text" id="guest-workspace" placeholder="Workspace (default: malhar)" style="width:100%; padding:14px; margin-bottom:15px; border: 1px solid var(--border); border-radius: 12px; font-size: 1rem; font-family: inherit;">
            <input type="text" id="guest-name" placeholder="Your Name" style="width:100%; padding:14px; margin-bottom:15px; border: 1px solid var(--border); border-radius: 12px; font-size: 1rem; font-family: inherit;">
            <input type="password" id="guest-pin" placeholder="PIN" style="width:100%; padding:14px; margin-bottom:20px; border: 1px solid var(--border); border-radius: 12px; font-size: 1rem; font-family: inherit;">'''
text = text.replace(login_guest_html, login_guest_new)

# Update window.loginAsGuest
login_guest_js_old = '''const n = document.getElementById('guest-name').value.trim(); 
        const p = document.getElementById('guest-pin').value.trim();
        if (!n || !p) return showToast("Enter Name and PIN", "error");'''
login_guest_js_new = '''const n = document.getElementById('guest-name').value.trim(); 
        const p = document.getElementById('guest-pin').value.trim();
        const w = document.getElementById('guest-workspace').value.trim() || 'malhar';
        if (!n || !p) return showToast("Enter Name and PIN", "error");
        try { localStorage.setItem('auth_workspace', w); } catch(e){}'''
text = text.replace(login_guest_js_old, login_guest_js_new)

# 5. Update Admin Modal HTML
admin_modal_old = '''<p style="color:var(--text-muted); margin-bottom: 20px;">Enter master PIN</p>
            <input type="password" id="admin-pin-input"'''
admin_modal_new = '''<p style="color:var(--text-muted); margin-bottom: 20px;">Enter Workspace ID and Master PIN</p>
            <input type="text" id="admin-id-input" placeholder="Workspace ID (e.g. malhar)" style="width:100%; max-width:200px; padding:12px; margin-bottom:15px; border:1px solid var(--border); border-radius:12px; text-align:center; font-size:1.2rem; font-family:inherit;">
            <input type="password" id="admin-pin-input"'''
text = text.replace(admin_modal_old, admin_modal_new)

# Update submitAdminPin
submit_admin_old = '''window.submitAdminPin = function() {
        const inputVal = document.getElementById('admin-pin-input').value.trim();
        if(inputVal === ADMIN_PIN) {
            try { localStorage.setItem('auth_role', 'admin'); localStorage.setItem('auth_name', 'Admin'); } catch(e) {}'''
submit_admin_new = '''window.submitAdminPin = function() {
        const inputVal = document.getElementById('admin-pin-input').value.trim();
        const w = document.getElementById('admin-id-input').value.trim() || 'malhar';
        if(inputVal === ADMIN_PIN) {
            try { localStorage.setItem('auth_role', 'admin'); localStorage.setItem('auth_name', 'Admin'); localStorage.setItem('auth_workspace', w); } catch(e) {}'''
text = text.replace(submit_admin_old, submit_admin_new)

# 6. Update copyShareLink
share_link_old = '''const link = ${window.location.origin}?n=&p=;'''
share_link_new = '''const w = localStorage.getItem('auth_workspace') || 'malhar';
        const link = ${window.location.origin}?w=&n=&p=;'''
text = text.replace(share_link_old, share_link_new)

# 7. Update UI to show the current workspace name in the header!
header_old = '''<div class="user-badge" id="user-badge">Guest</div>'''
header_new = '''<div class="user-badge"><i class="fa-solid fa-server"></i> <span id="workspace-badge" style="text-transform: capitalize; margin-right: 8px; opacity: 0.8;">Malhar</span> <i class="fa-solid fa-user"></i> <span id="user-badge">Guest</span></div>'''
text = text.replace(header_old, header_new)

setup_ui_old = '''document.getElementById('user-badge').innerText = guestName;'''
setup_ui_new = '''document.getElementById('user-badge').innerText = guestName;
        document.getElementById('workspace-badge').innerText = localStorage.getItem('auth_workspace') || 'Malhar';'''
text = text.replace(setup_ui_old, setup_ui_new)

with open('index.html', 'w', encoding='utf-8') as f:
    f.write(text)
