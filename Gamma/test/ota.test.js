"use strict";

const { describe, it, before, after } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const os = require("os");
const http = require("http");
const AdmZip = require("adm-zip");
const plist = require("plist");
const { parseIpa, buildManifest, itmsServicesUrl } = require("../server/ota");

function makeFakeIpa(dir) {
  const zip = new AdmZip();
  const info = {
    CFBundleIdentifier: "app.gamma.test",
    CFBundleDisplayName: "GammaTest",
    CFBundleName: "GammaTest",
    CFBundleShortVersionString: "2.4",
    CFBundleVersion: "42",
  };
  zip.addFile(
    "Payload/GammaTest.app/Info.plist",
    Buffer.from(plist.build(info), "utf8")
  );
  zip.addFile("Payload/GammaTest.app/PkgInfo", Buffer.from("APPL????"));
  const out = path.join(dir, "GammaTest.ipa");
  zip.writeZip(out);
  return out;
}

describe("ota helpers", () => {
  let tmp;
  let ipa;

  before(() => {
    tmp = fs.mkdtempSync(path.join(os.tmpdir(), "gamma-"));
    ipa = makeFakeIpa(tmp);
  });

  after(() => {
    fs.rmSync(tmp, { recursive: true, force: true });
  });

  it("parses Info.plist from IPA", () => {
    const meta = parseIpa(ipa);
    assert.equal(meta.bundleId, "app.gamma.test");
    assert.equal(meta.title, "GammaTest");
    assert.equal(meta.version, "2.4");
    assert.equal(meta.hasPlist, true);
  });

  it("builds Apple OTA manifest", () => {
    const xml = buildManifest({
      ipaUrl: "https://gamma.example/d/abc/app.ipa",
      bundleId: "app.gamma.test",
      title: "GammaTest",
      version: "2.4",
    });
    assert.match(xml, /software-package/);
    assert.match(xml, /app\.gamma\.test/);
    assert.match(xml, /https:\/\/gamma\.example\/d\/abc\/app\.ipa/);
    const parsed = plist.parse(xml);
    assert.equal(parsed.items[0].metadata.title, "GammaTest");
  });

  it("builds itms-services URL", () => {
    const u = itmsServicesUrl("https://gamma.example/d/abc/manifest.plist");
    assert.ok(u.startsWith("itms-services://?action=download-manifest&url="));
    assert.match(u, /manifest\.plist/);
  });
});

describe("gamma HTTP", () => {
  let tmp;
  let server;
  let base;
  let ipa;

  before(async () => {
    tmp = fs.mkdtempSync(path.join(os.tmpdir(), "gamma-http-"));
    process.env.GAMMA_DATA = tmp;
    process.env.GAMMA_PUBLIC_BASE = "https://gamma.test";
    delete require.cache[require.resolve("../server/index")];
    delete require.cache[require.resolve("../server/store")];
    const { app } = require("../server/index");
    ipa = makeFakeIpa(tmp);
    await new Promise((resolve) => {
      server = http.createServer(app);
      server.listen(0, "127.0.0.1", () => {
        const { port } = server.address();
        base = `http://127.0.0.1:${port}`;
        resolve();
      });
    });
  });

  after(async () => {
    await new Promise((resolve) => server.close(resolve));
    fs.rmSync(tmp, { recursive: true, force: true });
  });

  it("health + upload + manifest", async () => {
    const health = await fetch(`${base}/health`).then((r) => r.json());
    assert.equal(health.ok, true);
    assert.equal(health.service, "gamma");

    const fd = new FormData();
    const buf = fs.readFileSync(ipa);
    fd.append("ipa", new Blob([buf]), "GammaTest.ipa");
    fd.append("callsign", "TESTPILOT");

    const up = await fetch(`${base}/api/upload`, {
      method: "POST",
      headers: { "X-Gamma-Player": "player-test-1" },
      body: fd,
    }).then((r) => r.json());

    assert.equal(up.ok, true);
    assert.equal(up.drop.bundleId, "app.gamma.test");
    assert.ok(up.drop.installUrl.startsWith("itms-services://"));
    assert.equal(up.drop.httpsReady, true);
    assert.ok(up.player.unlocked.includes("first_upload"));
    assert.ok(up.player.unlocked.includes("first_manifest"));

    const plistRes = await fetch(`${base}/d/${up.drop.id}/manifest.plist`);
    assert.equal(plistRes.status, 200);
    const xml = await plistRes.text();
    assert.match(xml, /https:\/\/gamma\.test\/d\//);

    const tap = await fetch(`${base}/api/drops/${up.drop.id}/install-tap`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Gamma-Player": "player-test-1",
      },
      body: "{}",
    }).then((r) => r.json());
    assert.equal(tap.ok, true);
    assert.ok(tap.player.unlocked.includes("first_install_tap"));
  });
});
