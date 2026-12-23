# Niko Store

A small app store for my Windows apps: **Jarvis**, **Widgeter** and **Lynx**.

It is a plain website with no build step. Open `index.html` to see it.

## Put it online

In this repository on GitHub, open **Settings → Pages**, choose **Deploy from a branch**, pick the branch and `/ (root)`, and save. The store then appears at `https://izu83.github.io/Niko-Store/`.

## Where the downloads come from

| App | Source |
| --- | --- |
| Jarvis | `docs/jarvis-setup.exe` in the [Jarvis](https://github.com/Izu83/Jarvis) repository |
| Widgeter | The latest [Widgeter release](https://github.com/Izu83/Widgeter/releases) |
| Lynx | The latest [Lynx release](https://github.com/Izu83/Lynx/releases), or the copies in `downloads/` until there is one |

Versions, sizes and links for Widgeter and Lynx are read from GitHub, so a new release shows up by itself. The version of Jarvis is the newest one in the "what’s new" list in its `docs/index.html`.

## Release Lynx

1. Open [a new release in the Lynx repository](https://github.com/Izu83/Lynx/releases/new?tag=v1.12.2&title=Lynx%201.12.2).
2. Drop in the Windows installer (its name must end in `Setup.exe`) and the iPhone file (`.ipa`).
3. Press **Publish release**. The store then uses the release instead of the copies in `downloads/`, and you can delete those and the `hosted` part in `store.js`.

The iPhone version is installed with Sideloadly. The steps are on `lynx.html`.

## Files

| File | What it is |
| --- | --- |
| `index.html` | The front page: the apps and the help |
| `jarvis.html`, `widgeter.html`, `lynx.html` | One page for each app |
| `style.css` | The look, with each app's colours at the top |
| `store.js` | Downloads, install steps, screenshots and the iPhone checklist |

## Add an app

1. Put its icon and screenshots in `assets/`.
2. Copy `widgeter.html`, rename it and change the words.
3. In `index.html`, copy one `<article class="door">`.
4. In `style.css`, add a line with its four colours next to the other apps.
5. In `store.js`, add it to `APPS` with its install steps.

The font is [Gabarito](https://github.com/naipefoundry/gabarito), under the SIL Open Font License.

## After changing `style.css` or `store.js`

Change the text after `?v=` where the four `.html` files load that file, to anything new. Browsers keep old copies for a while, and a new `?v=` makes them fetch the new file straight away.

## Licence

© 2026 Izu83. All rights reserved. See [LICENSE](LICENSE), which also lists the parts that have their own licence.
