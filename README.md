# luci-theme-breeze

[![CI](https://github.com/Siriuns-X/luci-theme-breeze/actions/workflows/build.yml/badge.svg?branch=main)](https://github.com/Siriuns-X/luci-theme-breeze/actions/workflows/build.yml)

A LuCI theme for **OpenWrt 25.12** in the style of KDE Plasma's **Breeze Dark** and **Breeze**.

![Breeze Dark](docs/screenshot-dark.png)
![Breeze Light](docs/screenshot-light.png)

## Features

- Two variants: **BreezeDark** (default after install) and **BreezeLight**
- Toolbar and sidebar layout modelled on KDE System Settings; on narrow screens the sidebar becomes a drawer
- Breeze-style buttons, text fields, check boxes, tabs, tables, tooltips and dialogs
- Accent colour picker in the header: the KDE Plasma presets or any `#RRGGBB` value. The colour is stored on the router (`luci.main.breeze_accent`), so every device shows the same colour.
- No text of its own: every visible string goes through LuCI's i18n and uses strings that `luci-base` already translates

## Install

Download the `.apk` from [Releases](../../releases), copy it to the router and run:

```sh
apk add --allow-untrusted luci-theme-breeze-*.apk
```

After installing, log out and back in once, so the session can save the accent colour. Then press Ctrl+F5 to reload the styles.

To switch between variants, go to *System → System → Language and Style*.

## Build

The script uses the official OpenWrt 25.12.6 SDK. The theme is architecture independent, so one package works on every target.

```sh
# Debian/Ubuntu host tools
sudo apt-get install -y build-essential gawk rsync zstd unzip file python3 perl curl libncurses-dev

./build-apk.sh        # -> dist/luci-theme-breeze-<version>.apk
```

Releases are built by GitHub Actions with the same script: pushing a tag `v<PKG_VERSION>-r<PKG_RELEASE>` (for example `v1.0.0-r1`) builds the package and publishes it as a release. Please build locally and test the theme on a router before sending changes; CI does not run on pushes or pull requests.

You can also put the package into your own SDK or buildroot (`package/luci-theme-breeze`, with the `luci` feed installed) and build it with `make package/luci-theme-breeze/compile`.

## Credits

- Widget coverage and templates are derived from the LuCI [Bootstrap theme](https://github.com/openwrt/luci/tree/openwrt-25.12/themes/luci-theme-bootstrap) (Apache-2.0). The original copyright notices are kept in the file headers.
- The favicon is the OpenWrt logo as shipped with LuCI.
- The colour palette follows KDE Breeze / Breeze Dark. This project is not affiliated with or endorsed by KDE or OpenWrt.

## License

Copyright 2026 Siriuns. Licensed under the [Apache License 2.0](LICENSE).
