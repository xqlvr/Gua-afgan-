# Menguji NEROFY di komputer Anda

## Build
Prasyarat: Android Studio (Koala atau lebih baru) / Android SDK 34, JDK 17, internet untuk mengunduh dependensi.
```
./gradlew assembleDebug        # APK: app/build/outputs/apk/debug/app-debug.apk
./gradlew installDebug         # pasang ke HP (USB debugging aktif)
```
Jika build gagal, kirim saya pesan error pertamanya apa adanya.

## Uji otomatis yang tidak butuh Android (sudah lulus di lingkungan saya)
```
cd tools/tests
# unit test JVM (75 pemeriksaan: Ranges 13, Eq 8, FftTap 27, PlayOrder 27)
javac -d /tmp/o ../../app/src/main/java/id/gua/afgan/Ranges.java RangesTest.java && java -cp /tmp/o id.gua.afgan.RangesTest
javac -d /tmp/o ../../app/src/main/java/id/gua/afgan/EqMath.java EqTest.java   && java -cp /tmp/o id.gua.afgan.EqTest
javac -d /tmp/o ../../app/src/main/java/id/gua/afgan/FftTap.java FftTapTest.java && java -cp /tmp/o id.gua.afgan.FftTapTest
javac -d /tmp/o ../../app/src/main/java/id/gua/afgan/PlayOrder.java PlayOrderTest.java && java -cp /tmp/o id.gua.afgan.PlayOrderTest
npm i playwright && node ui_test.js native    # UI lengkap dengan bridge Android dan jaringan tiruan
node ui_test_spotify.js                       # alur Spotify dengan API tiruan
node ui_test_v13.js                           # fitur dan tampilan v0.13 (antrean, kecepatan, efek, tema, kaca buram)
node ui_test.js browser                       # mode tanpa bridge (pemutar cadangan)
```
(`PlayOrderTest` memakai kelas media3; di luar Gradle tambahkan berkas `classes.jar` dari `media3-common-1.4.1.aar` ke classpath.) Uji UI memakai bridge Android dan API tiruan di Chromium: yang diuji kode JS dan tata letak, bukan Java. Beri `SHOTS=folder` untuk menyimpan tangkapan layar; `ui_test_v13.js` lalu menulis juga kotak judul kartu Beranda (`v13-home-*.json`) yang bisa diukur dengan `tools/checks/hero_measure.py <folder>`.

Hasil terakhir (v0.13): 75 pemeriksaan JVM lulus, tiga uji UI lulus (49, 13, dan 104 titik pemeriksaan), 17 tangkapan layar v0.13 tidak kosong. Seluruh rangkaian di atas dijalankan sekali lewat `tools/checks/run_tests.sh [folder tangkapan layar]`.

## Uji di perangkat — Tahap 2
1. Pasang, buka aplikasi, izinkan musik. Tab Koleksi harus terbuka lebih dulu; jumlah lagu muncul.
2. Scroll cepat dari atas ke bawah: harus mulus. Ketik di kolom cari: hasil muncul < 0,3 dtk.
3. Ketuk lagu: harus terputar. Geser seek bar ke tengah: harus lompat (ini menguji Range).
4. Cover: thumbnail muncul bertahap; lagu tanpa cover memakai placeholder warna.
5. Tambah/hapus satu file musik lewat pengelola file: daftar ter-update sendiri dalam beberapa detik.
6. Cabut izin musik di Pengaturan Android lalu buka aplikasi: harus muncul kartu "Izin musik diperlukan", tanpa crash.

