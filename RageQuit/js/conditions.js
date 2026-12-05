/** RotMG-flavored status conditions */

export const CONDITIONS = {
  slow: {
    id: "slow",
    label: "Slow",
    color: "#81d4fa",
    desc: "Move speed cut",
  },
  bleed: {
    id: "bleed",
    label: "Bleed",
    color: "#ef5350",
    desc: "Damage over time",
  },
  quiet: {
    id: "quiet",
    label: "Quiet",
    color: "#ce93d8",
    desc: "Abilities blocked",
  },
  inspired: {
    id: "inspired",
    label: "Inspired",
    color: "#ffd54f",
    desc: "Bonus ATT from level-up",
  },
  armored: {
    id: "armored",
    label: "Armored",
    color: "#90caf9",
    desc: "Brief DEF boost after shield",
  },
};

export function applyCondition(target, id, durationMs, now, power = 1) {
  if (!target.conditions) target.conditions = [];
  const existing = target.conditions.find((c) => c.id === id);
  if (existing) {
    existing.until = Math.max(existing.until, now + durationMs);
    existing.power = Math.max(existing.power, power);
    return;
  }
  target.conditions.push({ id, until: now + durationMs, power });
}

export function pruneConditions(target, now) {
  if (!target.conditions) return;
  target.conditions = target.conditions.filter((c) => c.until > now);
}

export function hasCondition(target, id, now) {
  pruneConditions(target, now);
  return !!target.conditions?.some((c) => c.id === id);
}

export function conditionMoveMul(target, now) {
  return hasCondition(target, "slow", now) ? 0.55 : 1;
}

export function tickConditions(target, now, dt, onDot) {
  pruneConditions(target, now);
  if (!target.conditions) return;
  for (const c of target.conditions) {
    if (c.id === "bleed") {
      const dmg = 6 * c.power * dt;
      target.hp -= dmg;
      onDot?.(dmg);
    }
  }
  if (target.hp != null && target.hp <= 0 && target.alive !== undefined) {
    target.hp = 0;
    target.alive = false;
  }
}
