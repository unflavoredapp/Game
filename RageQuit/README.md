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

## Art

Characters, enemies, tiles, bullets, and items are **pixel sprites** baked from tiny grids and drawn with `imageSmoothingEnabled = false` (RotMG-style crisp 2D look).
