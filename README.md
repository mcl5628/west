# West Consultants & Civil Engineers: website

Vite project (plain JavaScript, no framework). Needs Node 20.19 or newer.

## Run it

```bash
npm install
npm run dev
```

Open the address it prints. To view it on your phone, use the "Network" address on the same Wi-Fi.

## Edit it

- `src/config.js`: WhatsApp number, location, and the project list (titles, trades, photos).
- `public/images/`: project photos. See the README.txt in that folder.
- `index.html`: all the page text (services, process steps, phone numbers).
- `src/style.css`: colours are the variables at the top of the file.
- `src/art.js`: the stone wall and the service drawings.
- `src/main.js`: menu, service rows, work filter, WhatsApp form.

## Publish it

Netlify settings are already in `netlify.toml`. Either:

1. Push the folder to GitHub and connect the repo in Netlify, or
2. Run `npm run build` and drag the `dist` folder onto Netlify.
