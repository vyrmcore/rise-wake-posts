let POSTS = [];
let cur = null;
let feedEl = null;
let viewer, stage, feed, grid, io, wheelLock = false, copyT = 0;
let soundOn = true;
let holdDay = null;

const ICONS = {
  close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>',
  copy: '<svg class="i-copy" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="8" y="8" width="12" height="14" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h2"/></svg><svg class="i-ok" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12l5 5L19 7"/></svg>',
  dl: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v12M6 12l6 6 6-6M4 20h16"/></svg>',
  heart: '<svg viewBox="0 0 24 24"><path d="M12 21s-6.6-4.2-9.3-8.1C.8 10 1.7 6.4 4.6 5.1c1.9-.9 4.1-.2 5.4 1.5 1.3-1.7 3.5-2.4 5.4-1.5 2.9 1.3 3.8 4.9 1.9 7.8C18.6 16.8 12 21 12 21z"/></svg>',
  comment: '<svg viewBox="0 0 24 24"><path d="M4 3h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H8.8L4 21.5V17H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z"/></svg>',
  bookmark: '<svg viewBox="0 0 24 24"><path d="M6 2h12a1 1 0 0 1 1 1v19l-7-3.8L5 22V3a1 1 0 0 1 1-1z"/></svg>',
  share: '<svg viewBox="0 0 24 24"><path d="M14 3.5v4C7.5 8 4.2 12.2 3 19c3.3-3.2 6.4-4.3 11-4.3V19l8-7.8L14 3.5z"/></svg>',
  note: '<svg viewBox="0 0 24 24"><path d="M9 17.6a2.6 2.6 0 1 1-2.1-2.55V7.7l11-2.4v9.7a2.6 2.6 0 1 1-2.1-2.55V8.35L9 10.15V17.6z"/></svg>'
};

function postByDay(d) {
  return POSTS.find(function (p) { return p.day === d; });
}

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

function copyText(t, done) {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(t).then(done).catch(function () { fallbackCopy(t, done); });
  } else fallbackCopy(t, done);
}

function markCopied(el) {
  el.classList.add("ok");
  clearTimeout(el._ct);
  el._ct = setTimeout(function () { el.classList.remove("ok"); }, 1400);
}

function fileName(url) {
  return url.split("/").pop();
}

function canShareFiles() {
  if (!(navigator.canShare && typeof File !== "undefined")) return false;
  try {
    return navigator.canShare({ files: [new File(["x"], "x.png", { type: "image/png" })] });
  } catch (err) {
    return false;
  }
}

const fileCache = new Map();

function loadFiles(urls) {
  const key = urls.join("|");
  if (fileCache.has(key)) return fileCache.get(key);
  const job = Promise.all(urls.map(function (url) {
    return fetch(url).then(function (r) {
      if (!r.ok) throw new Error("fetch");
      return r.blob().then(function (b) {
        const name = fileName(url);
        const type = b.type || "image/png";
        return new File([b], name, { type: type });
      });
    });
  }));
  fileCache.set(key, job);
  return job;
}

function prefetchFiles(urls) {
  if (urls && urls.length > 1 && canShareFiles()) loadFiles(urls).catch(function () {});
}

function saveUrls(urls) {
  urls.forEach(function (url, i) {
    setTimeout(function () {
      const a = document.createElement("a");
      a.href = url;
      a.setAttribute("download", fileName(url));
      a.rel = "noopener";
      document.body.appendChild(a);
      a.click();
      a.remove();
    }, i * 550);
  });
}

function shareOrSave(urls, done) {
  const finish = function () { if (done) done(); };
  const fallback = function () {
    saveUrls(urls);
    setTimeout(finish, urls.length * 550 + 200);
  };
  if (!canShareFiles()) {
    fallback();
    return;
  }
  loadFiles(urls).then(function (files) {
    if (!navigator.canShare({ files: files })) throw new Error("noshare");
    return navigator.share({ files: files });
  }).then(finish).catch(function (err) {
    if (err && err.name === "AbortError") { finish(); return; }
    fallback();
  });
}

