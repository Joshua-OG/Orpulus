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
| `js/suite-data.js` | Names and descriptions of the 20 modules and the five jobs. Edit copy here |
| `js/suite-app.js` | The click-around Suite: 20 small screens that share one sample plant, and three guided stories |
| `js/signal-demo.js` | The tool-wear demo |
| `js/vendor/` | three.js, trimmed to what the scene uses. `three-entry.js` explains how to rebuild it |
| `api/demo.php` | Saves demo and consulting requests |
| `api/subscribe.php` | The earlier mailing-list sign-up. Nothing on the page uses it now |
| `admin/` | Requests and subscribers, with CSV export |

## Before you publish

- Set the `ORPULUS_ADMIN_PASSWORD` environment variable on the server. The fallback in `admin/index.php` is public.
- The web server must be able to write to `db/` and must not serve it. `db/.htaccess` handles Apache; on nginx, add `location /db/ { deny all; }`.
- Requests are saved, not emailed. Check `/admin/`.

Fonts and three.js are under open licenses, kept next to the files.
