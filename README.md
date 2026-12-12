# İsim Şehir Online

GitHub Pages üzerinde çalışan, Firebase Realtime Database ile çok oyunculu İsim Şehir oyunu.

## Kurulum
1. Firebase konsolu → yeni proje → **Realtime Database** oluştur.
2. Rules sekmesine `database.rules.json` içeriğini yapıştır → Publish.
3. Proje ayarları → Web uygulaması ekle → config'i `index.html` içindeki `firebaseConfig`'e yapıştır (`databaseURL` şart).
4. GitHub'a yükle → Settings → Pages → Branch: `main`, klasör: `/ (root)` → Save.
