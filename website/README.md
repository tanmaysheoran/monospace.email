# Monospace website

The buildless product website for https://monospace.arp244.dev. Serve `website/` as the static root:

```sh
python3 -m http.server 4173 --directory website
```

Open http://localhost:4173. No package installation, compilation, or third-party requests are needed: fonts, pictures and scripts are all in this folder. JavaScript is optional for reading the page and installing the client.

## What is where

- `index.html`: content and metadata. The hero holds a static copy of the client, so the page reads without JavaScript.
- `client.js`: the playable client that replaces it. It uses the app's own keys, labels and notices over a demo mailbox and never contacts a server. When a key or notice changes in `src/monospace/ui`, change it here too.
- `styles.css`: fonts, page colours, terminal windows and every layout. The nine client themes are Textual's own colours, set by `data-theme` on `<html>`; a theme also sets the page's accent.
- `script.js`: copy buttons, the picture slider, the on-page keyboard, the outbox in Agents and the menu marker.
- `assets/system.*`, `assets/ui`, `assets/motion`, `assets/layout`, `assets/moments`: the layout and motion kit, kept unmodified. Override it from `styles.css`.
- `assets/fonts`: Mona Sans and Geist Mono (both SIL Open Font License), cut to the characters the page needs.
- `assets/img`: one CC0 photograph from Wikimedia Commons, full size and drawn in half-blocks and 16 colours.
- `share.jpg`: the link preview. Take it again when the hero changes.

## Installer endpoint

`website/install.sh` serves the installer at `https://monospace.arp244.dev/install.sh` when this folder is deployed. The README and website use:

```sh
curl -fsSL https://monospace.arp244.dev/install.sh | sh
```

The root `install.sh` is the installer source. After changing it, refresh the published copy:

```sh
cp install.sh website/install.sh
```

CI checks that both copies match. Keep `install.sh` available as a static file when configuring the host; it must return the shell script rather than an HTML fallback. The installer downloads the application source from the GitHub repository.

## Latest changes (generated)

The block between `<!-- release-notes:start -->` and `<!-- release-notes:end -->` in `index.html`, and
`changelog.json`, are written by `scripts/release_notes.py render` from the root `CHANGELOG.md`. Don't edit
them by hand: edit `CHANGELOG.md` and re-render. The `release-notes` workflow does this on every push to
`main`. The section is `#changes`, styled by `.log` in `styles.css`.
