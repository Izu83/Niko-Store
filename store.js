"use strict";

// One entry per app. With `repo`, the version, size and download links come from its latest GitHub release:
// any .exe whose name ends in `exe`, and any .ipa. Until there is a release, the buttons say "Coming soon".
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
    name: "Widgeter", icon: "assets/widgeter-icon.webp", repo: "Izu83/Widgeter", exe: "Setup.exe", note: "Free",
    steps: [
      ["Open Widgeter-Setup.exe", "It’s in your Downloads folder."],
      ["If Windows stops it", "Choose More info, then Run anyway. The installer isn’t signed."],
      ["Follow the installer", "Choose who can use it and where it goes."],
      ["Add your first widget", "Open Widgeter from the Start menu, then drag widgets where you want them."],
    ],
  },
  lynx: {
    name: "Lynx", icon: "assets/lynx-icon.svg", repo: "Izu83/Lynx", exe: "Setup.exe", note: "Invite only",
    steps: [
      ["Open Lynx-Setup.exe", "It’s in your Downloads folder."],
      ["If Windows stops it", "Choose More info, then Run anyway. The installer isn’t signed."],
      ["Create your account", "Use your invited email and a password you won’t forget. Nobody can reset it."],
      ["Add a friend", "One of you shows a QR code and the other scans it."],
    ],
  },
};

const $ = id => document.getElementById(id);
const all = selector => [...document.querySelectorAll(selector)];
const kept = {
  get(key) { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } },
  set(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch {} },
};
const onWindows = /Windows/i.test(navigator.userAgent);
const onIphone = /iPhone|iPod/i.test(navigator.userAgent);

const here = location.pathname.split("/").pop().replace(/\.html$/, "");
document.querySelector(`.bar nav a[href="${here}.html"]`)?.setAttribute("aria-current", "page");

/* ---------- Windows or iPhone ---------- */

function showFor(platform) {
  for (const box of all("[data-on]")) box.hidden = box.dataset.on !== platform;
}
const choices = all(".switch input");
if (choices.length) {
  const asked = new URLSearchParams(location.search).get("on");
  const start = ["windows", "iphone"].includes(asked) ? asked : onIphone ? "iphone" : "windows";
  for (const input of choices) {
    input.checked = input.value === start;
    input.addEventListener("change", () => {
      showFor(input.value);
      history.replaceState(null, "", "?on=" + input.value + location.hash);
    });
  }
  showFor(start);
}

/* ---------- Get ---------- */

const sheet = $("sheet");
function openSheet(id, href) {
  const app = APPS[id];
  sheet.className = id;
  $("sheet-icon").src = app.icon;
  $("sheet-status").textContent = "";
  $("sheet-title").textContent = onWindows ? `${app.name} is downloading` : "This file is for Windows";
  $("sheet-lead").textContent = onWindows
    ? "When it finishes, do this:"
    : `Open this page on your Windows PC to install ${app.name}. You can send yourself the link.`;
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
  const link = event.target.closest('[data-get="exe"]');
  // A link to a release page, not to a file, is just a link.
  if (!link || !/\.exe$/i.test(link.href)) return;
  if (!onWindows) event.preventDefault();     // an .exe is no use on a phone or a Mac
  openSheet(link.closest("[data-app]").dataset.app, link.href);
});
$("sheet-close").addEventListener("click", () => sheet.close());
sheet.addEventListener("click", event => { if (event.target === sheet) sheet.close(); });
$("sheet-copy").addEventListener("click", async () => {
  const url = new URL(sheet.dataset.app + ".html", location.href).href;
  try { await navigator.clipboard.writeText(url); $("sheet-status").textContent = "Link copied"; }
  catch { $("sheet-status").textContent = url; }
});

/* ---------- Version, size and files from GitHub ---------- */

// Resolves to the release, to null when nothing is released yet, and rejects when GitHub can't be asked.
async function latest(repo) {
  const key = "release:" + repo, old = kept.get(key);
  if (old && Date.now() - old.at < 10 * 60 * 1000) return old.release;
  const reply = await fetch(`https://api.github.com/repos/${repo}/releases/latest`);
  if (reply.status === 404) return null;      // not kept, so a first release shows up at once
  if (!reply.ok) throw Error(reply.status);
  const { tag_name, assets } = await reply.json();
  const release = { version: tag_name.replace(/^v/, ""), files: assets.map(a => ({ name: a.name, size: a.size, url: a.browser_download_url })) };
  kept.set(key, { at: Date.now(), release });
  return release;
}
const megabytes = bytes => Math.round(bytes / 1024 / 1024) + "\u00a0MB";

