"use strict";

// One entry per app. With `repo`, the version, size and download links come from its latest GitHub release:
// any .exe whose name ends in `exe`, and any .ipa. Until there is a release, the files in `hosted` are used, and
// without those the buttons say "Coming soon". GitHub takes files up to 100 MB, so a bigger one is stored in parts
// that are joined and checked in the browser. `news` is a page whose list of
// versions, newest first, gives the version of an app without releases.
const APPS = {
  jarvis: {
    name: "Jarvis", icon: "assets/jarvis-icon.webp",
    news: "https://raw.githubusercontent.com/Izu83/Jarvis/main/docs/index.html",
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
    hosted: {
      exe: {
        name: "Lynx-Setup.exe", size: 124613206,
        sha256: "0e3c032c362059d4988817bcaf3aec0626df3a6e17d60307091b38c737628160",
        parts: ["downloads/Lynx-Setup-1.12.2-r2.part0.bin", "downloads/Lynx-Setup-1.12.2-r2.part1.bin", "downloads/Lynx-Setup-1.12.2-r2.part2.bin"],
      },
      ipa: { name: "Lynx-1.12.1.ipa", version: "1.12.1", size: 3962964, url: "downloads/Lynx-1.12.1.ipa" },
    },
    steps: [
      ["Open Lynx-Setup.exe", "It’s in your Downloads folder."],
      ["If Windows stops it", "Choose More info, then Run anyway. The installer isn’t signed."],
      ["Follow Setup", "It needs no administrator rights. If you already have Lynx, your account and chats stay."],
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
const calm = matchMedia("(prefers-reduced-motion: reduce)");     // people who asked for less motion get none
const fill = (meter, share) => meter.style.setProperty("--at", share);

/* ---------- Get ---------- */

const sheet = $("sheet");
function openSheet(id, href) {
  const app = APPS[id];
  sheet.className = id;
  $("sheet-icon").src = app.icon;
  $("sheet-status").textContent = "";
  $("sheet-meter").hidden = true;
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
  if (!sheet.open) sheet.showModal();
  $("sheet-title").focus();
}

// Fetches the parts of a file, joins them, makes sure nothing is missing or changed, and saves it.
const joining = new Set();
async function saveParts(id) {
  if (joining.has(id)) return;
  joining.add(id);
  const app = APPS[id], file = app.hosted.exe;
  const meter = $("sheet-meter");
  const tell = (title, status, percent) => {
    if (sheet.dataset.app !== id) return;
    meter.hidden = percent === undefined;
    sheet.classList.toggle("got", percent === 100 && !joining.has(id));
    if (percent !== undefined) {
      fill(meter, percent / 100);
      meter.setAttribute("aria-valuenow", percent);
      meter.dataset.percent = percent + "%";
    }
    if ($("sheet-title").textContent === title && $("sheet-status").textContent === status) return;
    $("sheet-title").textContent = title;
    $("sheet-status").textContent = status;
  };
  try {
    const chunks = [];
    let got = 0, shown = -1;
    for (const part of file.parts) {
      const reply = await fetch(part);
      if (!reply.ok) throw Error(reply.status);
      const reader = reply.body.getReader();
      for (let step; !(step = await reader.read()).done;) {
        chunks.push(step.value);
        got += step.value.length;
        const percent = Math.floor(got / file.size * 100);
        if (percent !== shown) tell(`${app.name} is downloading`, "Keep this page open.", shown = percent);
      }
    }
    const blob = new Blob(chunks, { type: "application/octet-stream" });
    const hash = new Uint8Array(await crypto.subtle.digest("SHA-256", await blob.arrayBuffer()));
    if ([...hash].map(b => b.toString(16).padStart(2, "0")).join("") !== file.sha256) throw Error("Damaged");
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = file.name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 60000);
    joining.delete(id);
    if (sheet.dataset.app === id) $("sheet-lead").textContent = "Now do this:";
    tell(`${app.name} is downloaded`, `Saved as ${file.name}.`, 100);
  } catch {
    tell("The download stopped", "Check your internet connection, then press Download again.");
    if (sheet.dataset.app === id) $("sheet-again").textContent = "Download again";
  } finally {
    joining.delete(id);
  }
}
document.addEventListener("click", event => {
  const link = event.target.closest('[data-get="exe"]');
  const id = link?.closest("[data-app]").dataset.app;
  if (link && "parts" in link.dataset) {
    event.preventDefault();
    openSheet(id, "#" + id);
    if (onWindows) saveParts(id);
    return;
  }
  // A link to a release page, not to a file, is just a link.
  if (!link || !/\.exe$/i.test(link.href)) return;
  if (!onWindows) event.preventDefault();     // an .exe is no use on a phone or a Mac
  openSheet(id, link.href);
});
$("sheet-again").addEventListener("click", event => {
  if (!event.currentTarget.getAttribute("href").startsWith("#")) return;
  event.preventDefault();
  saveParts(sheet.dataset.app);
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
// Reads a page only as far as its first { v: "2JNIv4", when: ... }.
async function newest(page) {
  const old = kept.get("news:" + page);
  if (old && Date.now() - old.at < 10 * 60 * 1000) return old.version;
  const reply = await fetch(page);
  if (!reply.ok) return null;
  const reader = reply.body.pipeThrough(new TextDecoderStream()).getReader();
  let text = "";
  for (let step; !(step = await reader.read()).done;) {
    text += step.value;
    const version = /\{ v: "([\w.-]{1,16})", when:/.exec(text)?.[1];
    if (!version) continue;
    reader.cancel().catch(() => {});
    kept.set("news:" + page, { at: Date.now(), version });
    return version;
  }
  return null;
}
const megabytes = bytes => Math.round(bytes / 1024 / 1024) + "\u00a0MB";

for (const [id, app] of Object.entries(APPS)) {
  const scope = `[data-app="${id}"] `;
  if (!document.querySelector(scope)) continue;
  const showVersion = (version, details = version) => {
    for (const el of all(scope + "[data-tag]")) el.textContent = version;
    for (const el of all(scope + "[data-version]")) el.textContent = details;
  };
  if (app.news) newest(app.news).then(version => version && showVersion(version)).catch(() => {});                         // offline: the version written in the page stays
  if (!app.repo) continue;
  // A release wins over the store's own copies. If GitHub can't be asked, the copies still work.
  latest(app.repo).catch(() => app.hosted ? null : undefined).then(release => {
    if (release === undefined) return;        // offline or rate-limited: the links still lead to GitHub
    const files = release ? {
      exe: release.files.find(f => f.name.endsWith(app.exe)),
      ipa: release.files.find(f => /\.ipa$/i.test(f.name)),
    } : {};
    for (const link of all(scope + "[data-get]")) {
      const file = files[link.dataset.get] ||= app.hosted?.[link.dataset.get];
      if (file?.parts) { link.href = "#" + id; link.dataset.parts = ""; continue; }
      if (file) { link.href = file.url; continue; }
      link.removeAttribute("href");
      link.setAttribute("role", "link");
      link.setAttribute("aria-disabled", "true");
      link.textContent = "Coming soon";
    }
    if (!files.exe) return;
    for (const el of all(scope + "[data-meta]")) el.textContent = `${app.note}, ${megabytes(files.exe.size)}`;
    for (const el of all(scope + "[data-size]")) el.textContent = megabytes(files.exe.size);
    if (!release) return;
    const older = files.ipa?.version;         // the store's own iPhone file, when the release has none
    showVersion(release.version, older && older !== release.version ? `${release.version} on Windows, ${older} on iPhone` : release.version);
  });
}

/* ---------- Screenshots ---------- */

const viewer = $("viewer");
if (viewer) {
  const shots = all(".gallery button");
  let at = 0;
  const show = (n, from = 0) => {
    at = (n + shots.length) % shots.length;
    const img = shots[at].querySelector("img");
    $("viewer-img").src = img.src;
    $("viewer-img").alt = img.alt;
    $("viewer-text").textContent = img.alt;
    if (from && !calm.matches) $("viewer-img").animate(
      [{ opacity: 0, transform: `translateX(${from * 60}px)` }, { opacity: 1, transform: "none" }],
      { duration: 350, easing: "cubic-bezier(.2, .8, .2, 1)" });
  };
  // The pressed screenshot grows into the big one.
  const open = n => {
    const small = shots[n].querySelector("img"), big = $("viewer-img");
    if (!document.startViewTransition || calm.matches) { show(n); viewer.showModal(); return; }
    small.style.viewTransitionName = "shot";
    viewer.classList.add("grow");
    const change = document.startViewTransition(async () => {
      show(n);
      await big.decode().catch(() => {});
      small.style.viewTransitionName = "";
      big.style.viewTransitionName = "shot";
      viewer.showModal();
    });
    change.finished.catch(() => {}).then(() => { big.style.viewTransitionName = ""; viewer.classList.remove("grow"); });
  };
  shots.forEach((button, n) => button.addEventListener("click", () => open(n)));
  viewer.addEventListener("click", event => {
    const step = event.target.closest("[data-step]");
    if (step) show(at + Number(step.dataset.step), Number(step.dataset.step));
    else if (event.target === viewer || event.target.closest("#viewer-close")) viewer.close();
  });
  viewer.addEventListener("keydown", event => {
    if (event.key === "ArrowLeft") show(at - 1, -1);
    if (event.key === "ArrowRight") show(at + 1, 1);
  });
  let touch = null;      // swipe
  viewer.addEventListener("touchstart", event => { touch = event.touches.length === 1 ? event.touches[0] : null; }, { passive: true });
  viewer.addEventListener("touchend", event => {
    if (!touch || visualViewport?.scale > 1) return;
    const x = event.changedTouches[0].clientX - touch.clientX, y = event.changedTouches[0].clientY - touch.clientY;
    if (Math.abs(x) > 50 && Math.abs(x) > Math.abs(y) * 1.5) show(at - Math.sign(x), -Math.sign(x));
  });
  viewer.addEventListener("close", () => { shots[at].focus({ preventScroll: true }); shots[at].scrollIntoView({ block: "nearest", inline: "nearest" }); });
}

/* ---------- The iPhone guide remembers where you were ---------- */

const ticks = all("[data-step-done]");
if (ticks.length) {
  const done = new Set(kept.get("lynx-steps") || []);
  const count = () => {
    const n = ticks.filter(t => t.checked).length;
    $("count").textContent = n === ticks.length ? "All done. Enjoy Lynx!" : `${n} of ${ticks.length} done`;
    fill($("count-meter"), n / ticks.length);
  };
  for (const tick of ticks) {
    tick.checked = done.has(tick.id);
    tick.addEventListener("change", () => { kept.set("lynx-steps", ticks.filter(t => t.checked).map(t => t.id)); count(); if (ticks.every(t => t.checked)) party(tick); });
  }
  count();
}

// A handful of paper bits when the last step is ticked.
function party(from) {
  if (calm.matches) return;
  const box = from.getBoundingClientRect();
  for (let n = 0; n < 36; n++) {
    const bit = document.createElement("i");
    bit.className = "bit";
    bit.style.cssText = `left: ${box.x + box.width / 2}px; top: ${box.y + box.height / 2}px; background: ${["#5fe3ff", "#2c4fbd", "#fff", "#0b1c18"][n % 4]}`;
    document.body.append(bit);
    const angle = Math.PI * 2 * n / 36, far = 90 + Math.random() * 150, x = Math.cos(angle) * far, y = Math.sin(angle) * far - 90;
    bit.animate([
      { transform: "none", easing: "cubic-bezier(.1, .7, .3, 1)" },
      { transform: `translate(${x}px, ${y}px) rotate(${x * 2}deg)`, opacity: 1, offset: .45, easing: "ease-in" },
      { transform: `translate(${x * 1.15}px, ${y + 260}px) rotate(${x * 5}deg)`, opacity: 0 },
    ], { duration: 1300 + Math.random() * 500 }).finished.catch(() => {}).then(() => bit.remove());
  }
}

/* ---------- The cards on the front page ---------- */

// The little picture on a card plays twice when it arrives, and keeps playing while the mouse is over the card.
// When the mouse leaves, each part finishes its round, so nothing jumps.
for (const door of all(".door")) {
  // Kept from the start, because the browser stops listing an animation once it has finished.
  let known = [];
  const parts = () => known = known.length ? known : door.querySelector(".art").getAnimations({ subtree: true });
  door.addEventListener("animationstart", parts);
  door.addEventListener("pointerenter", event => {
    if (event.pointerType !== "mouse") return;
    for (const part of parts()) { part.effect.updateTiming({ iterations: Infinity }); part.play(); }
  });
  door.addEventListener("pointermove", event => {
    if (event.pointerType !== "mouse" || calm.matches) return;
    const box = door.getBoundingClientRect();
    door.style.setProperty("--ry", ((event.clientX - box.x) / box.width - .5) * 7 + "deg");
    door.style.setProperty("--rx", (.5 - (event.clientY - box.y) / box.height) * 7 + "deg");
  });
  door.addEventListener("pointerleave", () => {
    door.style.removeProperty("--rx");
    door.style.removeProperty("--ry");
    for (const part of parts()) part.effect.updateTiming({ iterations: (part.effect.getComputedTiming().currentIteration ?? 0) + 1 });
  });
}

/* ---------- The app's icon travels from the shelf to its page ---------- */

// style.css names the big icon on an app's page. Here the small one that was pressed gets the same name as you leave.
const appOf = url => /(\w+)\.html/.exec(url || "")?.[1];
addEventListener("pageswap", event => {
  const small = document.querySelector(`.door.${appOf(event.activation?.entry?.url)} .icon`);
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
  for (const el of all(".about > *, .guide > :not(ol), .guide li, .fold > *")) {
    el.classList.add("rise");
    seen.observe(el);
  }
  all(".door").forEach(el => seen.observe(el));
}