function setSlide(post, n, animate) {
  const p = post._post;
  if (!p || p.kind !== "slides") return;
  const max = p.slides.length - 1;
  post._idx = Math.max(0, Math.min(max, n));
  if (post._track) {
    post._track.style.transition = animate === false ? "none" : "transform .28s ease";
    post._track.style.transform = "translateX(" + (-post._idx * 100) + "%)";
  }
  if (post._dots) {
    Array.from(post._dots.children).forEach(function (d, i) {
      d.className = i === post._idx ? "on" : "";
    });
  }
}

function playVid(v) {
  v.muted = !soundOn;
  const r = v.play();
  if (r && r.catch) r.catch(function () {
    v.muted = true;
    soundOn = false;
    syncMuteUI();
    v.play().catch(function () {});
  });
}

function audioOffset(p) {
  const o = Number(p && p.startOffset);
  return isFinite(o) && o > 0 ? o : 0;
}

function seekAudio(a, p) {
  const off = audioOffset(p);
  try {
    if (a.readyState >= 1) a.currentTime = off;
  } catch (err) {}
}

function playAudio(post) {
  const a = post && post._audio;
  if (!a || !a.src) return;
  const p = post._post;
  const off = audioOffset(p);
  a.muted = !soundOn;
  const cue = function () {
    if (off > 0) {
      try { a.currentTime = off; } catch (err) {}
    }
    if (a._vol != null) {
      a.volume = a._vol;
      a._vol = null;
    }
  };
  if (a.readyState >= 1) cue();
  else {
    if (off > 0 && a._vol == null) {
      a._vol = a.volume || 1;
      a.volume = 0;
    }
    a.addEventListener("loadedmetadata", cue, { once: true });
  }
  const r = a.play();
  if (r && r.catch) r.catch(function () {
    a.muted = true;
    soundOn = false;
    if (a._vol != null) {
      a.volume = a._vol;
      a._vol = null;
    }
    syncMuteUI();
    a.play().catch(function () {});
  });
}

function stopAudio(post) {
  const a = post && post._audio;
  if (!a) return;
  a.pause();
  seekAudio(a, post._post);
}

function pauseAll() {
  if (!feed) return;
  feed.querySelectorAll("video").forEach(function (v) { v.pause(); });
  feed.querySelectorAll(".post").forEach(function (post) { stopAudio(post); });
}

function syncMuteUI() {
  if (!feed) return;
  feed.querySelectorAll(".disc").forEach(function (d) {
    d.classList.toggle("muted", !soundOn);
    d.setAttribute("aria-label", soundOn ? "Mute sound" : "Unmute sound");
  });
  feed.querySelectorAll("audio").forEach(function (a) { a.muted = !soundOn; });
  feed.querySelectorAll("video").forEach(function (v) { v.muted = !soundOn; });
}

function toggleMute(e) {
  if (e) e.stopPropagation();
  soundOn = !soundOn;
  syncMuteUI();
  if (!soundOn || !feed) return;
  const post = cur && feed.querySelector('[data-day="' + cur.day + '"]');
  if (!post) return;
  if (post._vid) playVid(post._vid);
  playAudio(post);
}

function closePost() {
  pauseAll();
  viewer.hidden = true;
  document.body.classList.remove("locked");
  cur = null;
  if (location.hash) history.pushState({}, "", location.pathname + location.search);
}

function currentIndex() {
  if (!cur) return 0;
  const i = POSTS.findIndex(function (p) { return p.day === cur.day; });
  return i < 0 ? 0 : i;
}

function goDay(delta) {
  const i = currentIndex() + delta;
  if (i < 0 || i >= POSTS.length) return;
  const el = feed.querySelector('[data-day="' + POSTS[i].day + '"]');
  if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
}

function setCurrent(post) {
  const p = post._post;
  if (!p || (cur && cur.day === p.day)) return;
  cur = p;
  const hash = "#" + p.day;
  if (location.hash !== hash) history.replaceState({ day: p.day }, "", hash);
}

