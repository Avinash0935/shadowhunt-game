SHADOWHUNT MULTIPLAYER (BETA)

WHAT'S INCLUDED
- Node.js + Express + Socket.IO multiplayer room server
- 6-character room codes, up to 16 players
- Hunter / Hider team selection
- Host starts the match
- GPS location sharing on a live OpenStreetMap view
- 3-minute hider head start, scheduled reveal notifications
- 10-minute safe-zone shrink notifications, 30-minute match timer

IMPORTANT LIMITATIONS
This is an original playable multiplayer prototype, not a byte-for-byte copy of play.shadowhunt.fun.
For real online play, deploy the Node server to a public host and use HTTPS. Browser GPS is blocked on ordinary HTTP except localhost.
This prototype currently sends player locations to the room and shows player pins; scheduled reveal logic is a basic starting implementation. It does not include anti-cheat, robust geofencing, payment systems, or production-grade privacy/security.
Do not use this for unsafe real-world chasing. Play only in a permitted, bounded area with friends who consent to location sharing.

RUN LOCALLY
1. Install Node.js 18 or newer.
2. Extract this ZIP.
3. Open a terminal in the extracted ShadowHunt folder.
4. Run: npm install
5. Run: npm start
6. Open http://localhost:3000

ONLINE DEPLOYMENT
Deploy the folder to a Node.js host that supports persistent WebSocket connections (for example Render, Railway, or a VPS). Set the start command to `npm start`. Use the HTTPS URL provided by the host. Share that URL with players.
