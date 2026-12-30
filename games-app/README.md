# Orpulus Games

This release serves https://orpulus.com/games/ from one Node process. It never handles the homepage or any other path. The web server that already owns orpulus.com must forward `/games` and everything below it to this process, keeping the `/games` prefix.

The path is set once, in `src/lib/base.js`. Rebuild after changing it.

## What the forwarding rule must do

- Forward `/games` and `/games/*` only, without removing the prefix.
- Pass WebSocket upgrades on `/games/socket.io/`.
- Set `X-Real-IP` to the visitor's address, replacing any value the visitor sent. The app returns errors if it is missing while `ADDRESS_HEADER` is set.

## Option A: Node.js app in the hosting panel

Works on Node 20.19 or newer. The finished build is included in `build/`, so nothing is built on the host.

1. Create the app with this folder as the application root, `orpulus.com/games` as the URL, `Production` mode and `app.cjs` as the startup file. Do not use `server.js` here: panels cannot load it.
2. No variables are needed. Data is kept in `orpulus-games-data` in the account's home folder; set `DATA_DIR` to use another private folder. The first start writes the administrator setup code to `setup-code.txt` in that folder.
3. Restart the app. Run one process only.

Upload the zip made by `./make-panel-zip.sh`; it already includes the packages, so the panel's "Run NPM Install" button is not needed. If you use a plain copy of this folder instead, press that button before restarting.

### Updating through GitHub

Merging to `main` updates the app. `app.cjs` checks the public GitHub repo every five minutes while the app is running, downloads `games-app/` when it has changed, and restarts into it. Games in progress are saved and resumed. `update-status.txt` in the data folder says what happened. A version that cannot start is skipped and the one before it runs instead. Anyone who can change `main` can change the running app.

- Commit `build/` with every source change: the host does not build.
- A change to `package-lock.json` needs a new zip upload, because the host does not install packages.
- `app.cjs` itself is not updated this way. Upload it by hand if it changes.
- Only the games app is updated, never the rest of the website.

To change the source or the path, run `npm ci && npm run build` on a computer with Node 22.17 or newer and commit `build/` with the change. On Node 20 the database uses node-sqlite3-wasm; on newer versions it uses Node's own SQLite. The database file works with both.

## Option B: Docker on a server

~~~sh
umask 077
test -f .env || printf 'ADMIN_SETUP_CODE=%s\n' "$(openssl rand -hex 32)" > .env
docker compose up -d --build
docker compose ps
~~~

The app listens on 127.0.0.1:3000. Point the forwarding rule at it.

## First run

Open https://orpulus.com/games/register and use the setup code to create the administrator. The code is only needed while there are no users. Then create a Tic-Tac-Toe room and join it from a second browser.

## Room visibility

Rooms start unlisted. A signed-in host can list a family or teen lobby. Listings refresh every five seconds. Full lobbies and those without a connected host disappear. Starting, switching games, handing over hosting or restarting clears the listing. Guests can also join by QR, link or four-letter code.

Anyone with a room code can join or watch. Removing a listing does not revoke the code. Create a fresh room for a private group. Keep sensitive content out of public rooms. The original adult categories are still in the library and their content controls are not age verification.

## Operations

Run one app replica. Live connections and listings share process memory. The game_data volume stores SQLite, daily local database backups and restart snapshots. PIN-locked rooms are excluded from snapshots. Back up the volume off-host. Never use docker compose down -v unless discarding all data. Keep the same Compose project name when updating. Preserve .env and the volumes, then run docker compose up -d --build again.

Keep port 3000 private.

## Verify without Docker

With Node 24 and npm, run npm ci, npm run build, npm test, then node tests/e2e/public.mjs. This last check starts an isolated loopback server on port 31982 with temporary data. It exercises the public origin, administrator setup, discovery, host controls, guest play and TV results. Older browser scripts under tests/e2e target the LAN version and its original first-run flow.
