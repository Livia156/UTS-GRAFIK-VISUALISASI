// Variabel global untuk menyimpan data
let tourismData = [];

// Map Bulan Teks ke Angka (untuk sorting)
const monthMap = {
    "Januari": 1, "Februari": 2, "Maret": 3, "April": 4, 
    "Mei": 5, "Juni": 6, "Juli": 7, "Agustus": 8, 
    "September": 9, "Oktober": 10, "November": 11, "Desember": 12
};

// === FUNGSI PEMBERSIHAN DAN PEMROSESAN DATA UTAMA ===
function cleanAndProcessData(data) {
    return data.map(item => {
        // Angka sudah dibersihkan di server, tetapi kita gunakan fallback ke kunci 'Jumlah (Orang)'
        const jumlah = item.jumlah_wisatawan || item['Jumlah (Orang)'] || 0; 
        
        // Identifikasi Kunci untuk Grafis
        const destinasi = item['Nama Provinsi'] || 'Destinasi Lainnya';
        const jenis_wisatawan = item['Kategori Wisatawan'] || 'Umum';
        
        // Pemrosesan Tanggal
        const rawBulan = item['Bulan'] || '';
        const rawTahun = item['Tahun'] || '';

        let sortKey = rawTahun; 
        let periodeLabel = rawBulan || rawTahun;
        
        if (rawBulan && rawTahun) {
            const bulanAngka = monthMap[rawBulan];
            // Format YYYY-MM untuk sorting yang benar
            sortKey = `${rawTahun}-${bulanAngka < 10 ? '0' + bulanAngka : bulanAngka}`;
            periodeLabel = `${rawBulan} ${rawTahun}`; 
        }

        return {
            ...item, 
            jumlah_wisatawan: jumlah,
            destinasi_wisata: destinasi,
            jenis_wisatawan: jenis_wisatawan,
            periode: periodeLabel,
            sort_key: sortKey
        };
    });
}

// Fungsi untuk memuat data dari API
async function loadData() {
    try {
        const response = await fetch('/api/tourism-data');
        const rawData = await response.json();
        
        tourismData = cleanAndProcessData(rawData);
        
        console.log('Data berhasil dimuat dan diproses:', tourismData);
        
        updateStatistics();
        renderAllCharts();
    } catch (error) {
        console.error('Error loading data:', error);
        alert('Gagal memuat data. Pastikan server berjalan dan file CSV tersedia.');
    }
}

// Fungsi untuk update statistik
// public/script.js

// ... (kode lainnya)

// Fungsi untuk update statistik
function updateStatistics() {
    document.getElementById('totalRecords').textContent = tourismData.length;
    
    // PERBAIKAN: Menghilangkan perhitungan Destinasi Unik

    const totalVisitors = tourismData.reduce((sum, item) => {
        return sum + item.jumlah_wisatawan;
    }, 0);
    
    const avgVisitors = Math.round(totalVisitors / tourismData.length) || 0;
    
    // Update elemen DOM
    document.getElementById('totalVisitors').textContent = totalVisitors.toLocaleString('id-ID') || '0';
    document.getElementById('avgVisitors').textContent = avgVisitors.toLocaleString('id-ID') || '0';
    
    // Catatan: totalDestinations sudah dihapus dari HTML dan tidak perlu diupdate di sini.
}

// ... (kode lainnya)

// --- FUNGSI RENDER CHART ---

