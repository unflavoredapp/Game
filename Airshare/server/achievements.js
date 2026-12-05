"use strict";

/** Achievement catalog — unlock conditions evaluated against player stats. */
const CATALOG = [
  {
    id: "first_upload",
    title: "Payload Armed",
    blurb: "Upload your first IPA to AirShare.",
    xp: 100,
    icon: "▲",
    test: (s) => s.uploads >= 1,
  },
  {
    id: "first_manifest",
    title: "Manifest Writer",
    blurb: "Generate a real OTA install manifest.",
    xp: 120,
    icon: "☰",
    test: (s) => s.manifests >= 1,
  },
  {
    id: "first_install_tap",
    title: "Home Screen Drop",
    blurb: "Tap an itms-services install link (Safari).",
    xp: 200,
    icon: "◆",
    test: (s) => s.installTaps >= 1,
  },
  {
    id: "triple_drop",
    title: "Triple Drop",
    blurb: "Arm three payloads.",
    xp: 180,
    icon: "◈",
    test: (s) => s.uploads >= 3,
  },
  {
    id: "heavyweight",
    title: "Heavyweight",
    blurb: "Upload an IPA over 50 MB.",
    xp: 150,
    icon: "⬤",
    test: (s) => s.maxBytes >= 50 * 1024 * 1024,
  },
  {
    id: "courier_5",
    title: "Courier V",
    blurb: "Five install taps logged.",
    xp: 250,
    icon: "★",
    test: (s) => s.installTaps >= 5,
  },
  {
    id: "library_8",
    title: "Armory",
    blurb: "Keep eight live drops in the hangar.",
    xp: 220,
    icon: "▦",
    test: (s) => s.liveDrops >= 8,
  },
  {
    id: "night_ops",
    title: "Night Ops",
    blurb: "Complete a drop between 00:00 and 05:00 local.",
    xp: 90,
    icon: "☾",
    test: (s) => s.nightOps >= 1,
  },
  {
    id: "callsign",
    title: "Callsign Locked",
    blurb: "Set your AirShare callsign.",
    xp: 40,
    icon: "◎",
    test: (s) => Boolean(s.callsign),
  },
  {
    id: "level_5",
    title: "AirShare Clearance",
    blurb: "Reach courier level 5.",
    xp: 300,
    icon: "✧",
    test: (s) => s.level >= 5,
  },
];

function levelFromXp(xp) {
  // Soft curve: L1 at 0, then ~150, 350, 600, 900…
  let level = 1;
  let need = 150;
  let rem = Math.max(0, xp);
  while (rem >= need) {
    rem -= need;
    level += 1;
    need = Math.floor(need * 1.22 + 40);
  }
  return { level, into: rem, next: need };
}

function evaluate(stats, alreadyUnlocked = []) {
  const unlocked = new Set(alreadyUnlocked);
  const newly = [];
  for (const a of CATALOG) {
    if (unlocked.has(a.id)) continue;
    if (a.test(stats)) newly.push(a);
  }
  return newly;
}

function catalogPublic() {
  return CATALOG.map(({ id, title, blurb, xp, icon }) => ({
    id,
    title,
    blurb,
    xp,
    icon,
  }));
}

module.exports = {
  CATALOG,
  levelFromXp,
  evaluate,
  catalogPublic,
};
