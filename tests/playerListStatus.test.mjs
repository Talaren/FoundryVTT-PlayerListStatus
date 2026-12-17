import assert from "node:assert/strict";
import test from "node:test";
import * as PLAYERLIST from "../scripts/PlayerListPositions.mjs";
import PlayerListRegistry from "../scripts/PlayerListRegistry.mjs";
import PlayerListStatus from "../scripts/PlayerListStatus.mjs";

globalThis.PLAYERLIST = PLAYERLIST;
globalThis.HTMLElement = class {};

function setup() {
    const user = {
        id: "player", active: true, flags: {},
        getFlag(scope, position) {
            return this.flags[scope]?.[position];
        }
    };
    globalThis.game = {user, release: {generation: 14}};
    const registry = new PlayerListRegistry();
    registry.registerKey("typing", "typing");
    registry.registerKey("afk", "away", {resetFlags: false});
    return {user, registry, list: new PlayerListStatus(registry)};
}

test("a veto restores the stored status and allows a retry", async () => {
    const {user, list} = setup();
    user.update = async () => undefined;
    const pending = list.setStatus("afk", true);
    assert.equal(list.status("afk"), true);
    assert.equal(await pending, false);
    assert.equal(list.status("afk"), false);
    user.update = async ({flags}) => { user.flags = flags; };
    assert.equal(await list.setStatus("afk", true), true);
    assert.equal(list.status("afk"), true);
});

test("a disconnect hides only temporary statuses", () => {
    const {user, list} = setup();
    user.flags.playerListStatus = {afterPlayername: {typing: "typing", afk: "away"}};
    globalThis.document = {createElement: () => ({dataset: {}, style: {}})};
    const icons = [];
    const row = {
        querySelectorAll: () => [],
        querySelector: () => ({parentNode: {insertBefore: icon => icons.push(icon.textContent)}})
    };
    const render = () => {
        icons.length = 0;
        list.render(null, {querySelector: () => row}, {users: [user]});
        return icons;
    };
    assert.deepEqual(render(), ["typing", "away"]);
    user.active = false;
    assert.deepEqual(render(), ["away"]);
});

test("replacing a local HTML template redraws remote rows without writing a flag", () => {
    const {registry, list} = setup();
    registry.registerKey("custom", new HTMLElement());
    let redraws = 0;
    globalThis.ui = {players: {render: () => redraws++}};
    const replacement = new HTMLElement();
    list.changeValue("custom", replacement);
    assert.equal(registry.getKeys().get("custom").value, replacement);
    assert.equal(redraws, 1);
    assert.equal(list.status("custom"), false);
});