// Chart 1 & 4: Bar Chart - Dibagi per Jenis Wisatawan (karena hanya 1 Provinsi)
function renderBarChart() {
    const ctx = document.getElementById('barChart').getContext('2d');
    
    const chartData = {};
    tourismData.forEach(item => {
        const key = item.jenis_wisatawan; 
        const jumlah = item.jumlah_wisatawan;
        chartData[key] = (chartData[key] || 0) + jumlah;
    });
    
    const sorted = Object.entries(chartData).sort((a, b) => b[1] - a[1]);
    
    if (window.barChartInstance) window.barChartInstance.destroy();

    window.barChartInstance = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: sorted.map(item => item[0]),
            datasets: [{
                label: 'Jumlah Wisatawan',
                data: sorted.map(item => item[1]),
                backgroundColor: 'rgba(102, 126, 234, 0.8)',
                borderColor: 'rgba(102, 126, 234, 1)',
                borderWidth: 1
            }]
        },
        options: {
            responsive: true,
            scales: {
                y: {
                    beginAtZero: true,
                    title: { display: true, text: 'Total Kunjungan' },
                    ticks: { callback: function(value) { return value.toLocaleString('id-ID'); } }
                }
            },
            plugins: { title: { display: true, text: 'Jumlah Kunjungan Berdasarkan Jenis' } }
        }
    });
}

// Chart 2: Line Chart - Tren Kunjungan (Per Bulan)
function renderLineChart() {
    const ctx = document.getElementById('lineChart').getContext('2d');
    
    const trendData = {};
    tourismData.forEach(item => {
        const sortKey = item.sort_key;
        const periodeLabel = item.periode;
        const jumlah = item.jumlah_wisatawan;
        
        trendData[sortKey] = {
            label: periodeLabel,
            jumlah: (trendData[sortKey] ? trendData[sortKey].jumlah : 0) + jumlah
        };
    });
    
    const sorted = Object.entries(trendData).sort((a, b) => a[0].localeCompare(b[0]));
    
    if (window.lineChartInstance) window.lineChartInstance.destroy();

    window.lineChartInstance = new Chart(ctx, {
        type: 'line',
        data: {
            labels: sorted.map(item => item[1].label), 
            datasets: [{
                label: 'Jumlah Kunjungan',
                data: sorted.map(item => item[1].jumlah),
                borderColor: 'rgba(118, 75, 162, 1)',
                backgroundColor: 'rgba(118, 75, 162, 0.2)',
                tension: 0.4,
                fill: true,
                borderWidth: 3
            }]
        },
        options: {
            responsive: true,
            scales: {
                y: {
                    beginAtZero: true,
                    title: { display: true, text: 'Total Kunjungan' },
                    ticks: { callback: function(value) { return value.toLocaleString('id-ID'); } }
                },
                x: { title: { display: true, text: 'Periode (Bulan & Tahun)' } }
            },
            plugins: { title: { display: true, text: 'Tren Kunjungan Bulanan' } }
        }
    });
}

// Chart 3: Pie Chart - Distribusi Jenis Wisatawan (menggunakan jumlah_wisatawan)
function renderPieChart() {
    const ctx = document.getElementById('pieChart').getContext('2d');
    
    const jenisData = {};
    tourismData.forEach(item => {
        const jenis = item.jenis_wisatawan; 
        jenisData[jenis] = (jenisData[jenis] || 0) + item.jumlah_wisatawan; // SUM jumlah
    });
    
    if (window.pieChartInstance) window.pieChartInstance.destroy();

    window.pieChartInstance = new Chart(ctx, {
        type: 'pie',
        data: {
            labels: Object.keys(jenisData),
            datasets: [{
                data: Object.values(jenisData),
                backgroundColor: [
                    'rgba(102, 126, 234, 0.8)',
                    'rgba(118, 75, 162, 0.8)',
                    'rgba(237, 100, 166, 0.8)',
                ],
                borderWidth: 2
            }]
        },
        options: {
            responsive: true,
            plugins: { title: { display: true, text: 'Distribusi Berdasarkan Jenis Wisatawan' }, legend: { position: 'bottom' } }
        }
    });
}

