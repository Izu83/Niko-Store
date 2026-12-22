"use strict";

// One entry per app. `file` is the installer's name on the repo's latest GitHub release:
// the store reads its version and size from there, and turns the button on when it appears.
const APPS = {
  jarvis: {
    name: "Jarvis", icon: "assets/jarvis-icon.webp",
    steps: [
      ["Open jarvis-setup.exe", "It’s in your Downloads folder."],
      ["If Windows stops it", "Choose More info, then Run anyway. The installer isn’t signed."],
      ["Pick a folder and click Install", "Most installs take 10 to 20 minutes."],
      ["Log in to Claude", "A window opens once. Then Jarvis starts and shows a QR code for your iPhone."],
    ],
  },
  widgeter: {
    name: "Widgeter", icon: "assets/widgeter-icon.webp",
    repo: "Izu83/Widgeter", file: "Widgeter-Setup.exe", note: "Free",
    steps: [
      ["Open Widgeter-Setup.exe", "It’s in your Downloads folder."],
      ["If Windows stops it", "Choose More info, then Run anyway. The installer isn’t signed."],
      ["Follow the installer", "Choose who can use it and where it goes."],
      ["Add your first widget", "Open Widgeter from the Start menu, then drag widgets where you want them."],
    ],
  },
  lynx: {
    name: "Lynx", icon: "assets/lynx-icon.svg",
    repo: "Izu83/Lynx", file: "Lynx-Setup.exe", note: "Invite only",
    steps: [
      ["Open Lynx-Setup.exe", "It’s in your Downloads folder."],
      ["If Windows stops it", "Choose More info, then Run anyway. The installer isn’t signed."],
      ["Create your account", "Use the email that was invited, and a password you won’t forget."],
    ],
  },
};

const $ = id => document.getElementById(id);
const sheet = $("sheet");
const onWindows = /Windows/i.test(navigator.userAgent);

/* ---------- Get ---------- */

function openSheet(id, href) {
  const app = APPS[id];
  sheet.className = id;
  $("sheet-icon").src = app.icon;
  $("sheet-status").textContent = "";
  $("sheet-title").textContent = onWindows ? `${app.name} is downloading` : `${app.name} runs on Windows`;
  $("sheet-lead").textContent = onWindows
    ? "When it finishes, do this:"
    : "Open this store on your Windows PC to install it. You can send yourself the link.";
  $("sheet-steps").replaceChildren(...(onWindows ? app.steps : []).map(([title, text]) => {
    const li = document.createElement("li"), b = document.createElement("b");
    b.textContent = title;
    li.append(b, text);
    return li;
  }));
  $("sheet-copy").hidden = onWindows;
  $("sheet-again").textContent = onWindows ? "Download again" : "Download anyway";
  $("sheet-again").href = href;
  sheet.dataset.app = id;
  sheet.showModal();
  $("sheet-title").focus();
}

document.addEventListener("click", event => {
  const link = event.target.closest("[data-get], [data-file='Widgeter-Setup.exe']");
  if (!link || link.hasAttribute("aria-disabled")) return;
  if (!onWindows) event.preventDefault();     // an .exe is no use on a phone or a Mac
  openSheet(link.closest("[data-app]").dataset.app, link.href);
});

$("sheet-close").addEventListener("click", () => sheet.close());
sheet.addEventListener("click", event => { if (event.target === sheet) sheet.close(); });
$("sheet-copy").addEventListener("click", async () => {
  const url = location.href.split("#")[0] + "#" + sheet.dataset.app;
  try { await navigator.clipboard.writeText(url); $("sheet-status").textContent = "Link copied"; }
  catch { $("sheet-status").textContent = url; }
});

/* ---------- Live version and size from GitHub ---------- */

async function latest(repo) {
  const key = "release:" + repo;
  try {
    const kept = JSON.parse(sessionStorage.getItem(key));
    if (kept && Date.now() - kept.at < 10 * 60 * 1000) return kept.release;
  } catch {}
  const reply = await fetch(`https://api.github.com/repos/${repo}/releases/latest`);
  if (!reply.ok) return null;                 // 404: nothing released yet
  const { tag_name, assets } = await reply.json();
  const release = { tag: tag_name, files: assets.map(a => ({ name: a.name, size: a.size, url: a.browser_download_url })) };
  try { sessionStorage.setItem(key, JSON.stringify({ at: Date.now(), release })); } catch {}
  return release;
}

for (const [id, app] of Object.entries(APPS)) {
  if (!app.repo) continue;
  latest(app.repo).then(release => {
    const file = release?.files.find(f => f.name === app.file);
    if (!file) return;
    const size = Math.round(file.size / 1024 / 1024) + " MB";
    for (const meta of document.querySelectorAll(`[data-app="${id}"] [data-meta]`)) {
      meta.textContent = `${app.note}, ${size}, version ${release.tag.replace(/^v/, "")}`;
    }
    for (const link of document.querySelectorAll(`[data-app="${id}"] [data-get][aria-disabled]`)) {
      link.href = file.url;
      link.removeAttribute("aria-disabled");
      link.removeAttribute("role");
      link.textContent = `Get ${app.name}`;
    }
  }).catch(() => {});                         // offline or rate-limited: the page already says enough
}

/* ---------- Parts arriving on scroll ---------- */

if ("IntersectionObserver" in window) {
  document.documentElement.classList.add("js");
  const seen = new IntersectionObserver(entries => {
    let n = 0;
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.style.setProperty("--d", n++ * 0.07 + "s");
      entry.target.classList.add("in");
      seen.unobserve(entry.target);
    }
  }, { rootMargin: "0px 0px -8% 0px" });
  document.querySelectorAll(".intro > *, .wide, .phones img, .says > *, .files > h3, .files dl > div, .files .links, .face, .words > *, .help h2, .answers > *").forEach(el => {
    el.classList.add("rise");
    seen.observe(el);
  });
}
