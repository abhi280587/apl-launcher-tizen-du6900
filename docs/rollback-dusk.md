# Restore the previous home screen

Press Home on the Samsung remote to return to Smart Hub. Dusk Home does not replace the TV firmware or remove Smart Hub.

To restore Samsung as the startup screen, open Settings → All Settings → General & Privacy → Start Screen Options. Enable Start with Smart Hub Home and disable Autorun Last App if present. Menu options vary by firmware.

## Restore a previous Dusk Home build

Local signed packages are retained in dist/. Version 0.4.0 contains the original intro, version 0.4.1 adds experimental wake detection, and version 0.3.2 predates the intro. These packages are ignored by Git. Keep a private copy of the desired package and the original Samsung signing certificates outside the checkout before deleting local build files.

The TV test installer removes Dusk Home before reinstalling it. This clears its local dock order and stored TMDB token. Record the dock order privately first. Other applications must not be removed or reset.

From the repository root, choose the desired signed package and run the following commands only when ready to replace Dusk Home.

```sh
tv_target=$(node -p "const d=require('./device.local.json'); d.tvHost+':'+d.sdbPort")
tizen_cli="$HOME/.tizen-extension-platform/server/sdktools/data/tools/tizen-core/tz"
rollback_package="$PWD/dist/dusk-samsung-0.4.0.wgt"
unzip -tq "$rollback_package"
work/sdk/tools/sdb connect "$tv_target"
"$tizen_cli" install -e "$tv_target" -p "$rollback_package"
"$tizen_cli" run -e "$tv_target" -p DuskHome01
```

Stop if archive verification or installation fails. Do not uninstall other packages to resolve an error. The target TV must still be covered by the distributor certificate.

An app inventory is not a firmware, account, or session backup. No supported Smart Hub removal or firmware restoration procedure has been verified for this project.
