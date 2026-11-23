#!/usr/bin/env bash
set -euo pipefail

if [[ $# -ne 4 ]]; then
  echo "Usage: $0 <publish-dir> <output-dir> <runtime-id> <version>" >&2
  exit 2
fi

publish_dir="$(cd "$1" && pwd)"
output_dir="$2"
runtime_id="$3"
version="$4"
repository_root="$(cd "$(dirname "$0")/.." && pwd)"
app_name="RiskierWas-${runtime_id}"
app_path="$output_dir/${app_name}.app"
zip_path="$output_dir/${app_name}.zip"

mkdir -p "$output_dir" "$app_path/Contents/MacOS" "$app_path/Contents/Resources"
cp -R "$publish_dir/." "$app_path/Contents/MacOS/"
sed "s/__VERSION__/$version/g" "$repository_root/packaging/macos/Info.plist" > "$app_path/Contents/Info.plist"

chmod 755 "$app_path/Contents/MacOS/RiskierWas"
find "$app_path/Contents/MacOS" -type f -name '*.dylib' -exec chmod 755 {} +

iconset="$output_dir/AppIcon.iconset"
mkdir -p "$iconset"
for size in 16 32 128 256 512; do
  sips -z "$size" "$size" "$repository_root/Assets/logo.png" --out "$iconset/icon_${size}x${size}.png" >/dev/null
  double_size=$((size * 2))
  sips -z "$double_size" "$double_size" "$repository_root/Assets/logo.png" --out "$iconset/icon_${size}x${size}@2x.png" >/dev/null
done
iconutil -c icns "$iconset" -o "$app_path/Contents/Resources/AppIcon.icns"

codesign_identity="${CODESIGN_IDENTITY:--}"
codesign_args=(--force --deep --sign "$codesign_identity")
if [[ "$codesign_identity" != "-" ]]; then
  codesign_args+=(--options runtime --timestamp)
fi
codesign "${codesign_args[@]}" "$app_path"

plutil -lint "$app_path/Contents/Info.plist"
test -x "$app_path/Contents/MacOS/RiskierWas"
codesign --verify --deep --strict --verbose=2 "$app_path"

ditto -c -k --sequesterRsrc --keepParent "$app_path" "$zip_path"

if [[ -n "${APPLE_ID:-}" && -n "${APPLE_TEAM_ID:-}" && -n "${APPLE_APP_PASSWORD:-}" && "$codesign_identity" != "-" ]]; then
  xcrun notarytool submit "$zip_path" \
    --apple-id "$APPLE_ID" \
    --team-id "$APPLE_TEAM_ID" \
    --password "$APPLE_APP_PASSWORD" \
    --wait
  xcrun stapler staple "$app_path"
  spctl --assess --type execute --verbose=2 "$app_path"
  rm -f "$zip_path"
  ditto -c -k --sequesterRsrc --keepParent "$app_path" "$zip_path"
fi

echo "Created $zip_path"
