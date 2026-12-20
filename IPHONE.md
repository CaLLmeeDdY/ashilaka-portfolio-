# NETASH_OS on iPhone

[Open the web beta](https://netash.co.ke/iphone/index.html) in Safari. Choose Share → Add to Home Screen, enable Open as Web App if available, then tap Add. Launch from the icon online and wait for **Offline ready** before a visit. Use the installed copy consistently because browser and standalone storage may differ.

## First visit

1. Tap **Ping** on the dashboard. Four HTTPS requests measure response time to NETASH. The graph shows the most recent 30 successful readings. **Live** takes up to 60 samples. Tap **Stop** to finish early. **Speed** adds a short download and a 256 KiB generated upload, about 1.7 MB combined. The result includes server time and is an estimate. Failed requests do not measure raw packet loss.
2. In **Field Sites**, tap **New site**. Record a label, readings and follow-up work. Use current position outdoors, type both coordinates or leave both blank. Review and save. **Locate nearest** sorts by straight-line distance from a single fix. Apple Maps receives coordinates when opened.
3. In **Subnet**, enter a value such as 192.168.1.25/24. The first and last usable addresses should end in 1 and 254. Test in airplane mode before leaving coverage.
4. **Export JSON** saves a plain-text backup of sites, including any coordinates. Keep it private. **Restore** merges matching records once. Changed versions may appear separately. Export before deleting the app, clearing data or changing devices. There is no automatic sync. Never store credentials here.

## Dashboard and drawer

- Open ☰ to see the Matrix animation. In Settings, change the OS alias, terminal text size, dark or light dashboard and animation. Reduced Motion also stops rain.
- The arrow beside the host runs one HTTPS request. The bottom arrow shares terminal readings. The erase button clears the console. Refresh resets the dashboard and requests your public IP from NETASH. The native app also checks the current interface at launch.
- Diagnostic History keeps up to 50 checks locally. Clearing history leaves field records intact. Field Sites and Subnet are also accessible below the host.
- Web Subsystem opens HTTPS links externally. Cheatcode 101 includes an iPhone IP settings guide. Packet Merger saves progress on this device.
- This edition does not provide arbitrary ICMP ping, traceroute, raw Wi-Fi signal readings, nearby device scanning, Wake-on-LAN, Telnet, offline map layers or Android account sync.

If the old dashboard appears, open online, wait for the update, then close and reopen. Do not delete the installed app or clear its storage to refresh it. Export your field log first.

## Release checks

The SwiftUI project for iOS 17+ and the web beta have separate storage and feature sets. The native project is an unsigned development build. Its field log does not import web backups. No signing keys or private Android source are needed to run CI.

- Web source lives under public/iphone. Increment the cache version in sw.js after changing cached assets. Run npm ci and npm run build. In a Python environment install playwright, run playwright install webkit chromium, then run python tests/iphone.py. The test uses simulated GPS and shuts down its local server before testing offline reload.
- Native source lives under Apple. The NETASH iPhone checks workflow runs core checks, builds with XcodeGen, launches an iPhone simulator, captures the start screen and compiles an unsigned device release. The simulator artifact contains the screenshot.
- Before broad distribution, test on physical iPhones. Check small screens and large text, permission denial, GPS accuracy, background and restart persistence, low connectivity, and map handoff. Confirm Apple Developer Program access, bundle ID availability, signing, privacy disclosures and App Store Connect configuration before TestFlight distribution.
