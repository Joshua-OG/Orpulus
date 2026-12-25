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
| `tools/films/` | The 3D scenes behind the films, and `render.js` to make them again. Not needed on the server |
| `js/vendor/` | three.js, trimmed to what the scene uses. `three-entry.js` explains how to rebuild it |
| `privacy.html` | The privacy policy. Update it, and its date, if the site starts to collect or share anything new |
| `api/demo.php` | Saves demo and consulting requests, emails them, and sends the visitor a confirmation |
| `api/subscribe.php` | The earlier mailing-list sign-up. Nothing on the page uses it now |
| `admin/` | Requests and subscribers, with CSV export and delete |

## Before you publish

- Set the `ORPULUS_ADMIN_PASSWORD` environment variable on the server. The fallback in `admin/index.php` is public.
- The web server must be able to write to `db/` and must not serve it. `db/.htaccess` handles Apache; on nginx, add `location /db/ { deny all; }`.
- Requests are saved and emailed. Put the recipients in `orpulus-notify.txt`, one per line, in the folder above the web root. Mail goes out through the server's `api/livetrader/mailer.php`, which is not in this repo; without either file, requests are only saved.

Fonts and three.js are under open licenses, kept next to the files.