function bindSwipe(post) {
  const media = post.querySelector(".media");
  let drag = null;
  media.addEventListener("pointerdown", function (e) {
    if (e.button && e.button !== 0) return;
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0, axis: null, t: Date.now(), st: feed.scrollTop };
  });
  media.addEventListener("pointermove", function (e) {
    if (!drag || e.pointerId !== drag.id) return;
    drag.dx = e.clientX - drag.x;
    drag.dy = e.clientY - drag.y;
    if (!drag.axis) {
      if (Math.abs(drag.dx) < 8 && Math.abs(drag.dy) < 8) return;
      drag.axis = Math.abs(drag.dy) > Math.abs(drag.dx) ? "v" : "h";
      if (drag.axis === "h") {
        try { media.setPointerCapture(e.pointerId); } catch (err) {}
      }
    }
    if (drag.axis === "h" && post._track) {
      e.preventDefault();
      const w = post.clientWidth;
      let x = drag.dx;
      if ((post._idx === 0 && x > 0) || (post._idx === post._post.slides.length - 1 && x < 0)) x *= 0.35;
      post._track.style.transition = "none";
      post._track.style.transform = "translateX(calc(" + (-post._idx * 100) + "% + " + x + "px))";
    }
  }, { passive: false });
  function end(e) {
    if (!drag || (e && e.pointerId !== drag.id)) return;
    const d = drag;
    drag = null;
    const dt = Math.max(1, Date.now() - d.t);
    const vx = d.dx / dt;
    const vy = d.dy / dt;
    if (d.axis === "h" && post._track) {
      const w = post.clientWidth;
      if (d.dx < -Math.min(56, w * 0.14) || vx < -0.4) setSlide(post, post._idx + 1, true);
      else if (d.dx > Math.min(56, w * 0.14) || vx > 0.4) setSlide(post, post._idx - 1, true);
      else setSlide(post, post._idx, true);
      return;
    }
    if (d.axis === "v") {
      if (Math.abs(d.dy) > 80 || Math.abs(vy) > 0.45) goDay(d.dy < 0 ? 1 : -1);
      return;
    }
    if (Math.abs(d.dx) < 8 && Math.abs(d.dy) < 8) {
      const v = post.querySelector("video");
      if (v) {
        if (v.paused) {
          playVid(v);
          playAudio(post);
        } else {
          v.pause();
          if (post._audio) post._audio.pause();
        }
        return;
      }
      if (post._track) {
        const r = post.getBoundingClientRect();
        const x = d.x - r.left;
        if (x < r.width * 0.3) setSlide(post, post._idx - 1, true);
        else if (x > r.width * 0.7) setSlide(post, post._idx + 1, true);
      }
    }
  }
  media.addEventListener("pointerup", end);
  media.addEventListener("pointercancel", end);
}

