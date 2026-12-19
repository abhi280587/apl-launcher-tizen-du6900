# Samsung Tizen launcher

Work only in this standalone checkout. Leave the parent private project and any other checkout untouched. Keep the home screen minimal, ad-free, and usable with a directional remote.

## Device boundaries

- On this TV, tz install removed the previous Dusk Home package before installing its replacement. Never use it to update an installed app without explicit approval for removal and possible local data loss. Verify a data-preserving update path first. App inventories do not back up saved titles.
- Target the verified Samsung Tizen 8.0 TV profile, 32-bit ARM. Start with a standalone web app. Preserve Smart Hub and normal remote behavior.
- Never uninstall, replace, reset, clear data for, or sign out of any existing app. Preserve accounts, sessions and settings. Never reset Smart Hub or the TV. Check for package collisions before installation. Rollback should start by exiting the new launcher.
- Treat tv-backups/ as private. A capability and app inventory is a reference only, never a firmware or session backup.
- Limit SDB to connect, devices and targeted capability checks and read-only app inventory until the owner approves more. Require explicit approval before installing anything or modifying the TV. Never use Android ADB or Android setup scripts.
- No root, Vetro integration, overlay, boot hooks, Home remapping, service-menu changes, firmware changes, system app removal or debloating without separate explicit approval. Avoid upstream deployment and optimization scripts.
- Before deployment remove the on-boot bridge and its callers from the standalone build. Disable upstream checks and manual downloads in launcher/js/updater.js and ensure launcher/js/boot.js loads only bundled assets, even with a cached update. Review privileges, external requests, package identity and uninstall steps. Verify the packaged files before requesting installation approval.
- Keep device.local.json at the repository root outside launcher/. It contains tvHost, sdbPort, developerHost and sdkRoot. Never commit addresses, device identifiers, personal data, credentials, certificates, signing profiles or logs. Keep Samsung signing material outside the checkout.

## Local development

Read docs/development.md and CONTRIBUTING.md. Use ES5 in launcher/js and target 1920×1080. Preserve focus, Back and long-press behavior. Run python3 tools/check.py after changes. Follow tools/make-build.py for generated manifests when needed.

Preview with python3 -m http.server 8741 --bind localhost --directory launcher. Test arrows, Enter, held Enter, Esc and C. Browser mocks cannot establish TV compatibility.

The local ignored work/sdk copy supplies sdk.info for the extracted Core CLI. With that copy present, run:

    HOME="$PWD/work/home" TIZEN_SDK="$PWD/work/sdk" bash tools/make-package.sh

This produces a default-signed development artifact under dist/ with upstream integration still present. Never deploy it directly. For retail signing use a Samsung TV author certificate and a distributor certificate covering the target TV.

## Dusk Home

Use bash tools/build-standalone.sh for the isolated standalone/ variant. Serve only the printed ui directory. The package uses APL artwork and catalog with its own entry point. Keep upstream boot, updater, bridge and service code out of the allowlist. dist/dusk-dev.wgt is for local verification only.
