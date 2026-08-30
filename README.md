# KaiLocate

Aplikasi berbagi lokasi real-time antar teman. Kamu membagikan kode 6 karakter,
temanmu mengirim permintaan, dan setelah kamu terima kalian saling terlihat di
peta lengkap dengan status baterai dan waktu pembaruan terakhir.

Dibangun dengan Expo (SDK 56), React Native 0.85, dan Firebase (Auth + Firestore).

## Prasyarat

- Node.js 20+
- Akun Firebase dengan project aktif
- Akun Google Cloud (untuk Maps API key)
- `eas-cli` bila ingin membuat build (`npm i -g eas-cli`)

Aplikasi ini memakai modul native (maps, background location, Google Sign-In),
jadi **tidak bisa dijalankan di Expo Go**. Perlu development build.

## Setup

### 1. Firebase

1. Buat project di [Firebase Console](https://console.firebase.google.com/).
2. Authentication → Sign-in method → aktifkan **Email/Password** dan **Google**.
3. Firestore Database → buat database.
4. Project settings → tambahkan Web App, salin konfigurasinya ke `.env`.

### 2. Deploy security rules

`firestore.rules` mengunci koleksi `locations` supaya hanya pemilik dan teman
yang sudah diterima bisa membacanya. **Wajib di-deploy** — tanpa ini, database
dalam mode tes membuat seluruh koordinat pengguna terbuka untuk siapa saja.

```bash
firebase deploy --only firestore:rules
```

### 3. Google Maps API key

1. Google Cloud Console → aktifkan **Maps SDK for Android**.
2. Buat API key, lalu **batasi** key tersebut: Application restrictions →
   Android apps → tambahkan package name `com.anonymous.kailocate` beserta
   sidik jari SHA-1 dari keystore yang kamu pakai.

Tanpa pembatasan itu, key bisa dipakai orang lain atas tagihan kamu.

### 4. Google Sign-In

Di Firebase Console → Authentication → Google, ambil **Web client ID** dan isikan
ke `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID`. Untuk build Android, daftarkan juga SHA-1
keystore di Firebase project settings.

### 5. Environment

```bash
cp .env.example .env
```

Isi semua nilainya. Semua variabel berawalan `EXPO_PUBLIC_` ikut ter-bundle ke
dalam aplikasi — memang begitu desainnya untuk Firebase web config dan OAuth
client ID, jadi jangan menaruh secret sungguhan di sana. `app.config.ts`
membacanya dan meneruskannya lewat `extra`.

## Menjalankan

```bash
npm install
npm run android      # build + jalankan di perangkat/emulator Android
npm start            # dev server saja (butuh dev client yang sudah terpasang)
```

Build lewat EAS:

```bash
eas build --profile development --platform android   # dev client
eas build --profile production-apk --platform android
```

## Struktur

```
src/
  components/   komponen UI yang dipakai berulang
  constants/    palet warna (dark + light) dan token spacing/tipografi
  context/      ThemeContext, LocationContext
  firebase/     inisialisasi Firebase
  hooks/        useAuth, useFriends
  navigation/   AppNavigator → AuthStack / MainTabs
  screens/      Login, Register, HomeMap, Friends, Settings
  services/     akses Firestore murni (user, friend, location) + background task
  types/        tipe bersama
  utils/        share code, format waktu, warna avatar
```

Data Firestore:

| Koleksi | Isi |
| --- | --- |
| `users/{uid}` | profil, `shareCode`, `isLocationSharingEnabled`, `trackingMode` |
| `locations/{uid}` | koordinat terakhir, level baterai, timestamp |
| `friends/{uid}/list/{friendUid}` | daftar teman (dua arah) |
| `friendRequests/{targetUid}/incoming/{fromUid}` | permintaan yang belum dijawab |

## Metode masuk

Satu akun KaiLocate bisa punya dua metode masuk sekaligus: email/password dan
Google. Tab Pengaturan > **Metode Masuk** menghubungkan atau melepas keduanya
lewat `linkWithCredential` / `unlink`, dan menolak melepas yang terakhir tersisa
supaya akunnya tidak terkunci.

Beberapa hal yang perlu diingat:

- Menghubungkan Google memaksa pemilih akun muncul (`getGoogleIdToken(true)`),
  karena tanpa itu Google langsung mengembalikan akun yang terakhir dipakai.
- Akun yang lahir dari Google belum punya password. Tambahkan password dulu
  kalau mau melepas Google-nya — alamatnya mengikuti email akun, tidak bisa
  dipilih.
- Keluar dari aplikasi ikut memanggil `GoogleSignin.signOut()`. Tanpa itu sesi
  Google native tetap hidup dan tombol "Masuk dengan Google" berikutnya diam-diam
  memakai akun yang sama.
- Ganti email hanya berlaku untuk metode email/password, dan alamat barunya baru
  aktif setelah tautan konfirmasi dibuka. Dokumen `users/{uid}.email` menyusul
  saat login berikutnya.

## Data teman yang tetap hidup

`useFriends` memasang dua listener untuk tiap teman: satu ke `users/{uid}` dan
satu ke `locations/{uid}`. Keduanya dipasang untuk **semua** teman, termasuk yang
sedang tidak berbagi.

Ini penting: profil teman dulu hanya dibaca sekali (`getDoc`) saat daftar teman
berubah, dan langganan lokasi hanya dipasang kalau saat itu
`isLocationSharingEnabled` bernilai true. Akibatnya flag itu membeku — teman yang
mematikan lokasi lalu menyalakannya lagi tidak pernah muncul kembali sampai
aplikasi dijalankan ulang, karena tidak ada apa pun yang membaca ulang profilnya.

## Mode pelacakan lokasi

Ada dua mode, dipilih di tab Pengaturan dan disimpan di `users/{uid}.trackingMode`.

| Mode | Perilaku | Biaya |
| --- | --- | --- |
| `live` | `expo-location` mengirim posisi tiap menit lewat foreground service | notifikasi permanen, baterai lebih boros |
| `daily` | `expo-background-task` membangunkan app sekali sehari, ambil satu posisi, tulis, selesai | tanpa notifikasi, hemat baterai |

Toggle "Berbagi Lokasi" adalah saklar utamanya; mematikannya menghentikan kedua
mode sekaligus dan membuat teman berhenti berlangganan lokasimu.

`LocationContext` yang menerapkan mode: profil Firestore adalah sumber
kebenarannya, dan tiap kali `isLocationSharingEnabled` atau `trackingMode`
berubah, `applyTrackingMode()` menyetel ulang task di OS.

### Task yang mati diam-diam

`hasStartedLocationUpdatesAsync()` hanya melaporkan bahwa **pendaftarannya** ada,
bukan bahwa task-nya masih hidup. Task-nya bisa mati — dibunuh battery manager
bawaan OEM, hilang saat aplikasi di-update, atau ikut ter-reap bersama proses —
sementara pendaftarannya tetap tinggal. Dulu `startLiveTracking()` percaya flag
itu dan langsung `return`, jadi aplikasi menampilkan "pelacakan berjalan" dengan
titik hijau padahal perangkatnya sudah berhari-hari tidak mengirim apa pun.

Karena itu tiap tulisan lokasi menyetempel `@kailocate_last_write` lewat
`updateLocation()` — satu-satunya jalur tulis, foreground maupun headless. Kalau
mode `live` mengaku berjalan tapi stempelnya lebih tua dari lima kali interval,
task-nya dihentikan dan dinyalakan ulang. Stempel yang sama tampil di Pengaturan
sebagai "Terakhir dikirim", supaya kondisi ini terlihat, bukan tersembunyi.

Pengecekannya ikut berjalan tiap aplikasi kembali ke foreground, karena di situlah
task yang mati saat di background paling mungkin ketahuan.

### Catatan penting soal background task

Task berjalan di konteks headless JS yang **belum memulihkan sesi Firebase**.
Karena itu `resolveUid()` menunggu `auth.authStateReady()` dulu — tanpa itu
`auth.currentUser` masih null, Firestore tidak melampirkan ID token, dan
`firestore.rules` menolak tulisannya. Ini penyebab background tracking tidak
pernah jalan sebelumnya.

Untuk mode `daily`, OS yang memutuskan kapan task benar-benar dijalankan;
`minimumInterval` hanya batas bawah. Handler-nya menyimpan timestamp terakhir
di AsyncStorage dan melewati eksekusi yang datang kurang dari 20 jam sejak
tulisan terakhir, jadi tetap kira-kira sekali sehari meski OS membangunkannya
lebih awal. Di iOS eksekusinya best-effort dan sering ditunda ke jendela malam.

Kedua mode butuh izin lokasi **"Izinkan sepanjang waktu"**. Di Android 11+ izin
itu tidak bisa diminta langsung — sistem mengarahkan pengguna ke Settings.

### GPS mati

Izin yang sudah diberikan tidak ada gunanya kalau layanan lokasi HP-nya mati,
dan keduanya butuh instruksi yang berbeda. `areLocationServicesEnabled()`
memisahkan keduanya, dan kondisi itu muncul sebagai `TrackingIssue`
`services-disabled` plus banner di peta.

Saklar GPS bisa diubah dari panel notifikasi tanpa aplikasi ditutup, jadi
statusnya dibaca ulang tiap aplikasi kembali ke foreground dan tiap pembacaan
lokasi gagal. Di Android, tombol "Nyalakan GPS" memakai
`enableNetworkProviderAsync()` sehingga dialog sistem muncul di dalam aplikasi;
iOS tidak punya padanannya dan hanya melaporkan status.

### GPS teman yang mati

Teman hanya pernah melihat tulisan. Perangkat dengan lokasi dimatikan tidak
menulis apa-apa, dan diam itu tidak bisa dibedakan dari baterai habis atau sinyal
hilang. Karena itu keadaannya sendiri ikut ditulis: `locations/{uid}` punya field
`servicesEnabled`, disetel `true` tiap kali ada posisi baru (bisa dapat fix berarti
GPS-nya hidup) dan `false` lewat `updateLocationServiceState()` saat saklarnya mati
— menulis field itu tetap bisa walau tidak ada fix sama sekali.

Field-nya opsional dan hanya dipercaya kalau isinya persis `false`. Dokumen yang
ditulis sebelum ini ada tidak punya field tersebut, dan ketiadaannya tidak boleh
dibaca sebagai kabar buruk.

`updateLocationServiceState()` sengaja memakai `updateDoc`, bukan `setDoc` merge:
merge akan membuat dokumen lokasi tanpa koordinat untuk orang yang belum pernah
membagikan posisi, dan peta tidak punya apa pun untuk digambar dari situ.


## Lisensi

MIT — lihat [LICENSE](LICENSE).
