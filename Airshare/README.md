# AirShare

**IPA web sideloading that actually works** — wrapped as a courier game.

Upload a signed `.ipa`, AirShare parses `Info.plist`, serves Apple’s OTA install manifest, and hands you a real `itms-services://` link. Safari on the iPhone installs it over the air. Around that: Device Pass, callsigns, XP, levels, and hangar achievements.

Brand assets under `public/brand/` (icon, mark, onboarding refs).

| Piece | Path |
|------|------|
| Server + OTA | `server/index.js`, `server/ota.js` |
| Achievements | `server/achievements.js` |
| Game UI | `public/` |

## Run

```sh
cd Airshare
cp .env.example .env
npm install
npm start
```

Open `http://127.0.0.1:3050`.

### Real Safari installs

Apple’s installer only accepts **HTTPS** manifests. Point a reverse proxy at AirShare and set:

```sh
AIRSHARE_PUBLIC_BASE=https://your.domain
```

Then arm a payload and tap **Install on iPhone** in Safari (not Chrome / in-app browsers).

### Signing rules (unchanged by AirShare)

- **Ad Hoc / Development** — device UDID must be in the provisioning profile  
- **Enterprise** — valid in-house cert  
- **Unsigned / App Store IPA** — iOS will refuse (“Unable to Install”)

AirShare hosts and manifests; it does not resign binaries.

## Achievements

Uploads, manifests, install taps, heavy payloads, night ops, and clearance levels unlock hangar badges and XP. Progress is stored per Device Pass / player id on the relay (`data/db.json`).

## Tests

```sh
npm test
```

## Fiction vs real

The courier / hangar framing is the game layer. The OTA path (`/d/:id/manifest.plist` → `itms-services`) is the real Apple wireless install protocol.
