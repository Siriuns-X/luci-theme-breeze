#!/bin/bash
# Build luci-theme-breeze with the official OpenWrt SDKs:
#   25.12.x -> .apk (apk-tools)     24.10.x -> .ipk (opkg)
# The package source is the same for both; only the SDK decides the format.
#
# The theme is architecture independent ("all"), so the x86/64 SDK produces a
# package that installs on every target of that release.
#
# Usage:  ./build.sh                 -> both releases below, into dist/
#         ./build.sh 24.10.8         -> one release only
# Needs:  curl zstd gawk rsync make gcc g++ python3 perl unzip file (Debian/Ubuntu: see .github/workflows/build.yml)
set -euo pipefail

OWRT_RELEASES=(25.12.6 24.10.8)
OWRT_TARGET=x86/64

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

build_one() {
	local OWRT_VERSION="$1"
	local BASE_URL="https://downloads.openwrt.org/releases/${OWRT_VERSION}/targets/${OWRT_TARGET}"

	echo "=== OpenWrt $OWRT_VERSION"
	cd "$WORK"

	# 1. SDK download + checksum check
	curl -fsSL -o "sha256sums-$OWRT_VERSION" "$BASE_URL/sha256sums"
	SDK_FILE="$(grep -o 'openwrt-sdk-[^ ]*\.tar\.zst' "sha256sums-$OWRT_VERSION" | head -n1)"
	[ -n "$SDK_FILE" ] || { echo "SDK not found in sha256sums" >&2; exit 1; }
	[ -f "$SDK_FILE" ] || curl -fL -o "$SDK_FILE" "$BASE_URL/$SDK_FILE"
	grep " \*$SDK_FILE\$" "sha256sums-$OWRT_VERSION" | sed 's/ \*/  /' | sha256sum -c -

	SDK_DIR="${SDK_FILE%.tar.zst}"
	if [ ! -d "$SDK_DIR" ]; then
		zstd -dc "$SDK_FILE" | tar -x
	fi
	cd "$SDK_DIR"

	# 2. feeds at the commits pinned by this SDK (feeds.conf.default)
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

	# 4. collect (.apk from 25.12, .ipk from 24.10)
	find bin \( -name 'luci-theme-breeze*.apk' -o -name 'luci-theme-breeze*.ipk' \) -exec cp -v {} "$DIST/" \;
}

[ $# -gt 0 ] || set -- "${OWRT_RELEASES[@]}"
for v in "$@"; do
	(build_one "$v")
done

ls -l "$DIST"
