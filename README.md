# Media Downloader (Firefox + Zen)

A small, privacy-first WebExtension for listing and downloading ordinary media
files that a webpage exposes directly. It works in Firefox and Zen, which is
based on Firefox.

## What it does

- Finds direct media URLs used by `<video>`, `<audio>`, and media-file links on
  the current page.
- Lists each detected source, its host, and its available file format.
- Starts a normal browser download only after you click **Download**.
- Uses the browser's save dialog so you can choose where the file goes.

The extension does not convert files. It can download an MP3 only when the page
already exposes an MP3, and an MP4 only when the page already exposes an MP4.
It does not extract quality variants or reconstruct HLS/DASH streams. A future
conversion feature would need an explicit, local transcoder and is not included.

It does not bypass DRM, logins, paywalls, or other access controls. It may not
work with blob URLs, Media Source Extensions, segmented streams, or signed URLs
that expire. YouTube pages show a link to YouTube Studio instead; for your own
uploads, use **Content → ⋮ → Download** there. Only download media you have
permission to save.

## Install for testing

For development, this can be loaded as an unpacked temporary extension. For a
normal install prompt, Mozilla must sign the `.xpi` package first; see
[`SIGNING.md`](SIGNING.md).

### Firefox

1. Open `about:debugging#/runtime/this-firefox`.
2. Select **Load Temporary Add-on…**.
3. Choose `manifest.json` in this project folder.
4. Open a page with a directly exposed media file, select the toolbar icon, and
   press **Scan this page**.

Temporary add-ons are removed when Firefox closes. For a regular installation,
install the signed `.xpi` from **Add-ons and themes → Extensions → gear menu →
Install Add-on From File…**.

### Zen

1. Open `about:debugging#/runtime/this-firefox` in Zen.
2. Select **Load Temporary Add-on…**.
3. Choose this project's `manifest.json`.
4. Scan a page from the extension's toolbar button.

Zen's extension controls can vary by release. If the debugging page is
unavailable, use Zen's add-on development/temporary extension workflow for your
installed version. Temporary extensions may be removed when Zen restarts.
To install a signed `.xpi`, open the Add-ons Manager and use its **Install
Add-on From File…** option.

## Permissions

- `activeTab`: inspect the page only after you open the extension.
- `scripting`: run the one-time media scan you requested on that tab.
- `downloads`: start a browser-managed download after your explicit click.

The extension does not send page data to a server, request broad host access, or
read cookies.

## Build and test

Install the development dependency with `npm install`. Then run:

```sh
npm test
npm run lint
npm run build:xpi
```

The unsigned test package is written to `dist/`. It is not a normal-install
package until Mozilla signs it.

## Limitations and troubleshooting

- If a site uses a streaming manifest, encrypted media, or a blob-backed player,
  this extension will not extract it.
- Only media URLs and types exposed in the page's DOM are listed; quality
  variants hidden behind a site's player are not discovered.
- A site's terms and copyright rules still apply. Respect them and download only
  media you are authorized to save.
- The project is an early development build, not yet reviewed or signed for
  distribution.
