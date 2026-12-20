#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
swiftc Sources/FieldCore.swift Tests/main.swift -o /tmp/netash-core
/tmp/netash-core
xcodegen generate
xcodebuild -quiet -project Netash.xcodeproj -scheme Netash -sdk iphonesimulator -destination 'generic/platform=iOS Simulator' -derivedDataPath build CODE_SIGNING_ALLOWED=NO build
device=$(xcrun simctl list devices available -j | python3 -c 'import json,sys; print(next(d["udid"] for k,v in sorted(json.load(sys.stdin)["devices"].items(),reverse=True) if "iOS" in k for d in v if "iPhone" in d["name"]))')
xcrun simctl bootstatus "$device" -b
test -f build/Build/Products/Debug-iphonesimulator/Netash.app/iphone/index.html
xcrun simctl install "$device" build/Build/Products/Debug-iphonesimulator/Netash.app
xcrun simctl launch "$device" ke.netash.os
sleep 6
xcrun simctl io "$device" screenshot start.png
sleep 3
xcrun simctl terminate "$device" ke.netash.os
xcodebuild -quiet -project Netash.xcodeproj -scheme Netash -configuration Release -destination 'generic/platform=iOS' -derivedDataPath build CODE_SIGNING_ALLOWED=NO build
