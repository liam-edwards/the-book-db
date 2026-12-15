# The Book DB

The Book DB is a self-hosted personal library and reading journal. Keep track of what you own, what you’ve read and which books in a series are coming out next. It runs in a browser and can be installed on a phone’s home screen.

## Features

- Browse books, authors, series and tags. Filter by reading progress, ownership, release date and more.
- Record start and finish dates for each read, including rereads. Organise books into custom lists and apply shared tags to an entire series.
- View releases on a calendar and review newly discovered volumes before adding them.
- Optionally look up Australian Amazon listings, refresh upcoming release dates and covers, and automatically add verified numbered volumes.
- Upload EPUBs and open them from a book’s detail page.

The backend uses AdonisJS 6, TypeScript and PostgreSQL. Inertia connects it to a Vue 3 frontend built with Vite and Tailwind CSS.

**Keep the library private.** This is a single-user application with no login screen. Anyone who can reach the server can modify the library and access uploaded files. Keep it on a trusted network or put authentication in front of the entire site, including static files.

## Run locally

Use Node.js 24, pnpm 10 and PostgreSQL. The following commands assume a shell on Linux or macOS and a running PostgreSQL server. Start in the repository root.

### 1. Create a database

Run these commands as a PostgreSQL administrator, or use an existing role with its own empty database. The password prompt sets the password for the new role.

```sh
createuser --login --pwprompt book_db
createdb --owner=book_db the_book_db
```

### 2. Configure the application

```sh
pnpm install --frozen-lockfile
cp -n .env.example .env
node ace generate:key
```

Generate a key only for a new installation. Keep the same key across deployments. In `.env`, set `DB_PASSWORD` to the password you chose. Adjust the other `DB_*` values if your connection differs from the example. Keep this file private.

### 3. Run the migrations and start the server

```sh
node ace migration:run
pnpm run dev
```

Open [localhost:3333](http://localhost:3333). Start by creating an author, then add a book. Series and tags are optional.

If you use a reverse proxy for development, set `DEV_ALLOWED_HOST` to a single hostname you control, without a scheme, port or path. Restart the dev server after changing it. This setting configures Vite’s host check. It does not restrict network access to the application.

## Build and deploy

From the project root with development dependencies installed, run the following commands.

```sh
pnpm run typecheck
pnpm run build
```

The build command recreates `build/`. Deploy its contents to a separate runtime directory. Provide the production environment there using your process manager or a private `.env` file. Set `NODE_ENV=production`, the database connection, a stable `APP_KEY`, and the appropriate `HOST`, `PORT` and `APP_URL`. Use HTTPS for secure session cookies and home-screen installation.

From the deployed directory, run these commands.

```sh
pnpm install --prod --frozen-lockfile
node ace.js migration:run --force
node bin/server.js
```

### Storage and backups

Back up PostgreSQL, the environment configuration, `public/epubs/` and `public/images/books/`. Keep these writable directories on persistent storage across deployments. EPUB records contain absolute paths, so keep the runtime path stable. Resized images in `public/images/cache/` can be regenerated. The build copies public assets, so keep builds containing personal files private.

On a phone, open the HTTPS site in your browser and choose **Add to Home Screen**. The app needs a connection to the server.

## Optional release tracking

The catalogue works without external services. Release dates use Australia/Sydney. Set `AMAZON_LOOKUP=true` to enable Amazon Australia lookups where permitted. Listing changes and temporary verification pages can interrupt lookups. Review imported details before saving.

Add a series ASIN and enable **Watch releases** for manual review, or enable automatic imports independently. On individual books, metadata refresh can replace existing covers while the release date is unknown and through seven days after release.

From the source checkout, preview changes before applying them.

```sh
pnpm run releases --refresh
pnpm run releases --refresh --apply
```

Only the second command writes changes and delivers enabled notifications. For a deployed build use `node bin/releases.js` with the same flags. On Linux, `bash scripts/install-release-timer.sh` installs and enables a daily user timer from a persistent source checkout at 09:00 Sydney time.

### Notifications

To connect your own notification receiver, set both `RELEASE_WEBHOOK_URL` (the full HTTPS endpoint) and `RELEASE_WEBHOOK_TOKEN` on the server. The checker sends an HTTP POST with bearer authentication and a JSON body such as `{"title":"New release in your library"}`. The receiver must return a successful HTTP status and JSON with a positive `queued` count, such as `{"queued":1}`. Unconfirmed deliveries can be retried on the next run.

Leave both settings unset to disable delivery and hide book reminder controls. Series discovery still works.

## Tests

```sh
pnpm run typecheck
node ace test unit
```

## Licence

The Book DB by Liam Edwards is available for non-commercial use with attribution under the [included licence](LICENSE). Commercial use requires a separate paid licence. To enquire, open a GitHub issue requesting contact and keep private information out of the issue.
