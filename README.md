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

## Strona do pobierania (Netlify, za darmo)

Katalog `site/` to statyczna strona z przyciskiem pobierania. Podział jest taki:

- **GitHub Actions** (`.github/workflows/android.yml`) po każdym pushu na `main` buduje APK i wrzuca go do GitHub Releases
  jako `plan-lekcji.apk`. Stały link: `https://github.com/OWNER/REPO/releases/latest/download/plan-lekcji.apk`.
- **Netlify** hostuje stronę z katalogu `site/` (konfiguracja w `netlify.toml`). Strona sama pobiera numer wersji, rozmiar
  i sumę SHA-256 z ostatniego wydania, więc nie trzeba jej przebudowywać po każdej nowej wersji APK.

Jednorazowa konfiguracja:

1. Repozytorium na GitHubie musi być **publiczne** (pobieranie bez logowania).
2. **Netlify → Add new site → Import an existing project** → wybierz repozytorium. Ustawienia buildu wczytają się z `netlify.toml`.
3. **Site configuration → Environment variables:** dodaj `GITHUB_REPO` = `twoj_login/nazwa_repo` (np. `jan/plan-lekcji`) i uruchom deploy ponownie.
4. **Stały klucz podpisu** (bez niego nowa wersja nie zaktualizuje starej, trzeba ją odinstalować). Wygeneruj raz:
   ```
   keytool -genkey -v -keystore debug.keystore -storepass android -alias androiddebugkey -keypass android -keyalg RSA -keysize 2048 -validity 10000 -dname "CN=Android Debug,O=Android,C=US"
   ```
   Zakoduj: `base64 -w0 debug.keystore` (Windows PowerShell: `[Convert]::ToBase64String([IO.File]::ReadAllBytes("debug.keystore"))`)
   i wklej wynik jako sekret **ANDROID_KEYSTORE_B64** (GitHub: Settings → Secrets and variables → Actions).
   Plik `debug.keystore` zachowaj w bezpiecznym miejscu i nie wrzucaj go do repozytorium.
5. Adres strony: `https://NAZWA.netlify.app` (nazwę zmienisz w Site configuration → Change site name).
