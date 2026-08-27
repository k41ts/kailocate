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

## Lisensi

MIT — lihat [LICENSE](LICENSE).
