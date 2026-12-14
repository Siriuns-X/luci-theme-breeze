# luci-theme-breeze

[![Release](https://img.shields.io/github/v/release/Siriuns-X/luci-theme-breeze)](https://github.com/Siriuns-X/luci-theme-breeze/releases/latest)

A LuCI theme for **OpenWrt 25.12 and 24.10** in the style of KDE Plasma's **Breeze Dark** and **Breeze**.

![Breeze Dark](docs/screenshot-dark.png)
![Breeze Light](docs/screenshot-light.png)

## Features

- Two variants: **BreezeDark** (default after install) and **BreezeLight**
- Toolbar and sidebar layout modelled on KDE System Settings; on narrow screens the sidebar becomes a drawer
- Breeze-style buttons, text fields, check boxes, tabs, tables, tooltips and dialogs
- Accent colour picker in the header: the KDE Plasma presets or any `#RRGGBB` value. The colour is stored on the router (`luci.main.breeze_accent`), so every device shows the same colour.
- No text of its own: every visible string goes through LuCI's i18n, reusing strings that `luci-base` translates

## Install

Download the package for your release from [Releases](../../releases), copy it to the router and install it:

```sh
# OpenWrt 25.12 (apk)
apk add --allow-untrusted luci-theme-breeze-*.apk

# OpenWrt 24.10 (opkg)
opkg install luci-theme-breeze_*_all.ipk
```

After installing, log out and back in once, so the session can save the accent colour. Then press Ctrl+F5 to reload the styles.

To switch between variants, go to *System → System → Language and Style*.

## Build

`build.sh` uses the official OpenWrt SDKs: 25.12.6 builds the `.apk`, 24.10.8 the `.ipk`, from the same source. The theme is architecture independent, so one package works on every target of a release.

```sh
# Debian/Ubuntu host tools
sudo apt-get install -y build-essential gawk rsync zstd unzip file python3 perl curl libncurses-dev

./build.sh            # both releases -> dist/*.apk, dist/*.ipk
./build.sh 24.10.8    # one release only
```

Releases are built by GitHub Actions with the same script: pushing a tag `v<PKG_VERSION>-r<PKG_RELEASE>` (for example `v1.0.0-r1`) builds both packages and publishes them as a release. Please build locally and test the theme on a router before sending changes; CI does not run on pushes or pull requests.

You can also put the package into your own SDK or buildroot (`package/luci-theme-breeze`, with the `luci` feed installed) and build it with `make package/luci-theme-breeze/compile`.

## Credits

- Widget coverage and templates are derived from the LuCI [Bootstrap theme](https://github.com/openwrt/luci/tree/openwrt-25.12/themes/luci-theme-bootstrap) (Apache-2.0). The original copyright notices are kept in the file headers.
- The favicon is the OpenWrt logo as shipped with LuCI.
- The colour palette follows KDE Breeze / Breeze Dark. This project is not affiliated with or endorsed by KDE or OpenWrt.

## License

Copyright 2026 Siriuns. Licensed under the [Apache License 2.0](LICENSE).
