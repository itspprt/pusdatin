// app.js

// ---------------------------------------------------
// ⭐ KONFIGURASI UMUM DAN FIREBASE ⭐
// ---------------------------------------------------

// Ambil Peran Pengguna saat ini
const userRole = localStorage.getItem('userRole'); 
const isAdmin = userRole === 'Admin'; 

// Logika Login Awal
if (localStorage.getItem('isLoggedIn') !== 'true') {
    // Redirect ke login.html jika belum login, kecuali jika halaman saat ini adalah login.html
    if (!window.location.pathname.includes('login.html')) {
        window.location.href = 'login.html'; 
    }
} else {
    // Tampilkan pesan selamat datang setelah login
    const userName = localStorage.getItem('userName') || 'Pengguna';
    const welcomeMessageElement = document.getElementById('welcome-message');
    if(welcomeMessageElement) {
        welcomeMessageElement.textContent = `Selamat datang, ${userName}!`;
    }
}


// LOGIKA LOGOUT
const logoutBtn = document.getElementById('logout-btn');
if(logoutBtn) {
    logoutBtn.addEventListener('click', function() {
        localStorage.removeItem('isLoggedIn');
        localStorage.removeItem('userRole');
        localStorage.removeItem('userName');
        window.location.href = 'login.html';
    });
}

// KONFIGURASI FIREBASE ANDA
const firebaseConfig = {
    apiKey: "AIzaSyBb4kNrsXEcNNpKL27Uzupy9xZe9u7m3UY", // GANTI DENGAN KUNCI ANDA YANG SEBENARNYA
    authDomain: "datakgi-491b3.firebaseapp.com",
    databaseURL: "https://datakgi-491b3-default-rtdb.firebaseio.com", 
    projectId: "datakgi-491b3", 
    storageBucket: "datakgi-491b3.firebasestorage.app",
    messagingSenderId: "741937089375",
    appId: "1:741937089375:web:284bc27dcb4400f06804ea",
    measurementId: "G-3HCCK3NMNE"
};

// Inisialisasi Firebase
firebase.initializeApp(firebaseConfig);
const database = firebase.database();

// Referensi Node Database untuk setiap kategori
const memberRef = database.ref('dataMember'); 
const inventoryRef = database.ref('dataInventaris'); 
const jobLinksRef = database.ref('dokumentasiPekerjaan');
const cctvRef = database.ref('dataCCTV');
const emailRef = database.ref('dataEmail');
const esbRef = database.ref('dataESB');


// ---------------------------------------------------
// ⭐ FUNGSI GENERIK FIREBASE (Download, Delete, Summary) ⭐
// ---------------------------------------------------

/** Fungsi Generik untuk Hapus Data (Hanya Admin) */
window.deleteData = function(ref, key, itemName) {
    if (!isAdmin) {
        alert('Akses Ditolak: Hanya admin yang dapat menghapus data.');
        return;
    }
    if (confirm(`Apakah Anda yakin ingin menghapus data ${itemName} ini secara permanen?`)) {
        ref.child(key).remove()
            .then(() => {
                console.log(`${itemName} berhasil dihapus dari Realtime DB.`);
            })
            .catch(error => {
                console.error(`Gagal menghapus ${itemName}:`, error);
                alert(`Gagal menghapus ${itemName}. Cek konsol untuk detail.`);
            });
    }
}

/** Fungsi Generik untuk Download Data CSV */
window.downloadDataAsCsv = function(dbRef, filename) {
    dbRef.once('value')
        .then(snapshot => {
            const data = snapshot.val();
            if (!data) {
                alert(`Tidak ada data yang tersimpan di ${filename.replace('.csv', '')}.`);
                return;
            }

            // Ubah objek Firebase menjadi Array of Objects
            const dataArray = Object.keys(data).map(key => {
                const item = { ...data[key] };
                delete item.timestamp;
                item['id_firebase'] = key;

                // Cleanup data spesifik
                if (item.url && item.title) {
                    item.link_url = item.url;
                    delete item.url;
                }
                if (item.password) {
                    item.password = "TERENKRIPSI/RAHASIA"; // Jangan simpan password ke CSV mentah
                }

                return item;
            });
            
            // Konversi Array of Objects ke CSV
            const csv = Papa.unparse(dataArray);

            // Buat dan Unduh File
            const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
            const link = document.createElement('a');
            const url = URL.createObjectURL(blob);
            
            link.setAttribute('href', url);
            link.setAttribute('download', filename);
            link.style.visibility = 'hidden';
            
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            
            alert(`Data ${filename} berhasil diunduh!`);
        })
        .catch(error => {
            console.error("Gagal mengunduh data: ", error);
            alert('Gagal mengunduh data. Cek konsol untuk detail.');
        });
}