## Uji di perangkat — Tahap 3
1. Putar lagu, tekan Home, matikan layar 5+ menit: musik harus lanjut dan pindah lagu sendiri.
2. Bilah notifikasi dan layar kunci: judul + tombol putar/jeda/berikutnya/sebelumnya harus muncul dan berfungsi. (Android 13+: izinkan notifikasi.)
3. Cabut headphone / putuskan Bluetooth: musik harus jeda. Tombol headset: putar/jeda/next.
4. Panggilan masuk atau aplikasi audio lain: musik jeda lalu lanjut.
5. Geser aplikasi dari recents saat memutar: musik tetap berjalan; saat dijeda: layanan berhenti.
6. Buka lagi aplikasi saat musik berjalan: mini player dan antrean harus pulih.
7. Equalizer (tab Atur): pilih Rock/Pop dll. suara berubah; Normal = EQ dimatikan total. Jika perangkat tidak mendukung muncul catatan.
8. Sleep timer 15 menit: volume turun halus 8 dtk terakhir lalu jeda, termasuk saat layar mati.
9. File rusak (mis. ubah nama .txt jadi .mp3) di antrean: dilewati otomatis.
10. File FLAC 24-bit: putar, cek tidak ada noise/distorsi, ubah kecepatan 1,25x. Jika bermasalah, set `FLOAT_OUTPUT = false` di PlaybackService.java.

## Build APK tanpa Android Studio (GitHub Actions)
1. Buat repo GitHub (boleh private), unggah seluruh isi proyek ini termasuk folder `.github`.
2. Buka tab Actions, tunggu job "Build APK" selesai (sekitar 3-6 menit). Atau jalankan manual lewat "Run workflow".
3. Unduh artifact `Nerofy-debug-apk`, ekstrak, kirim `app-debug.apk` ke HP, lalu pasang (izinkan "sumber tidak dikenal").
Jika job gagal, salin log error pertamanya ke saya.

## Spotify (uji di perangkat)
1. Pasang aplikasi Spotify, masuk dengan akun Premium.
2. developer.spotify.com/dashboard: Create app, Redirect URI `nerofy://callback`, centang Web API, tambahkan email Anda di User Management.
3. Nerofy, Setelan, tempel Client ID, tekan Hubungkan, setujui di browser.
4. Putar lagu dari Beranda: harus terputar penuh di aplikasi Spotify, dan kontrol, progres, lirik tampil di Nerofy.
5. Jika "Spotify dibuka": buka Spotify sebentar, kembali ke Nerofy, putar lagi.

## Video lirik
Buka pemutar, ketuk Video. Cek: latar bergerak (hujan, salju, senja, neon, sampul), lirik muncul kata demi kata sesuai waktu, watermark tampil, ketuk layar menyembunyikan tombol, tombol back kembali ke pemutar. Teks watermark diubah di Setelan.

## v0.9
Lirik karaoke (isi per baris), A-/A+, offset +-0,5 dtk per lagu, salin; sumber lirik lebih banyak (lyrics.ovh); geser sampul = lagu berikut/sebelumnya; Bagikan via share Android; 5 warna aksen; 3 font video lirik; Rekap di Teratas. Java (copy/share) belum dikompilasi - cek lewat GitHub Actions.

## v0.9.1
Video lirik diringankan (tanpa blur/blend/grain, partikel 30fps), latar sendiri dari galeri (foto/video), ketuk baris lirik pada lagu 30 dtk = sinkron manual.

## v0.9.2
Lirik: diambil paralel + cache + prefetch lagu berikut; baris video lirik memakai jam interpolasi (rAF) dengan lead 0,12 dtk; tombol Lirik ◀ ▶ untuk geser baris pada lagu pratinjau.

