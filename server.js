const express = require('express');
const fs = require('fs');
const csv = require('csv-parser');
const path = require('path');

const app = express();
const port = 3000;

// ---------------------------------------------------
// FUNGSI UTILITY: Pembersihan Data di Server
// ---------------------------------------------------
const cleanServerData = (data) => {
    return data.map(item => {
        // Targetkan kolom 'Jumlah (Orang)' sesuai header CSV Anda.
        const rawJumlah = item['Jumlah (Orang)'] || '0'; 
        
        // Hapus titik (separator ribuan) dan konversi ke Integer.
        const cleanedJumlah = rawJumlah.toString().replace(/\./g, '').trim();
        const jumlah = parseInt(cleanedJumlah) || 0; 

        // Tambahkan kunci 'jumlah_wisatawan' dan overwrite 'Jumlah (Orang)'
        return {
            ...item,
            'Jumlah (Orang)': jumlah, 
            jumlah_wisatawan: jumlah 
        };
    });
};

// ---------------------------------------------------
// KONFIGURASI EXPRESS
// ---------------------------------------------------

// Melayani file statis dari folder 'public'
app.use(express.static(path.join(__dirname, 'public')));

// ---------------------------------------------------
// ENDPOINT API (Data Fetching)
// ---------------------------------------------------
app.get('/api/tourism-data', (req, res) => {
    const results = [];
    const csvFilePath = path.join(__dirname, 'tourism.csv');
    
    if (!fs.existsSync(csvFilePath)) {
        console.error('File tourism.csv tidak ditemukan.');
        return res.status(404).json({ error: 'File tourism.csv not found' });
    }

    // Menggunakan pemisah titik koma (;) karena format CSV Anda (terlihat di screenshot)
    const csvOptions = { 
        separator: ';', 
        strict: false,
        mapHeaders: ({ header, index }) => header.trim()
    };

    fs.createReadStream(csvFilePath)
        .pipe(csv(csvOptions))
        .on('data', (data) => results.push(data))
        .on('end', () => {
            console.log(`Data mentah dimuat: ${results.length} baris.`);
            
            // Panggil fungsi pembersihan angka
            const processedData = cleanServerData(results);
            
            res.json(processedData);
        })
        .on('error', (err) => {
            console.error('Error saat membaca CSV:', err);
            res.status(500).json({ error: 'Failed to process CSV data' });
        });
});

// ---------------------------------------------------
// START SERVER
// ---------------------------------------------------
app.listen(port, () => {
    console.log(`Server berjalan di http://localhost:${port}`);
    console.log('Dashboard Pariwisata NTB siap digunakan!');
});