#!/usr/bin/env bash
set -euo pipefail

version=${1:?Usage: bash scripts/build-deb.sh VERSION}
if [[ ! $version =~ ^(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)$ ]]; then
    echo "Expected a numeric MAJOR.MINOR.PATCH version" >&2
    exit 1
fi

root=$(cd "$(dirname "$0")/.." && pwd)
build="$root/build-release"
stage="$build/package"
mkdir -p "$build/debian" "$stage/DEBIAN" "$root/release"

cmake -S "$root" -B "$build" -DCMAKE_BUILD_TYPE=Release \
    -DCMAKE_INSTALL_PREFIX=/usr -DRELEASE_SERVICE_VERSION="$version"
cmake --build "$build" --parallel "${BUILD_JOBS:-2}"
DESTDIR="$stage" cmake --install "$build"

install -d "$stage/usr/share/doc/yakuake"
cp -a "$root/LICENSES" "$stage/usr/share/doc/yakuake/"
install -m 644 "$root/AUTHORS" "$stage/usr/share/doc/yakuake/"

printf 'Source: yakuake-fork\nSection: kde\nPriority: optional\nMaintainer: AlexAtkinson <AlexAtkinson@users.noreply.github.com>\n' > "$build/debian/control"
dependencies=$(cd "$build" && dpkg-shlibdeps -O -e"$stage/usr/bin/yakuake")
dependencies=${dependencies#shlibs:Depends=}
architecture=$(dpkg --print-architecture)
cat > "$stage/DEBIAN/control" <<EOF
Package: yakuake-fork
Version: $version
Architecture: $architecture
Maintainer: AlexAtkinson <AlexAtkinson@users.noreply.github.com>
Section: kde
Priority: optional
Depends: $dependencies, konsole-kpart
Conflicts: yakuake
Replaces: yakuake
Homepage: https://github.com/AlexAtkinson/yakuake-unleashed
Description: Drop-down terminal emulator based on KDE Konsole
 A fork of Yakuake, a terminal emulator for KDE Plasma.
EOF
dpkg-deb --build --root-owner-group "$stage" "$root/release/yakuake-fork_${version}_debian13_${architecture}.deb"
