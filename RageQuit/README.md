# RAGEQUIT

RotMG-inspired **2D sprite** bullet-hell prototype.

## Play

```sh
cd RageQuit
python3 -m http.server 5173
```

Open [http://127.0.0.1:5173](http://127.0.0.1:5173).

## Controls

| Input | Action |
|------|--------|
| WASD / arrows | Move |
| Mouse hold | Shoot weapon |
| Space / Shift / E | Class ability (uses MP) |

## Flow

1. Pick a class (Knight, Archer, Wizard, Priest)
2. Spawn in the **Nexus**
3. Walk into the **portal** to open the Realm
4. Fight pirates, snakes, and gods (Medusa, Djinn, Ent, Ghost God)
5. Loot equipment + stat potions
6. Die → **RAGE QUIT** → fame screen → queue again

## Systems detail

| System | Behavior |
|--------|----------|
| Stats | ATT/DEF/SPD/DEX/VIT/WIS drive damage, mitigation, move, fire rate, HP/MP regen |
| Weapon vs ability | Mouse fires weapon; Space/Shift/E spends MP on class ability |
| Conditions | Slow, Bleed, Quiet, Inspired, Armored — applied by god shots / abilities |
| XP orbs | Kills drop homing green orbs; collecting them grants XP / levels |
| Loot | Auto-pickup equip or pot; bag items are click-to-use/equip |
| Fame | Earned per kill; locked on the RAGE QUIT death screen |
| Combat log | Recent kills, conditions, equips shown in the HUD |

## Art / detail

- Higher-res **pixel sprites** (player sheets, 4-dir walk, class weapons on-sprite)
- Enemy gods with silhouettes + nameplates / HP bars
- Tiles + props (bushes, rocks, flowers, torches)
- On-sprite HP/MP bars, condition pills, shadows, aim dash, animated portal
- Drawn with `imageSmoothingEnabled = false` for crisp RotMG-like 2D