// Chart 4: Horizontal Bar - Perbandingan Bulanan (Top 10 Bulan)
function renderHorizontalBarChart() {
    const ctx = document.getElementById('horizontalBarChart').getContext('2d');
    
    const monthlyData = {};
    tourismData.forEach(item => {
        const periode = item.periode;
        const jumlah = item.jumlah_wisatawan;
        monthlyData[periode] = (monthlyData[periode] || 0) + jumlah;
    });
    
    const sorted = Object.entries(monthlyData)
        .sort((a, b) => b[1] - a[1]) // Urutkan dari yang terbesar
        .slice(0, 10);
    
    if (window.horizontalBarChartInstance) window.horizontalBarChartInstance.destroy();

    window.horizontalBarChartInstance = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: sorted.map(item => item[0]),
            datasets: [{
                label: 'Jumlah Kunjungan',
                data: sorted.map(item => item[1]),
                backgroundColor: 'rgba(237, 100, 166, 0.8)',
                borderColor: 'rgba(237, 100, 166, 1)',
                borderWidth: 1
            }]
        },
        options: {
            indexAxis: 'y', // Membuat Horizontal Bar
            responsive: true,
            scales: { x: { beginAtZero: true } },
            plugins: { title: { display: true, text: 'Top 10 Periode Kunjungan' } }
        }
    });
}

// Chart 5: Doughnut Chart - Domestik vs Mancanegara (detail dari Pie Chart)
function renderDoughnutChart() {
    const ctx = document.getElementById('doughnutChart').getContext('2d');
    
    let domestik = 0;
    let mancanegara = 0;
    
    tourismData.forEach(item => {
        const jumlah = item.jumlah_wisatawan;
        const kategori = item.jenis_wisatawan;

        if (kategori && kategori.includes('Nusantara')) {
            domestik += jumlah;
        } else if (kategori && kategori.includes('Mancanegara')) {
            mancanegara += jumlah;
        }
    });
    
    if (window.doughnutChartInstance) window.doughnutChartInstance.destroy();

    window.doughnutChartInstance = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: ['Wisatawan Nusantara', 'Wisatawan Mancanegara'],
            datasets: [{
                data: [domestik, mancanegara],
                backgroundColor: [
                    'rgba(75, 192, 192, 0.8)',
                    'rgba(255, 159, 64, 0.8)'
                ],
                borderWidth: 2
            }]
        },
        options: {
            responsive: true,
            plugins: { title: { display: true, text: 'Perbandingan Nusantara vs Mancanegara' }, legend: { position: 'bottom' } }
        }
    });
}

// Chart 6: Area Chart - Perkembangan Bulanan (Sama dengan Line Chart)
function renderAreaChart() {
    const ctx = document.getElementById('areaChart').getContext('2d');
    
    const monthlyData = {};
    tourismData.forEach(item => {
        const sortKey = item.sort_key;
        const periodeLabel = item.periode;
        const jumlah = item.jumlah_wisatawan;

        monthlyData[sortKey] = {
            label: periodeLabel,
            jumlah: (monthlyData[sortKey] ? monthlyData[sortKey].jumlah : 0) + jumlah
        };
    });
    
    const sorted = Object.entries(monthlyData).sort((a, b) => a[0].localeCompare(b[0]));
    
    if (window.areaChartInstance) window.areaChartInstance.destroy();

    window.areaChartInstance = new Chart(ctx, {
        type: 'line',
        data: {
            labels: sorted.map(item => item[1].label),
            datasets: [{
                label: 'Kunjungan Bulanan',
                data: sorted.map(item => item[1].jumlah),
                borderColor: 'rgba(153, 102, 255, 1)',
                backgroundColor: 'rgba(153, 102, 255, 0.3)',
                fill: true,
                tension: 0.4,
                borderWidth: 3
            }]
        },
        options: {
            responsive: true,
            scales: {
                y: { beginAtZero: true, ticks: { callback: function(value) { return value.toLocaleString('id-ID'); } } },
                x: { title: { display: true, text: 'Periode (Bulan & Tahun)' } }
            },
            plugins: { title: { display: true, text: 'Tren Akumulasi Kunjungan' } }
        }
    });
}

// Render semua charts
function renderAllCharts() {
    renderBarChart();
    renderLineChart();
    renderPieChart();
    renderHorizontalBarChart();
    renderDoughnutChart();
    renderAreaChart();
}

// Load data saat halaman dimuat
document.addEventListener('DOMContentLoaded', loadData);