/** Fungsi Generik untuk Memuat Ringkasan (Untuk index.html) */
window.loadSummary = function(dbPath, elementId) {
    database.ref(dbPath).once('value', (snapshot) => {
        const count = snapshot.exists() ? snapshot.numChildren() : 0;
        const element = document.getElementById(elementId);
        if (element) {
            element.textContent = count;
        }
    }).catch(error => {
        console.error(`Gagal memuat ringkasan ${dbPath}:`, error);
        const element = document.getElementById(elementId);
        if (element) {
            element.textContent = "Error";
        }
    });
}

// ---------------------------------------------------
// ⭐ LOGIKA SPESIFIK UNTUK MASING-MASING HALAMAN ⭐
// ---------------------------------------------------

// ===================================================
// 1. DATA SDM/KARYAWAN (member.html)
// ===================================================
window.loadMemberData = function() {
    const container = document.getElementById('member-list');
    const form = document.getElementById('member-data-form');
    const downloadBtn = document.getElementById('download-member-btn');

    if (!container) return; // Pastikan elemen ada di halaman ini

    if (form) {
        form.addEventListener('submit', async function(e) {
            e.preventDefault();
            const name = document.getElementById('member-name').value.trim();
            const nik = document.getElementById('member-nik').value.trim();
            const position = document.getElementById('member-position').value.trim();
            const division = document.getElementById('member-division').value.trim();
            
            try {
                await memberRef.push({ nama: name, nik: nik, jabatan: position, divisi: division, timestamp: Date.now() });
                alert(`Data SDM (${name}) berhasil disimpan!`);
                form.reset();
            } catch (error) {
                console.error("Error menyimpan data SDM: ", error);
                alert('Gagal menyimpan data SDM. Cek konsol.');
            }
        });
    }

    if (downloadBtn) {
        downloadBtn.addEventListener('click', () => {
            downloadDataAsCsv(memberRef, 'data_sdm_karyawan.csv');
        });
    }

    // Load Data
    container.innerHTML = '<p class="text-gray-500 text-sm p-1">Memuat data dari Firebase...</p>';
    memberRef.on('value', (snapshot) => {
        container.innerHTML = '';
        const data = snapshot.val();
        if (!data) { container.innerHTML = '<p class="text-gray-500 text-sm p-1">Belum ada data SDM tersimpan.</p>'; return; }

        const sortedKeys = Object.keys(data).sort((a, b) => data[b].timestamp - data[a].timestamp);

        sortedKeys.forEach(key => {
            const item = data[key];
            const itemElement = document.createElement('div');
            itemElement.className = 'flex justify-between items-start p-2 bg-gray-100 rounded border-l-4 border-blue-400';
            
            const deleteButtonHTML = isAdmin ? 
                `<button class="admin-delete-btn ml-2 flex-shrink-0" title="Hapus Data SDM" onclick="deleteData(memberRef, '${key}', 'SDM ${item.nama}')">
                    <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path></svg>
                </button>` : '';

            itemElement.innerHTML = `
                <div class="truncate">
                    <p class="font-semibold text-sm truncate">${item.nama} (${item.nik})</p>
                    <p class="text-xs text-gray-600 truncate">${item.jabatan} - ${item.divisi}</p>
                </div>
                ${deleteButtonHTML}
                `;
            container.appendChild(itemElement);
        });
    }, error => {
        console.error("Error saat memuat data SDM: ", error);
        container.innerHTML = '<p class="text-red-500 text-sm p-1">Gagal memuat data. Cek koneksi atau aturan Firebase.</p>';
    });
}


