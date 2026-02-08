// --- CONSTANTS & DATA ---
const STORAGE_KEYS = {
    THEME: 'theme',
    USERS: 'users',
    CURRENT_USER: 'currentUser',
    VANS: 'vans',
    DRIVERS: 'drivers',
    BOOKINGS: 'bookings'
};

const DEFAULT_VANS = [
    { plate: 'ฮต - 8713', condition: 'ปกติ', image: 'van1.png' },
    { plate: 'ฮพ - 7640', condition: 'ดี', image: 'van2.png' },
    { plate: 'อล - 7917', condition: 'ปกติ', image: 'van3.png' },
    { plate: 'ฮภ - 1844', condition: 'ดี', image: 'van4.png' },
    { plate: '41 - 3935', condition: 'ซ่อมบำรุง', image: 'van5.png' }
];

const DEFAULT_DRIVERS = [
    { name: 'นายชาตรี นรเอี่ยม' },
    { name: 'นายอุธร บุตรมี' },
    { name: 'นายพันธ์ ปลั่งกลาง' },
    { name: 'นายศักดิ์ชัย บุรเอี่ยม' }
];

// --- STATE ---
let state = {
    currentUser: null,
    users: [],
    vans: [],
    drivers: [],
    bookings: []
};

// --- INIT ---
document.addEventListener('DOMContentLoaded', () => {
    loadData();
    initTheme();
    checkAuth();
    setupEventListeners();
});

// --- DATA MANAGEMENT ---
function loadData() {
    state.users = JSON.parse(localStorage.getItem(STORAGE_KEYS.USERS) || '[]');
    state.vans = JSON.parse(localStorage.getItem(STORAGE_KEYS.VANS) || JSON.stringify(DEFAULT_VANS));
    state.drivers = JSON.parse(localStorage.getItem(STORAGE_KEYS.DRIVERS) || JSON.stringify(DEFAULT_DRIVERS));
    state.bookings = JSON.parse(localStorage.getItem(STORAGE_KEYS.BOOKINGS) || '[]');
    state.currentUser = JSON.parse(localStorage.getItem(STORAGE_KEYS.CURRENT_USER) || 'null');

    if (!localStorage.getItem(STORAGE_KEYS.VANS)) saveData();
}

function saveData() {
    localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(state.users));
    localStorage.setItem(STORAGE_KEYS.VANS, JSON.stringify(state.vans));
    localStorage.setItem(STORAGE_KEYS.DRIVERS, JSON.stringify(state.drivers));
    localStorage.setItem(STORAGE_KEYS.BOOKINGS, JSON.stringify(state.bookings));

    if (state.currentUser) {
        localStorage.setItem(STORAGE_KEYS.CURRENT_USER, JSON.stringify(state.currentUser));
    } else {
        localStorage.removeItem(STORAGE_KEYS.CURRENT_USER);
    }
}

// --- AUTHENTICATION ---
function checkAuth() {
    const authContainer = document.getElementById('auth-container');
    const appContainer = document.getElementById('app-container');
    const navAdmin = document.getElementById('nav-admin');

    if (state.currentUser) {
        authContainer.classList.add('hidden');
        appContainer.classList.remove('hidden');

        // Admin Check
        const navManagement = document.querySelector('.nav-item[data-view="management"]');
        if (state.currentUser.role === 'admin') {
            navAdmin.classList.remove('hidden');
            if (navManagement) navManagement.classList.remove('hidden');
        } else {
            navAdmin.classList.add('hidden');
            if (navManagement) navManagement.classList.add('hidden');
        }

        initApp();
    } else {
        authContainer.classList.remove('hidden');
        appContainer.classList.add('hidden');
    }
}

function handleLogin(e) {
    e.preventDefault();
    const username = document.getElementById('login-username').value;
    const password = document.getElementById('login-password').value;

    // Admin Login Check
    if (username === 'root' && password === '12345') {
        const adminUser = {
            fullname: 'ผู้ดูแลระบบ',
            position: 'Administrator',
            username: 'root',
            role: 'admin'
        };
        state.currentUser = adminUser;
        saveData();
        checkAuth();
        return;
    }

    // Normal User Login
    const user = state.users.find(u => u.username === username && u.password === password);

    if (user) {
        state.currentUser = user;
        saveData();
        checkAuth();
    } else {
        alert('ชื่อผู้ใช้งานหรือรหัสผ่านไม่ถูกต้อง');
    }
}