function buildPost(p) {
  const post = document.createElement("article");
  post.className = "post";
  post.dataset.day = String(p.day);
  post._post = p;
  post._idx = 0;

  const media = document.createElement("div");
  media.className = "media";
  if (p.kind === "video") {
    const vid = document.createElement("video");
    vid.src = p.video;
    vid.playsInline = true;
    vid.setAttribute("playsinline", "");
    vid.setAttribute("webkit-playsinline", "");
    vid.preload = "metadata";
    vid.loop = true;
    media.appendChild(vid);
    post._vid = vid;
  } else {
    const track = document.createElement("div");
    track.className = "track";
    p.slides.forEach(function (src) {
      const im = document.createElement("img");
      im.src = src;
      im.alt = "";
      im.draggable = false;
      im.loading = "lazy";
      track.appendChild(im);
    });
    media.appendChild(track);
    post._track = track;
  }
  if (p.previewUrl) {
    const aud = document.createElement("audio");
    aud.preload = "none";
    aud.src = p.previewUrl;
    aud.setAttribute("playsinline", "");
    if (!(audioOffset(p) > 0)) aud.loop = true;
    aud.addEventListener("timeupdate", function () {
      const off = audioOffset(p);
      if (off > 0 && aud.duration && !aud.paused && aud.currentTime >= aud.duration - 0.15) {
        aud.currentTime = off;
      }
    });
    aud.addEventListener("ended", function () {
      seekAudio(aud, p);
      if (soundOn || !aud.muted) aud.play().catch(function () {});
    });
    post.appendChild(aud);
    post._audio = aud;
  }
  post.appendChild(media);

  const dots = document.createElement("div");
  dots.className = "dots";
  if (p.kind === "slides") {
    p.slides.forEach(function (_, i) {
      const d = document.createElement("i");
      if (i === 0) d.className = "on";
      dots.appendChild(d);
    });
    post._dots = dots;
  } else {
    dots.hidden = true;
  }
  post.appendChild(dots);

  const fx = document.createElement("aside");
  fx.className = "fx";
  const line = p.song + " - " + p.artist;
  const loop = line + "   ·   " + line + "   ·   ";
  fx.innerHTML =
    '<div class="fade"></div>' +
    '<div class="rail">' +
      '<div class="av"><img src="img/avatar.jpg" alt=""><i class="plus"></i></div>' +
      '<div class="ic">' + ICONS.heart + "<b>24</b></div>" +
      '<div class="ic">' + ICONS.comment + "<b>3</b></div>" +
      '<div class="ic">' + ICONS.bookmark + "<b>2</b></div>" +
      '<div class="ic">' + ICONS.share + "<b>1</b></div>" +
      '<button type="button" class="disc" aria-label="Mute sound"></button>' +
    "</div>" +
    '<div class="meta">' +
      '<div class="user">@aetherial.luminaire</div>' +
      '<div class="cap"></div>' +
      '<button type="button" class="song" aria-label="Copy song name">' +
        ICONS.note +
        '<span class="mq"><span class="mq-t">' + loop + "</span></span>" +
        '<span class="copied">Copied</span>' +
      "</button>" +
    "</div>";
  fx.querySelector(".cap").textContent = p.caption;
  fx.querySelector(".fade").setAttribute("aria-hidden","true");
  fx.querySelector(".av").setAttribute("aria-hidden","true");
  fx.querySelectorAll(".ic").forEach(function (el) { el.setAttribute("aria-hidden","true"); });
  const songBtn = fx.querySelector(".song");
  const disc = fx.querySelector(".disc");
  if (!soundOn) {
    disc.classList.add("muted");
    disc.setAttribute("aria-label", "Unmute sound");
  }
  disc.addEventListener("click", toggleMute);
  disc.addEventListener("pointerdown", function (e) { e.stopPropagation(); });
  requestAnimationFrame(function () {
    const t = songBtn.querySelector(".mq-t");
    const mq = songBtn.querySelector(".mq");
    if (t && mq && t.scrollWidth / 2 <= mq.clientWidth + 2) {
      t.textContent = line;
      t.style.animation = "none";
    }
  });
  songBtn.addEventListener("click", function (e) {
    e.stopPropagation();
    copyText(line, function () { markCopied(songBtn); });
  });
  songBtn.addEventListener("pointerdown", function (e) { e.stopPropagation(); });
  post.appendChild(fx);

  const bar = document.createElement("div");
  bar.className = "bar";
  const btnClose = document.createElement("button");
  btnClose.type = "button";
  btnClose.className = "ib";
  btnClose.setAttribute("aria-label", "Close");
  btnClose.innerHTML = ICONS.close;
  btnClose.addEventListener("click", function (e) { e.stopPropagation(); closePost(); });
  bar.appendChild(btnClose);
  if (p.posted) {
    const badge = document.createElement("span");
    badge.className = "badge";
    badge.textContent = "Posted";
    bar.appendChild(badge);
  }
  const sp = document.createElement("span");
  sp.className = "sp";
  bar.appendChild(sp);
  const btnCopy = document.createElement("button");
  btnCopy.type = "button";
  btnCopy.className = "ib";
  btnCopy.setAttribute("aria-label", "Copy caption");
  btnCopy.innerHTML = ICONS.copy;
  btnCopy.addEventListener("click", function (e) {
    e.stopPropagation();
    copyText(p.caption, function () { markCopied(btnCopy); });
  });
  bar.appendChild(btnCopy);
  const files = p.files && p.files.length ? p.files : (p.file ? [p.file] : []);
  const btnDl = document.createElement(files.length === 1 ? "a" : "button");
  btnDl.className = "ib";
  btnDl.setAttribute("aria-label", "Download");
  btnDl.innerHTML = ICONS.dl;
  if (files.length === 1) {
    btnDl.href = files[0];
    btnDl.setAttribute("download", fileName(files[0]));
    btnDl.addEventListener("click", function (e) { e.stopPropagation(); });
  } else {
    btnDl.type = "button";
    btnDl.addEventListener("click", function (e) {
      e.stopPropagation();
      if (btnDl._busy) return;
      btnDl._busy = true;
      shareOrSave(files, function () { btnDl._busy = false; });
    });
  }
  bar.appendChild(btnDl);
  post.appendChild(bar);

  bindSwipe(post);
  return post;
}

