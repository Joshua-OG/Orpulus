# Orpulus website

The public site for Orpulus: consulting for manufacturers, and a preview of the Orpulus Suite.
Plain HTML, CSS, JavaScript and PHP. There is no build step.

## Run it

```
php -S localhost:8000
```

Open http://localhost:8000. The page needs a server (not `file://`) because it uses JavaScript modules.

## What is where

| File | What it does |
| --- | --- |
| `index.html`, `css/site.css` | The page and its styles |
| `js/site.js` | Menu, jobs, request form |
| `js/scene.js` | The 3D scene. Each `<section data-stage="...">` is a camera stop; `STAGES` holds the positions |
| `js/suite-data.js` | Names and descriptions of the 20 modules and the everyday jobs. Edit copy here |
| `js/suite-app.js` | The click-around Suite: 20 small screens that share one sample plant, and three guided stories |
| `js/signal-demo.js` | The tool-wear demo |
| `js/plant-map.js` | The animated plant map. The jobs it follows are `FLOWS` in `suite-data.js` |
| `js/floor.js` | The film player and the "groups of ten against one at a time" race |
| `video/` | Five looping films and their preview pictures |
| `img/3d/` | Surface pictures and the 360 degree hall used by the live scene, made by `tools/films/textures.py` |
| `brand/` | The brand guide, logos, social pictures and the downloadable kit. The site does not link to it or need it |
| `tools/` | Not needed on the server. See below |
| `js/vendor/` | three.js, trimmed to what the scene uses. `three-entry.js` explains how to rebuild it |
| `instructions.html` | How to use the Suite, opened from the footer. Made from the exported work instructions by `tools/instructions/build.py`, with its pictures in `img/guide/` |
| `privacy.html` | The privacy policy. Update it, and its date, if the site starts to collect or share anything new |
| `api/demo.php` | Saves demo and consulting requests, emails them, and sends the visitor a confirmation |
| `api/subscribe.php` | The earlier mailing-list sign-up. Nothing on the page uses it now |
| `admin/` | Requests and subscribers, with CSV export and delete |

## Making the films, stills and logos again

The films and still pictures are rendered with Blender from the same scenes as the site:

```
pip install bpy
node tools/films/export.js frames-in                     # with the site running
python tools/films/render.py frames-in frames-out weld   # cut, weld, assemble, inspect, ship, mark, plant, hall
tools/films/encode.sh frames-out                         # makes video/*.mp4 and the preview pictures
```

Logos come from one definition in `tools/brand/make.py`. Run it, then `node tools/brand/export.js` for the PNGs, social pictures, PDF guide and zip.

## Updating the live site

`tools/server/update-site.sh` runs on the server every 5 minutes from a cron job and copies pages, scripts, styles and pictures from `main`. How to set it up is at the top of the file. `/site-version.txt` on the live site shows the version and the last check.

It leaves `admin/`, `api/`, `db/` and the games app alone. Upload changes to PHP files by hand. A new page or folder has to be added to the lists in the script on the server.

## Before you publish

- Set the `ORPULUS_ADMIN_PASSWORD` environment variable on the server. The fallback in `admin/index.php` is public.
- The web server must be able to write to `db/` and must not serve it. `db/.htaccess` handles Apache; on nginx, add `location /db/ { deny all; }`.
- Requests are saved and emailed. Put the recipients in `orpulus-notify.txt`, one per line, in the folder above the web root. Mail goes out through the server's `api/livetrader/mailer.php`, which is not in this repo; without either file, requests are only saved.

Fonts and three.js are under open licenses, kept next to the files.
