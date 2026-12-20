# NETASH_OS on iPhone

[Open the web beta](https://netash.co.ke/iphone/index.html) in Safari. Choose Share → Add to Home Screen, enable Open as Web App if available, then tap Add. Launch from the icon online and wait for **Offline ready** before a visit. Use the installed copy consistently because browser and standalone storage may differ.

## First visit

1. In **Check**, tap **Run check**. Four HTTPS requests measure response time to NETASH. The optional download estimates throughput with a short video file. A failure may mean the website is unreachable. This is not an ICMP test or a guaranteed line rate.
2. In **Field Sites**, tap **New site**. Record a label, readings and follow-up work. Use current position outdoors, type both coordinates or leave both blank. Review and save. **Locate nearest** sorts by straight-line distance from a single fix. Apple Maps receives coordinates when opened.
3. In **Subnet**, enter a value such as 192.168.1.25/24. The first and last usable addresses should end in 1 and 254. Test in airplane mode before leaving coverage.
4. **Export JSON** saves a plain-text backup of sites, including any coordinates. Keep it private. **Restore** merges matching records once. Changed versions may appear separately. Export before deleting the app, clearing data or changing devices. There is no automatic sync. Never store credentials here.

## Release checks

The SwiftUI project for iOS 17+ and the web beta have separate storage and feature sets. The native project is an unsigned development build. Its field log does not import web backups. No signing keys or private Android source are needed to run CI.

- Web source lives under public/iphone. Increment the cache version in sw.js after changing cached assets. Run npm ci and npm run build. In a Python environment install playwright, run playwright install webkit chromium, then run python tests/iphone.py. The test uses simulated GPS and shuts down its local server before testing offline reload.
- Native source lives under Apple. The NETASH iPhone checks workflow runs core checks, builds with XcodeGen, launches an iPhone simulator, captures the start screen and compiles an unsigned device release. The simulator artifact contains the screenshot.
- Before broad distribution, test on physical iPhones. Check small screens and large text, permission denial, GPS accuracy, background and restart persistence, low connectivity, and map handoff. Confirm Apple Developer Program access, bundle ID availability, signing, privacy disclosures and App Store Connect configuration before TestFlight distribution.
