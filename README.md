# ATR Memorization

A local-first spaced-repetition app for memorizing unfamiliar English words. The same frontend runs in a browser or as a native macOS, Windows, and Android app through Tauri 2. Switch between English and Simplified Chinese from the language selector; your choice is stored in app settings and backups. Your data stays on your device unless you save a backup file.

## Browser version

No installation is required:

```bash
npm start
```

Then open **http://127.0.0.1:4173**.

## Native apps

Install dependencies once:

```bash
npm install
```

Tauri uses the system WebView, so the UI is shared across platforms while the app ships as a native binary with native file dialogs.

### Prerequisites

- **All platforms:** Rust 1.90+ and the Tauri CLI (installed by `npm install`)
- **macOS:** Xcode Command Line Tools
- **Windows:** Microsoft Visual Studio C++ Build Tools and WebView2 Runtime
- **Android:** Android Studio with SDK Platform, Platform-Tools, Build-Tools, NDK, and a Java 17 JDK

### macOS and Windows

```bash
npm run tauri:dev
npm run tauri:build
```

The build outputs are under `src-tauri/target/release/bundle/`: `.app`/`.dmg`/`.pkg` on macOS and `.msi`/`.exe` installers on Windows.

### Android

Initialize the Android project once, then develop or build:

```bash
npm run tauri:android:init
npm run tauri:android:dev
npm run tauri:android:build
```

Outputs are under `src-tauri/gen/android/app/build/outputs/`. Test a real device as well as an emulator, especially the save and restore dialogs.

Run `npm run icons` if you replace `src-tauri/icons/app-icon.svg` and need to regenerate PNG, ICO, and ICNS files.

## Build with GitHub CLI

`gh` does not compile the apps on your machine. It pushes code and starts GitHub Actions workflows that build on macOS, Windows, and Ubuntu runners, then downloads the artifacts or publishes a release.

Workflows:

- `.github/workflows/build-desktop.yml` — macOS and Windows installers
- `.github/workflows/build-android.yml` — Android APK and AAB
- `.github/workflows/release.yml` — builds all targets when you push a `v*` tag and creates a GitHub release

First-time setup from this folder:

```bash
gh auth login
git init
git add .
git commit -m "Add native builds and backup restore"
git branch -M main
gh repo create atr-memorization --source=. --remote=origin --push --private
```

If the GitHub repository already exists:

```bash
git remote add origin <REPOSITORY_URL>
git push -u origin main
```

Trigger a build and watch it:

```bash
gh workflow run build-desktop.yml
gh workflow run build-android.yml
gh run watch
```

List runs and download the artifacts from a finished run:

```bash
gh run list --workflow=build-desktop.yml --limit 5
gh run download <RUN_ID>
```

Create a public release with all artifacts attached:

```bash
git tag v1.1.0
git push origin v1.1.0
gh release view v1.1.0
```

The current workflows produce unsigned artifacts. macOS notarization requires Apple Developer credentials, and Android AAB signing requires a keystore; add those as GitHub Secrets before distributing store builds.

## Backup and restore

Use **Save backup** and **Restore** in the library toolbar.

A backup is a versioned `.wordkeeper` file containing:

- every word, meaning, example, note, tag, and scheduling field
- the full review history, including responses and optional durations
- app settings
- a schema version and checksum for compatibility and corruption checks

Native builds use the operating system's save/open dialogs. The browser version uses a download and a file picker. Older `.json` exports and CSV imports remain supported; importing a `.wordkeeper` file restores it instead of merging it.

Keep backup copies somewhere outside the app's private data directory. Uninstalling a mobile app usually clears its local data.

This design follows the useful part of the Maimemo reference: preserve the full learning record so long-term progress can be restored. The scheduling algorithm here remains the app's own SM-2-style implementation, not Maimemo's proprietary model.

## Review ratings

| Rating | When to use | Effect |
| --- | --- | --- |
| Again | You could not recall the meaning | The word returns in 10 minutes |
| Hard | You recalled it with difficulty | Short interval increase |
| Good | You recalled it correctly | Standard interval increase |
| Easy | It felt effortless | Longer interval increase |

Keyboard shortcuts: `Space` reveals the answer, and `1`/`2`/`3`/`4` submit the four ratings.

## Tests

```bash
npm test
```
