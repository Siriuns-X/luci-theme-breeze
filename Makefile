#
# LuCI Breeze theme - KDE Plasma Breeze / Breeze Dark look for LuCI
# Target: OpenWrt 25.12 (.apk) and 24.10 (.ipk), same source
#
# Copyright 2026 Siriuns
#
# This is free software, licensed under the Apache License, Version 2.0 .
#

include $(TOPDIR)/rules.mk

LUCI_TITLE:=Breeze Theme (KDE Plasma style, dark + light)
LUCI_DEPENDS:=+luci-base
LUCI_PKGARCH:=all

PKG_VERSION:=1.1.0
PKG_RELEASE:=1
PKG_LICENSE:=Apache-2.0

define Package/luci-theme-breeze/postrm
#!/bin/sh
[ -n "$${IPKG_INSTROOT}" ] || {
	uci -q delete luci.themes.BreezeDark
	uci -q delete luci.themes.BreezeLight
	case "$$(uci -q get luci.main.mediaurlbase)" in
		/luci-static/breeze*) uci set luci.main.mediaurlbase=/luci-static/bootstrap ;;
	esac
	uci commit luci
}
endef

include $(TOPDIR)/feeds/luci/luci.mk

# call BuildPackage - OpenWrt buildroot signature
