const scanButton = document.getElementById("scan");
const statusText = document.getElementById("status");
const results = document.getElementById("results");

function scanCurrentPage() {
  const supportedExtensions = new Set([
    "mp4", "m4v", "mov", "webm", "ogv",
    "mp3", "m4a", "aac", "wav", "flac", "ogg", "opus"
  ]);
  const streamingExtensions = new Set(["m3u", "m3u8", "mpd", "m4s", "ts", "ism"]);
  const found = new Map();

  function addCandidate(rawUrl, rawType, encrypted) {
    if (!rawUrl || encrypted) return;

    let url;
    try {
      url = new URL(rawUrl, document.baseURI);
    } catch {
      return;
    }
    if (url.protocol !== "https:" && url.protocol !== "http:") return;

    const path = url.pathname.toLowerCase();
    const extension = path.match(/\.([a-z0-9]+)$/)?.[1] || "";
    const type = (rawType || "").split(";")[0].trim().toLowerCase();
    const isManifest = streamingExtensions.has(extension) ||
      /mpegurl|dash\+xml|smoothstreaming/i.test(type);
    if (isManifest) return;

    const knownMime = /^(audio|video)\//.test(type) &&
      !/mpegurl|dash\+xml/i.test(type);
    if (!supportedExtensions.has(extension) && !knownMime) return;

    const filenamePart = path.split("/").filter(Boolean).pop();
    let filename = filenamePart || `media.${extension || "bin"}`;
    try {
      filename = decodeURIComponent(filename);
    } catch {
      // Keep the URL-encoded name if it contains malformed escapes.
    }
    filename = filename.replace(/[<>:"/\\|?*\u0000-\u001f]/g, "_").slice(0, 180);
    const format = extension || type.split("/")[1] || "media";
    found.set(url.href, {
      url: url.href,
      filename,
      format: format.toUpperCase(),
      host: url.host
    });
  }

  for (const element of document.querySelectorAll("video, audio")) {
    // Do not attempt to handle Encrypted Media Extensions content.
    if (element.mediaKeys) continue;

    const sources = [
      { url: element.currentSrc, type: element.getAttribute("type") || "" },
      { url: element.getAttribute("src"), type: element.getAttribute("type") || "" },
      ...Array.from(element.querySelectorAll("source"), source => ({
        url: source.getAttribute("src"),
        type: source.getAttribute("type") || ""
      }))
    ];
    for (const source of sources) {
      addCandidate(source.url, source.type, Boolean(element.mediaKeys));
    }
  }

  for (const link of document.querySelectorAll("a[href]")) {
    addCandidate(link.href, link.getAttribute("type") || "", false);
  }

  return Array.from(found.values());
}

function setStatus(message, isError = false) {
  statusText.textContent = message;
  statusText.classList.toggle("error", isError);
}

function isYoutubePage(url) {
  try {
    const hostname = new URL(url).hostname.toLowerCase();
    return hostname === "youtu.be" ||
      hostname === "youtube.com" ||
      hostname.endsWith(".youtube.com") ||
      hostname === "youtube-nocookie.com" ||
      hostname.endsWith(".youtube-nocookie.com");
  } catch {
    return false;
  }
}

function renderYoutubeHelp() {
  results.replaceChildren();

  const card = document.createElement("article");
  card.className = "media-card";

  const title = document.createElement("div");
  title.className = "media-title";
  title.textContent = "YouTube streams aren’t supported";

  const message = document.createElement("div");
  message.className = "media-meta";
  message.style.whiteSpace = "normal";
  message.textContent =
    "For your own uploads, open YouTube Studio → Content → ⋮ → Download.";

  const studioButton = document.createElement("button");
  studioButton.className = "download-button";
  studioButton.type = "button";
  studioButton.textContent = "Open YouTube Studio";
  studioButton.addEventListener("click", () => {
    browser.tabs.create({ url: "https://studio.youtube.com" });
  });

  card.append(title, message, studioButton);
  results.append(card);
}

function renderCandidates(candidates) {
  results.replaceChildren();
  if (candidates.length === 0) {
    const empty = document.createElement("div");
    empty.className = "empty";
    empty.textContent = "No directly downloadable media files found on this page.";
    results.append(empty);
    return;
  }

  for (const candidate of candidates) {
    const card = document.createElement("article");
    card.className = "media-card";

    const title = document.createElement("div");
    title.className = "media-title";
    title.textContent = candidate.filename;

    const meta = document.createElement("div");
    meta.className = "media-meta";
    meta.textContent = `${candidate.format} · ${candidate.host}`;

    const button = document.createElement("button");
    button.className = "download-button";
    button.type = "button";
    button.textContent = `Download ${candidate.format}`;
    button.addEventListener("click", () => downloadCandidate(candidate, button));

    card.append(title, meta, button);
    results.append(card);
  }
}

async function downloadCandidate(candidate, button) {
  button.disabled = true;
  button.textContent = "Starting download…";
  try {
    await browser.downloads.download({
      url: candidate.url,
      filename: candidate.filename,
      saveAs: true,
      conflictAction: "uniquify"
    });
    button.textContent = "Download started";
  } catch (error) {
    button.disabled = false;
    button.textContent = `Download ${candidate.format}`;
    setStatus(error.message || "The browser could not start this download.", true);
  }
}

scanButton.addEventListener("click", async () => {
  scanButton.disabled = true;
  results.replaceChildren();
  setStatus("Checking the active page…");

  try {
    const [tab] = await browser.tabs.query({ active: true, currentWindow: true });
    if (!tab?.id || !/^https?:/.test(tab.url || "")) {
      throw new Error("Open a regular website tab and try again.");
    }
    if (isYoutubePage(tab.url)) {
      renderYoutubeHelp();
      setStatus("This extension does not download YouTube streams.");
      return;
    }
    const [execution] = await browser.scripting.executeScript({
      target: { tabId: tab.id },
      func: scanCurrentPage
    });
    const candidates = execution?.result || [];
    renderCandidates(candidates || []);
    setStatus(
      candidates?.length
        ? `${candidates.length} direct media file${candidates.length === 1 ? "" : "s"} found.`
        : "No supported direct media files found."
    );
  } catch (error) {
    setStatus(error.message || "Could not inspect this page.", true);
  } finally {
    scanButton.disabled = false;
  }
});
