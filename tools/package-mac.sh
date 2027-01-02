#!/usr/bin/env bash
# Makes Octavo.app out of the built programs, and of it the download that a
# person opens (.dmg) and the one that the program updates itself from
# (.app.zip). Run on macOS from the top of the repository:
#
#   tools/package-mac.sh 0.0.3
#
# With MACOS_SIGNING_IDENTITY set the app is signed with that certificate, and
# with APPLE_API_KEY_PATH, APPLE_API_KEY_ID and APPLE_API_ISSUER also
# notarized by Apple. Without them it is signed for this computer only.
set -euo pipefail

version="${1:?Name the version}"
name="octavo-$version-macos-arm64"
app=dist/Octavo.app
work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT

mkdir -p "$app/Contents/MacOS" "$app/Contents/Resources"
cp out/octavo-app out/octavo "$app/Contents/MacOS/"
cp LICENSE "$app/Contents/Resources/"
cp -R models "$app/Contents/Resources/octavo-models"
sed "s/@VERSION@/$version/g" tools/mac/Info.plist > "$app/Contents/Info.plist"

mkdir "$work/octavo.iconset"
for size in 16 32 128 256 512; do
  sips -z "$size" "$size" docs/icon.png --out "$work/octavo.iconset/icon_${size}x$size.png" > /dev/null
  sips -z $((size * 2)) $((size * 2)) docs/icon.png --out "$work/octavo.iconset/icon_${size}x$size@2x.png" > /dev/null
done
iconutil -c icns "$work/octavo.iconset" -o "$app/Contents/Resources/octavo.icns"

identity="${MACOS_SIGNING_IDENTITY:--}"
options=(--force)
if [ "$identity" != - ]; then options+=(--options runtime --timestamp); fi
codesign "${options[@]}" -s "$identity" "$app/Contents/MacOS/octavo"
codesign "${options[@]}" -s "$identity" "$app"
codesign --verify --deep --strict "$app"

notarize() {
  xcrun notarytool submit "$1" --wait \
    --key "$APPLE_API_KEY_PATH" --key-id "$APPLE_API_KEY_ID" --issuer "$APPLE_API_ISSUER"
}
notarized=
if [ "$identity" != - ] && [ -n "${APPLE_API_KEY_PATH:-}" ]; then notarized=1; fi
if [ -n "$notarized" ]; then
  ditto -c -k --keepParent "$app" "$work/notarize.zip"
  notarize "$work/notarize.zip"
  # Fails when Apple did not accept it.
  xcrun stapler staple "$app"
fi

mkdir "$work/disk"
cp -R "$app" "$work/disk/"
ln -s /Applications "$work/disk/Applications"
hdiutil create -volname Octavo -srcfolder "$work/disk" -ov -format UDZO "dist/$name.dmg"
if [ -n "$notarized" ]; then
  codesign --timestamp -s "$identity" "dist/$name.dmg"
  notarize "dist/$name.dmg"
  xcrun stapler staple "dist/$name.dmg"
fi
ditto -c -k --keepParent "$app" "dist/$name.app.zip"
rm -rf "$app"
