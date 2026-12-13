#!/bin/bash
# Build luci-theme-breeze as an .apk with the official OpenWrt 25.12.6 SDK.
#
# The theme is architecture independent ("all"), so the x86/64 SDK produces a
# package that installs on every 25.12.6 target.
#
# Usage:  ./build-apk.sh            -> dist/luci-theme-breeze-*.apk
# Needs:  curl zstd gawk rsync make gcc g++ python3 perl unzip file (Debian/Ubuntu: see .github/workflows/build.yml)
set -euo pipefail

OWRT_VERSION=25.12.6
OWRT_TARGET=x86/64
BASE_URL="https://downloads.openwrt.org/releases/${OWRT_VERSION}/targets/${OWRT_TARGET}"

HERE="$(cd "$(dirname "$0")" && pwd)"
WORK="${WORK:-$HERE/.sdk}"
DIST="$HERE/dist"

# host tools: zstd unpacks the SDK; gawk and rsync are demanded by the SDK's
# own environment check (include/prereq-build.mk) even if this package never uses rsync
missing=""
gawk --version >/dev/null 2>&1 || awk --version 2>&1 | grep -q GNU || missing="$missing gawk"
command -v rsync >/dev/null || missing="$missing rsync"
command -v zstd >/dev/null || missing="$missing zstd"
if [ -n "$missing" ]; then
	echo "Missing host tools:$missing  (Debian: apt-get install -y$missing)" >&2
	exit 1
fi

mkdir -p "$WORK" "$DIST"
cd "$WORK"

# 1. SDK download + checksum check
curl -fsSL -o sha256sums "$BASE_URL/sha256sums"
SDK_FILE="$(grep -o 'openwrt-sdk-[^ ]*\.tar\.zst' sha256sums | head -n1)"
[ -n "$SDK_FILE" ] || { echo "SDK not found in sha256sums" >&2; exit 1; }
[ -f "$SDK_FILE" ] || curl -fL -o "$SDK_FILE" "$BASE_URL/$SDK_FILE"
grep " \*$SDK_FILE\$" sha256sums | sed 's/ \*/  /' | sha256sum -c -

SDK_DIR="${SDK_FILE%.tar.zst}"
if [ ! -d "$SDK_DIR" ]; then
	zstd -dc "$SDK_FILE" | tar -x
fi
cd "$SDK_DIR"

# 2. feeds at the commits pinned by the 25.12.6 SDK (feeds.conf.default)
./scripts/feeds update base packages luci
./scripts/feeds install luci-base

# 3. our package (copied, not symlinked: .sdk lives inside $HERE)
PKG_DST=package/luci-theme-breeze
mkdir -p "$PKG_DST"
find "$PKG_DST" -mindepth 1 -delete
cp -a "$HERE/Makefile" "$HERE/htdocs" "$HERE/root" "$HERE/ucode" "$PKG_DST/"

# Ship CSS unminified: csstidy is an old minifier and is not guaranteed to
# keep modern CSS used here (:has(), color-mix(), mask) intact.
# JS minification stays as in official builds.
make defconfig
sed -i -e '/^CONFIG_LUCI_CSSTIDY=/d' -e '/^# CONFIG_LUCI_CSSTIDY is not set/d' .config
echo '# CONFIG_LUCI_CSSTIDY is not set' >> .config
make defconfig

make package/luci-theme-breeze/clean
make package/luci-theme-breeze/compile -j"$(nproc)" V=s

# 4. collect
find bin -name 'luci-theme-breeze*.apk' -exec cp -v {} "$DIST/" \;
ls -l "$DIST"
