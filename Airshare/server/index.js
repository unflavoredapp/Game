"use strict";

require("dotenv").config();

const fs = require("fs");
const path = require("path");
const express = require("express");
const multer = require("multer");
const QRCode = require("qrcode");
const { Store } = require("./store");
const { parseIpa, buildManifest, itmsServicesUrl } = require("./ota");

const PORT = Number(process.env.PORT || 3050);
const HOST = process.env.HOST || "0.0.0.0";
const DATA_DIR = process.env.AIRSHARE_DATA || path.join(__dirname, "..", "data");
const PUBLIC_BASE = (process.env.AIRSHARE_PUBLIC_BASE || "").replace(/\/$/, "");
const MAX_MB = Number(process.env.AIRSHARE_MAX_MB || 500);

const store = new Store(DATA_DIR);
const publicDir = path.join(__dirname, "..", "public");

fs.mkdirSync(store.dropsDir, { recursive: true });

const upload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, store.dropsDir),
    filename: (_req, file, cb) => {
      const safe = String(file.originalname || "drop.ipa")
        .replace(/[^\w.\-]+/g, "_")
        .slice(0, 80);
      cb(null, `tmp-${Date.now()}-${safe}`);
    },
  }),
  limits: { fileSize: MAX_MB * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const ok =
      /\.ipa$/i.test(file.originalname || "") ||
      file.mimetype === "application/octet-stream" ||
      file.mimetype === "application/zip" ||
      file.mimetype === "application/x-ios-app";
    cb(ok ? null : new Error("Only .ipa files are accepted"), ok);
  },
});

const app = express();
app.disable("x-powered-by");
app.use(express.json({ limit: "256kb" }));
app.use(express.static(publicDir, { maxAge: "1h", index: false }));

function publicOrigin(req) {
  if (PUBLIC_BASE) return PUBLIC_BASE;
  const proto = (req.get("x-forwarded-proto") || req.protocol || "http").split(
    ","
  )[0];
  const host = req.get("x-forwarded-host") || req.get("host");
  return `${proto}://${host}`;
}

function dropUrls(req, drop) {
  const origin = publicOrigin(req);
  const ipaUrl = `${origin}/d/${drop.id}/app.ipa`;
  const manifestUrl = `${origin}/d/${drop.id}/manifest.plist`;
  const pageUrl = `${origin}/drop/${drop.id}`;
  const installUrl = itmsServicesUrl(manifestUrl);
  return { origin, ipaUrl, manifestUrl, pageUrl, installUrl };
}

app.get("/health", (_req, res) => {
  res.json({
    ok: true,
    service: "airshare",
    drops: store.listDrops(1000).length,
    httpsHint:
      "Real Safari OTA needs HTTPS — set AIRSHARE_PUBLIC_BASE to your https origin",
  });
});

app.get("/api/catalog", (_req, res) => {
  res.json({ ok: true, achievements: require("./achievements").catalogPublic() });
});

app.get("/api/me", (req, res) => {
  const player = store.getOrCreatePlayer(
    req.get("X-AirShare-Player") || req.query.player,
    req.query.callsign
  );
  res.json({ ok: true, player: store.playerView(player) });
});

app.post("/api/me/callsign", (req, res) => {
  const { player, unlocked } = store.setCallsign(
    req.get("X-AirShare-Player") || req.body?.playerId,
    req.body?.callsign
  );
  res.json({ ok: true, player: store.playerView(player), unlocked });
});

app.get("/api/drops", (_req, res) => {
  const drops = store.listDrops(60).map((d) => ({
    id: d.id,
    title: d.title,
    bundleId: d.bundleId,
    version: d.version,
    bytes: d.bytes,
    createdAt: d.createdAt,
    installTaps: d.installTaps,
  }));
  res.json({ ok: true, drops });
});

