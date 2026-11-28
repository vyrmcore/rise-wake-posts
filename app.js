const POSTS = [
  {
    "day": 1,
    "kind": "video",
    "thumb": "img/d1.jpg",
    "video": "v/d1.mp4",
    "file": "dl/rise-wake-day1.mp4",
    "caption": "Day 1 of trying to fix waking up late. Your alarm is not waking you up. It is putting you back to sleep. I am building one that will not shut up until you walk 1,000 steps. Be honest: how many alarms do you set? Comment your number.\n\n#wakeup #morningroutine #alarmclock #buildinpublic #snooze"
  },
  {
    "day": 2,
    "kind": "slides",
    "thumb": "img/d2.jpg",
    "slides": [
      "v/2/01.jpg",
      "v/2/02.jpg",
      "v/2/03.jpg",
      "v/2/04.jpg",
      "v/2/05.jpg",
      "v/2/06.jpg",
      "v/2/07.jpg",
      "v/2/08.jpg",
      "v/2/09.jpg",
      "v/2/10.jpg"
    ],
    "file": "dl/rise-wake-day2.zip",
    "caption": "Be honest. How much would you pay? 👇 #wakeup #snooze #relatable #morningroutine #buildinpublic"
  },
  {
    "day": 3,
    "kind": "slides",
    "thumb": "img/d3.jpg",
    "slides": [
      "v/3/01.jpg",
      "v/3/02.jpg",
      "v/3/03.jpg",
      "v/3/04.jpg",
      "v/3/05.jpg",
      "v/3/06.jpg",
      "v/3/07.jpg",
      "v/3/08.jpg",
      "v/3/09.jpg"
    ],
    "file": "dl/rise-wake-day3.zip",
    "caption": "Comment 'ME' if you need this 😭 #wakeup #snooze #relatable #morningroutine #buildinpublic"
  },
  {
    "day": 4,
    "kind": "slides",
    "thumb": "img/d4.jpg",
    "slides": [
      "v/4/01.jpg",
      "v/4/02.jpg",
      "v/4/03.jpg",
      "v/4/04.jpg",
      "v/4/05.jpg",
      "v/4/06.jpg",
      "v/4/07.jpg",
      "v/4/08.jpg"
    ],
    "file": "dl/rise-wake-day4.zip",
    "caption": "POV: it's 8:52 and you start at 9 😭 What's the latest you've ever been to work? 👇 #wakeup #latetowork #relatable #morningroutine #buildinpublic"
  },
  {
    "day": 5,
    "kind": "slides",
    "thumb": "img/d5.jpg",
    "slides": [
      "v/5/01.jpg",
      "v/5/02.jpg",
      "v/5/03.jpg",
      "v/5/04.jpg",
      "v/5/05.jpg",
      "v/5/06.jpg",
      "v/5/07.jpg",
      "v/5/08.jpg"
    ],
    "file": "dl/rise-wake-day5.zip",
    "caption": "Snooze math is scary 😭 How many times do you snooze? 👇 #wakeup #snooze #relatable #morningroutine #buildinpublic"
  },
  {
    "day": 6,
    "kind": "slides",
    "thumb": "img/d6.jpg",
    "slides": [
      "v/6/01.jpg",
      "v/6/02.jpg",
      "v/6/03.jpg",
      "v/6/04.jpg",
      "v/6/05.jpg",
      "v/6/06.jpg",
      "v/6/07.jpg",
      "v/6/08.jpg"
    ],
    "file": "dl/rise-wake-day6.zip",
    "caption": "Things waking up late made me miss 😭 What did it make you miss? 👇 #wakeup #relatable #snooze #morningroutine #buildinpublic"
  },
  {
    "day": 7,
    "kind": "slides",
    "thumb": "img/d7.jpg",
    "slides": [
      "v/7/01.jpg",
      "v/7/02.jpg",
      "v/7/03.jpg",
      "v/7/04.jpg",
      "v/7/05.jpg",
      "v/7/06.jpg",
      "v/7/07.jpg",
      "v/7/08.jpg"
    ],
    "file": "dl/rise-wake-day7.zip",
    "caption": "Here's exactly how my alarm works. Would you use it? Comment WAKE 👇 #wakeup #snooze #relatable #morningroutine #buildinpublic"
  }
];

