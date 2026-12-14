# Stampedia

[re-dreaming.com](https://re-dreaming.com/) 

The public page opens on a spatial archive. Drag to look around, scroll to move closer, and choose **Open album**. The album is one book with two collections.

**Collection by Us** is the edited cabinet: Daily Picks, the Stamp Museum, the Quantitative Archive, a country file opened from a flag, and a Stamp Guide (“How to read a stamp”). **Collection by You** is the reader’s own side: My Stamp, and Stamp DIY. A visitor who has not signed in is a Guest Collector. After sign-in the button reads Ex-Libris and their name.

The first version of the book was a single HTML file. This repository is that book as an application. The pages are components, the stamp catalogue is in PostgreSQL, and an account is a password on this site only. 

## Stack

| Layer | Choice |
|---|---|
| UI | React 19, TypeScript |
| App | TanStack Start, Vite, Nitro (`node-server`) |
| Type | Architects Daughter, Mynerve, Plus Jakarta Sans |
| Style | Tailwind CSS 4, and a hand-written book stylesheet in `src/styles.css` |
| Stamp catalogue | PostgreSQL, table `stamp_plate`, read with `pg` |
| Postal figures | European Commission, DG GROW (letters and parcels, 2012–2024), with World Bank income groups |(It is no longer in use, now use colnect db)
| Accounts | Better Auth, email and password. There is no mail server |
| Process | systemd, user `postmark`. Caddy proxies HTTPS to `127.0.0.1:3000` |

The site and the database are not on the same machine. The site runs on a virtual machine in the DMZ. PostgreSQL stays on a separate host. The web server reaches it through an IPsec tunnel, and the database accepts that one address only.


A separate set of figures, credited on the page, is Europe’s postal statistics: letters and parcels per person, from DG GROW, updated 26 March 2026. Income groups are the World Bank classification. Those charts are not the stamp counts.(It is no longer in use)

## Techniques

**Stamps are read on the server and counted in the browser.** The server checks that `stamp_plate` is there, selects the rows, and orders them by year, region, and title. A row brings back a region, a year, a theme, a face value, and an image address. Search, filters, and the archive charts run on that array. If the database is not configured, the page reads `public/static/stamp-archive.json` instead of an empty case.


**An account does not send mail.** A name is stored as an address that only this site uses. Sign-in is a password. The account exists so a diary line and a made stamp can stay with a person. `BETTER_AUTH_URL`, `BETTER_AUTH_SECRET`, and `DATABASE_URL` load when the service starts. Both `https://re-dreaming.com` and `https://www.re-dreaming.com` are accepted origins. If the browser’s origin is not on that list, the album still opens and the login does not.

## From one HTML file to this

The move was the hard part. The first layout was not.

The prototype was one document. Data, CSS, and functions shared one scope, so a flag could open the museum because both lived in the same script. Splitting that into components meant every shared fact — which page is open, which plate is selected, which country is showing — had to be passed on purpose. Anything forgotten simply did not run. The archive page was once built with `useLang` used and not imported. The build passed. The page showed “useLang is not defined”.

The catalogue could not stay inside the HTML. About 3,700 plates as one JavaScript value made the file several megabytes. The table was the easy half. Reaching it was not. The database first listened only on itself, so the site could be up and still return 500. The firewall, the allowed address, and the password then failed one at a time. Only the process log said which.

The design was the other half of the cost. The prototype assumed a wide screen and its own class names. On a component tree that CSS kept breaking in small ways: a flag strip with no height, a country file positioned absolutely inside a parent that had collapsed, a tab drawn as a plain rectangle instead of tape. Matching the live book meant copying that CSS, and the few scripts that opened a file or moved a lens, and dropping the parts that only worked because the page was one file.

Login, the database query  were not in the prototype. They were already this project’s, and they stayed.

## Run it

```bash
npm ci
npm run dev
```

The dev server uses port 8080. Without `DATABASE_URL`, the museum and the archive use the static stamp file.

```bash
npm run build
node .output/server/index.mjs
```

Set these in the environment before the process starts. Do not commit them.

```
BETTER_AUTH_URL=https://re-dreaming.com
BETTER_AUTH_SECRET=
DATABASE_URL=postgresql://USER:PASSWORD@HOST:5432/postmark
```

On the server the app is `/opt/postmark` and the process user is `postmark`. If `.output` belongs to root, the next build stops with `EACCES` until that directory is given back.

Do not commit `node_modules` or `.output`.