for (const [id, app] of Object.entries(APPS)) {
  const scope = `[data-app="${id}"] `;
  if (!app.repo || !document.querySelector(scope)) continue;
  latest(app.repo).then(release => {
    const files = {
      exe: release?.files.find(f => f.name.endsWith(app.exe)),
      ipa: release?.files.find(f => /\.ipa$/i.test(f.name)),
    };
    for (const link of all(scope + "[data-get]")) {
      const file = files[link.dataset.get];
      if (file) { link.href = file.url; continue; }
      link.removeAttribute("href");
      link.setAttribute("role", "link");
      link.setAttribute("aria-disabled", "true");
      link.textContent = "Coming soon";
    }
    if (!files.exe) return;
    for (const el of all(scope + "[data-meta]")) el.textContent = `${app.note}, ${megabytes(files.exe.size)}`;
    for (const el of all(scope + "[data-version]")) el.textContent = release.version;
    for (const el of all(scope + "[data-size]")) el.textContent = megabytes(files.exe.size);
  }).catch(() => {});                         // offline or rate-limited: the links still lead to GitHub
}

/* ---------- Screenshots ---------- */

const viewer = $("viewer");
if (viewer) {
  const shots = all(".gallery button");
  let at = 0;
  const show = n => {
    at = (n + shots.length) % shots.length;
    const img = shots[at].querySelector("img");
    $("viewer-img").src = img.src;
    $("viewer-img").alt = img.alt;
    $("viewer-text").textContent = img.alt;
  };
  shots.forEach((button, n) => button.addEventListener("click", () => { show(n); viewer.showModal(); }));
  viewer.addEventListener("click", event => {
    const step = event.target.closest("[data-step]");
    if (step) show(at + Number(step.dataset.step));
    else if (event.target === viewer || event.target.closest("#viewer-close")) viewer.close();
  });
  viewer.addEventListener("keydown", event => {
    if (event.key === "ArrowLeft") show(at - 1);
    if (event.key === "ArrowRight") show(at + 1);
  });
  viewer.addEventListener("close", () => { shots[at].focus({ preventScroll: true }); shots[at].scrollIntoView({ block: "nearest", inline: "nearest" }); });
}

/* ---------- The iPhone guide remembers where you were ---------- */

const ticks = all("[data-step-done]");
if (ticks.length) {
  const done = new Set(kept.get("lynx-steps") || []);
  const count = () => {
    const n = ticks.filter(t => t.checked).length;
    $("bar").value = n;
    $("count").textContent = n === ticks.length ? "All done. Enjoy Lynx!" : `${n} of ${ticks.length} steps done`;
  };
  for (const tick of ticks) {
    tick.checked = done.has(tick.id);
    tick.addEventListener("change", () => { kept.set("lynx-steps", ticks.filter(t => t.checked).map(t => t.id)); count(); });
  }
  count();
}

/* ---------- The app's icon travels from the shelf to its page ---------- */

// style.css names the big icon on an app's page. Here the small one that was pressed gets the same name as you leave.
const appOf = url => /(\w+)\.html/.exec(url || "")?.[1];
addEventListener("pageswap", event => {
  const small = document.querySelector(`.door.${appOf(event.activation?.entry?.url)} .icon, .next.${appOf(event.activation?.entry?.url)} .icon`);
  if (!event.viewTransition || !small) return;
  document.querySelector(".title .icon")?.style.setProperty("view-transition-name", "none");
  small.style.viewTransitionName = "app-icon";
  event.viewTransition.finished.catch(() => {}).then(() => {      // the page may come back from the browser's cache
    small.style.viewTransitionName = "";
    document.querySelector(".title .icon")?.style.removeProperty("view-transition-name");
  });
});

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
  }, { rootMargin: "0px 0px -6% 0px" });
  for (const el of all(".compare h2, .scroll, .intro > *, .feats > div, .files > h2, .files dl > div, .steps li, .weekly, .help h2, .answers > *, .more > *")) {
    el.classList.add("rise");
    seen.observe(el);
  }
}
