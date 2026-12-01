/* Next Level · Supabase connector
 * Gives the app (index.html) its data, sign-in, live updates and roles.
 * The app talks to this file through window.claude.use(...) and window.NL_*.
 * You shouldn't need to edit this file to change how the app looks.
 */
(function () {
  "use strict";
  const CFG = window.NL_CONFIG || {};
  const $ = s => document.querySelector(s);
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  let sb = null, session = null, profile = null;
  /* Small on-phone copy of what you last saw, so the app opens instantly and fills in fresh data a moment later */
  const NLC = {
    key: k => "nlc:" + (session && session.user ? session.user.id : "-") + ":" + k,
    get(k) { try { const v = localStorage.getItem(this.key(k)); return v ? JSON.parse(v) : null; } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(this.key(k), JSON.stringify(v)); } catch (e) {} },
    clear() { try { Object.keys(localStorage).filter(k => k.indexOf("nlc:") === 0).forEach(k => localStorage.removeItem(k)); } catch (e) {} }
  };
  let resolveReady; const ready = new Promise(r => (resolveReady = r));
  window.claude = { use: async name => { const ok = await ready; return ok ? (API[name] || null) : null; } };

  /* ---------- gate screen (sign in / waiting for approval) ---------- */
  const gate = document.createElement("div");
  gate.id = "nl-gate";
  gate.innerHTML = `<style>
   #nl-gate{position:fixed;inset:0;z-index:100;background:var(--bg,#FBF6E9);color:var(--ink,#0B2033);display:flex;align-items:center;justify-content:center;overflow:auto;
     padding:max(24px,env(safe-area-inset-top,0px)) max(20px,env(safe-area-inset-right,0px)) max(24px,env(safe-area-inset-bottom,0px)) max(20px,env(safe-area-inset-left,0px));font-family:var(--body,system-ui,sans-serif)}
   #nl-gate[hidden]{display:none}
   #nl-gate .pw{position:relative;display:block}
   #nl-gate .pw input{padding-right:52px}
   #nl-gate button.eye{position:absolute;right:4px;top:50%;transform:translateY(-50%);width:44px;height:44px;padding:0;border-radius:10px;background:transparent;color:var(--muted,#5A6C7E);display:grid;place-items:center}
   #nl-gate button.eye:focus-visible{outline:2px solid var(--slate,#6385AB);outline-offset:-2px}
   #nl-gate .box{width:100%;max-width:400px;display:flex;flex-direction:column;gap:16px}
   #nl-gate .mk{width:64px;height:64px;border-radius:18px;background:#0B2033 url(icons/mark-128.png) center/cover no-repeat;color:transparent;font-size:0;box-shadow:0 6px 18px -8px rgba(11,32,51,.6)}
   #nl-gate h1{font-family:var(--display,Georgia,serif);font-size:38px;margin:0;line-height:1.05}
   #nl-gate p{margin:0;color:var(--muted,#5A6C7E);font-size:15px;line-height:1.5}
   #nl-gate label{display:flex;flex-direction:column;gap:6px;font-size:13px;font-weight:700;color:var(--muted,#5A6C7E)}
   #nl-gate input{width:100%;border:1px solid var(--line,#E4DCC6);background:var(--surface,#fff);color:var(--ink,#0B2033);border-radius:12px;padding:13px 14px;font:inherit;font-size:16px}
   #nl-gate input.code{letter-spacing:.4em;font-size:22px;text-align:center;font-variant-numeric:tabular-nums}
   #nl-gate button{border:0;border-radius:999px;padding:13px 18px;font:inherit;font-weight:700;font-size:15px;background:var(--slate,#6385AB);color:#fff;cursor:pointer}
   #nl-gate button.quiet{background:transparent;color:var(--accent,#3E6A99);padding:6px 0;text-align:left}
   #nl-gate button.alt{background:var(--surface,#fff);color:var(--ink,#0B2033);border:1px solid var(--line,#E4DCC6)}
   #nl-gate button[disabled]{opacity:.6}
   #nl-gate .err{color:var(--bad,#A63B32);font-size:14px}
   #nl-gate .small{font-size:12.5px}
   #nl-gate a{color:var(--accent,#3E6A99)}
  </style><div class="box" id="nl-gate-box"></div>`;

  function showGate(html, onMount) {
    if (!gate.isConnected) document.body.appendChild(gate);
    gate.hidden = false;
    $("#nl-gate-box").innerHTML = `<div class="mk">NL</div>` + html;
    if (onMount) onMount($("#nl-gate-box"));
    const f = $("#nl-gate-box input"); if (f) setTimeout(() => f.focus(), 50);
  }
  function hideGate() { gate.hidden = true; }

  const LS = { get(k) { try { return localStorage.getItem("nl." + k) || ""; } catch (e) { return ""; } },
               set(k, v) { try { localStorage.setItem("nl." + k, v); } catch (e) {} } };

  // Members: name + community code. This phone stays signed in.
  function joinScreen(msg) {
    showGate(`<h1>Welcome to<br>Next Level</h1>
      <p>Enter your name and the community code. You'll stay signed in on this phone.</p>
      <form id="g-j" style="display:flex;flex-direction:column;gap:12px">
        <label for="g-name">Your name<input id="g-name" autocomplete="name" maxlength="60" required placeholder="First and last name" value="${esc(LS.get("name"))}"></label>
        <label for="g-code">Community code<input id="g-code" autocomplete="off" autocapitalize="characters" spellcheck="false" required placeholder="Ask a leader for this"></label>
        <button type="submit" id="g-go">Join</button>
        <p class="err" id="g-err" ${msg ? "" : "hidden"}>${esc(msg || "")}</p>
      </form>
      <button class="quiet" id="g-lead">Leader? Sign in with email</button>
      <p class="small"><a href="privacy.html">Privacy</a></p>`, box => {
      box.querySelector("#g-j").addEventListener("submit", async e => {
        e.preventDefault();
        const name = box.querySelector("#g-name").value.trim(), code = box.querySelector("#g-code").value;
        const btn = box.querySelector("#g-go"), err = box.querySelector("#g-err");
        const fail = m => { btn.disabled = false; btn.textContent = "Join"; err.hidden = false; err.textContent = m; };
        if (name.length < 2) return fail("Please enter your name.");
        btn.disabled = true; btn.textContent = "Joining…"; err.hidden = true; LS.set("name", name);
        try {
          let s = (await sb.auth.getSession()).data.session;
          if (s && !s.user.is_anonymous) { await sb.auth.signOut(); s = null; }
          if (!s) { const r = await sb.auth.signInAnonymously(); if (r.error) return fail("Couldn't connect. Check your internet and try again."); }
          let { data, error } = await sb.rpc("join_with_code", { p_code: code, p_name: name });
          if (data === "no_account") { // this phone was removed: start fresh
            await sb.auth.signOut(); await sb.auth.signInAnonymously();
            ({ data, error } = await sb.rpc("join_with_code", { p_code: code, p_name: name }));
          }
          if (error) return fail("Couldn't connect. Check your internet and try again.");
          if (data === "ok") { await boot(); return; }
          fail({ wrong: "That code isn't right. Check it with a leader.", locked: "Too many wrong tries on this phone. Ask a leader for help.", name: "Please enter your name." }[data] || "Something went wrong. Try again.");
        } catch (x) { fail("Couldn't connect. Check your internet and try again."); }
      });
      box.querySelector("#g-lead").addEventListener("click", () => leaderScreen());
    });
  }

  // Leaders: email + password
  function leaderScreen(msg) {
    showGate(`<h1>Leader sign-in</h1>
      <form id="g-l" style="display:flex;flex-direction:column;gap:12px">
        <label for="g-email">Email<input type="email" id="g-email" autocomplete="username" required></label>
        <label for="g-pw">Password<input type="password" id="g-pw" autocomplete="current-password" required></label>
        <button type="submit" id="g-go">Sign in</button>
        <p class="err" id="g-err" ${msg ? "" : "hidden"}>${esc(msg || "")}</p>
      </form>
      <button class="quiet" id="g-setup">First time? Set up your leader account</button>
      <p class="small">Forgotten your password? Ask an owner to reset your login. They'll give you a new setup code.</p>
      <button class="quiet" id="g-back">← Back to joining with the community code</button>`, box => {
      box.querySelector("#g-l").addEventListener("submit", async e => {
        e.preventDefault();
        const btn = box.querySelector("#g-go"), err = box.querySelector("#g-err");
        btn.disabled = true; err.hidden = true;
        const { error } = await sb.auth.signInWithPassword({ email: box.querySelector("#g-email").value.trim(), password: box.querySelector("#g-pw").value });
        if (error) { btn.disabled = false; err.hidden = false; err.textContent = /fetch|network/i.test(error.message) ? "Couldn't connect. Check your internet." : "That email and password don't match."; return; }
        await boot();
      });
      box.querySelector("#g-setup").addEventListener("click", () => setupAccountScreen());
      box.querySelector("#g-back").addEventListener("click", () => joinScreen());
    });
  }

  // First-time leader setup with a one-time setup code
  function setupAccountScreen() {
    showGate(`<h1>Set up your<br>leader account</h1>
      <p>Use the email you were invited with and the setup code you were given.</p>
      <form id="g-s" style="display:flex;flex-direction:column;gap:12px">
        <label for="g-email">Email<input type="email" id="g-email" autocomplete="username" required></label>
        <label for="g-scode">Setup code<input id="g-scode" autocomplete="off" autocapitalize="characters" spellcheck="false" required></label>
        <label for="g-pw">Choose a password<input type="password" id="g-pw" autocomplete="new-password" minlength="8" required></label>
        <button type="submit" id="g-go">Create my account</button>
        <p class="err" id="g-err" hidden></p>
      </form>
      <button class="quiet" id="g-back">← Back to sign in</button>`, box => {
      box.querySelector("#g-s").addEventListener("submit", async e => {
        e.preventDefault();
        const email = box.querySelector("#g-email").value.trim().toLowerCase(), code = box.querySelector("#g-scode").value, pw = box.querySelector("#g-pw").value;
        const btn = box.querySelector("#g-go"), err = box.querySelector("#g-err");
        const fail = m => { btn.disabled = false; err.hidden = false; err.textContent = m; };
        if (pw.length < 8) return fail("Use a password of at least 8 characters.");
        btn.disabled = true; err.hidden = true;
        const chk = await sb.rpc("check_setup_code", { p_email: email, p_code: code });
        if (chk.error) return fail("Couldn't connect. Check your internet and try again.");
        if (!chk.data) return fail("That email and setup code don't match. Check them with whoever invited you.");
        const cur = (await sb.auth.getSession()).data.session; if (cur) await sb.auth.signOut();
        const { data, error } = await sb.auth.signUp({ email, password: pw, options: { data: { setup_code: code } } });
        if (error) return fail(/registered|exists/i.test(error.message) ? "This email already has an account. Sign in instead, or ask an owner to reset it." : "Couldn't create the account. Try again.");
        if (!data.session) { const r = await sb.auth.signInWithPassword({ email, password: pw }); if (r.error) return fail("Account created, but sign-in failed. Try signing in."); }
        await boot();
      });
      box.querySelector("#g-back").addEventListener("click", () => leaderScreen());
    });
  }

  function pendingScreen() {
    showGate(`<h1>Almost there</h1>
      <p>You're signed in as <b>${esc(session.user.email || "")}</b>, but this email hasn't been set up as a leader. If you're a member, join with the community code instead.</p>
      <button class="alt" id="g-check">Check again</button>
      <button class="quiet" id="g-out">Sign out</button>`, box => {
      box.querySelector("#g-check").addEventListener("click", () => boot());
      box.querySelector("#g-out").addEventListener("click", async () => { await sb.auth.signOut(); joinScreen(); });
    });
  }
  function setupScreen() {
    showGate(`<h1>Not connected yet</h1><p>This copy of the app has no database settings. Add your Supabase project URL and public key to <b>config.js</b>, then reload. The README explains how.</p>`);
  }
  const siteUrl = () => CFG.siteUrl || (location.origin + location.pathname);

  /* ---------- helpers ---------- */
  function mapErr(error) {
    if (!error) return null;
    const rls = error.code === "42501" || /row-level security|permission denied/i.test(error.message || "");
    return { code: rls ? "invalid_argument" : "unavailable", message: error.message };
  }
  const COLORS = ["#6385AB", "#B26A1C", "#2F7D5B", "#8A4F7D", "#3E6A99", "#A63B32", "#5B7A3A", "#7A5BA6"];
  function avatar(name, id) {
    const ini = String(name || "?").split(/[\s&]+/).filter(Boolean).map(w => w[0]).join("").slice(0, 2).toUpperCase() || "?";
    let h = 0; for (const c of String(id || name)) h = (h * 31 + c.charCodeAt(0)) >>> 0;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64"><rect width="64" height="64" fill="${COLORS[h % COLORS.length]}"/><text x="32" y="41" font-family="Figtree,Arial,sans-serif" font-size="25" font-weight="700" fill="#fff" text-anchor="middle">${esc(ini)}</text></svg>`;
    return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
  }
  const splitPath = p => { const i = p.lastIndexOf("/"); return [p.slice(0, i), p.slice(i + 1)]; };
  const newId = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2)).replace(/-/g, "").slice(0, 20);

  /* ---------- live data ---------- */
  const pcache = new Map(), pinflight = new Map(); // names, kept 5 minutes
  const listeners = {}; // collection -> Set of reload functions
  let channel = null;
  const timers = {};
  function poke(col) { (listeners[col] || []).forEach(fn => { clearTimeout(timers[fn.key]); timers[fn.key] = setTimeout(fn, 120); }); }
  function startRealtime() {
    if (channel) return;
    channel = sb.channel("nl-docs")
      .on("postgres_changes", { event: "*", schema: "public", table: "docs" }, p => {
        const col = (p.new && p.new.collection) || (p.old && p.old.collection);
        if (col) poke(col); else Object.keys(listeners).forEach(poke);
      })
      .subscribe();
    // catch up after the phone wakes up or the tab comes back
    document.addEventListener("visibilitychange", () => { if (!document.hidden) Object.keys(listeners).forEach(poke); });
    window.addEventListener("online", () => Object.keys(listeners).forEach(poke));
  }
  let keySeq = 0;
  function listen(col, fn) { fn.key = "k" + (++keySeq); (listeners[col] = listeners[col] || new Set()).add(fn); startRealtime(); fn(); return () => listeners[col].delete(fn); }

  // Everything currently on screen, per collection, so a change you make shows instantly (before the server replies)
  const local = {};   // col -> Map(id -> data)
  const subs = {};    // col -> Set(fn) to redraw
  const snap = (col, pending) => {
    const m = local[col] || new Map();
    return [...m.entries()].map(([id, d]) => ({ id, exists: true, data: () => d }));
  };
  function changed(col, pending) { (subs[col] || []).forEach(fn => fn(pending)); }
  function applyLocal(col, id, data) {
    if (!local[col]) local[col] = new Map();
    if (data === null) local[col].delete(id); else local[col].set(id, data);
    changed(col, true);
  }
  const db = {
    collection(col) {
      return {
        onSnapshot(cb, onErr) {
          let prev = null, prevSig = null;
          const emit = (fromCache, pending, added) => {
            const docs = snap(col);
            cb({ docs, size: docs.length, empty: !docs.length, metadata: { fromCache, hasPendingWrites: !!pending },
                 docChanges: () => (added || []).map(d => ({ type: "added", doc: d })) });
          };
          (subs[col] = subs[col] || new Set()).add(p => emit(false, p));
          const cached = NLC.get("col:" + col);
          if (cached && !local[col]) { local[col] = new Map(cached.map(r => [r.id, r.data])); setTimeout(() => emit(true), 0); }
          return listen(col, async () => {
            const { data, error } = await sb.from("docs").select("id,data").eq("collection", col);
            if (error) { onErr && onErr(mapErr(error)); return; }
            const sig = JSON.stringify(data);
            if (sig === prevSig) return;
            prevSig = sig;
            local[col] = new Map(data.map(r => [r.id, r.data]));
            NLC.set("col:" + col, data);
            const docs = snap(col);
            const added = prev ? docs.filter(d => !prev.has(d.id)) : [];
            prev = new Set(docs.map(d => d.id));
            emit(false, false, added);
          });
        },
        async add(data) { const id = newId(); await db.doc(col + "/" + id).set(data); return { id }; },
        doc(id) { return db.doc(col + "/" + id); }
      };
    },
    doc(path) {
      const [col, id] = splitPath(path);
      return {
        onSnapshot(cb, onErr) {
          let prevSig;
          const emit = (fromCache, pending) => { const d = local[col] && local[col].get(id); cb({ exists: d !== undefined, id, data: () => d, metadata: { fromCache, hasPendingWrites: !!pending } }); };
          (subs[col] = subs[col] || new Set()).add(p => emit(false, p));
          const cached = NLC.get("doc:" + path);
          if (cached && !(local[col] && local[col].has(id))) { if (!local[col]) local[col] = new Map(); local[col].set(id, cached.data); setTimeout(() => emit(true), 0); }
          return listen(col, async () => {
            const { data, error } = await sb.from("docs").select("data").eq("collection", col).eq("id", id).maybeSingle();
            if (error) { onErr && onErr(mapErr(error)); return; }
            const sig = JSON.stringify(data);
            if (sig === prevSig) return;
            prevSig = sig;
            if (!local[col]) local[col] = new Map();
            if (data) local[col].set(id, data.data); else local[col].delete(id);
            NLC.set("doc:" + path, data ? { data: data.data } : null);
            emit(false, false);
          });
        },
        async set(data) {
          const before = local[col] ? local[col].get(id) : undefined;
          applyLocal(col, id, data);                       // shows on screen straight away
          const { error } = await sb.from("docs").upsert({ collection: col, id, data });
          if (error) { applyLocal(col, id, before === undefined ? null : before); poke(col); throw mapErr(error); }
          poke(col);
        },
        async delete() {
          const before = local[col] ? local[col].get(id) : undefined;
          applyLocal(col, id, null);
          const { error } = await sb.from("docs").delete().eq("collection", col).eq("id", id);
          if (error) { if (before !== undefined) applyLocal(col, id, before); poke(col); throw mapErr(error); }
          poke(col);
        }
      };
    }
  };

  /* ---------- who's viewing ---------- */
  const isLeaderRole = r => r === "leader" || r === "owner";
  const user = {
    id: async () => session.user.id,
    canEdit: async () => isLeaderRole(profile.role),
    isOwner: () => profile.role === "owner",
    can: async () => ["member", "leader", "owner"].includes(profile.role),
    me: async () => ({ id: session.user.id, name: profile.name || "", avatarUrl: avatar(profile.name, session.user.id), isMe: true, guest: false }),
    profiles: async ids => {
      const list = [...new Set([].concat(ids).filter(Boolean))];
      const now = Date.now(), need = list.filter(i => !pcache.has(i) || now - pcache.get(i).t > 300000);
      if (need.length) {
        const key = need.sort().join(",");
        if (!pinflight.has(key)) pinflight.set(key, sb.rpc("get_profiles", { ids: need }).then(({ data }) => {
          const got = new Set();
          (data || []).forEach(p => { got.add(p.id); pcache.set(p.id, { t: Date.now(), p: { id: p.id, name: p.name || "", avatarUrl: avatar(p.name, p.id), isMe: p.id === session.user.id, guest: false } }); });
          need.forEach(i => { if (!got.has(i)) pcache.set(i, { t: Date.now(), p: { id: i, name: "", avatarUrl: avatar("?", i), isMe: i === session.user.id, guest: false } }); });
        }).catch(() => {}).finally(() => pinflight.delete(key)));
        await pinflight.get(key);
      }
      const out = {};
      list.forEach(i => { out[i] = pcache.has(i) ? pcache.get(i).p : { id: i, name: "", avatarUrl: avatar("?", i), isMe: i === session.user.id, guest: false }; });
      return out;
    }
  };

  /* ---------- who's here now ---------- */
  const room = {
    _fns: [], _ch: null,
    onPeers(fn) {
      this._fns.push(fn);
      if (!this._ch) {
        const me = session.user.id;
        this._ch = sb.channel("nl-presence", { config: { presence: { key: me } } });
        this._ch.on("presence", { event: "sync" }, () => {
          const st = this._ch.presenceState();
          const peers = Object.keys(st).map(k => ({ peer: k, by: k, isMe: k === me, kind: "viewer", presence: {} }));
          this._fns.forEach(f => f({ peers }));
        }).subscribe(s => { if (s === "SUBSCRIBED") this._ch.track({ at: Date.now() }); });
      }
      return () => {};
    },
    presence: async () => {}
  };

  /* ---------- saving files (calendar) ---------- */
  const downloads = {
    save: async ({ filename, data }) => {
      const blob = data instanceof Blob ? data : new Blob([data], { type: /\.ics$/i.test(filename) ? "text/calendar" : "application/octet-stream" });
      const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = filename;
      document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
      return { status: "saved" };
    }
  };

  const API = { db, user, room, downloads };

  /* ---------- leader tools: people and roles ---------- */
  const rpc = async (fn, args) => { const { data, error } = await sb.rpc(fn, args || {}); if (error) throw (error.code === "23505" ? { code: "exists", message: error.message } : (error.code === "22023" ? { code: "invalid", message: error.message } : mapErr(error))); return data; };
  window.NL_ADMIN = {
    role: () => profile && profile.role,
    async list() { const { data, error } = await sb.from("people").select("id,user_id,email,name,role,kind,claim_code,created_at").order("created_at"); if (error) throw mapErr(error); return data; },
    invite: (email, name, role) => rpc("invite_person", { p_email: email, p_name: name, p_role: role }),
    async setRole(id, role) { const { error } = await sb.from("people").update({ role }).eq("id", id); if (error) throw mapErr(error); },
    remove: id => rpc("remove_person", { p_id: id }),
    resetLogin: id => rpc("reset_login", { p_id: id }),
    getCode: () => rpc("get_community_code"),
    setCode: c => rpc("set_community_code", { p_code: c })
  };
  /* ---------- show/hide password (eye button) ---------- */
  const EYE = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>';
  const EYE_OFF = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10.6 5.1A10.4 10.4 0 0 1 12 5c6.4 0 10 7 10 7a17 17 0 0 1-3.2 4.1M6.6 6.6A17.6 17.6 0 0 0 2 12s3.6 7 10 7a10 10 0 0 0 5.4-1.6"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2M2 2l20 20"/></svg>';
  function addEyes(root) {
    root.querySelectorAll('input[type="password"]:not([data-eye])').forEach(inp => {
      inp.dataset.eye = "1";
      const wrap = document.createElement("span"); wrap.className = "pw";
      inp.parentNode.insertBefore(wrap, inp); wrap.appendChild(inp);
      const b = document.createElement("button");
      b.type = "button"; b.className = "eye"; b.innerHTML = EYE;
      b.setAttribute("aria-label", "Show password"); b.setAttribute("aria-pressed", "false");
      b.addEventListener("click", () => {
        const show = inp.type === "password";
        inp.type = show ? "text" : "password";
        b.innerHTML = show ? EYE_OFF : EYE;
        b.setAttribute("aria-label", show ? "Hide password" : "Show password");
        b.setAttribute("aria-pressed", String(show));
        inp.focus({ preventScroll: true });
      });
      wrap.appendChild(b);
    });
  }
  new MutationObserver(() => addEyes(gate)).observe(gate, { childList: true, subtree: true });
  addEyes(gate);

  /* ---------- files and flyers (Supabase Storage, bucket "attachments") ---------- */
  window.NL_FILES = {
    async upload(blob, folder, name, type) {
      const safe = String(name || "file").toLowerCase().replace(/[^a-z0-9._-]+/g, "-").replace(/^-+|-+$/g, "").slice(-60) || "file";
      const path = folder + "/" + newId() + "-" + safe;
      const bucket = sb.storage.from("attachments");
      const { error } = await bucket.upload(path, blob, { contentType: type || blob.type || "application/octet-stream", cacheControl: "31536000", upsert: false });
      if (error) throw error;
      return { path, url: bucket.getPublicUrl(path).data.publicUrl };
    },
    async remove(paths) { const list = [].concat(paths || []).filter(Boolean); if (list.length) await sb.storage.from("attachments").remove(list); },
    // Your profile photo: avatars/<your id>/<time>.jpg (only you can add or change your own)
    async avatar(blob) {
      const path = session.user.id + "/" + Date.now() + ".jpg", bucket = sb.storage.from("avatars");
      const { error } = await bucket.upload(path, blob, { contentType: "image/jpeg", cacheControl: "31536000", upsert: false });
      if (error) throw error;
      return { path, url: bucket.getPublicUrl(path).data.publicUrl };
    },
    async removeAvatar(path) { if (path) await sb.storage.from("avatars").remove([path]); }
  };

  /* ---------- notifications on this device ---------- */
  const isNative = () => !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());
  const keyBytes = k => { const t = k.replace(/-/g, "+").replace(/_/g, "/"); return Uint8Array.from(atob(t + "===".slice((t.length + 3) % 4)), c => c.charCodeAt(0)); };
  const sameKey = (buf, k) => { if (!buf) return true; const a = new Uint8Array(buf), b = keyBytes(k); return a.length === b.length && a.every((x, i) => x === b[i]); };
  let pushKey = null;
  async function callPush(body) { const { data, error } = await sb.functions.invoke("push", { body }); if (error) throw error; return data; }
  window.NL_PUSH = {
    supported: () => !isNative() && "serviceWorker" in navigator && "PushManager" in window && "Notification" in window,
    // iPhone/iPad in Safari: notifications only work once the app is on the Home Screen.
    needsHomeScreen: () => !isNative() && /iPhone|iPad|iPod/.test(navigator.userAgent) && !navigator.standalone && !("PushManager" in window),
    permission: () => ("Notification" in window ? Notification.permission : "unsupported"),
    async isOn() {
      if (!window.NL_PUSH.supported() || Notification.permission !== "granted") return false;
      try { const r = await navigator.serviceWorker.ready; return !!(await r.pushManager.getSubscription()); } catch (e) { return false; }
    },
    // Asks permission (only prompts the first time) and registers this device.
    async enable() {
      const perm = Notification.permission === "granted" ? "granted" : await Notification.requestPermission();
      if (perm !== "granted") return perm;
      if (!pushKey) { const d = await callPush({ action: "key" }); if (!d || !d.key) throw new Error("no_key"); pushKey = d.key; }
      const reg = await navigator.serviceWorker.ready;
      let sub = await reg.pushManager.getSubscription();
      if (sub && !sameKey(sub.options && sub.options.applicationServerKey, pushKey)) { await sub.unsubscribe(); sub = null; }
      if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(pushKey) });
      const j = sub.toJSON();
      const { error } = await sb.rpc("save_push_sub", { p_endpoint: j.endpoint, p_p256dh: j.keys.p256dh, p_auth: j.keys.auth, p_platform: "web" });
      if (error) throw mapErr(error);
      return "granted";
    },
    async disable(localOnly) {
      try {
        if (!("serviceWorker" in navigator)) return;
        const reg = await navigator.serviceWorker.getRegistration("/"); const s = reg && await reg.pushManager.getSubscription();
        if (s) { if (!localOnly) await sb.from("push_subs").delete().eq("endpoint", s.endpoint); await s.unsubscribe(); }
      } catch (e) {}
    },
    test: () => callPush({ action: "test" }),
    notifyPost: (col, id) => callPush({ action: "post", col, id }),
    alertLeaders: (kind, ref) => callPush({ action: "alert", kind, ref })
  };
  if (!isNative() && "serviceWorker" in navigator) {
    navigator.serviceWorker.register("sw.js").catch(() => {});
    navigator.serviceWorker.addEventListener("message", e => { if (e.data && e.data.nav) { const u = new URL(e.data.nav); if (u.hash && u.hash !== location.hash) location.hash = u.hash; } });
  }

  window.NL_ACCOUNT = {
    email: () => session && session.user.email,
    kind: () => profile && profile.kind,
    name: () => profile && profile.name,
    async setName(n) { await sb.rpc("set_my_name", { new_name: n }); profile.name = n.trim(); LS.set("name", profile.name); },
    signOut: async () => { await window.NL_PUSH.disable(); return sb.auth.signOut(); },
    async deleteAccount() { try { await sb.from("docs").delete().eq("collection", "comments").eq("id", session.user.id); } catch (e) {} const { data, error } = await sb.rpc("delete_my_account"); if (error) throw mapErr(error); if (data === "ok") { try { localStorage.removeItem("nl.name"); } catch (e) {} await window.NL_PUSH.disable(true); await sb.auth.signOut(); } return data; }
  };
  window.NL_SITE_URL = siteUrl;

  /* ---------- start up ---------- */
  let booted = false;
  async function boot() {
    const s = (await sb.auth.getSession()).data.session;
    session = s;
    if (!session) { joinScreen(); return; }
    const saved = !booted && NLC.get("profile");
    if (saved && saved.role && saved.role !== "pending") {
      // Open straight away with who you were last time; double-check with the server in the background
      profile = saved; hideGate(); booted = true; resolveReady(true);
      sb.rpc("my_profile").then(({ data, error }) => {
        if (error) return;
        const p = (data && data[0]) || null;
        if (!p || p.role !== saved.role) { NLC.set("profile", null); location.reload(); return; }
        profile = p; NLC.set("profile", p);
      });
      return;
    }
    const { data, error } = await sb.rpc("my_profile");
    if (error) { joinScreen("Couldn't load your account. Check your internet and try again."); return; }
    profile = (data && data[0]) || null;
    const anon = !!session.user.is_anonymous || !session.user.email;
    if (!profile || profile.role === "pending") { if (anon) joinScreen(); else pendingScreen(); return; }
    NLC.set("profile", profile);
    hideGate();
    if (!booted) { booted = true; resolveReady(true); }
  }

  function start() {
    if (!CFG.supabaseUrl || !CFG.supabaseAnonKey || !window.supabase) { setupScreen(); resolveReady(false); return; }
    sb = window.supabase.createClient(CFG.supabaseUrl, CFG.supabaseAnonKey, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false } });
    let lastUser = null;
    sb.auth.onAuthStateChange((event, s) => {
      const uid = s && s.user && s.user.id;
      // Once inside the app, signing out (or switching account) reloads to the welcome screen.
      if (event === "SIGNED_OUT" || (uid && lastUser && uid !== lastUser)) NLC.clear();
      if (booted && (event === "SIGNED_OUT" || (uid && lastUser && uid !== lastUser))) { location.replace(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform() ? location.pathname : siteUrl()); return; }
      lastUser = uid || lastUser;
    });
    boot();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
