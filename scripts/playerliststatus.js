import * as PLAYERLIST from "./PlayerListPositions.mjs";
import PlayerListRegistry from "./PlayerListRegistry.mjs";
import PlayerListStatus from "./PlayerListStatus.mjs";

globalThis.PLAYERLIST = PLAYERLIST;

const playerListRegistry = new PlayerListRegistry();
Hooks.once("init", () => {
    Hooks.callAll("playerListStatusInit", playerListRegistry);
});

Hooks.once("ready", () => {
    game.playerListStatus = new PlayerListStatus(playerListRegistry);

    const render = (app, html, data) => game.playerListStatus.render(app, html, data);
    Hooks.on("renderPlayerList", render); // V10–12
    Hooks.on("renderPlayers", render); // V13+
    Hooks.callAll("playerListStatusReady", game.playerListStatus);

    // The initial player list may already have rendered before ready.
    ui.players?.render();
});
