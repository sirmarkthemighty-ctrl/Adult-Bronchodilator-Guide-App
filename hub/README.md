# MED Library

The home page for all the apps, by Warodom Phaenthong, M.D. It has the same pages as the Google Site and
can be installed as an app (PWA). No build step: the files are published as they are.

This folder is meant to be the whole content of a repository named `warodom-md.github.io`, so that it opens at
`https://warodom-md.github.io/`. Offline use of the other apps works only from that address, because a service
worker covers only the addresses below its own.

- `apps.js`: the site map. Add, rename, move or remove an app here; the menu, home page and offline saving follow.
- `apps/`: four apps that existed only as code pasted into the Google Site.
- `assets/support-qr.png`: the support QR code. The section stays hidden until this file exists.
- `sw.js`: offline support. The network comes first; the saved copy is used when it fails or takes over 5 seconds.

Page addresses match the Google Site: `/chest/bronchodilator` is `#/chest/bronchodilator`.