function handleRegister(e) {
    e.preventDefault();
    const fullname = document.getElementById('reg-fullname').value;
    const position = document.getElementById('reg-position').value;
    const username = document.getElementById('reg-username').value;
    const password = document.getElementById('reg-password').value;

    if (state.users.find(u => u.username === username)) {
        alert('ชื่อผู้ใช้งานนี้มีอยู่ในระบบแล้ว');
        return;
    }

    // Prevent registering as root
    if (username === 'root') {
        alert('ไม่สามารถใช้ชื่อผู้ใช้งานนี้ได้');
        return;
    }

    const newUser = { fullname, position, username, password, role: 'user' };
    state.users.push(newUser);
    state.currentUser = newUser;
    saveData();
    checkAuth();
}

function handleLogout() {
    state.currentUser = null;
    saveData();
    window.location.reload();
}

// --- APP LOGIC ---
function initApp() {
    updateUserProfile();
    renderDashboard();
    renderManagementLists();
    populateBookingForm();

    if (state.currentUser.role === 'admin') {
        renderAdminDashboard();
    }
}

function updateUserProfile() {
    document.getElementById('display-name').textContent = state.currentUser.fullname;
    document.getElementById('display-role').textContent = state.currentUser.position;
}

function populateBookingForm() {
    // User requested to NOT auto-fill/force these fields.
    // Leaving them empty for manual entry.
    renderBookingOptions();
}

// --- DASHBOARD ---
function renderDashboard() {
    const totalVans = state.vans.length;
    const availableVans = state.vans.filter(v => v.condition === 'ปกติ' || v.condition === 'ดี').length;
    const totalBookings = state.bookings.length;
    const pendingBookings = state.bookings.filter(b => b.status === 'pending').length;

    document.getElementById('stat-total-vans').textContent = totalVans;
    document.getElementById('stat-available-vans').textContent = availableVans;
    document.getElementById('stat-total-bookings').textContent = totalBookings;
    document.getElementById('stat-pending').textContent = pendingBookings;

    const grid = document.getElementById('van-status-grid');
    grid.innerHTML = state.vans.map(van => {
        // Simple logic: If any approved booking for today exists, it's busy.
        // For demo, just showing 'Available' unless manually toggled (which we don't have yet)
        const isAvailable = true;
        const statusClass = isAvailable ? 'status-free' : 'status-busy';
        const statusText = isAvailable ? 'ว่าง' : 'ไม่ว่าง';

        return `
            <div class="van-card">
                <div class="van-card-header">
                    <div style="font-size: 2rem; color: var(--primary-color);">
                        <i class="fas fa-shuttle-van"></i>
                    </div>
                    <span class="van-status ${statusClass}"><i class="fas fa-circle" style="font-size: 8px;"></i> ${statusText}</span>
                </div>
                <div>
                    <h3 style="margin-bottom: 5px;">${van.plate}</h3>
                     <p style="font-size: 0.9rem; color: #888;">สภาพ: ${van.condition}</p>
                     <p style="font-size: 0.8rem; color: var(--text-color); margin-top: 5px;"><i class="fas fa-users"></i> รองรับสูงสุด 12 ที่นั่ง</p>
                </div>
                <div style="font-size: 0.9rem;">
                    <i class="fas fa-user-tie"></i> คนขับ: -
                </div>
            </div>
        `;
    }).join('');
}

// --- ADMIN DASHBOARD ---
function renderAdminDashboard() {
    const pendingList = document.getElementById('admin-pending-list');
    const historyList = document.getElementById('admin-history-list');

    const pendingRequests = state.bookings.filter(b => b.status === 'pending');
    const historyRequests = state.bookings.filter(b => b.status !== 'pending');

    if (pendingRequests.length === 0) {
        pendingList.innerHTML = '<p style="text-align: center; color: #888; padding: 20px;">ไม่มีคำขอจองในขณะนี้</p>';
    } else {
        pendingList.innerHTML = pendingRequests.map(booking => `
            <div class="request-card">
                <div class="req-header">
                    <h4>${booking.destination}</h4>
                    <span class="badge badge-pending">รออนุมัติ</span>
                </div>
                <div class="req-detail"><i class="fas fa-user"></i> ${booking.name} (${booking.position})</div>
                <div class="req-detail"><i class="fas fa-calendar"></i> ${booking.dateStart} - ${booking.dateEnd}</div>
                <div class="req-detail"><i class="fas fa-clock"></i> ${booking.timeStart} - ${booking.timeEnd}</div>
                <div class="req-detail"><i class="fas fa-users"></i> ${booking.passengers} คน</div>
                <div class="req-detail"><i class="fas fa-shuttle-van"></i> ${getVanPlate(booking.selectedVanIndex)}</div>
                <div class="req-actions">
                    <button onclick="approveBooking(${booking.id})" class="btn-approve">อนุมัติ</button>
                    <button onclick="rejectBooking(${booking.id})" class="btn-reject">ไม่อนุมัติ</button>
                </div>
            </div>
        `).join('');
    }

    historyList.innerHTML = historyRequests.map(booking => `
        <div class="request-card status-${booking.status}">
            <div class="req-header">
                <h4>${booking.destination}</h4>
                <span class="badge badge-${booking.status}">${booking.status === 'approved' ? 'อนุมัติแล้ว' : 'ไม่อนุมัติ'}</span>
            </div>
            <div class="req-detail"><i class="fas fa-user"></i> ${booking.name}</div>
            <div class="req-detail"><i class="fas fa-calendar"></i> ${booking.dateStart}</div>
        </div>
    `).join('');
}

