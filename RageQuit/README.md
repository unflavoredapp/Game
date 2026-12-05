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

## Art / detail

- Higher-res **pixel sprites** (player ~16px sheets, 4-dir walk, class weapons drawn on-sprite)
- Enemy gods with unique silhouettes + nameplates / HP bars
- Tile variety (grass, path, stone, nexus plaza, walls) + props (bushes, rocks, flowers, torches)
- Dropped loot shows rarity-colored icons + names; equipment + bag in the HUD
- Shadows, floating damage numbers, aim dash, animated portal
- Drawn with `imageSmoothingEnabled = false` for crisp RotMG-like 2D