// ===================================================
// 2. DATA INVENTARIS (inventaris.html)
// ===================================================
window.loadInventoryData = function() {
    const container = document.getElementById('inventory-list');
    const form = document.getElementById('inventory-form');
    const downloadBtn = document.getElementById('download-inventory-btn');

    if (!container) return; 

    if (form) {
        form.addEventListener('submit', async function(e) {
            e.preventDefault();
            const location = document.getElementById('inventory-location').value;
            const name = document.getElementById('item-name').value.trim();
            const code = document.getElementById('item-code').value.trim();
            const holder = document.getElementById('item-holder').value.trim();
            const position = document.getElementById('item-position').value.trim();
            
            try {
                await inventoryRef.push({ lokasi: location, nama_barang: name, kode_barang: code, pemegang: holder, jabatan: position, timestamp: Date.now() });
                alert(`Data Inventaris (${name}) berhasil disimpan!`);
                form.reset();
            } catch (error) {
                console.error("Error menyimpan data Inventaris: ", error);
                alert('Gagal menyimpan data Inventaris. Cek konsol.');
            }
        });
    }

    if (downloadBtn) {
        downloadBtn.addEventListener('click', () => {
            downloadDataAsCsv(inventoryRef, 'data_inventaris.csv');
        });
    }

    // Load Data
    container.innerHTML = '<p class="text-gray-500 text-sm p-1">Memuat data...</p>';
    inventoryRef.on('value', (snapshot) => {
        container.innerHTML = '';
        const data = snapshot.val();
        if (!data) { container.innerHTML = '<p class="text-gray-500 text-sm p-1">Belum ada data Inventaris tersimpan.</p>'; return; }

        const sortedKeys = Object.keys(data).sort((a, b) => data[b].timestamp - data[a].timestamp);

        sortedKeys.forEach(key => {
            const item = data[key];
            const itemElement = document.createElement('div');
            itemElement.className = 'flex justify-between items-start p-2 bg-gray-100 rounded border-l-4 border-green-400';
            
            const deleteButtonHTML = isAdmin ? 
                `<button class="admin-delete-btn ml-2 flex-shrink-0" title="Hapus Inventaris" onclick="deleteData(inventoryRef, '${key}', 'Inventaris ${item.nama_barang}')">
                    <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path></svg>
                </button>` : '';

            itemElement.innerHTML = `
                <div class="truncate">
                    <p class="font-semibold text-sm truncate">${item.nama_barang} (${item.kode_barang})</p>
                    <p class="text-xs text-gray-600 truncate">Pemegang: ${item.pemegang} | Lokasi: ${item.lokasi}</p>
                </div>
                ${deleteButtonHTML}
                `;
            container.appendChild(itemElement);
        });
    }, error => {
        console.error("Error saat memuat data Inventaris: ", error);
        container.innerHTML = '<p class="text-red-500 text-sm p-1">Gagal memuat data. Cek koneksi atau aturan Firebase.</p>';
    });
}