const grid = document.getElementById("grid");
const viewer = document.getElementById("viewer");
const stage = document.getElementById("stage");
const media = document.getElementById("media");
const dots = document.getElementById("dots");
const fxCap = document.getElementById("fxCap");
const btnClose = document.getElementById("btnClose");
const btnCopy = document.getElementById("btnCopy");
const btnDl = document.getElementById("btnDl");

let cur = null;
let idx = 0;
let vid = null;
let track = null;
let drag = null;
let copyT = 0;

POSTS.forEach(function (p) {
  const b = document.createElement("button");
  b.type = "button";
  b.className = "tile";
  b.setAttribute("aria-label", "Day " + p.day);
  const img = document.createElement("img");
  img.src = p.thumb;
  img.alt = "";
  img.width = 360;
  img.height = 640;
  const lab = document.createElement("b");
  lab.textContent = "Day " + p.day;
  b.append(img, lab);
  b.addEventListener("click", function () { openPost(p.day, true); });
  grid.appendChild(b);
});

function postByDay(d) {
  return POSTS.find(function (p) { return p.day === d; });
}

function openPost(day, push) {
  const p = postByDay(day);
  if (!p) return;
  cur = p;
  idx = 0;
  fxCap.textContent = p.caption;
  btnDl.href = p.file;
  const name = p.file.split("/").pop();
  btnDl.setAttribute("download", name);
  btnCopy.classList.remove("ok");
  media.innerHTML = "";
  dots.innerHTML = "";
  dots.hidden = true;
  vid = null;
  track = null;
  if (p.kind === "video") {
    vid = document.createElement("video");
    vid.src = p.video;
    vid.playsInline = true;
    vid.setAttribute("playsinline", "");
    vid.setAttribute("webkit-playsinline", "");
    vid.preload = "auto";
    vid.loop = true;
    media.appendChild(vid);
    const play = function () {
      const r = vid.play();
      if (r && r.catch) r.catch(function () { vid.muted = true; vid.play(); });
    };
    if (vid.readyState >= 2) play();
    else vid.addEventListener("canplay", play, { once: true });
  } else {
    track = document.createElement("div");
    track.className = "track";
    p.slides.forEach(function (src) {
      const im = document.createElement("img");
      im.src = src;
      im.alt = "";
      im.draggable = false;
      track.appendChild(im);
    });
    media.appendChild(track);
    p.slides.forEach(function (_, i) {
      const d = document.createElement("i");
      if (i === 0) d.className = "on";
      dots.appendChild(d);
    });
    dots.hidden = false;
    setSlide(0, false);
  }
  viewer.hidden = false;
  document.body.classList.add("locked");
  const hash = "#" + day;
  if (push && location.hash !== hash) history.pushState({ day: day }, "", hash);
}

function setSlide(n, animate) {
  if (!cur || cur.kind !== "slides") return;
  const max = cur.slides.length - 1;
  idx = Math.max(0, Math.min(max, n));
  if (track) {
    track.style.transition = animate === false ? "none" : "transform .28s ease";
    track.style.transform = "translateX(" + (-idx * 100) + "%)";
  }
  Array.from(dots.children).forEach(function (d, i) {
    d.className = i === idx ? "on" : "";
  });
}

function hideViewer() {
  if (vid) { vid.pause(); vid.removeAttribute("src"); vid.load(); vid = null; }
  viewer.hidden = true;
  document.body.classList.remove("locked");
  stage.style.transform = "";
  viewer.style.background = "";
  cur = null;
}

function closePost() {
  hideViewer();
  if (location.hash) history.pushState({}, "", location.pathname + location.search);
}

function showFromHash() {
  const d = parseInt((location.hash || "").replace("#", ""), 10);
  if (d) openPost(d, false);
  else if (cur) hideViewer();
}