function getVanPlate(index) {
    if (index === undefined || index === null) return 'ไม่ระบุ';
    return state.vans[index] ? state.vans[index].plate : 'ไม่ระบุ';
}

// Make functions global for inline onclick
window.approveBooking = function (id) {
    const booking = state.bookings.find(b => b.id === id);
    if (booking) {
        booking.status = 'approved';
        saveData();
        renderAdminDashboard();
        renderDashboard(); // Update stats
        alert('อนุมัติการจองเรียบร้อยแล้ว');
    }
};

window.rejectBooking = function (id) {
    const booking = state.bookings.find(b => b.id === id);
    if (booking) {
        booking.status = 'rejected';
        saveData();
        renderAdminDashboard();
        renderDashboard();
        alert('ปฏิเสธคำขอจองเรียบร้อยแล้ว');
    }
};


// --- NAVIGATION ---
function switchView(viewName) {
    document.querySelectorAll('.nav-item').forEach(btn => {
        if (btn.dataset.view === viewName) btn.classList.add('active');
        else btn.classList.remove('active');
    });

    document.querySelectorAll('.view-section').forEach(section => {
        section.classList.remove('active');
    });
    document.getElementById(`view-${viewName}`).classList.add('active');

    if (viewName === 'dashboard') renderDashboard();
    if (viewName === 'booking') populateBookingForm();
    if (viewName === 'admin-dashboard') renderAdminDashboard(); // Refresh
}

// --- BOOKING & MANAGEMENT ---
function renderBookingOptions() {
    const vanList = document.getElementById('van-selection-list');
    const driverList = document.getElementById('driver-selection-list');

    vanList.innerHTML = state.vans.map((van, index) => `
        <label class="radio-item">
            <input type="radio" name="selected-van" value="${index}" required>
            <span>${van.plate}</span>
        </label>
    `).join('');

    driverList.innerHTML = state.drivers.map((driver, index) => `
        <label class="radio-item">
            <input type="radio" name="selected-driver" value="${index}" required>
            <span>${driver.name}</span>
        </label>
    `).join('');
}

function renderManagementLists() {
    const manageVanList = document.getElementById('manage-van-list');
    const manageDriverList = document.getElementById('manage-driver-list');

    manageVanList.innerHTML = state.vans.map(van => `<li>${van.plate} <span style="font-size:0.8em; color:grey">(${van.condition})</span></li>`).join('');
    manageDriverList.innerHTML = state.drivers.map(driver => `<li>${driver.name}</li>`).join('');
}

function handleAddResource(e) {
    e.preventDefault();
    const type = document.getElementById('resource-type').value;
    const name = document.getElementById('resource-name').value;

    if (name) {
        if (type === 'van') {
            state.vans.push({ plate: name, condition: 'ปกติ' });
        } else {
            state.drivers.push({ name: name });
        }
        saveData();
        renderManagementLists();
        renderDashboard();
        document.getElementById('resource-name').value = '';
        toggleModal('add-modal', false);
    }
}

