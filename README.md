# UO AI Club website

The site for the Artificial Intelligence Student Association at the University of Oregon, live at [uoaisa.com](https://uoaisa.com).

It's plain HTML, CSS and JavaScript. There's nothing to install, no build step, no database and no API keys.

## Get your own copy live

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https://github.com/adamwolfe2/uoaiclub)

Click the button and sign in with GitHub. Vercel copies this code into your GitHub account and puts it live on a free `.vercel.app` address. After that, every push to `main` updates the live site.

To use the club domain, add `uoaisa.com` and `www.uoaisa.com` under your Vercel project's Settings > Domains, then set the DNS records Vercel shows you wherever the domain is registered (Namecheap).

## Edit it

| File | What's in it |
|---|---|
| `index.html` | All the words, links and sections: hero, meetings, trips, QuackHacks, projects, tech team, quotes, partners, FAQ, join |
| `style.css` | Colours, fonts and layout |
| `main.js` | The draggable desk, the little characters, scroll effects |
| `assets/` | Photos, videos, fonts and logos. `assets/logos/` holds company logos and `assets/wall/` the photo wall |
| `vercel.json` | Short links (`/join` and `/discord` go to the Fillout forms) and old-page redirects |

To preview your changes, run this in the folder and open http://localhost:4318:

```
python3 -m http.server 4318
```

Before you push, run `python3 scripts/check.py` to catch broken images and links.

## Keep in mind

- The meeting day changes every term, so the site sends people to Instagram for the room and time.
- The page has to keep working on phones, with JavaScript turned off, and for people who turn off motion in their settings.
- The agent characters are drawings. Keep company names and product logos off them.
