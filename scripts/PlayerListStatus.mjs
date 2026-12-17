/** @module PlayerListStatus */

import {POSITIONS} from "./PlayerListPositions.mjs";
import PlayerListRegistry from "./PlayerListRegistry.mjs";

const positions = Object.values(POSITIONS);

export default class PlayerListStatus {
    #moduleName = "playerListStatus";
    #registry;
    #pending = new WeakMap();

    constructor(registry = new PlayerListRegistry()) {
        this.#registry = registry;
        const reset = new Set(registry.getToReset());
        for (const [key, entry] of registry.getKeys()) {
            if (!this.status(key)) continue;
            if (reset.has(key)) this.off(key);
            // A world setting may have changed while this user was offline.
            else if (!this.#hasFlag(game.user, entry.position, key)) this.on(key);
        }
    }

    #hasFlag(user, position, key) {
        return Object.hasOwn(user.getFlag(this.#moduleName, position.description) ?? {}, key);
    }

    /** Queue a status change and report whether the request was accepted. */
    on(key, user = game.user) {
        return Boolean(this.#setActive(key, user, true));
    }

    off(key, user = game.user) {
        return Boolean(this.#setActive(key, user, false));
    }

    /** Resolve after Foundry has applied or rejected the requested state. */
    async setStatus(key, active, user = game.user) {
        return this.#setActive(key, user, active);
    }

    #storedStatus(key, user) {
        return positions.some(position => this.#hasFlag(user, position, key));
    }

    /** Include local changes awaiting acknowledgement from Foundry. */
    status(key, user = game.user) {
        if (!this.isRegistered(key) || !user) return false;
        return this.#pending.get(user)?.get(key)?.active
            ?? this.#storedStatus(key, user);
    }

    isRegistered(key) {
        return this.#registry.getKeys().has(key);
    }

    changeValue(key, element) {
        const entry = this.#registry.getKeys().get(key);
        if (!entry) return;
        const wasTemplate = entry.value instanceof HTMLElement;
        if (!wasTemplate && entry.value === element) return;
        entry.value = element;
        // All clients store the same boolean for a DOM template. Replacing it
        // won't produce a document update, even for an active remote user.
        if (wasTemplate) {
            ui.players?.render();
            if (element instanceof HTMLElement) return;
        }
        if (this.status(key)) this.on(key);
    }

    changePosition(key, position = POSITIONS.AFTER_PLAYERNAME) {
        const entry = this.#registry.getKeys().get(key);
        if (!entry || entry.position === position || !positions.includes(position)) return;
        entry.position = position;
        if (this.status(key)) this.on(key);
    }

    // Foundry diffs writes against the last acknowledged document. A quick on/off
    // pair must finish in order or the server may never receive the second change.
    #setActive(key, user, active) {
        const entry = this.#registry.getKeys().get(key);
        if (!entry || !user || typeof active !== "boolean") return false;
        if (!this.#pending.has(user)) this.#pending.set(user, new Map());
        const pending = this.#pending.get(user);
        const previous = pending.get(key);
        const update = {active};
        const {position, value} = entry;
        update.done = (previous?.done ?? Promise.resolve())
            .then(() => this.#writeFlag(user, key, active, position, value))
            .catch(error => {
                console.error(error);
                return false;
            })
            .finally(() => {
                if (pending.get(key) === update) pending.delete(key);
            });
        pending.set(key, update);
        return update.done;
    }

    async #writeFlag(user, key, active, position, value) {
        const changes = {};
        for (const old of positions) {
            if (active && old === position) continue;
            if (!this.#hasFlag(user, old, key)) continue;
            changes[old.description] = globalThis._del ? {[key]: globalThis._del} : {["-=" + key]: null};
        }
        if (active) {
            // DOM nodes cannot be serialized. Each client owns its registered template.
            const stored = value instanceof HTMLElement ? true : value;
            changes[position.description] = {[key]: stored};
        }
        // Move active icons in one update so other clients never see a gap.
        if (Object.keys(changes).length) {
            await user.update({flags: {[this.#moduleName]: changes}});
        }
        // preUpdateUser can cancel a write without throwing an error.
        return this.#storedStatus(key, user) === active;
    }

    #createIcon(key, id, value) {
        const icon = document.createElement("span");
        icon.id = `pls-${key}-${id}`;
        icon.dataset.playerListStatus = key;
        icon.style.flex = "0 0 auto";
        if (value instanceof HTMLElement) icon.append(value.cloneNode(true));
        else if (typeof value === "string") icon.textContent = value;
        else return null;
        return icon;
    }

    render(app, html, options) {
        const root = html[0] ?? html;
        const major = game.release?.generation ?? Number(String(game.version).match(/\d+/)?.[0]);
        const users = options?.users ?? game.users.contents ?? game.users;
        const temporary = new Set(this.#registry.getToReset());
        let extraWidth = 0;

        for (const user of users) {
            const id = user.id ?? user._id;
            const row = root.querySelector(`[data-user-id="${id}"], [data-user="${id}"]`);
            if (!row) continue;
            // Only replace our own nodes. Foundry owns the online dot and idle class.
            row.querySelectorAll("[data-player-list-status]").forEach(node => node.remove());
            const flags = (user.flags ?? user.data?.flags)?.[this.#moduleName];
            if (!flags) continue;
            const name = row.querySelector(".player-name, .user-name, .name, [data-element='user-name'], " +
                "[data-role='user-name'], h4, .username");
            if (!name) continue;
            const online = major < 13 && row.querySelector(".player-active, .player-inactive, .status, [data-role='status']");
            const beforeOnline = online || row.firstChild;
            const afterName = name.nextSibling;
            let rowWidth = 0;

            for (const [key, entry] of this.#registry.getKeys()) {
                // A disconnected client cannot run its timeout or clear its flags.
                if (user.active === false && temporary.has(key)) continue;
                const position = positions.find(p => Object.hasOwn(flags[p.description] ?? {}, key));
                if (!position) continue;
                const stored = flags[position.description][key];
                const value = stored === true ? entry.value : stored;
                const icon = this.#createIcon(key, id, value);
                if (!icon) continue;

                if (position === POSITIONS.BEFORE_ONLINE_STATUS) {
                    // In V13+ the ::before dot is itself a flex item with order 0.
                    if (major >= 13) icon.style.order = "-1";
                    beforeOnline.parentNode.insertBefore(icon, beforeOnline);
                } else {
                    const reference = position === POSITIONS.BEFORE_PLAYERNAME ? name : afterName;
                    name.parentNode.insertBefore(icon, reference);
                }
                if (major < 13) rowWidth += icon.offsetWidth;
            }
            extraWidth = Math.max(extraWidth, rowWidth);
        }

        if (extraWidth) {
            const width = parseInt(getComputedStyle(document.documentElement).getPropertyValue("--players-width"), 10);
            if (width) root.style.width = `${width + extraWidth}px`;
        }
    }
}