// ===================================================
// 3. DOKUMENTASI PEKERJAAN (docs.html)
// ===================================================
window.loadDocsData = function() {
    const container = document.getElementById('links-list');
    const form = document.getElementById('add-link-form');
    const downloadBtn = document.getElementById('download-docs-btn');

    if (!container) return; 

    if (form) {
        form.addEventListener('submit', async function(e) {
            e.preventDefault();
            const title = document.getElementById('link-title').value.trim();
            const url = document.getElementById('link-url').value.trim();
            
            try {
                await jobLinksRef.push({ title: title, url: url, timestamp: Date.now() });
                alert(`Link Dokumen (${title}) berhasil disimpan!`);
                form.reset();
            } catch (error) {
                console.error("Error menyimpan link dokumen: ", error);
                alert('Gagal menyimpan link dokumen. Cek konsol.');
            }
        });
    }

    if (downloadBtn) {
        downloadBtn.addEventListener('click', () => {
            downloadDataAsCsv(jobLinksRef, 'dokumentasi_pekerjaan.csv');
        });
    }

    // Load Data
    container.innerHTML = '<p class="text-gray-500 text-sm p-1">Memuat data...</p>';
    jobLinksRef.on('value', (snapshot) => {
        container.innerHTML = '';
        const data = snapshot.val();
        if (!data) { container.innerHTML = '<p class="text-gray-500 text-sm p-1">Belum ada link dokumen tersimpan.</p>'; return; }

        const sortedKeys = Object.keys(data).sort((a, b) => data[b].timestamp - data[a].timestamp);

        sortedKeys.forEach(key => {
            const item = data[key];
            const itemElement = document.createElement('div');
            itemElement.className = 'flex justify-between items-start p-2 bg-gray-100 rounded border-l-4 border-yellow-400';
            
            const deleteButtonHTML = isAdmin ? 
                `<button class="admin-delete-btn ml-2 flex-shrink-0" title="Hapus Dokumen" onclick="deleteData(jobLinksRef, '${key}', 'Dokumen ${item.title}')">
                    <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path></svg>
                </button>` : '';

            itemElement.innerHTML = `
                <div class="truncate">
                    <p class="font-semibold text-sm truncate">${item.title}</p>
                    <a href="${item.url}" target="_blank" class="text-xs text-blue-500 hover:underline truncate block max-w-full">${item.url}</a>
                </div>
                ${deleteButtonHTML}
                `;
            container.appendChild(itemElement);
        });
    }, error => {
        console.error("Error saat memuat data Dokumen: ", error);
        container.innerHTML = '<p class="text-red-500 text-sm p-1">Gagal memuat data. Cek koneksi atau aturan Firebase.</p>';
    });
}

// ===================================================
// 4. DATA AKUN CCTV (cctv.html)
// ===================================================
window.loadCctvData = function() {
    const container = document.getElementById('cctv-list');
    const form = document.getElementById('cctv-form');
    const downloadBtn = document.getElementById('download-cctv-btn');

    if (!container) return; 

    if (form) {
        form.addEventListener('submit', async function(e) {
            e.preventDefault();
            const name = document.getElementById('cctv-name').value.trim();
            const id = document.getElementById('cctv-id').value.trim();
            const location = document.getElementById('cctv-location').value.trim();
            const kode = document.getElementById('cctv-kode').value.trim();
            
            try {
                await cctvRef.push({ nama: name, id: id, lokasi: location, kode_akses: kode, timestamp: Date.now() });
                alert(`Data CCTV (${name}) berhasil disimpan!`);
                form.reset();
            } catch (error) {
                console.error("Error menyimpan data CCTV: ", error);
                alert('Gagal menyimpan data CCTV. Cek konsol.');
            }
        });
    }

    if (downloadBtn) {
        downloadBtn.addEventListener('click', () => {
            downloadDataAsCsv(cctvRef, 'data_cctv.csv');
        });
    }

    // Load Data
    container.innerHTML = '<p class="text-gray-500 text-sm p-1">Memuat data...</p>';
    cctvRef.on('value', (snapshot) => {
        container.innerHTML = '';
        const data = snapshot.val();
        if (!data) { container.innerHTML = '<p class="text-gray-500 text-sm p-1">Belum ada data CCTV tersimpan.</p>'; return; }

        const sortedKeys = Object.keys(data).sort((a, b) => data[b].timestamp - data[a].timestamp);

        sortedKeys.forEach(key => {
            const item = data[key];
            const itemElement = document.createElement('div');
            itemElement.className = 'flex justify-between items-start p-2 bg-gray-100 rounded border-l-4 border-red-400';
            
            const deleteButtonHTML = isAdmin ? 
                `<button class="admin-delete-btn ml-2 flex-shrink-0" title="Hapus CCTV" onclick="deleteData(cctvRef, '${key}', 'CCTV ${item.nama}')">
                    <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path></svg>
                </button>` : '';

            itemElement.innerHTML = `
                <div class="truncate">
                    <p class="font-semibold text-sm truncate">${item.nama} (${item.id})</p>
                    <p class="text-xs text-gray-600 truncate">Lokasi: ${item.lokasi} | Kode Akses: ${item.kode_akses}</p>
                </div>
                ${deleteButtonHTML}
                `;
            container.appendChild(itemElement);
        });
    }, error => {
        console.error("Error saat memuat data CCTV: ", error);
        container.innerHTML = '<p class="text-red-500 text-sm p-1">Gagal memuat data. Cek koneksi atau aturan Firebase.</p>';
    });
}


