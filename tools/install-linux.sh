#!/usr/bin/env bash
# Copy Gatekeeper to ~/Games/Gatekeeper and add it to the app launcher (Linux, freedesktop launchers).
set -euo pipefail
here="$(cd "$(dirname "$0")/.." && pwd)"
dest="$HOME/Games/Gatekeeper"
apps="$HOME/.local/share/applications"
icons="$HOME/.local/share/icons/hicolor"
mkdir -p "$dest" "$apps" "$icons/scalable/apps" "$icons/512x512/apps"
install -m 644 "$here/gatekeeper.html" "$dest/gatekeeper.html"
install -m 644 "$here/icon/gatekeeper.svg" "$icons/scalable/apps/gatekeeper-game.svg"
install -m 644 "$here/icon/gatekeeper-512.png" "$icons/512x512/apps/gatekeeper-game.png"
browser="$(command -v google-chrome || command -v chromium || command -v chromium-browser || true)"
if [ -n "$browser" ]; then exec_line="$browser --app=file://$dest/gatekeeper.html --start-maximized"; else exec_line="xdg-open $dest/gatekeeper.html"; fi
cat > "$apps/gatekeeper-game.desktop" <<DESKTOP
[Desktop Entry]
Type=Application
Name=Gatekeeper
GenericName=Container supply-chain arcade game
Comment=A Red Hat arcade game: ship, rebuild or block container images before they reach the cluster
Exec=$exec_line
Icon=gatekeeper-game
Terminal=false
Categories=Game;ArcadeGame;
Keywords=game;arcade;containers;security;Red Hat;supply chain;
DESKTOP
cat > "$apps/gatekeeper-booth.desktop" <<DESKTOP
[Desktop Entry]
Type=Application
Name=Gatekeeper Booth
GenericName=Gatekeeper in booth mode
Comment=Full-screen booth mode for events: attract screen, today's board, idle reset. Leave with Alt+F4; staff menu Ctrl+Alt+S
Exec=${browser:-google-chrome} --kiosk "--app=file://$dest/gatekeeper.html?booth"
Icon=gatekeeper-game
Terminal=false
Categories=Game;ArcadeGame;
Keywords=game;arcade;booth;kiosk;event;Red Hat;
DESKTOP
command -v update-desktop-database >/dev/null && update-desktop-database "$apps" || true
command -v gtk-update-icon-cache >/dev/null && gtk-update-icon-cache -f -t "$icons" 2>/dev/null || true
echo "Installed to $dest. Look for Gatekeeper and Gatekeeper Booth in your app launcher."
