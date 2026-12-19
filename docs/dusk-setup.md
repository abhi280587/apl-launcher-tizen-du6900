# Fork and run Dusk Home

Fork this repository on GitHub, then clone your fork using its HTTPS URL. Open a terminal in the cloned folder. Install Git, Python 3 and Node.js first. The TV build script also needs Bash and zip/unzip.

## What it looks like

![Dusk Home screen](images/dusk-home-screen.png)

This is the laptop preview at 1920×1080. The TV shows the same layout: a Settings button at top left, a clock at top right, your app dock in the middle, and a Suggestions shelf below. The wallpaper is optional and yours to supply, so it is left out here.

## Preview on a laptop

Run the following command from the repository root.

```sh
bash tools/build-standalone.sh --preview
```

Run the Python server command printed by the script, then open http://127.0.0.1:8746 in your browser. The preview binds only to your laptop. It does not need a TV, certificate, TMDB key, or Tizen SDK.

Use arrow keys, Enter and Escape to navigate. Edit the dock through its Edit button. Samsung app launches require an actual TV. The offline chart shelf is empty until you fetch a chart snapshot with `python3 tools/refresh-charts.py` and rebuild the preview. That script uses Netflix's public Canadian chart and may need updates if the website changes.

## Optional personal media

Place your own wallpaper in `standalone/castle.local.jpg` and a ten-second soundtrack in `standalone/opening.local.wav`, then rebuild. These files are ignored by Git and are not distributed with this fork. Without them, the preview uses its dark background and has no music. The window-light positions were designed for a particular castle image and may need adjustment for your wallpaper. Browser audio starts after a click or key press.

TMDB discovery accepts your own read token through the app UI and stores it in that device's local storage. Never put tokens in source files or commit local browser data.

## Build for a Samsung TV

The tested development host is macOS on Apple Silicon. Install Samsung's Tizen development tools and the dependencies required by your SDK release. The standalone package targets the TV profile and Tizen 8.0.

Set `TIZEN_SDK` to a working SDK directory containing `tools/tizen-core/tz`, or configure the project's ignored `work/sdk` directory. Run `bash tools/build-standalone.sh`. Its default development signature is for verification, and must be replaced with a Samsung TV signature before retail-TV installation.

Create your own Samsung author and distributor certificates using Samsung's tooling. The distributor certificate must cover your TV. Keep certificates and signing profiles outside this repository. Preserve your author certificate for future updates.

Enable Developer Mode on your TV and connect using the SDK's SDB tool. Keep any connection settings in the ignored root `device.local.json`. The optional private file uses the fields `tvHost`, `sdbPort`, `developerHost` and `sdkRoot`. Supply your own values and never publish this file.

Review package identity `DuskHome01` before installing. It will collide with an existing Dusk Home installation. Our TV test installer removes the previous package and clears its local settings, dock order and token. Preserve a privately stored signed rollback package before replacing it. See [rollback instructions](rollback-dusk.md).

Launch Dusk Home explicitly for the first test. Samsung's last-app startup setting may resume it after standby. Wake detection is heuristic and can vary by firmware. Returning from an app launched through the dock suppresses the startup soundtrack. Root access, system removal and Home-button remapping are outside this setup.

## Verify changes before publishing

Run `node tools/test-opening.cjs`, `python3 tools/check.py` and `git diff --check`. Inspect `git diff --cached` before committing. Never force-add ignored files. Build outputs, connection settings, certificates, private media and local chart downloads stay private.


## Reopen Dusk Home from Samsung Home

Press Home on the remote, open Apps, find Dusk Home in your installed apps, and choose Open. If the TV offers Add to Home for the app, use it to keep a shortcut on Samsung Home. The exact menu depends on the TV software.

If Dusk Home is missing from installed apps, reconnect the developer tools and check the app inventory before reinstalling. Reinstallation clears Dusk Home settings. Do not reset Smart Hub.

The top-left Settings button opens recommendation settings. Press Up from the main dock to reach it, Enter to open it, and Back to close it. Down returns to the dock.
