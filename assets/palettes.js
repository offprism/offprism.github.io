(() => {
  "use strict";
  const byId = id => document.getElementById(id);
  const repo = "offprism/offprism.github.io";
  const editor = "https://offprism.github.io/themes/editor/";
  // Same order as ThemeEditor::share in the launcher.
  const keys = ["Base","Window","AlternateBase","Button","Text","Highlight","HighlightedText","Link"];
  const labels = ["Background","Panels","Alternate rows","Buttons","Text","Selection","Selected text","Links"];
  const hex = /^#[0-9a-f]{6}$/i;
  function valid(p) {
    return Array.isArray(p) && p.length === 9 && typeof p[0] === "string" && p[0].length <= 40 &&
      p[0].trim() && /^[\p{L}\p{N} _.-]+$/u.test(p[0]) &&
      p.slice(1).every(c => typeof c === "string" && hex.test(c));
  }
  function parse(hash) {
    try {
      if (hash.length > 1200) return null;
      const palette = JSON.parse(decodeURIComponent(hash));
      return valid(palette) ? palette : null;
    } catch { return null; }
  }
  const link = p => editor + "#" + encodeURIComponent(JSON.stringify(p));

  function community() {
    const grid = byId("shared-themes");
    const more = byId("more-themes");
    const status = byId("gallery-status");
    const seen = new Set();
    let page = 1;
    function append(issue) {
      if (issue.pull_request || issue.state !== "open" || seen.has(issue.number) ||
          !Number.isSafeInteger(issue.number) || !issue.user?.login || typeof issue.body !== "string") return;
      const body = issue.body.trim();
      if (!body.startsWith(editor + "#")) return;
      const p = parse(body.slice(editor.length + 1));
      if (!p || issue.title !== "[Theme] " + p[0]) return;
      seen.add(issue.number);
      const card = document.createElement("article");
      const open = document.createElement("a");
      open.href = link(p);
      const strip = document.createElement("span");
      strip.className = "palette-strip";
      for (const i of [1,2,4,6,5]) {
        const color = document.createElement("i");
        color.style.backgroundColor = p[i];
        strip.append(color);
      }
      open.append(strip, p[0]);
      const author = document.createElement("a");
      author.href = "https://github.com/" + repo + "/issues/" + issue.number;
      author.textContent = "@" + issue.user.login + " ↗";
      card.append(open, author);
      grid.append(card);
    }
    async function load() {
      more.hidden = true;
      status.textContent = "Loading themes…";
      try {
        const response = await fetch("https://api.github.com/repos/" + repo + "/issues?state=open&per_page=100&page=" + page,
          {signal: AbortSignal.timeout(12000)});
        if (!response.ok) throw new Error();
        const issues = await response.json();
        issues.forEach(append);
        page++;
        more.textContent = "Load more";
        more.hidden = issues.length < 100;
        status.textContent = seen.size ? "" : more.hidden ? "No themes yet. Publish yours from the editor." : "No themes on this page.";
      } catch {
        status.textContent = "GitHub is unavailable or has limited requests. Try again later.";
        more.textContent = "Retry";
        more.hidden = false;
      }
    }
    more.onclick = load;
    load();
  }
  if (byId("shared-themes")) return community();

  const bases = {
    Midnight: "0e1520 192332 151e2b 2c3b4e e8eff8 88bfee 0a1626 9acaff",
    Onyx: "030303 0d0d0e 101011 1c1c1e e7e7e8 d4d4d7 101011 c5c5ca",
    Slate: "111418 1c2026 171b20 303741 edf1f6 a4c9f5 101d30 9acaff",
    Pine: "0e1b17 192923 14241e 2c443a e7f2e9 88d6aa 092718 92e3c9",
    Ember: "1a1615 2b2321 231d1b 443530 f7ece3 ffae77 341708 ffc497",
    Paper: "fffdf8 f2efe7 f7f5ef e5e2d9 252c30 225e73 ffffff 13576d"
  };
  const select = byId("palette-base");
  const name = byId("palette-name");
  const status = byId("editor-status");
  const sample = document.querySelector(".launcher-sample");
  const pairs = [];
  let original;
  function luminance(c) {
    const rgb = c.slice(1).match(/../g).map(s => parseInt(s,16)/255)
      .map(x => x <= .04045 ? x/12.92 : ((x+.055)/1.055)**2.4);
    return .2126*rgb[0] + .7152*rgb[1] + .0722*rgb[2];
  }
  function ratio(a,b) {
    const x = luminance(a), y = luminance(b);
    return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);
  }
  function read() {
    return [name.value.trim(), ...pairs.map(pair => pair.text.value)];
  }
  function render() {
    const p = read();
    byId("manual-link").hidden = true;
    byId("preview-name").textContent = p[0] || "Untitled";
    const ready = valid(p);
    for (const id of ["save-theme","copy-theme","publish-theme"]) byId(id).disabled = !ready;
    status.textContent = ready ? "" : "Use a name with letters, numbers, spaces, dots, underscores or hyphens and six-digit hex colors.";
    if (!ready) return;
    keys.forEach((key,i) => sample.style.setProperty("--" + key,p[i+1]));
    const low = [[5,1],[5,2],[5,3],[5,4],[7,6],[8,2]].filter(([a,b]) => ratio(p[a],p[b]) < 4.5);
    byId("contrast").textContent = low.length ? "Low contrast — " + low.map(([a,b]) => labels[a-1] + " on " + labels[b-1].toLowerCase()).join(", ") : "";
  }
  function apply(p) {
    name.value = p[0];
    pairs.forEach(({color,text},i) => { color.value = text.value = p[i+1]; });
    render();
  }
  function preset(key) {
    return [key,...bases[key].split(" ").map(c => "#" + c)];
  }
  for (const key of Object.keys(bases)) select.add(new Option(key,key));
  labels.forEach(label => {
    const wrap = document.createElement("div");
    const title = document.createElement("label");
    title.textContent = label;
    const color = document.createElement("input"), text = document.createElement("input");
    color.type = "color";
    color.setAttribute("aria-label",label + " picker");
    text.maxLength = 7;
    text.spellcheck = false;
    text.id = "hex-" + pairs.length;
    title.htmlFor = text.id;
    text.pattern = "#[0-9a-fA-F]{6}";
    text.required = true;
    color.oninput = () => { text.value = color.value; render(); };
    text.oninput = () => { if (hex.test(text.value)) color.value = text.value; render(); };
    pairs.push({color,text});
    wrap.append(title,color,text);
    byId("palette-fields").append(wrap);
  });
  name.oninput = render;
  select.onchange = () => {
    const next = select.value ? preset(select.value) : [...original];
    if (name.value && !Object.hasOwn(bases,name.value) && name.value !== original?.[0]) next[0] = name.value;
    apply(next);
  };
  byId("reset-theme").onclick = () => { select.value = original ? "" : "Midnight"; apply(original || preset("Midnight")); };
  function loadCopy(p) {
    original = p;
    if (!select.querySelector('option[value=""]')) select.add(new Option("Imported palette",""));
    select.value = "";
    apply(p);
  }
  function openLink() {
    const p = parse(location.hash.slice(1));
    if (p) loadCopy(p);
    else if (location.hash) status.textContent = "Invalid theme link. Check that you copied the full URL.";
  }
  apply(preset("Midnight"));
  openLink();
  window.addEventListener("hashchange",openLink);
  byId("read-theme").onclick = () => byId("palette-file").click();
  byId("palette-file").onchange = async event => {
    const file = event.target.files[0];
    event.target.value = "";
    if (!file) return;
    try {
      if (file.size > 65536) throw new Error();
      const obj = JSON.parse(await file.text());
      const p = [obj.name,...keys.map(k => obj.colors[k])];
      if (!valid(p)) throw new Error();
      loadCopy(p);
    } catch { status.textContent = "Choose a theme.json exported by the OffPrism editor."; }
  };
  byId("save-theme").onclick = () => {
    const p = read();
    if (!valid(p)) return;
    const colors = Object.fromEntries(keys.map((k,i) => [k,p[i+1]]));
    const rgb = p[1].slice(1).match(/../g).map(c => parseInt(c,16));
    Object.assign(colors,{WindowText:p[5],ButtonText:p[5],ToolTipText:p[5],ToolTipBase:p[4],
      BrightText: Math.max(...rgb)+Math.min(...rgb)<255 ? "#ff8989" : "#ad2424",fadeColor:p[2],fadeAmount:.45});
    const json = JSON.stringify({name:p[0],widgets:"Fusion",colors},null,2);
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([json],{type:"application/json"}));
    a.download = "theme.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href),30000);
    document.querySelector(".studio-help").open = true;
  };
  byId("copy-theme").onclick = async () => {
    const url = link(read());
    try {
      await navigator.clipboard.writeText(url);
      status.textContent = "Theme link copied.";
    } catch {
      const field = byId("manual-link");
      field.hidden = false;
      field.value = url;
      field.select();
      status.textContent = "Copy the selected link.";
    }
  };
  const dialog = byId("publish-dialog");
  byId("publish-theme").onclick = () => {
    const p = read();
    if (!valid(p)) return;
    const query = new URLSearchParams({title:"[Theme] " + p[0],body:link(p)});
    byId("submit-theme").href = "https://github.com/" + repo + "/issues/new?" + query;
    dialog.showModal();
  };
  byId("cancel-share").onclick = byId("submit-theme").onclick = () => dialog.close();
})();
