"use strict";

const fs = require("fs");
const path = require("path");
const AdmZip = require("adm-zip");
const plist = require("plist");

/**
 * Extract App Store–style metadata from a signed or unsigned .ipa (zip).
 * Returns null fields when Info.plist is missing (still allows hosting the blob).
 */
function parseIpa(filePath) {
  const zip = new AdmZip(filePath);
  const entries = zip.getEntries();
  const infoEntry = entries.find((e) => {
    const n = e.entryName.replace(/\\/g, "/");
    return /^Payload\/[^/]+\.app\/Info\.plist$/i.test(n) && !e.isDirectory;
  });

  const meta = {
    bundleId: "app.airshare.unknown",
    title: path.basename(filePath, ".ipa") || "AirShare Drop",
    version: "1.0",
    build: "1",
    hasPlist: false,
  };

  if (!infoEntry) return meta;

  try {
    const parsed = plist.parse(infoEntry.getData().toString("utf8"));
    meta.hasPlist = true;
    meta.bundleId = String(parsed.CFBundleIdentifier || meta.bundleId);
    meta.title = String(
      parsed.CFBundleDisplayName || parsed.CFBundleName || meta.title
    );
    meta.version = String(parsed.CFBundleShortVersionString || meta.version);
    meta.build = String(parsed.CFBundleVersion || meta.build);
  } catch {
    // Binary plists sometimes fail string parse — try Buffer path via plist lib.
    try {
      const parsed = plist.parse(infoEntry.getData());
      meta.hasPlist = true;
      meta.bundleId = String(parsed.CFBundleIdentifier || meta.bundleId);
      meta.title = String(
        parsed.CFBundleDisplayName || parsed.CFBundleName || meta.title
      );
      meta.version = String(parsed.CFBundleShortVersionString || meta.version);
      meta.build = String(parsed.CFBundleVersion || meta.build);
    } catch {
      /* keep defaults */
    }
  }

  return meta;
}

/**
 * Apple OTA install manifest (software-package).
 * Must be served over HTTPS for Safari / installd.
 */
function buildManifest({ ipaUrl, bundleId, title, version }) {
  const doc = {
    items: [
      {
        assets: [
          {
            kind: "software-package",
            url: ipaUrl,
          },
        ],
        metadata: {
          "bundle-identifier": bundleId,
          "bundle-version": version,
          kind: "software",
          title,
        },
      },
    ],
  };
  return plist.build(doc);
}

function itmsServicesUrl(manifestHttpsUrl) {
  return `itms-services://?action=download-manifest&url=${encodeURIComponent(
    manifestHttpsUrl
  )}`;
}

function ensureDir(dir) {
  fs.mkdirSync(dir, { recursive: true });
}

module.exports = {
  parseIpa,
  buildManifest,
  itmsServicesUrl,
  ensureDir,
};
