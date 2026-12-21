(function () {
  var menu = document.querySelector(".menu");
  var header = document.querySelector(".site-header");
  function closeMenu() { menu.setAttribute("aria-expanded", "false"); }
  menu.addEventListener("click", function () {
    menu.setAttribute("aria-expanded", menu.getAttribute("aria-expanded") !== "true");
  });
  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape" && menu.getAttribute("aria-expanded") === "true") {
      closeMenu();
      menu.focus();
    }
  });
  document.addEventListener("click", function (event) {
    if (!menu.contains(event.target)) closeMenu();
  });
  header.addEventListener("focusout", function (event) {
    if (!header.contains(event.relatedTarget)) closeMenu();
  });

  var picker = document.querySelector(".theme-picker");
  if (picker) {
    var choices = Array.from(picker.querySelectorAll("a"));
    var preview = document.querySelector(".theme-layout .preview");
    var caption = document.querySelector(".theme-layout figcaption");
    function showTheme() {
      var active = choices.find(function (item) {
        return location.hash === "#" + item.dataset.theme;
      }) || choices[0];
      choices.forEach(function (item) { item.removeAttribute("aria-current"); });
      active.setAttribute("aria-current", "true");
      var label = active.textContent.trim();
      preview.href = active.dataset.image;
      preview.firstElementChild.src = active.dataset.image;
      preview.firstElementChild.alt = "OffPrism with the " + label + " theme";
      caption.querySelector("strong").textContent = label;
      caption.querySelector("span").textContent = active.dataset.description;
    }
    choices.forEach(function (item) {
      item.dataset.image = item.href;
      item.href = "#" + item.dataset.theme;
    });
    window.addEventListener("hashchange", showTheme);
    showTheme();
  }


  var topics = document.querySelector(".topics");
  if (topics) {
    var cards = Array.from(document.querySelectorAll(".news-card"));
    var latest = document.getElementById("latest");
    var posts = document.getElementById("posts");
    topics.hidden = false;
    topics.addEventListener("click", function (event) {
      var selected = event.target.closest("button");
      if (!selected) return;
      var topic = selected.textContent;
      topics.querySelectorAll("button").forEach(function (button) {
        button.setAttribute("aria-pressed", button === selected);
      });
      var matching = cards.filter(function (card) {
        return topic === "All" || card.dataset.topics.split(" ").includes(topic);
      });
      latest.querySelector("div").replaceChildren(...matching.slice(0, 1));
      posts.querySelector(".news-grid").replaceChildren(...matching.slice(1));
      latest.hidden = !matching.length;
      posts.hidden = matching.length < 2;
      posts.querySelector("h2").textContent = topic === "All" ? "All Posts" : "Earlier Posts";
    });
  }

  // Keep the original file link available for new tabs and no-script browsers.
  document.querySelectorAll("a.preview").forEach(function (link) {
    link.addEventListener("click", function (event) {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      var viewer = document.createElement("dialog");
      if (!viewer.showModal) return;
      event.preventDefault();
      viewer.className = "image-viewer";
      viewer.setAttribute("aria-label", link.querySelector("img").alt);
      var close = document.createElement("button");
      close.className = "btn btn-primary btn-sm";
      close.textContent = "Close ×";
      var image = link.querySelector("img").cloneNode();
      image.loading = "eager";
      viewer.append(close, image);
      viewer.addEventListener("click", function () { viewer.close(); });
      viewer.addEventListener("close", function () { viewer.remove(); });
      document.body.append(viewer);
      viewer.showModal();
    });
  });

  // Keep the platform picker available even when the OS is known.
  function detectPlatform() {
    var ua = navigator.userAgent;
    var platform = (navigator.userAgentData && navigator.userAgentData.platform) || navigator.platform || "";
    if (/Android|iPhone|iPad|iPod/i.test(ua) || (/Mac/i.test(platform) && navigator.maxTouchPoints > 1)) return "";
    if (/Win/i.test(platform) || /Windows/i.test(ua)) return "windows";
    if (/Mac/i.test(platform) || /Mac OS/i.test(ua)) return "macos";
    if (/Linux/i.test(platform) || /Linux/i.test(ua)) return "linux";
    return "";
  }

  function followLegacyLink() {
    if (!/^#(windows(-arm)?|macos|linux)$/.test(location.hash)) return;
    var legacy = location.hash.slice(1).replace("-arm", "");
    location.replace("/download/" + legacy + "/" + location.search + location.hash);
  }
  if (document.getElementById("platforms")) {
    window.addEventListener("hashchange", followLegacyLink);
    followLegacyLink();
  }

  var platform = detectPlatform();
  if (platform) {
    document.querySelectorAll('a[href="/download/"]:not([data-all-platforms])').forEach(function (link) {
      link.href = "/download/" + platform + "/";
    });
  }

  var links = document.querySelectorAll("[data-asset]");
  if (!links.length) return;

  var patterns = {
    "win-setup": /^OffPrism-Windows-MSVC-Setup-.*\.exe$/,
    "win-portable": /^OffPrism-Windows-MSVC-Portable-.*\.zip$/,
    "winarm-setup": /^OffPrism-Windows-MSVC-arm64-Setup-.*\.exe$/,
    "winarm-portable": /^OffPrism-Windows-MSVC-arm64-Portable-.*\.zip$/,
    "linux-appimage": /^OffPrism-Linux-x86_64\.AppImage$/,
    "linux-portable": /^OffPrism-Linux-Qt6-Portable-.*\.tar\.gz$/,
    "mac-dmg": /^OffPrism-macOS-.*\.dmg$/,
    "mac-zip": /^OffPrism-macOS-.*\.zip$/,
    "source": /^OffPrism-\d.*\.tar\.gz$/
  };

  fetch("https://api.github.com/repos/offprism/launcher/releases/latest")
    .then(function (response) {
      if (!response.ok) throw new Error("Release unavailable");
      return response.json();
    })
    .then(function (release) {
      var assets = release.assets || [];
      links.forEach(function (link) {
        var pattern = patterns[link.dataset.asset];
        var file = assets.find(function (asset) { return pattern.test(asset.name); });
        if (!file) {
          link.href = release.html_url;
          link.title = "Check available files on GitHub";
          return;
        }
        link.href = file.browser_download_url;
        link.title = file.name + " (" + (file.size / 1048576).toFixed(1) + " MiB)";
      });
      var version = document.querySelector("[data-version]");
      if (version) {
        version.href = release.html_url;
        version.textContent = release.name || release.tag_name;
      }
    })
    .catch(function () { /* Keep the bundled release links. */ });
})();
