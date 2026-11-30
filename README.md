# Paradise Protocol — v0.1.0

**Arrival is mandatory. Survival is optional.**

Early playable logistics prototype. One to four explorers aboard a ship controlled by an alien AI. Combat, damage, repair puzzles, bosses and permanent progression are deliberately absent.

## Play
- Browser solo: download the repository ZIP, extract it, and open web/index.html. No server or internet needed after download.
- Android: install the debug APK from Releases (or the Actions build artifact, if available). It includes the same browser client; solo is offline.
- Multiplayer: install Node.js 20+ and cloudflared. Extract the source; run Start.bat, or run npm install and npm run tunnel. Share the printed public HTTPS address. Each player opens that URL in a browser or enters it in the APK's server field. One player creates a lobby and shares its 8-character code. Others join. Maximum four crew. For local testing use npm start and http://localhost:8787; for LAN run node server.cjs --lan. Quick Tunnel URLs may change on reconnect.
- Keep testing private. Random lobby codes are supported but there is no account authentication, durable multiplayer saves or reconnect recovery. Keep the host PC running.

## Controls and first loop
Tap/click floor to walk, double tap to run. Double tap a room or dropped cargo to approach and interact. Double tap your crew member to drop a stack. Drag to pan; use +/- for zoom.
1. Double tap Mine. Tap asteroids in the station view. Leave and double tap the station again to collect ore (up to five).
2. Double tap Fabricator to deposit ore. It converts automatically. Double tap again to take finished components.
3. Double tap Core to deposit components into the build reserve.
4. When the field timer runs out, warp starts. Use Build, select a corridor shape or room, tap empty space, rotate if necessary and press Place. New modules must connect to a hallway. Place two chutes to create a paired cargo transport link (pairs assigned by construction order).
5. Choose Next jump, then select a destination. Repeat. Solo mining continues slowly after activation. No boss or failure state yet.
6. Save in solo or return to menu to save; each browser profile and APK has independent storage. Browser file storage behavior varies; the local server is an alternative.

## Development
npm install; npm test; npm start.
The simulation is web/engine.js (shared by offline client and authoritative WebSocket server). The renderer is web/index.html (code-drawn top-down visuals, 64-unit tile baseline). The native Android wrapper loads bundled web assets. Android build requires JDK 17, Gradle 8.9 and Android SDK 35: gradle -p android :app:assembleDebug.

Prototype limitations: basic code-drawn art, fixed field timers and route types, no combat, no persistent multiplayer or reconnect, no real device/remote-network validation yet. Automation is limited to solo mining and paired chutes. Build layout permits adjacent walkable tiles; room door constraints are planned later. The current AI gives a live task summary rather than a full narrative task system.
