# BlokDünya

Tarayıcıda çalışan, Three.js ile yapılmış blok tabanlı bir sandbox oyunu. Firebase Realtime Database ile çok oyunculu.

## Kontroller
- **WASD** yürü, **Shift** koş, **Boşluk** zıpla, **Fare** etrafa bak
- **Sol tık** hayvana vur, **basılı tut** blok kır · **Sağ tık** blok koy veya elindeki yiyeceği ye
- **1-9** veya **tekerlek** hotbar, **E** envanter ve üretim, **T** sohbet, **Q** eşya at

## Telefonda
- Sol alttaki joystick ile yürü, ekranın geri kalanında parmağını kaydırarak bak
- Kısa dokun: blok koy · Basılı tut: kır
- Zıpla, Koş, Çanta (envanter) ve Sohbet düğmeleri ekranda
- Hotbar yuvalarına dokunarak eşya seç

## Yerelde çalıştırma
ES modülleri yüzünden dosyayı çift tıklayarak değil, bir sunucuyla aç:
```
npx serve .
```

## Online yapma (Firebase)
1. https://console.firebase.google.com → yeni proje oluştur.
2. **Build > Realtime Database** → veritabanı oluştur.
3. **Proje ayarları > Uygulamalarınız > Web (</>)** → uygulama ekle, çıkan ayarları `firebase-config.js` içine yapıştır (`databaseURL` dahil).
4. Realtime Database **Rules** sekmesine şunu koy:
```json
{
  "rules": {
    "players": { ".read": true, "$id": { ".write": true } },
    "blocks": { ".read": true, "$b": { ".write": true, ".validate": "newData.isNumber() && newData.val() >= 0 && newData.val() <= 13" } },
    "chat": { ".read": true, "$m": { ".write": true, ".validate": "newData.child('t').isString() && newData.child('t').val().length <= 120" } },
    "drops": { ".read": true, "$d": { ".write": true } }
  }
}
```
> Bu kurallar herkese açıktır; arkadaşlarla oynamak için yeterli, büyük ölçekte Firebase Auth ekle.

## GitHub Pages'te yayınlama
1. Repoyu GitHub'a gönder.
2. Repo **Settings > Pages** → Branch: `main`, klasör: `/ (root)`.
3. `https://<kullanıcı-adın>.github.io/<repo-adı>/` adresinden oyna.
