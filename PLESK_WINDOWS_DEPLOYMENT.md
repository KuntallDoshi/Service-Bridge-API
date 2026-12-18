# Service Go API - Plesk for Windows

## Required Plesk settings

Use a dedicated empty directory for this API, for example:

`C:\Inetpub\vhosts\avantikainfotech.com\ac-api`

Upload the contents of the deployment ZIP directly into that directory. The
directory must contain `app.js`, `server.js`, `package.json`, `web.config`, and
the `src` directory at its top level.

In **Websites & Domains > ac-api.avantikainfotech.com > Node.js**, configure:

- Application Root: the dedicated API directory above
- Document Root: the exact same directory (required by Plesk for Windows)
- Application Startup File: `server.js`
- Application Mode: `Production`
- Node.js: an installed LTS release compatible with Node 18 or later

Confirm in File Manager that `server.js`, `package.json`, `web.config`, and the
`src` directory are all directly inside the configured root (not inside an
extra extracted subfolder).

Then click **Auto-configure**, **NPM install**, **Enable Node.js** (if it is
disabled), and **Restart App**. Auto-configure is important after changing the
startup file or application root because it regenerates Plesk's IIS routing.

Do not point this subdomain to `httpdocs`, `httpdocs\apiv4`, or the root of
another Node.js application. Seeing log messages such as `Members API`,
`dividend-statements`, or paths containing `httpdocs\apiv4` means Plesk is
running the wrong application root.

## Environment file

Create `.env` in the application root from `.env.example` and set the database
and JWT secrets. Do not set `PORT` in the production `.env`; Plesk/iisnode
provides a named-pipe value through `process.env.PORT`.

## IIS/iisnode handler

The included `web.config` maps `server.js` to iisnode using the unique handler name
`ServiceGoIisNode`. Without this mapping, IIS serves the JavaScript source as
plain text instead of running the API. It also limits direct static serving to
the `uploads` directory so backend source and configuration are not exposed.

If the site still reports 500, enable Development mode temporarily and inspect
only the **Node.js** log. Also request the detailed IIS status/substatus. A
500.19 with error `0x80070021` confirms that IIS handler configuration is
locked. In that case, the server administrator must disable **Prohibit the
ability to override handlers via web.config** in Plesk's Security Policy, or
register the same `server.js` iisnode handler at the site/server level.

An empty IIS 404 for `/api/v1/health` means the request is not being rewritten
to Node.js. Run **Auto-configure** and **Restart App**. If `/server.js` returns
500 at the same time, verify the complete `src` directory was uploaded and run
**NPM install**; the startup shim cannot run without those files and packages.

## Verification

After restarting the application, this URL must return JSON:

`https://ac-api.avantikainfotech.com/api/v1/health`

Expected response shape:

```json
{
  "success": true,
  "message": "AMC Service API Backend is running healthy",
  "data": {
    "environment": "production",
    "timestamp": "..."
  }
}
```

The health route does not depend on SQL Server. If it fails, the problem is
still the Plesk/IIS application mapping or Node startup, not the database.
