![GitHub release (latest by date)](https://img.shields.io/github/v/release/Talaren/FoundryVTT-PlayerListStatus?style=for-the-badge)
![GitHub release (latest by date)](https://img.shields.io/github/downloads/Talaren/FoundryVTT-PlayerListStatus/latest/module.zip?style=for-the-badge)
![Forge Installs](https://img.shields.io/badge/dynamic/json?label=Forge%20Installs&query=package.installs&suffix=%25&url=https://forge-vtt.com/api/bazaar/package/playerListStatus&colorB=green&style=for-the-badge)

![Foundry Core Compatible Version](https://img.shields.io/badge/dynamic/json.svg?url=https://github.com/Talaren/FoundryVTT-PlayerListStatus/releases/latest/download/module.json&label=Foundry%20Version&query=$.compatibility.verified&colorB=green&style=for-the-badge)

# FoundryVTT Library: PlayerList Status

Allow modules to show text or icon in the player list.

* [Include as a dependency in your manifest](#include-as-a-dependency-in-your-manifest)
  + [Foundry V10](#foundry-v10)
* [Usage](#usage)
  + [registerKey](#registerregisterkey)
    - [options](#options)
* [API](#api)
  + [on](#gameplayerliststatuson)
  + [off](#gameplayerliststatusoff)
  + [setStatus](#gameplayerliststatussetstatus)
  + [status](#gameplayerliststatusstatus)
  + [changeValue](#gameplayerliststatuschangevalue)
  + [changePosition](#gameplayerliststatuschangeposition)
  + [removeKey](#registerremovekey)
* [Development](#development)

## Player list behavior in Foundry V13 and V14

All registered keys, including `afk`, display their own text or icon. Foundry manages the online dot and the automatic `idle` class. Manual AFK stays visible when Foundry refreshes latency or detects activity.

Text and emoji statuses appear on a light background with a dark outline. Custom HTML templates keep their own styling. The player list stays at full opacity while a status is visible, including in the expanded offline list. Once the last visible status disappears, Foundry resumes the user's configured fading behavior.

Use `PLAYERLIST.POSITIONS.BEFORE_ONLINE_STATUS` to place a status before the CSS online dot. The module uses flex ordering, so the dot keeps its original color and border.

# Include as a dependency in your manifest

## Foundry V10+

```json
{
  "relationships": {
    "requires": [
      {
        "id": "playerListStatus",
        "type": "module",
        "manifest": "https://github.com/Talaren/FoundryVTT-PlayerListStatus/releases/latest/download/module.json",
        "compatibility": {
          "verified": "5.1.0"
        }
      }
    ]
  }
}
```

# Usage

## register.registerKey

key: `string` the registered key

element: `string` or `HTMLElement` the element to show

return: `boolean` is the registration successful.

```js
Hooks.once('playerListStatusInit', function(register) {
		let success = register.registerKey("afk", "💤");
});

```


### options

resetFlags: Temporary statuses (default `true`) are hidden for disconnected users and cleared on login or reload. Set this to `false` for persistent statuses such as manual AFK.

override: When the key is set from another module override the setting?

position: where should the text shown, default is after username.

<details><summary>position</summary>

`PLAYERLIST.POSITIONS.BEFORE_ONLINE_STATUS`

`PLAYERLIST.POSITIONS.BEFORE_PLAYERNAME`

`PLAYERLIST.POSITIONS.AFTER_PLAYERNAME`
</details>

```js
Hooks.once('playerListStatusInit', function(register) {
		let options = {
			resetFlags: true,
			override: false,
			position: PLAYERLIST.POSITIONS.AFTER_PLAYERNAME
		}
		let success = register.registerKey("afk", "💤", options);
});

```


## API

### game.playerListStatus.on
Set the flag and show the key

<details><summary>parameters</summary>

key: `string` the registered key

user: (optional) a Foundry `User` document, defaulting to `game.user`
</details>


### game.playerListStatus.off

Remove the flag and hide the key

<details><summary>parameters</summary>

key: `string` the registered key

user: (optional) a Foundry `User` document, defaulting to `game.user`
</details>


### game.playerListStatus.setStatus

Use `await game.playerListStatus.setStatus(key, active, user)` when the result matters. The optional user defaults to `game.user`. The promise resolves to `true` if the requested state is present after the update. A rejected write or a veto that prevents the change returns `false`.

The synchronous `on` and `off` methods still report whether a request was queued.

### game.playerListStatus.status
Return the current status, including queued local changes. After the queue settles this reflects the stored User flags.

<details><summary>parameters</summary>

key: `string` the registered key

user: (optional) a Foundry `User` document, defaulting to `game.user`

return: `boolean` is key active?
</details>


### game.playerListStatus.changeValue

Change the element without activating an inactive status. HTML elements are local templates. Call this method on each client that should display the new template. The list refreshes immediately, including for remote users.

<details><summary>parameters</summary>

key: `string` the registered key

element: `string` or `HTMLElement` the element to show
</details>

```js
	game.settings.register(moduleName, "typingIcon", {
		name: game.i18n.localize("PLAYER-STATUS.typing.icon"),
		scope: 'world',
		config: true,
		choices: {
			"⌛": "⌛",
			"🗨️": "🗨️"
		},
		type: String,
		default: "🗨️",
		onChange: setting => game.playerListStatus.changeValue("typing", setting)
	});

```


### game.playerListStatus.changePosition

Change the key position.

<details><summary>parameters</summary>

key: `string` the registered key

position: one of the symbols in `PLAYERLIST.POSITIONS`
</details>

```js
game.playerListStatus.changePosition("afk", PLAYERLIST.POSITIONS.BEFORE_PLAYERNAME);
```

### register.removeKey

Remove a key

<details><summary>parameters</summary>

key: `string` the registered key
</details>

## Development

Open the cloned repository in your preferred editor. Foundry loads [scripts/playerliststatus.js](scripts/playerliststatus.js) directly, so you can start without a build step or `npm install`. Editors with EditorConfig support read the formatting rules from [.editorconfig](.editorconfig).

Run the tests from the repository root with Node.js 26, the version used in CI. These tests run without Foundry.

```sh
node --test tests/*.test.mjs
```

### Try changes in Foundry

1. In your Foundry user data directory, create `Data/modules/playerListStatus/` and copy `module.json`, `LICENSE` and `scripts/` into it. If the module is already installed, use a separate user data directory for testing to keep your installation intact.
2. Enable the library in a test world. To see icons, also enable a module that registers them, such as [Player Status](https://github.com/Talaren/FoundryVTT-PlayerStatus).
3. Join as GM and player in separate browser sessions. With Player Status enabled, type in chat and try `/afk` and `/back`. Check the icons beside the correct names in both player lists.

On Linux or macOS, you can link the files instead of copying them. Run these commands from the repository root after replacing the example path. The destination must be new.

```sh
target="/path/to/FoundryVTT/Data/modules/playerListStatus"
mkdir "$target" && ln -s "$PWD/module.json" "$PWD/LICENSE" "$PWD/scripts" "$target/"
```

After edits, refresh each client. If you copied the files, copy your changes first. Restart Foundry after editing `module.json`.