// --- SUBMIT BOOKING (Renamed from Print) ---
function handleSubmitBooking() {
    // 1. Validate
    if (!form.checkValidity()) {
        form.reportValidity();
        return;
    }

    const passengers = parseInt(document.getElementById('trip-passengers').value);
    if (passengers < 1 || passengers > 12) {
        alert('จำนวนผู้โดยสารต้องอยู่ระหว่าง 1 ถึง 12 ท่าน');
        return;
    }

    // 2. Gather Data
    const formData = {
        id: Date.now(), // Simple ID
        status: 'pending',
        timestamp: new Date().toISOString(),
        name: document.getElementById('booker-name').value,
        position: document.getElementById('booker-position').value,
        destination: document.getElementById('trip-destination').value,
        purpose: document.getElementById('trip-purpose').value,
        passengers: document.getElementById('trip-passengers').value,
        dateStart: formatDate(document.getElementById('date-start').value),
        dateEnd: formatDate(document.getElementById('date-end').value),
        timeStart: document.getElementById('time-start').value,
        timeEnd: document.getElementById('time-end').value,
        selectedVanIndex: document.querySelector('input[name="selected-van"]:checked')?.value,
        selectedDriverIndex: document.querySelector('input[name="selected-driver"]:checked')?.value
    };

    // 3. Save
    state.bookings.unshift(formData);
    saveData();
    renderDashboard();

    // 4. Feedback & Reset
    alert('ส่งคำขอจองรถเรียบร้อยแล้ว! กรุณารอการอนุมัติจากผู้ดูแลระบบ');
    form.reset();
    populateBookingForm(); // Restore name/position
    switchView('dashboard');
}

// --- UTILS ---
function initTheme() {
    const savedTheme = localStorage.getItem(STORAGE_KEYS.THEME) || 'light';
    document.documentElement.setAttribute('data-theme', savedTheme);
}

function toggleTheme() {
    const currentTheme = document.documentElement.getAttribute('data-theme');
    const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', newTheme);
    localStorage.setItem(STORAGE_KEYS.THEME, newTheme);
}

function formatDate(dateStr) {
    if (!dateStr) return '';
    const date = new Date(dateStr);
    const day = date.getDate();
    const month = date.toLocaleString('th-TH', { month: 'short' });
    const year = (date.getFullYear() + 543).toString().slice(-2);
    return `${day} ${month} ${year}`;
}

function toggleModal(modalId, show) {
    const modal = document.getElementById(modalId);
    if (show) {
        modal.classList.remove('hidden');
        setTimeout(() => modal.classList.add('visible'), 10);
    } else {
        modal.classList.remove('visible');
        setTimeout(() => modal.classList.add('hidden'), 300);
    }
}

// --- EVENT LISTENERS ---
function setupEventListeners() {
    document.getElementById('login-form').addEventListener('submit', handleLogin);
    document.getElementById('register-form').addEventListener('submit', handleRegister);
    document.getElementById('logout-btn').addEventListener('click', handleLogout);

    document.getElementById('to-register').addEventListener('click', (e) => {
        e.preventDefault();
        document.getElementById('login-form').classList.remove('active');
        document.getElementById('register-form').classList.add('active');
    });

    document.getElementById('to-login').addEventListener('click', (e) => {
        e.preventDefault();
        document.getElementById('register-form').classList.remove('active');
        document.getElementById('login-form').classList.add('active');
    });

    const togglePassword = document.getElementById('toggle-password');
    if (togglePassword) {
        togglePassword.addEventListener('click', function () {
            const passwordInput = document.getElementById('login-password');
            const type = passwordInput.getAttribute('type') === 'password' ? 'text' : 'password';
            passwordInput.setAttribute('type', type);
            this.classList.toggle('fa-eye');
            this.classList.toggle('fa-eye-slash');
        });
    }

    document.querySelectorAll('.nav-item').forEach(btn => {
        btn.addEventListener('click', () => switchView(btn.dataset.view));
    });

    document.getElementById('quick-book-btn').addEventListener('click', () => switchView('booking'));
    document.getElementById('theme-toggle').addEventListener('click', toggleTheme);
    document.getElementById('map-btn').addEventListener('click', () => toggleModal('map-modal', true));
    document.getElementById('add-resource-btn').addEventListener('click', () => toggleModal('add-modal', true));

    document.querySelectorAll('.close-modal').forEach(btn => {
        btn.addEventListener('click', (e) => toggleModal(e.target.closest('.modal').id, false));
    });

    document.querySelectorAll('.loc-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            document.getElementById('trip-destination').value = btn.dataset.loc;
            toggleModal('map-modal', false);
        });
    });

    document.getElementById('add-resource-form').addEventListener('submit', handleAddResource);
    document.getElementById('submit-booking-btn').addEventListener('click', handleSubmitBooking);
}
