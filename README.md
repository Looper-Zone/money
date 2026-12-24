# Money
Free spending tracker. No ads, no login. Works offline.

- `src/app.js`: the app. `src/looper.js`, `looper-theme.css`, `looper-ui.css`, `cat.js`: shared by all Looper Zone apps. After a change run `python3 build.py`.
- `web/`: the web app for iPhone. `android/`: the Android app.
- Every push builds an APK (Actions > Build APK). To publish a new version, raise `versionCode` and `versionName` in `android/app/build.gradle`, then run the workflow by hand.
- Repository secrets `KEYSTORE_BASE64` and `KEYSTORE_PASSWORD` hold the same signing key as the other Looper Zone apps.