app.post("/api/upload", (req, res) => {
  upload.single("ipa")(req, res, (err) => {
    if (err) {
      return res.status(400).json({ ok: false, error: err.message || "upload failed" });
    }
    if (!req.file) {
      return res.status(400).json({ ok: false, error: "ipa file required" });
    }

    const tmpPath = req.file.path;
    let meta;
    try {
      meta = parseIpa(tmpPath);
    } catch (e) {
      try {
        fs.unlinkSync(tmpPath);
      } catch {
        /* ignore */
      }
      return res.status(400).json({ ok: false, error: `bad ipa: ${e.message}` });
    }

    const playerId = req.get("X-AirShare-Player") || req.body?.playerId;
    const callsign = req.body?.callsign;
    const { drop, player, unlocked } = store.addDrop({
      playerId,
      callsign,
      meta,
      bytes: req.file.size,
      filename: req.file.originalname,
    });

    const finalPath = path.join(store.dropsDir, `${drop.id}.ipa`);
    fs.renameSync(tmpPath, finalPath);

    const urls = dropUrls(req, drop);
    return res.status(201).json({
      ok: true,
      drop: {
        ...drop,
        ...urls,
        httpsReady: urls.origin.startsWith("https://"),
      },
      player: store.playerView(player),
      unlocked,
    });
  });
});

app.get("/d/:id/app.ipa", (req, res) => {
  const file = store.dropPath(req.params.id);
  const drop = store.getDrop(req.params.id);
  if (!file || !drop) return res.status(404).send("not found");
  res.setHeader("Content-Type", "application/octet-stream");
  res.setHeader(
    "Content-Disposition",
    `attachment; filename="${(drop.title || "app").replace(/"/g, "")}.ipa"`
  );
  res.sendFile(file);
});

app.get("/d/:id/manifest.plist", (req, res) => {
  const drop = store.getDrop(req.params.id);
  if (!drop) return res.status(404).send("not found");
  const { ipaUrl } = dropUrls(req, drop);
  const xml = buildManifest({
    ipaUrl,
    bundleId: drop.bundleId,
    title: drop.title,
    version: drop.version,
  });
  res.setHeader("Content-Type", "application/xml");
  res.send(xml);
});

app.get("/api/drops/:id", (req, res) => {
  const drop = store.getDrop(req.params.id);
  if (!drop) return res.status(404).json({ ok: false, error: "not found" });
  const urls = dropUrls(req, drop);
  res.json({
    ok: true,
    drop: {
      ...drop,
      ...urls,
      httpsReady: urls.origin.startsWith("https://"),
    },
  });
});

app.get("/d/:id/qr.png", async (req, res) => {
  const drop = store.getDrop(req.params.id);
  if (!drop) return res.status(404).send("not found");
  const { pageUrl } = dropUrls(req, drop);
  try {
    const png = await QRCode.toBuffer(pageUrl, {
      type: "png",
      width: 320,
      margin: 1,
      errorCorrectionLevel: "M",
    });
    res.setHeader("Content-Type", "image/png");
    res.setHeader("Cache-Control", "public, max-age=300");
    res.send(png);
  } catch (err) {
    res.status(500).send(String(err.message || err));
  }
});

app.post("/api/drops/:id/install-tap", (req, res) => {
  const result = store.recordInstallTap(
    req.params.id,
    req.get("X-AirShare-Player") || req.body?.playerId
  );
  if (!result) return res.status(404).json({ ok: false, error: "not found" });
  res.json({
    ok: true,
    drop: result.drop,
    player: store.playerView(result.player),
    unlocked: result.unlocked,
  });
});

app.delete("/api/drops/:id", (req, res) => {
  const ok = store.deleteDrop(
    req.params.id,
    req.get("X-AirShare-Player") || req.body?.playerId
  );
  if (!ok) return res.status(404).json({ ok: false, error: "not found" });
  res.json({ ok: true });
});

app.get(["/", "/drop/:id"], (_req, res) => {
  res.sendFile(path.join(publicDir, "index.html"));
});

app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ ok: false, error: err.message || "error" });
});

if (require.main === module) {
  app.listen(PORT, HOST, () => {
    console.log(`AirShare listening on http://${HOST}:${PORT}`);
    if (!PUBLIC_BASE) {
      console.log(
        "Tip: set AIRSHARE_PUBLIC_BASE=https://your.host for real Safari OTA"
      );
    }
  });
}

module.exports = { app, store, publicOrigin };
