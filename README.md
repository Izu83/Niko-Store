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
| Lynx | The latest release of the [Lynx](https://github.com/Izu83/Lynx) repository |

Versions and sizes for Widgeter and Lynx are read from GitHub, so a new release shows up by itself.

**Releasing Lynx:** publish a release in `Izu83/Lynx` with a file named exactly `Lynx-Setup.exe`. The "Not out yet" button turns into "Get Lynx".

## Add an app

1. Put its icon in `assets/`.
2. In `index.html`, copy one `<article class="door">` and one `<section class="field">`, and change the words.
3. In `style.css`, add a line with its four colours next to the other apps.
4. In `store.js`, add it to `APPS` with its install steps.

The font is [Gabarito](https://github.com/naipefoundry/gabarito), under the SIL Open Font License.
