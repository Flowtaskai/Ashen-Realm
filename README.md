# Ashen Realms

**Rise of the Fallen** is a single-player, third-person fantasy action RPG built with TypeScript and Three.js. Cross three ruined courts, recover the seals, and break the Ashen King's reign. Every character, prop, landscape, and animation is built in code.

## Play

Open `Ashen-Realms.html` in a current browser with WebGL 2 and hardware acceleration. The file includes fonts, sound, music, and 3D assets, and it makes no network requests during play. To build from source, use the steps below.

Choose **New game**, then **Story**, **Knight**, or **Exile**. Walk toward the north gate. Explore both sides of the approach to find equipment, ore, herbs, and inscriptions. Each chapter ends when you defeat its guardian and interact with the gate. To revisit the realms with stronger enemies and keep your equipment and talents, choose **New game +** after the ending.

## Controls

| Action | Keyboard and mouse | Standard controller |
| --- | --- | --- |
| Move and sprint | WASD and Shift | Left stick and L3 |
| Rotate and zoom | Arrow keys or middle drag, wheel to zoom | Right stick |
| Lock on | F | R3 |
| Light chain | Hold J or left mouse | X or RT |
| Heavy strike | K | Y |
| Guard or parry | L or right mouse | LT or LB |
| Roll | Space | B |
| Sunburst | Q | RB |
| Drink potion | R | D-pad up |
| Interact | E | A |
| Open equipment | I | View |
| Skills and journal | U and O | Shoulder buttons inside the book |
| Map and help | M and H | From pause |
| Pause | Escape or P | Menu |

On a touchscreen, use the left stick and drag the world to turn. Landscape offers more space. Select a map icon to track its direction and distance on the compass.

## Combat and progression

- Gold attack markers warn of guardable strikes. Guard just before impact to stagger a foe or deflect a projectile. A red marker calls for a roll or a retreat.
- Heavy blows break poise. A full three-hit chain increases damage. Sunburst clears nearby hostile missiles. Potions also clear frost and burning.
- The three courts contain 33 enemies, including three guardians whose attack patterns change at half health. Every guardian holds a seal.
- Use the inventory to compare complete outfits, equip loot, or save a preset. Temper equipment and craft potions at the forge. Match rune colors for resonance, or use one of each color for Concord.
- Claim completed quests in the journal. The bestiary previews attack timing and compares its damage with your current armor. Pause and open Chronicle to check your honors.
- A shrine restores health, replenishes potions, and becomes the next respawn location. Death preserves items, kills, and claimed rewards. Remaining enemies reset on a reload or respawn.

## Save files

One local autosave is kept per browser storage location. A local file moved to another folder or another browser may use different storage. Export a JSON copy from **Save files** before moving the game, clearing site data, starting over, or beginning New Game +. In private browsing, or with storage blocked, local progress may be temporary. Import prompts before replacing the current journey.

## Development

Use Node.js 22 or 24 and npm.

```sh
npm ci
npm test
npm run build
npm run count
```

The output is a self-contained `dist/index.html`. Open it directly, or run `npm run dev` to serve a rebuilt version on the loopback interface at port 4173. Reload to pick up source changes.

For automated browser testing, install Playwright Chromium or set `CHROMIUM_PATH` to a compatible executable. On a machine without a GPU, set `SOFTWARE_GL=1` for software rendering. This mode can be slow on complex scenes.

```sh
npx playwright install chromium
npm run smoke
```

The browser test opens the built file and checks menus, movement, lock-on, combat, a kill, persistence after reload, and portrait layout. The Node tests simulate full runs on all three difficulties. Physical controllers, phones, and browsers other than Chromium still need device testing.

## Source structure

| Directory | Responsibility |
| --- | --- |
| `src/game` | Fixed-step simulation, visibility graph, attacks, encounter progression |
| `src/actors` | Skinned geometry, armor, equipment, motion clips, hound and guardian rigs |
| `src/world` | Procedural scenery, materials, skies, landmarks, lighting, weather, and visual effects |
| `src/view` | Three.js renderer, camera collision, warning decals, pooled effects |
| `src/rpg` | Gear, skills, crafting, rune sockets, outfits, quests, and tactical guide |
| `src/system` | Controls, controller navigation, persistence, and audio |
| `src/ui` | Menus, interface, interactive map, status, and combat feedback |
| `tests` | Automated game, world, RPG, storage, and progression checks |
| `tools` | Build, source measurement, and browser verification |

## Credits

The game uses Three.js, Cinzel, and Manrope. Their licenses are included in the built HTML. Music and sound effects live in `assets/`.