## v0.10
extra.js: Pulau dinamis (#di), gaya lirik Klasik/Tengah/Poster/Neon + latar orb + watermark di lirik biasa, Mashup (#mx: dua Audio, mode Tumpuk/Sambung, preset Merry Christmas x About You). Mashup memakai elemen Audio di WebView, bukan ExoPlayer, jadi tidak berlanjut saat layar mati.

## v0.10.1
Mashup: sheet pilih lagu sekarang di atas layar mashup (sebelumnya tertutup), ganti lagu saat main me-restart; tombol preset dan teks petunjuk dihapus. Lirik pratinjau 30 dtk: tebakan awal posisi (baris ke-40%) sampai digeser manual; status Memuat lirik di video.

## v0.11
Pulau dinamis NATIVE (IslandOverlay.java, izin SYSTEM_ALERT_WINDOW, tampil saat aplikasi di latar belakang; data dari metadata ExoPlayer; lirik dikirim lewat Android.islandLyrics). Versi dalam aplikasi dihapus. Video lirik: panel Atur; lirik biasa: tombol Aa membuka toolbar. Java BELUM dikompilasi: cek GitHub Actions.

## v0.11.1
Mashup didesain ulang: dua kartu sampul melayang, latar orb warna dari sampul, panel kaca blur, tombol Tumpuk/Sambung dihapus (selalu tumpuk).

## v0.11.2
Mashup ala referensi: latar hitam bersih, dua sampul bergaris putih bercahaya + X, judul di bawah tiap sampul, tombol ulang, garis progres, putar. Latar: gabungan sampul (kolase), foto galeri, atau polos. Campur (keseimbangan, geser B) pindah ke sheet.

## Uji di perangkat — v0.13 (belum diuji di HP; wajib dicek)
1. Antrean: buka pemutar > Antrean. Naik/turunkan lagu dengan ▲ ▼, hapus dengan ✕, ketuk lagu untuk melompat, "Hapus antrean". Ulangi buka aplikasi: urutan harus sama.
2. "Putar berikutnya" dan "Tambah ke antrean" dari menu lagu (titik tiga) di Beranda dan Pencarian.
3. Ulangi: ketuk tombol ulangi tiga kali (mati > satu lagu dengan lencana "1" > semua).
4. Kecepatan: pemutar > Kecepatan, pilih 0,5x sampai 2x dan nada -2 sampai +2. Coba juga pada file FLAC 24-bit; kalau berisik, naikkan nada satu langkah lalu kembalikan.
5. Efek suara: Setelan > Equalizer, geser Bass Boost dan Suara luas 3D; "Kembalikan suara normal" mengembalikan ke 0.
6. Spektrum: pemutar > Spektrum; bar harus bergerak mengikuti musik, dan bar kecil di mini player juga.
7. Timer: pemutar > Timer > "Akhir lagu"; musik harus berhenti setelah lagu selesai.
8. Tampilan: Setelan > Tampilan, coba Gelap / Terang / Otomatis; warna bilah status dan navigasi ikut berubah.
9. Halaman album: di Beranda ketuk nama album pada baris lagu, atau "Buka album" di menu lagu.
10. Impor playlist: Pustaka > tombol unduh, pilih berkas .m3u atau .csv; lagu yang cocok disimpan sebagai playlist.
11. Getaran halus saat menekan tombol (jika HP punya vibrator).

## v0.13
Antrean yang bisa diubah (tambah, hapus, pindah, lompat, kosongkan; `NativePlayer` add/remove/move/jump), ulangi 3 mode, kecepatan 0,5x-2x dan nada, Bass Boost dan Suara luas 3D (AudioEffect Android), spektrum dari audio sungguhan (`FftTap`, `vu` tiap 50 ms), timer "Akhir lagu", getaran halus, tema Gelap/Terang/Otomatis dengan warna bilah sistem, tampilan kaca buram (theme.css, huruf Inter), halaman album, pencarian terakhir, "Untuk Kamu", impor playlist M3U/CSV. Java dikompilasi lewat Gradle (`assembleDebug` lulus); perilaku audio di HP belum diuji di lingkungan saya.

## v0.12
rec.js: Rekam video (mashup / video lirik / lirik biasa) -> canvas 720p/1080p + WebAudio + MediaRecorder (mp4 jika didukung, kalau tidak webm). Audio/gambar diambil lewat proxy /xm (Java proxyMedia), disimpan lewat Android.saveVideoChunk ke Movies/Nerofy (Android 10+). Tes memakai audio/gambar sintetis; Java belum dikompilasi.
