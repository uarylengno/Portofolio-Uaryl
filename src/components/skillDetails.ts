// Penjelasan tiap keahlian. Nama kunci harus sama persis dengan nama di SKILL_GROUPS.
export type SkillDetail = {
  tagline: string;
  definition: string;
  functions: string[];
  concepts: [string, string][];
  example: string;
  code?: string;
  conclusion: string;
};

const list = (text: string) => text.split('|');
const pairs = (text: string) =>
  text.split('|').map((item): [string, string] => {
    const i = item.indexOf(':'); // hanya titik dua pertama, agar "16:9" tetap utuh
    return [item.slice(0, i), item.slice(i + 1)];
  });

export const SKILL_DETAILS: Record<string, SkillDetail> = {
  HTML: {
    tagline: 'Fondasi dan kerangka setiap website',
    definition: 'HyperText Markup Language adalah bahasa markup standar untuk membuat struktur dan menyusun konten halaman website. HTML bukan bahasa pemrograman karena tidak punya logika seperti perulangan dan percabangan.',
    functions: list('Membuat struktur halaman website|Menampilkan teks, judul, paragraf, dan gambar|Membuat tautan ke halaman lain|Membuat tabel dan formulir|Menyisipkan audio dan video|Mengatur navigasi dan pembagian konten'),
    concepts: pairs('<html>:Elemen utama dokumen|<head>:Menyimpan informasi halaman|<title>:Judul halaman|<body>:Konten yang ditampilkan|<h1>-<h6>:Judul|<p>:Paragraf|<img>:Gambar|<a>:Tautan'),
    example: 'Menyusun halaman Beranda, Profil, Akademik, Galeri, dan Kontak pada website sekolah.',
    code: '<!DOCTYPE html>\n<html>\n<head>\n  <title>Website Sekolah</title>\n</head>\n<body>\n  <h1>Selamat Datang di SMP Negeri 1 Loceret</h1>\n  <p>Website resmi sekolah.</p>\n  <a href="profil.html">Lihat Profil</a>\n</body>\n</html>',
    conclusion: 'Teknologi dasar yang wajib dipahami untuk mempelajari pengembangan website.',
  },
  CSS: {
    tagline: 'Membuat website tampil indah dan responsif',
    definition: 'Cascading Style Sheets adalah bahasa stylesheet untuk mengatur tampilan visual dan tata letak halaman. HTML membuat strukturnya, CSS mengatur bagaimana struktur itu terlihat.',
    functions: list('Mengatur warna, font, dan jarak antar elemen|Mengatur posisi dan ukuran gambar|Membuat tombol dan kartu informasi|Membuat animasi dan transisi|Menyesuaikan tampilan untuk komputer, tablet, dan HP'),
    concepts: pairs('Selector:Memilih elemen yang diberi gaya|Property:Aspek tampilan yang diubah|Value:Nilai dari property|Flexbox:Susunan elemen fleksibel|Grid:Tata letak baris dan kolom|Media Query:Aturan sesuai kondisi perangkat'),
    example: 'Mengatur warna, navigasi, banner, kartu akademik, dan galeri pada website Lotus SMPN 1 Loceret.',
    code: 'h1 {\n  color: #086F95;\n  text-align: center;\n}\n\nbutton {\n  background-color: orange;\n  color: white;\n  padding: 12px 20px;\n  border-radius: 8px;\n}',
    conclusion: 'Berperan penting membuat website menarik, profesional, dan mudah digunakan.',
  },
  JavaScript: {
    tagline: 'Menghidupkan halaman agar interaktif',
    definition: 'Bahasa pemrograman untuk membuat website interaktif, dinamis, dan merespons tindakan pengguna. Umumnya berjalan di browser, dan juga bisa di server dengan Node.js.',
    functions: list('Merespons klik pengguna|Memvalidasi formulir|Membuat menu dan animasi|Mengambil data dari server|Pencarian langsung|Mengubah konten tanpa memuat ulang halaman'),
    concepts: pairs('Variable:Menyimpan data|Function:Kumpulan instruksi|Conditional:Perintah berdasarkan kondisi|Looping:Mengulang instruksi|Array:Sekumpulan data|Object:Pasangan properti dan nilai|DOM:Mengakses dan mengubah elemen HTML|Event Listener:Menangani klik dan input'),
    example: 'Menu hamburger di HP, validasi formulir pendaftaran, dan pencarian informasi siswa.',
    code: 'function tampilkanPesan() {\n  alert("Selamat Datang di Website Sekolah!");\n}',
    conclusion: 'Salah satu teknologi utama untuk website interaktif dan aplikasi web modern.',
  },
  PHP: {
    tagline: 'Mesin di balik website yang dinamis',
    definition: 'Bahasa pemrograman server-side untuk website dinamis dan aplikasi web. Kodenya dijalankan di server, lalu hasilnya dikirim ke browser. PHP bisa terhubung ke MySQL, MariaDB, dan PostgreSQL.',
    functions: list('Sistem login, logout, dan registrasi|Menghubungkan website dengan database|Memproses data formulir|Sistem informasi akademik|Mengatur hak akses|Fitur CRUD'),
    concepts: pairs('Session:Informasi sesi pengguna|Array:Menyimpan banyak data|Function:Dapat dipakai ulang|Database Connection:Koneksi ke database|CRUD:Create, Read, Update, Delete|MVC:Model, View, Controller'),
    example: 'Mengelola data siswa, guru, absensi, nilai, dan informasi sekolah pada aplikasi Lotus.',
    code: '<?php\n$nama = "Uaryl Engno Laurenca";\n\necho "Selamat Datang, " . $nama;\n?>',
    conclusion: 'Berguna untuk aplikasi web yang butuh pengolahan data, autentikasi, dan database.',
  },
  Python: {
    tagline: 'Mudah dibaca, serbaguna untuk banyak hal',
    definition: 'Bahasa pemrograman tingkat tinggi dengan sintaks yang mudah dibaca. Bersifat serbaguna, dari aplikasi sederhana sampai kecerdasan buatan, dengan pustaka yang sangat luas.',
    functions: list('Aplikasi desktop dan web|Mengolah dan menganalisis data|Program otomatisasi|Artificial Intelligence dan Machine Learning|Pengolahan gambar|Pengujian software'),
    concepts: pairs('NumPy:Komputasi numerik|Pandas:Pengolahan data|Matplotlib:Visualisasi data|Flask:Pengembangan web|Django:Framework web|TensorFlow:Machine Learning|OpenCV:Gambar dan video'),
    example: 'Rekap nilai mahasiswa, analisis data akademik, pengenalan gambar, dan otomatisasi administrasi.',
    code: 'nama = "Uaryl Engno Laurenca"\njurusan = "Teknik Informatika"\n\nprint("Nama:", nama)\nprint("Jurusan:", jurusan)',
    conclusion: 'Fleksibel dan luas penggunaannya di software, data science, dan AI.',
  },
  Figma: {
    tagline: 'Merancang antarmuka bersama tim',
    definition: 'Aplikasi desain berbasis cloud untuk merancang antarmuka aplikasi, website, dan produk digital. Mendukung kolaborasi langsung dan prototype yang bisa disimulasikan.',
    functions: list('Desain aplikasi mobile dan website|Membuat wireframe|Prototype interaktif|Design system|Komponen yang dapat dipakai ulang|Kolaborasi real-time'),
    concepts: pairs('Frame:Area desain|Layers:Susunan objek|Components:Elemen yang dipakai ulang|Auto Layout:Tata letak otomatis|Prototype:Menghubungkan halaman|Variables:Nilai warna dan ukuran|Dev Mode:Spesifikasi untuk developer'),
    example: 'Merancang aplikasi sekolah: login, dashboard siswa, jadwal, tugas, nilai, dan profil.',
    conclusion: 'Menghubungkan kebutuhan desain dengan proses pengembangan aplikasi.',
  },
  'Ibis Paint X': {
    tagline: 'Kanvas ilustrasi digital di genggaman',
    definition: 'Aplikasi menggambar dan ilustrasi digital untuk HP maupun tablet, dengan brush, pen, eraser, layer, selection tool, dan berbagai efek.',
    functions: list('Ilustrasi dan karakter digital|Sketsa dan digital painting|Lettering artistik|Menggabungkan elemen gambar|Ilustrasi poster dan media sosial'),
    concepts: pairs('Brush:Berbagai jenis kuas|Layers:Memisahkan objek|Clipping:Membatasi pewarnaan|Selection Tool:Memilih area|Stabilizer:Garis lebih halus|Color Palette:Pilihan warna'),
    example: 'Maskot organisasi mahasiswa, objek poster edukasi, dan elemen dekoratif branding.',
    conclusion: 'Sangat berguna untuk ilustrasi yang menuntut kreativitas dan keterampilan menggambar.',
  },
  'Infinite Design': {
    tagline: 'Desain vektor yang tajam di ukuran apa pun',
    definition: 'Aplikasi desain grafis berbasis vektor. Vektor tersusun dari titik, garis, dan kurva matematis, sehingga bisa diperbesar tanpa kehilangan kualitas.',
    functions: list('Membuat logo dan ikon|Ilustrasi vektor|Desain karakter|Tipografi artistik|Bentuk geometris|Elemen branding'),
    concepts: pairs('Vector Path:Jalur pembentuk objek|Node:Titik pengendali bentuk|Bezier Curve:Kurva garis dan objek|Layers:Mengatur elemen|Shape:Berbagai bentuk|Pen Tool:Menggambar jalur'),
    example: 'Logo organisasi, maskot digital, ikon aplikasi, dan ilustrasi media promosi.',
    conclusion: 'Cocok untuk karya vektor yang presisi dan fleksibel.',
  },
  Canva: {
    tagline: 'Desain cepat dengan template lengkap',
    definition: 'Platform desain grafis dengan template, elemen, foto, dan fitur edit yang mudah. Bisa diakses lewat browser maupun aplikasi.',
    functions: list('Poster, pamflet, dan brosur|Infografis edukasi|Presentasi|Konten media sosial|Banner dan spanduk|CV, portofolio, dan video sederhana'),
    concepts: pairs('Templates:Desain siap pakai|Elements:Ikon dan ilustrasi|Text:Teks dan tipografi|Uploads:Gambar sendiri|Brand Kit:Identitas visual|Background Remover:Menghapus latar|Collaboration:Kerja tim'),
    example: 'Poster kegiatan kampus, desain promosi, infografis, dan konten Instagram Aril Engno Creative.',
    conclusion: 'Praktis untuk komunikasi visual, promosi, pendidikan, dan branding.',
  },
  PixelLab: {
    tagline: 'Jagonya tipografi di Android',
    definition: 'Aplikasi desain grafis Android untuk mengolah teks, gambar, dan elemen visual, populer untuk desain berbasis tipografi.',
    functions: list('Desain tulisan dan tipografi|Efek teks 3D|Bayangan dan outline|Menggabungkan teks dan gambar|Thumbnail video|Logo sederhana'),
    concepts: pairs('Font:Berbagai jenis huruf|Stroke:Garis tepi teks|Shadow:Efek bayangan|3D Text:Teks tiga dimensi|Perspective:Mengubah perspektif|Image Editing:Mengolah gambar'),
    example: 'Judul poster, teks utama pamflet, thumbnail, dan tulisan dekoratif promosi.',
    conclusion: 'Berguna untuk desain berbasis teks yang cepat lewat perangkat mobile.',
  },
  Networking: {
    tagline: 'Menghubungkan perangkat hingga seluruh dunia',
    definition: 'Bidang yang mempelajari cara menghubungkan dua atau lebih perangkat agar bisa berkomunikasi, bertukar data, berbagi sumber daya, dan mengakses layanan lewat jaringan.',
    functions: list('Menghubungkan komputer dan perangkat|Berbagi file dan printer|Menghubungkan ke internet|Mengelola pertukaran data|Mengatur keamanan akses|Mendukung server dan sistem informasi'),
    concepts: pairs('LAN:Jaringan area terbatas|WAN:Jaringan cakupan sangat luas|IP Address:Alamat perangkat|Subnet Mask:Bagian jaringan dan host|Gateway:Jalur ke jaringan lain|DNS:Nama domain ke IP|DHCP:Konfigurasi IP otomatis|Firewall:Penyaring lalu lintas'),
    example: 'Menyambungkan 30 komputer laboratorium ke switch dan router, mengatur IP, lalu memastikan semuanya terhubung dan aman.',
    code: 'ipconfig\nping google.com\ntracert google.com\nnslookup google.com',
    conclusion: 'Membangun, mengatur, memelihara, dan mengamankan jaringan agar komunikasi data berjalan baik.',
  },
  'Database Management': {
    tagline: 'Data tersimpan rapi, aman, dan mudah dicari',
    definition: 'Pengelolaan basis data mulai dari perancangan, penyimpanan, pengambilan, pembaruan, hingga pengamanan. Perangkat lunak pengelolanya disebut DBMS, misalnya MySQL dan PostgreSQL.',
    functions: list('Menyimpan data terstruktur|Menambah, mengubah, dan menghapus data|Mencari dan menampilkan informasi|Menghubungkan antar tabel|Mengatur hak akses|Backup dan pemulihan data'),
    concepts: pairs('Table:Data berbentuk tabel|Record:Satu baris data|Field:Kolom data|Primary Key:Identitas unik|Foreign Key:Penghubung tabel|Query:Perintah mengolah data|CRUD:Create, Read, Update, Delete'),
    example: 'Menyimpan data siswa, guru, kelas, absensi, nilai, tugas, dan akun pada aplikasi Lotus.',
    code: "CREATE DATABASE lotus_sekolah;\n\nCREATE TABLE siswa (\n  id INT PRIMARY KEY AUTO_INCREMENT,\n  nama VARCHAR(100),\n  kelas VARCHAR(20)\n);\n\nINSERT INTO siswa (nama, kelas)\nVALUES ('Uaryl', 'VIII');\n\nSELECT * FROM siswa;",
    conclusion: 'Kompetensi penting agar data aman, terstruktur, konsisten, dan mudah digunakan.',
  },
  Linux: {
    tagline: 'Sistem operasi andalan server',
    definition: 'Sistem operasi open-source berbasis kernel Linux. Banyak dipakai di server, pengembangan software, perangkat jaringan, dan cloud, serta dikenal stabil dan fleksibel.',
    functions: list('Mengelola perangkat keras, file, dan direktori|Menjalankan web server dan database|Mengatur hak akses|Perintah lewat terminal|Mengelola layanan jaringan dan keamanan server'),
    concepts: pairs('Ubuntu:Ramah bagi pemula|Debian:Dikenal stabil|Linux Mint:Mirip suasana Windows|Kali Linux:Belajar keamanan|Fedora:Teknologi relatif baru|sudo:Hak administratif|apt:Mengelola paket'),
    example: 'Menjalankan website sekolah di Ubuntu Server dengan Apache atau Nginx beserta databasenya.',
    code: 'pwd          # lokasi direktori\nls           # isi direktori\ncd folder    # pindah direktori\nmkdir baru   # buat folder\ncp a.txt b.txt',
    conclusion: 'Penting dipelajari untuk mengelola server, jaringan, dan teknologi modern.',
  },
  'Video Editing': {
    tagline: 'Merangkai cerita dengan CapCut',
    definition: 'CapCut adalah aplikasi edit video untuk mobile, desktop, dan web. Edit video bukan hanya memotong, tetapi juga menyusun cerita, ritme, musik, warna, dan suara.',
    functions: list('Memotong dan menggabungkan klip|Musik dan efek suara|Transisi, teks, dan subtitle|Mengatur kecepatan dan warna|Mengganti latar belakang|Video promosi dan dokumentasi'),
    concepts: pairs('Timeline:Urutan video dan audio|Keyframe:Perubahan sepanjang waktu|Overlay:Elemen di atas video|Chroma Key:Menghapus warna latar|Color Grading:Suasana warna|Rendering:Menghasilkan video akhir|Aspect Ratio:16:9 atau 9:16'),
    example: 'Video opening Expo Campus SMAGO 2027: menyusun adegan, backsound dramatis, efek api dan cahaya, transisi halus, logo, dan warna sinematik.',
    conclusion: 'Untuk video informatif, edukatif, promosi, dokumentasi, dan karya kreatif.',
  },
  'UI/UX Design': {
    tagline: 'Indah dilihat, nyaman dipakai',
    definition: 'Perancangan produk digital tentang tampilan dan cara pengguna berinteraksi. UI berfokus pada tampilan visual, UX pada kemudahan dan pengalaman pengguna.',
    functions: list('Mengatur layout, warna, dan tipografi|Membuat tombol, ikon, dan komponen|Tampilan responsif|Memahami kebutuhan pengguna|Menyusun alur dan navigasi|Menguji kemudahan pakai'),
    concepts: pairs('User Research:Mengumpulkan kebutuhan|User Persona:Gambaran pengguna|User Flow:Alur pengguna|Wireframe:Kerangka awal|Prototype:Simulasi interaksi|Usability Testing:Uji kemudahan|Visual Hierarchy:Urutan kepentingan'),
    example: 'Di aplikasi Lotus: warna identitas sekolah, dashboard modern, menu nilai mudah ditemukan, dan input nilai guru yang sederhana.',
    conclusion: 'Memadukan desain visual, perilaku pengguna, dan pemecahan masalah.',
  },
};