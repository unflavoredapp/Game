# RAGEQUIT

RotMG-inspired **top-down bullet-hell** prototype. One life. Dodge projectiles, grab loot, die angry, queue again.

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
| Mouse | Aim |
| Click or Space | Shoot |

## Classes

- **Knight** — tanky, short-range hits
- **Archer** — fast fire, pierce
- **Wizard** — triple spray, glass cannon

## Loop

Waves spawn Grubs, Spitlings, Spinners, and Brutes. Every 5th wave, the **Rage Sovereign** enters. Death is permanent for the run — that’s the point.
