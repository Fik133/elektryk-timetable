# Plan lekcji i zastępstwa — ZSEiO Krosno

Dwie wersje tego samego projektu:

1. **Aplikacja mobilna (Android)** — katalog `www/` + Capacitor. Nie wymaga serwera: aplikacja pobiera dane
   bezpośrednio z `elektryk.edupage.org` (logika z `server.py` jest przeniesiona do `www/edupage.js`).
2. **Wersja serwerowa (przeglądarka)** — `python server.py` → <http://localhost:8000>, jak dotychczas.
   `www/index.html` działa w obu trybach (tryb wykrywa sam).

## Jak zdobyć APK (bez Android Studio)

1. Załóż repozytorium na GitHubie i wrzuć do niego całą zawartość tego katalogu.
2. Wejdź w zakładkę **Actions → Build Android APK → Run workflow** (uruchomi się też po każdym pushu).
3. Po ok. 5–10 min pobierz artefakt **plan-lekcji-apk** → `app-debug.apk`.
4. Wgraj APK na telefon (włącz „instaluj z nieznanych źródeł").

## Budowanie lokalnie

Wymagane: Node 20+ (najlepiej 22), JDK 21, Android Studio / Android SDK.

```bash
npm install
npx cap add android
npx cap sync android
npx cap open android     # Build → Build APK(s)
```

Po każdej zmianie w `www/` uruchom `npx cap sync android`.

## iOS

`npm i @capacitor/ios && npx cap add ios` — wymaga Maca z Xcode i konta Apple Developer (do instalacji na iPhonie).

## Zastępstwa (bez zmian)

EduPage `GET /substitution/?date=YYYY-MM-DD` → parsowanie `report_html`. Aplikacja sprawdza, czy zwrócona data
zgadza się z wybraną, i nie pokaże po cichu zastępstw z innego dnia. Bufor: zastępstwa 30 s, plan 10 min.
Ostatnio pobrany plan jest zapisywany w telefonie i pokazywany, gdy brak internetu.

## Strefa czasowa (serwer, Windows)

Serwer używa `Europe/Warsaw`; jeśli Windows nie ma bazy IANA, korzysta ze strefy systemowej.
Opcjonalnie: `py -m pip install tzdata`.
