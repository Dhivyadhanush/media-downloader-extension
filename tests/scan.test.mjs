import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import vm from "node:vm";

const popupScript = await readFile(new URL("../popup.js", import.meta.url), "utf8");

function scanPage({ media = [], links = [] } = {}) {
  const scanButton = { addEventListener() {} };
  const statusText = { classList: { toggle() {} } };
  const results = { replaceChildren() {} };
  const document = {
    baseURI: "https://example.test/page",
    getElementById(id) {
      return {
        scan: scanButton,
        status: statusText,
        results
      }[id];
    },
    querySelectorAll(selector) {
      if (selector === "video, audio") return media;
      if (selector === "a[href]") return links;
      return [];
    }
  };
  const context = vm.createContext({ document, URL });
  vm.runInContext(popupScript, context);
  return context.scanCurrentPage();
}

test("finds direct media sources and deduplicates the same URL", () => {
  const video = {
    currentSrc: "https://cdn.example.test/clip.mp4?token=abc",
    mediaKeys: null,
    getAttribute: () => null,
    querySelectorAll: () => [{
      getAttribute: name => name === "src"
        ? "https://cdn.example.test/clip.mp4?token=abc"
        : "video/mp4"
    }]
  };

  const candidates = scanPage({ media: [video] });
  assert.equal(candidates.length, 1);
  assert.equal(candidates[0].format, "MP4");
  assert.equal(candidates[0].host, "cdn.example.test");
});

test("skips streaming manifests, segments, and blob URLs", () => {
  const media = [
    { currentSrc: "https://cdn.example.test/index.m3u8", mediaKeys: null, getAttribute: () => null, querySelectorAll: () => [] },
    { currentSrc: "https://cdn.example.test/chunk.m4s", mediaKeys: null, getAttribute: () => null, querySelectorAll: () => [] },
    { currentSrc: "blob:https://example.test/id", mediaKeys: null, getAttribute: () => null, querySelectorAll: () => [] }
  ];

  assert.equal(scanPage({ media }).length, 0);
});

test("skips elements with media keys and accepts direct media links", () => {
  const encrypted = {
    currentSrc: "https://cdn.example.test/locked.mp4",
    mediaKeys: {},
    getAttribute: () => null,
    querySelectorAll: () => []
  };
  const link = {
    href: "https://cdn.example.test/song.mp3",
    getAttribute: () => ""
  };

  const candidates = scanPage({ media: [encrypted], links: [link] });
  assert.equal(candidates.length, 1);
  assert.equal(candidates[0].format, "MP3");
});

test("recognizes YouTube domains without matching unrelated lookalikes", () => {
  const context = vm.createContext({
    document: {
      baseURI: "https://example.test/",
      getElementById: () => ({ addEventListener() {}, classList: { toggle() {} }, replaceChildren() {} }),
      querySelectorAll: () => []
    },
    URL
  });
  vm.runInContext(popupScript, context);

  assert.equal(context.isYoutubePage("https://www.youtube.com/watch?v=abc"), true);
  assert.equal(context.isYoutubePage("https://youtu.be/abc"), true);
  assert.equal(context.isYoutubePage("https://notyoutube.com/video"), false);
});
