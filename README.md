# Wayfarer's Plot

A cozy, GPS-enabled farming game that keeps its save on the player's device.

## Play and install

Open `wayfarer_s_plot.html` directly for local offline play. For installation and one-tap upgrades, open the game from its GitHub Pages URL. GitHub Pages hosts the release files, and the PWA caches them for offline play.

No server runs during gameplay. After the first install, the game loads its cached files offline; the GitHub Pages URL is used for installation and when the player taps **Upgrade**.

The local server is optional; it is only needed to install or update from a local copy. You can stop it after installation—the cached game keeps working offline. To receive a local-server update later, start it again and tap **Upgrade**.

For that optional local source on the same computer, run this in the project folder:

```powershell
python -m http.server 8000
```

Then open `http://localhost:8000/wayfarer_s_plot.html`. A server used from another device on a local network must use HTTPS for browser installation and service-worker support.

The installed copy checks for and downloads updates only after the player taps **Upgrade** in the Pouch settings. A GitHub Pages install downloads updates from the same GitHub Pages project URL it was installed from. To move between origins, export the save backup from Pouch and import it in the other copy.

Use **Dark Mode** in Pouch → Settings & Updates to switch appearance; the preference is saved separately from the farm.

Exploration is GPS-only in this build. The radar shows 15 forage spots across 250 meters, refreshes to 15 when fewer than 7 remain nearby, and allows collection within 50 meters. Seed drops favor crops unlocked at the player's level, with a 5% chance to find one unlocked in the next two levels. Tap a radar spot to see its type and distance. Walk Mode and manual spot refresh remain marked as test tools but are disabled; their code is gated by `TEST_TOOLS_ENABLED` in `wayfarer_s_plot.html`.

New farms start with 9 plots, with 3 open to plant and 6 available to buy with coins. Each Land Deed adds another row of 3 plots; buy each new plot with coins. There is no fixed limit to the number of garden rows. The watering can refills when you collect Spring Dew in Explore.

The watering can gains 2 capacity every 5 levels, reaching 30 at Level 50 and 50 at Level 100. XP requirements are about 20% higher across the progression curve, with the larger milestones retaining their existing level unlocks.

The Pouch lists unlocked seeds and soil boosters, plus locked items the player already owns.

## Publishing an update through GitHub Pages

1. Update the release number and notes in `update/version.json` using `major.minor.patch` format.
2. Add every runtime file needed by the release to the `assets` list in `update/version.json`.
3. If styles changed, rebuild `game/wayfarer_s_plot.css` with the Tailwind CSS 3.4.17 standalone CLI (download the matching Windows binary from Tailwind's release page):

   ```powershell
   .\tailwindcss-windows-x64.exe -c .\game\tailwind.config.js -i .\game\tailwind.input.css -o .\game\wayfarer_s_plot.css --minify
   ```

   The CLI is a build-time tool and is not needed to play the game.
4. Publish the changed files to the GitHub Pages source for this project and wait for the Pages site to update.
5. Tap **Upgrade** in the installed game when the Pages update is ready. The new files are staged in a separate cache and activated together, then the game reloads with the existing save. The cached game remains playable offline.

Opening the HTML directly as a local file supports offline gameplay but not self-updates. To use **Upgrade**, install the game from its GitHub Pages URL. Pushing to GitHub updates the hosted game after the GitHub Pages source has been published; the installed game downloads that release when the player taps **Upgrade**.

Updater metadata and logic are in `update/`; the small root `service-worker.js` shim is required so the service worker can control the root-level game page. Ordinary game releases do not need to change the worker files; keeping them stable prevents the browser from applying a release before the player taps Upgrade.

The Tailwind CSS browser runtime is not used. The generated stylesheet is local, and font fallbacks use fonts already available on the device, so gameplay has no CDN dependency.

## Game systems

Progression unlocks crops, planting tools, harvest tools, and soil boosters through Level 100. Levels 51–100 add orchard bushes, vines, and trees such as olives, grapes, apples, and oranges. Garden Axes and Chainsaws unlock at milestones and are required to harvest higher tier trees. New crops arrive every other level, with tool upgrades and fertilizers at milestone levels.

Tool durability and Tool Shed drops are handled in `game/wayfarer_s_plot_tools.js`. Planting costs 1, 3, 5, or 7 durability by crop tier. The Wood Hoe has 20 durability, the Iron Trowel 30, and the separate Copper Scythe 30 (with a 30% harvest bonus). The Iron Trowel replaces the Wood Hoe; Tool Shed finds do not bypass level unlocks, and duplicates become spares.

Tailwind CSS 3.4.17 is compiled into a local stylesheet so the interface does not depend on a CDN while offline. System fonts are used as local fallbacks.
Third-party license details are in `game/THIRD-PARTY-NOTICES.txt`.

## Tests

The unit tests cover progression and tool rules. Playwright opens the game in Chromium and checks planting, the GPS radar, compass drawing, orchard harvest tools, and high-level pouch unlocks.

Install Node.js 24 or newer, then run:

```powershell
npm install
npx playwright install chromium
npm test
```

GitHub Actions runs the unit and browser tests on every push and pull request.
