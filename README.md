# Wayfarer's Plot

A cozy, GPS-enabled farming game.

Open `wayfarer_s_plot.html` in a browser to play. Progression unlocks crops, tools, and compost through Level 6. Levels beyond 6 continue with the Level 6 XP and coin rewards, but have no additional unlocks configured yet.

Tool durability and Tool Shed drops are handled in `wayfarer_s_plot_tools.js`. Planting costs 1, 3, 5, or 7 durability by crop tier. The Wood Hoe has 20 durability, the Iron Trowel 30, and the separate Copper Scythe 30 (with a 30% harvest bonus). The Iron Trowel replaces the Wood Hoe; Tool Shed finds do not bypass level unlocks, and duplicates become spares.