// ===================================================
// 5. DATA AKUN EMAIL & ESB (email.html, esb.html)
// ===================================================

function setupAccountPage(ref, containerId, formId, downloadBtnId, filename, color, type) {
    const container = document.getElementById(containerId);
    const form = document.getElementById(formId);
    const downloadBtn = document.getElementById(downloadBtnId);

    if (!container) return;

    if (form) {
        form.addEventListener('submit', async function(e) {
            e.preventDefault();
            const account = document.getElementById(`${type.toLowerCase()}-account`).value.trim();
            const password = document.getElementById(`${type.toLowerCase()}-password`).value; 
            
            try {
                await ref.push({ 
                    akun: account, 
                    password: password, // Peringatan: Simpan password dengan hati-hati!
                    timestamp: Date.now() 
                });
                alert(`Data Akun ${type} (${account}) berhasil disimpan!`);
                form.reset();
            } catch (error) {
                console.error(`Error menyimpan data ${type}: `, error);
                alert(`Gagal menyimpan data ${type}. Cek konsol.`);
            }
        });
    }

    if (downloadBtn) {
        downloadBtn.addEventListener('click', () => {
            downloadDataAsCsv(ref, filename);
        });
    }

    // Load Data
    container.innerHTML = '<p class="text-gray-500 text-sm p-1">Memuat data...</p>';
    ref.on('value', (snapshot) => {
        container.innerHTML = '';
        const data = snapshot.val();
        if (!data) { container.innerHTML = `<p class="text-gray-500 text-sm p-1">Belum ada data Akun ${type} tersimpan.</p>`; return; }

        const sortedKeys = Object.keys(data).sort((a, b) => data[b].timestamp - data[a].timestamp);

        sortedKeys.forEach(key => {
            const item = data[key];
            const itemElement = document.createElement('div');
            itemElement.className = `flex justify-between items-start p-2 bg-gray-100 rounded border-l-4 border-${color}-400`;
            
            // ⭐ PERBAIKAN UNTUK MENGATASI TOMBOL HAPUS TIDAK BERFUNGSI ⭐
            // Tentukan nama referensi global untuk digunakan di onclick
            const globalRefName = (type === 'Email') ? 'emailRef' : 'esbRef';

            const deleteButtonHTML = isAdmin ? 
                `<button class="admin-delete-btn ml-2 flex-shrink-0" title="Hapus Akun ${type}" 
                    onclick="deleteData(${globalRefName}, '${key}', 'Akun ${type} ${item.akun}')">
                    <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path></svg>
                </button>` : '';

            // Tampilkan password hanya jika user adalah Admin (tetap HATI-HATI)
            const passwordDisplay = isAdmin ? item.password : '******** (Tersensor)'; 

            itemElement.innerHTML = `
                <div class="truncate">
                    <p class="font-semibold text-sm truncate">${item.akun}</p>
                    <p class="text-xs text-gray-600 truncate">Password: ${passwordDisplay}</p>
                </div>
                ${deleteButtonHTML}
                `;
            container.appendChild(itemElement);
        });
    }, error => {
        console.error(`Error saat memuat data Akun ${type}: `, error);
        container.innerHTML = `<p class="text-red-500 text-sm p-1">Gagal memuat data. Cek koneksi atau aturan Firebase.</p>`;
    });
}

window.loadEmailData = function() {
    setupAccountPage(emailRef, 'email-list', 'email-form', 'download-email-btn', 'data_email.csv', 'purple', 'Email');
}

window.loadEsbData = function() {
    setupAccountPage(esbRef, 'esb-list', 'esb-form', 'download-esb-btn', 'data_esb.csv', 'indigo', 'ESB');
}