function buildFeed() {
  feed.innerHTML = "";
  POSTS.forEach(function (p) {
    const post = buildPost(p);
    feed.appendChild(post);
    io.observe(post);
  });
}

function openPost(day, push) {
  const p = postByDay(day);
  if (!p) return;
  if (!feed.children.length) buildFeed();
  POSTS.forEach(function (x) {
    const el = feed.querySelector('[data-day="' + x.day + '"]');
    if (el && x.kind === "slides") setSlide(el, 0, false);
  });
  viewer.hidden = false;
  document.body.classList.add("locked");
  cur = p;
  const hash = "#" + day;
  if (push && location.hash !== hash) history.pushState({ day: day }, "", hash);
  const el = feed.querySelector('[data-day="' + day + '"]');
  const jump = function () {
    feed.style.scrollBehavior = "auto";
    if (el) el.scrollIntoView({ behavior: "auto", block: "start" });
    requestAnimationFrame(function () { feed.style.scrollBehavior = ""; });
  };
  holdDay = day;
  jump();
  requestAnimationFrame(jump);
  if (el) {
    if (el._vid) playVid(el._vid);
    playAudio(el);
  }
  if (p.files) prefetchFiles(p.files);
  setTimeout(function () { if (holdDay === day) holdDay = null; }, 600);
}

function showFromHash() {
  const d = parseInt((location.hash || "").replace("#", ""), 10);
  if (d) openPost(d, false);
  else if (!viewer.hidden) {
    pauseAll();
    viewer.hidden = true;
    document.body.classList.remove("locked");
    cur = null;
  }
}

function onWheel(e) {
  if (viewer.hidden) return;
  if (Math.abs(e.deltaY) < Math.abs(e.deltaX)) return;
  e.preventDefault();
  if (wheelLock) return;
  if (Math.abs(e.deltaY) < 12) return;
  wheelLock = true;
  goDay(e.deltaY > 0 ? 1 : -1);
  setTimeout(function () { wheelLock = false; }, 650);
}

function init(data) {
  POSTS = data.posts;
  grid = document.getElementById("grid");
  viewer = document.getElementById("viewer");
  stage = document.getElementById("stage");
  feed = document.getElementById("feed");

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
    if (p.posted) {
      const badge = document.createElement("span");
      badge.className = "badge";
      badge.textContent = "Posted";
      b.appendChild(badge);
    }
    b.addEventListener("click", function () { openPost(p.day, true); });
    grid.appendChild(b);
  });

  io = new IntersectionObserver(function (entries) {
    entries.forEach(function (en) {
      const post = en.target;
      const v = post._vid;
      const on = en.isIntersecting && en.intersectionRatio >= 0.6;
      if (v) {
        if (on) playVid(v);
        else v.pause();
      }
      if (post._audio) {
        if (on) playAudio(post);
        else if (holdDay !== post._post.day) stopAudio(post);
      }
      if (on) {
        setCurrent(post);
        if (post._post.files) prefetchFiles(post._post.files);
      }
    });
  }, { root: feed, threshold: [0.6, 0.9] });

  document.addEventListener("keydown", function (e) {
    if (viewer.hidden) return;
    if (e.key === "Escape") { closePost(); return; }
    if (e.key === "ArrowDown" || e.key === "PageDown") { e.preventDefault(); goDay(1); return; }
    if (e.key === "ArrowUp" || e.key === "PageUp") { e.preventDefault(); goDay(-1); return; }
    const post = cur && feed.querySelector('[data-day="' + cur.day + '"]');
    if (e.key === "ArrowRight" && post) setSlide(post, post._idx + 1, true);
    if (e.key === "ArrowLeft" && post) setSlide(post, post._idx - 1, true);
    if (e.key === " " && post && post._vid) {
      e.preventDefault();
      if (post._vid.paused) {
        playVid(post._vid);
        playAudio(post);
      } else {
        post._vid.pause();
        if (post._audio) post._audio.pause();
      }
    }
    if (e.key === "m" || e.key === "M") {
      e.preventDefault();
      toggleMute();
    }
  });

  viewer.addEventListener("wheel", onWheel, { passive: false });
  window.addEventListener("popstate", showFromHash);
  if (location.hash) showFromHash();
}

fetch("data.json")
  .then(function (r) { return r.json(); })
  .then(init);