btnClose.addEventListener("click", function (e) { e.stopPropagation(); closePost(); });
btnCopy.addEventListener("click", function (e) {
  e.stopPropagation();
  if (!cur) return;
  const t = cur.caption;
  const done = function () {
    btnCopy.classList.add("ok");
    clearTimeout(copyT);
    copyT = setTimeout(function () { btnCopy.classList.remove("ok"); }, 1400);
  };
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(t).then(done).catch(function () { fallbackCopy(t, done); });
  } else fallbackCopy(t, done);
});
btnDl.addEventListener("click", function (e) { e.stopPropagation(); });

function fallbackCopy(t, done) {
  const a = document.createElement("textarea");
  a.value = t;
  a.style.position = "fixed";
  a.style.left = "-9999px";
  document.body.appendChild(a);
  a.select();
  try { document.execCommand("copy"); } catch (err) {}
  a.remove();
  done();
}

document.addEventListener("keydown", function (e) {
  if (viewer.hidden) return;
  if (e.key === "Escape") { closePost(); return; }
  if (e.key === "ArrowRight") setSlide(idx + 1, true);
  if (e.key === "ArrowLeft") setSlide(idx - 1, true);
  if (e.key === " " && vid) {
    e.preventDefault();
    if (vid.paused) vid.play(); else vid.pause();
  }
});

window.addEventListener("popstate", showFromHash);

function isFine() {
  return window.matchMedia && window.matchMedia("(hover:hover) and (pointer:fine)").matches;
}

stage.addEventListener("pointerdown", function (e) {
  if (e.target.closest && e.target.closest(".ib")) return;
  if (e.button && e.button !== 0) return;
  drag = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0, axis: null, t: Date.now() };
  try { stage.setPointerCapture(e.pointerId); } catch (err) {}
});

stage.addEventListener("pointermove", function (e) {
  if (!drag || e.pointerId !== drag.id) return;
  drag.dx = e.clientX - drag.x;
  drag.dy = e.clientY - drag.y;
  if (!drag.axis) {
    if (Math.abs(drag.dx) < 8 && Math.abs(drag.dy) < 8) return;
    drag.axis = Math.abs(drag.dy) > Math.abs(drag.dx) ? "v" : "h";
  }
  if (drag.axis === "v") {
    const y = Math.max(0, drag.dy);
    stage.style.transition = "none";
    stage.style.transform = "translateY(" + y + "px)";
    viewer.style.background = "rgba(0,0,0," + Math.max(0.2, 1 - y / 400) + ")";
  } else if (drag.axis === "h" && track) {
    const w = stage.clientWidth;
    let x = drag.dx;
    if ((idx === 0 && x > 0) || (idx === cur.slides.length - 1 && x < 0)) x *= 0.35;
    track.style.transition = "none";
    track.style.transform = "translateX(calc(" + (-idx * 100) + "% + " + x + "px))";
  }
});

function endDrag(e) {
  if (!drag || (e && e.pointerId !== drag.id)) return;
  const d = drag;
  drag = null;
  const dt = Math.max(1, Date.now() - d.t);
  const vx = d.dx / dt;
  const vy = d.dy / dt;
  if (d.axis === "v") {
    if (d.dy > 90 || vy > 0.5) { closePost(); return; }
    stage.style.transition = "transform .25s ease";
    stage.style.transform = "";
    viewer.style.background = "";
    return;
  }
  if (d.axis === "h" && track) {
    const w = stage.clientWidth;
    if (d.dx < -Math.min(56, w * 0.14) || vx < -0.4) setSlide(idx + 1, true);
    else if (d.dx > Math.min(56, w * 0.14) || vx > 0.4) setSlide(idx - 1, true);
    else setSlide(idx, true);
    return;
  }
  if (Math.abs(d.dx) < 8 && Math.abs(d.dy) < 8) {
    if (vid) {
      if (vid.paused) vid.play(); else vid.pause();
      return;
    }
    if (cur && cur.kind === "slides" && (isFine() || d.t)) {
      const r = stage.getBoundingClientRect();
      const x = d.x - r.left;
      if (x < r.width * 0.3) setSlide(idx - 1, true);
      else if (x > r.width * 0.7) setSlide(idx + 1, true);
    }
  }
}

stage.addEventListener("pointerup", endDrag);
stage.addEventListener("pointercancel", endDrag);
stage.addEventListener("lostpointercapture", function () {});

if (location.hash) showFromHash();
