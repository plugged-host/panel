# Minecraft

Minecraft servers get their own pages in the server sidebar: **Plugins & Mods** (with **Modpacks**
and **Bedrock**), **Game Settings**, **Worlds** and **Players**, plus the **log check** above the
console and the Minecraft version in Settings › Software
([server-settings.md](server-settings.md#software)). A player's new Minecraft server starts with
the [setup](#setup).

The code is in `shared/src/minecraft/` (sources, versions, installed jars, `config.rs`,
`players.rs`, `player_data.rs`, `player_images.rs`, `worlds.rs`, `bedrock.rs`, `modpacks.rs`, `onboarding.rs`, `log_check.rs`, `files.rs` for reading and
writing the server's files through Wings; `shared/src/redact.rs` masks secrets), the routes in
`backend/src/routes/api/client/servers/_server_/minecraft/`, the pages in
`frontend/src/pages/server/minecraft/`.

## Which servers

An egg's Minecraft (`minecraft::Edition`, sent as `egg.minecraft` with the server) comes from its
`eula` feature, which every Minecraft Java egg has for upstream's EULA prompt, and whether it
configures a `server.properties`:

| Edition | Egg | Gets |
|---|---|---|
| `java` | `eula` and a `server.properties` (Paper, Purpur, Fabric, Forge, Vanilla, the egg in `docs/eggs`) | the pages, Minecraft subdomains, the setup, neo's Minecraft tools, the log check |
| `proxy` | `eula` without one (Velocity's `velocity.toml`, BungeeCord's `config.yml`) | the log check only |
| `bedrock` | a `server.properties` without `eula` (Vanilla Bedrock, PocketMine, Nukkit) | the log check only |

A proxy has no worlds, whitelist or plugins the pages could manage, so it gets none of them, as on
the Pelican panel (which showed them only on its catalog egg, never on Velocity). Other servers
neither show the pages (`frontend/src/lib/domain/games.ts` hides `/minecraft/*` routes from the
sidebar and the router) nor answer the routes (404 "this server does not run minecraft").

What the server runs is read from:

- **The loader**: the software the server is set to in the games catalog (the egg's software
  variable, [create-server.md](create-server.md)), else the egg's name. Paper, Purpur, Folia,
  Spigot, Bukkit, Pufferfish and Leaf load **plugins** (Paper here); Fabric, Quilt, Forge and
  NeoForge load **mods**. A vanilla server has no loader and nothing to install into.
- **The Minecraft version**: the first of the variables `MINECRAFT_VERSION`, `MC_VERSION`,
  `VANILLA_VERSION` the server has. `latest` is the newest release the loader has builds for:
  PaperMC's Fill API (and Purpur's), Fabric's meta (Quilt uses it too), Forge's promotions and
  NeoForge's Maven metadata, releases only, cached for an hour (`minecraft::versions`).

## Settings

Admin › Settings › Hosting › Minecraft (`shared/src/settings/games.rs`, the `games` section):

| Setting | Default | Means |
|---|---|---|
| CurseForge API Key | none | Offers CurseForge as a source and matches jars against it. Encrypted; the admin API shows a placeholder. Keys come from console.curseforge.com |
| SpigotMC | on | Offers SpigotMC (through the Spiget API) for plugins on Paper servers |
| User Agent | empty | What the panel calls itself to Modrinth, CurseForge, Spiget and the loaders' APIs. Empty: `<app name>-panel/<release> (+<app URL>)`, which is what Modrinth asks for |
| Log Check | on | Checks Minecraft servers' latest log on mclo.gs and shows the problems above the console ([Log check](#log-check)) |

## Plugins & Mods

`/server/<id>/minecraft/content`, permission `minecraft.content` (browse, install, update, turn
off, delete). One page laid out like the Pelican panel's: titled **Plugins** on a Paper server and
**Mods & Modpacks** on a mod loader (the sidebar keeps "Plugins & Mods", as a route's name cannot
know the server's loader), with **Add Bedrock support** / **Update Geyser** ([Bedrock
players](#bedrock-players)) and **Rescan** (reads the list again) in the header. Under it: the
[modpack install](#modpacks) while one runs or has just ended, **Installed on this server**, then
the catalog table. The old `/minecraft/content/browse` and `/minecraft/content/modpacks` links lead
to the page.

**Installed on this server** lists the jars in `/plugins` or `/mods` (a `.jar.disabled` is a
turned-off one) with what each one is:

1. Wings' SHA-1 of the file, looked up on Modrinth (`Exact match`);
2. Wings' CurseForge fingerprint, looked up on CurseForge when a key is set (`Exact match`);
3. the jar's own descriptor (`plugin.yml`, `paper-plugin.yml`, `fabric.mod.json`,
   `quilt.mod.json`, `META-INF/mods.toml`, `META-INF/neoforge.mods.toml`, the manifest), read
   through Wings without downloading the jar, then the name searched on Modrinth and SpigotMC
   (`Matched by name`), else the descriptor alone (`Read from the jar`).

Wings computes the hashes and reads inside the jar, so the panel never downloads a jar. Reading
inside a `.jar` needs the [Wings fork](../wings.md); on stock wings-rs the descriptor step is
skipped. Up to 8 unknown jars are identified per request and the result is kept for 30 days per
file name and size (`minecraft::jar::<server>::<hash>`), so the page asks again until
"Identifying N…" is gone.

A row shows the icon (a spinner while it is identified, a box or puzzle piece without one), the
name (linked to its project page), the version, badges for **Disabled**, an update (an arrow and
Modrinth's newest build of that file for the server's loader and version) and **needs y** (a
plugin's `depend` or a mod's required dependency that no installed jar provides), and the source
(" ~" for a name match), authors, file and size. Its buttons: Update (downloads the new build, keeps
`.disabled`, deletes the old one, after a confirmation), Enable/Disable (renames to or from
`.jar.disabled`), Delete (with "Also delete its folder" for a plugin's data folder) and **Identify**
(forgets what was remembered for that jar and identifies it again now, `POST
installed/identify`; no activity, only the panel's cache changes). A change applies on the next
restart.

**The catalog** is a table with its own toolbar: the search (600 ms after typing), **Filters**
(Source, Type, Minecraft version, applied with "Apply filters", shown as removable "Active filters")
and the column manager (Author, Categories). Sources: Modrinth (always), CurseForge (with a key) and
SpigotMC (Paper only, when on). Types: plugins for Paper, mods for the others, and **Modpacks**
whenever the server can take [one](#modpacks) (also on a Paper server whose game offers a mod
loader, since a pack switches the software). The version list is the loader's (Mojang's releases
without one, `gameVersions` in `GET /content`), preset to the server's version and clearable for
any. 20 rows per page. **1-Click Install** takes the newest release that fits the loader and
version (the newest build when there is no release); **Versions** lists every build ("2.21.1 —
1.21.4, 1.21.3, 1.21.1… (beta)"), or every build at all when none lists the server's version
("loose"), with Modrinth's client-only warning (`client_only`, `server_side: unsupported`).
SpigotMC only downloads the latest build, and premium or externally hosted resources cannot be
installed (**External download**). The file is pulled by Wings (`files/pull`, the upstream pull
rate limit) into `/plugins` or `/mods`, retried for a few seconds while Wings already runs as many
pulls of the server as it allows (`limits.server_concurrent_pulls`, 3 by default; Wings answers 417
"too many concurrent pulls").

Every search, project and version answer is cached (searches 5 minutes, the rest an hour,
`minecraft::<source>::…`); a source that fails answers "the content source did not answer, try
again later" (the cause is logged).

## Modpacks

Type **Modpacks** in the [catalog](#plugins--mods), offered when the server can run a mod loader:
its game's software choices include Fabric, Quilt, Forge or NeoForge (a Paper server whose game also
offers Fabric qualifies), or, without choices, it runs one of them. Searching needs
`minecraft.content`; installing also needs `settings.software`, since a pack brings its own loader
and version and the server is reinstalled for it.

It searches Modrinth's and (with a key) CurseForge's modpacks for those loaders, for the version
filter's Minecraft version (cleared: any). **Install** warns that the server is switched and
reinstalled, asks for the pack's version and whether to **remove the mods installed now** (on by
default: the `mods` folder goes to the trash when the server has one, else it is deleted). The
server has to be stopped (the link says so while it runs). The request takes the server's software
lock (`server_software::lock`, held until the install ends: a second install, or one while the
[setup](#setup) puts its software in place, is 409 "a modpack is already being installed"), checks
the pack, stores the install as started and answers 202; a background task then:

1. downloads the pack into the panel (Modrinth: the `.mrpack` from `cdn.modrinth.com`; CurseForge:
   the pack zip through its download URL), at most 256 MB;
2. reads `modrinth.index.json` (the `minecraft` and loader dependencies, the files with
   `env.server` other than `unsupported` and their `fileSize`, their first download on a host the
   format allows: `cdn.modrinth.com`, `github.com`, `raw.githubusercontent.com`, `gitlab.com`) or
   CurseForge's `manifest.json` (the primary mod loader, the required files by project and file
   id), and collects the overrides: `overrides/` then `server-overrides/` (which wins) of a
   `.mrpack`, the manifest's `overrides` folder of a CurseForge pack, copied as they are compressed
   into one archive rooted at the server root (not unpacked and packed again). A file of the index
   that an override replaces is not downloaded (the format unpacks the overrides last, so it would
   be overwritten anyway). More than 256 MB of overrides are left out and the page says to upload
   them in Files;
3. removes the old mods when asked;
4. when the server's software choice or Minecraft version differ from the pack's, switches them like
   Settings › Software does (writing `BUILD_NUMBER` back to `latest`) and waits up to 30 minutes for
   the reinstall; the loader's own build is the newest the egg installs for that version (no egg
   variable pins an exact Forge or Fabric loader build). While the reinstall runs, Wings already
   downloads the files whose folder the reinstall leaves alone (`mods/`, `config/`…: anything but
   the root, `libraries/`, `versions/`, `.fabric/`, `cache/`) and the overrides archive is written
   to the root as `.modpack-overrides.zip`;
5. once the reinstall is over (at once when nothing had to change), Wings unpacks the overrides
   while it downloads the files that had to wait (the two never name the same path). Files are
   downloaded three at a time (Wings' `limits.server_concurrent_pulls`, 3 by default), each waited
   for; each folder is made once. A file that fails (a dead link, a CurseForge author who forbids
   downloads by other apps) is listed as skipped instead of failing the pack; CurseForge files that
   are not `.jar` (resource and shader packs, which only clients load) are left out.

Paths in a pack never leave the server's folder (absolute paths, `..` and drive letters are
dropped). The state (step, files done of total, their bytes of the total the pack lists, skipped
files, error) is kept in the cache, written every second while it runs (for 3 hours) and kept an
hour after; the page polls it every 3 seconds and shows it above the installed list ("Modpack
installation started" with a progress bar: the pack's bytes while it downloads, then the files done
of the total and their size; files already count during the reinstall; then "Modpack installed" or
"Modpack installation failed" until closed), and toasts when it ends. When the reinstall starts,
the page sends the player to the console, which shows the same bar until the install ends
([While a server installs](#while-a-server-installs)). Activity: `server:minecraft.modpack.install`
when it ends.

## Bedrock players

**Add Bedrock support** (or **Update Geyser** once it is there) on Plugins & Mods (permission
`minecraft.bedrock`), on Paper and its forks, Fabric and NeoForge (Geyser has no build for Quilt or
Forge; the button is hidden there). It asks for a confirmation that says what it installs, with the
address Bedrock players join once there is one (`shared/src/minecraft/bedrock.rs`):

1. **The port.** The server's allocation noted `Bedrock (Geyser)`, else (a Geyser set up by hand) a
   non-primary allocation on the port its config listens on; else the panel takes a port the way a
   player's Add does (the first free one above the primary inside the deployment port ranges, made
   when missing, [allocations.md](allocations.md)), and when the ranges are full the node's lowest
   free port on the primary allocation's IP (ports something on the node already listens on are
   skipped), and adds it to the server with that note, under the server's allocation lock. It does
   not count against the server's allocation limit. Wings maps every allocation for TCP and UDP, so
   Bedrock's UDP listener is reachable. No free port: 409 "this node has no free port left for
   bedrock".
2. **The jars.** Old Geyser and Floodgate jars are deleted; Geyser is pulled from GeyserMC's build
   API (`download.geysermc.org/v2/projects/geyser/versions/latest/builds/latest/downloads/<platform>`,
   `spigot` for the Paper family) as `Geyser-<Platform>.jar`, Floodgate from GeyserMC for the Paper
   family and from Modrinth (project `floodgate`, for the server's version) for Fabric and NeoForge.
   Without a Floodgate build, Bedrock players sign in with a Java account (`auth-type: online`) and
   the dialog says so.
3. **The config.** An existing `plugins/Geyser-Spigot/config.yml` (`config/Geyser-Fabric/…`,
   `config/Geyser-NeoForge/…`) gets `bedrock.port`, `remote.port` (or `java.port` in newer configs)
   and `auth-type` set, comments kept; without one the panel writes a short config with those and
   `address: auto`, and Geyser adds its defaults on start.
4. A running server is restarted after 5 seconds (the downloads run in Wings' background).

Activity: `server:minecraft.bedrock.install`.

## Setup

A Minecraft server a player creates ([create-server.md](create-server.md)) gets a
`server_onboardings` row and is created **without its install**: Wings is told to skip the egg's
install script (`skip_installer`, Wings' `skip_scripts`), so the server is never marked installing,
stays empty and is not started. Its player lands on **Set up your server** (`/minecraft/setup`) at
once, and the setup is what installs it. Servers an admin creates or imports have no row: they
install and start as before and never see the setup. (Wings still reports the skipped install; the
install callback leaves that report without the "server installed" mail and notification while the
setup waits, `remote/servers/{server}/install.rs`.)

While the setup waits, **the setup comes first** for everyone who may answer it (the owner, admins,
subusers with `minecraft.settings` and `minecraft.players`): every page of the server, deep links
and the console's popout included, sends to it (`ServerStateGuard`, with a warning toast that says
why), and the server's sidebar shows only **Set up** (the global links above it, Home, Admin and
View admin, stay). Not while the server is suspended, moving, on a node in maintenance or parked
([limbo.md](limbo.md)): those screens come first. A subuser without those permissions is not sent
there and sees the server's pages as they are. A start is held as well: the `setup` start gate
([start-gates.md](start-gates.md)) answers every start and restart through the power API with the
setup page while the setup waits, so a server whose setup was never finished stays empty and
cannot be started (the setup starts it when it is done).

The page is the Pelican panel's setup wizard (`elements/Wizard.tsx`): numbered steps across the
top, Back / Next (Enter goes on), **Finish setup** on the last one. The steps:

- **Server software** (with `settings.software`, when the game has software choices or a version,
  or takes modpacks): the game's choices as cards with what each takes, then the Minecraft version
  (Latest by default); next to them, with `minecraft.content` too, a **Modpack** card when the
  game can run a mod loader (`modpacks.loaders`). Modpack replaces the version with the Modpacks
  catalog's rows (icon, name, description, downloads): popular packs at once, a search above that
  filters as it is typed, and Modrinth / CurseForge when both are offered. A click picks the pack
  with its newest version the server can run and starts installing it at once; the picked pack
  stays as the one marked row with a small version select (changing it restarts the install) and
  **Pick another pack**. A pack brings its own software and version; Next needs one picked;
- **Bedrock support** (with `minecraft.bedrock`, when the chosen software, or the picked pack
  version's loader, runs Geyser): yes, or Java only (the default);
- **Player accounts**: premium accounts only (`online-mode=true`, the default) or cracked clients,
  with the warning;
- **Who is it for**: private (the whitelist, the default) or public, with the warning;
- **Players**: the whitelist (when private) and operators, up to 20 valid names each.

What the server runs starts being put in place the moment its step is left, while the rest is
still being answered: a click on a pack, or **Next** on Server software, sends the pick
(`PUT /onboarding/software`, stored on the row's `answers` while it is pending), also when it is
what the server was created with, since that pick is what installs it. The setup's worker
(`minecraft::onboarding`, one per server under the server's software lock, after the request) then
starts at once (there is no first install to wait for):

- for a modpack, the pack is downloaded and read (its progress bar shows the bytes), then the
  server is switched to the pack's loader and version and installed, as [Modpacks](#modpacks)
  describes; on a server that was never installed the install runs even when it already has the
  pack's loader and version (`modpacks::Start::reinstalling`);
- for software or a version, switches them like Settings › Software does, an install it waits for;
- when the pick changed nothing (the software it was created with), or a pack stopped before its
  install, the server is installed as it is (`install_server`), so it never stays empty once a
  pick went in. The progress remembers that the setup installed it (`installed`); a progress lost
  from the cache only costs one more install.

A server created before installs were skipped still had its first install: an install that runs is
waited for (step `waiting`), and the setup installs it once more. The end of an install is noticed
when the node reports it (upstream's `InstallCompleted`, which `server_software::register`
follows), else at a look every 2 seconds (an end reported to the other panel instance). Picking
again replaces the pick: a pack still downloading or reading is dropped at once; a pack that is
downloading its files stops starting more (the ones running finish); an install that began is
always waited for, then the new pick follows, so two installs never run at once. The files the
setup's packs downloaded (listed in the cache beside the progress) are deleted before a different
pick goes in, also when the pack had finished. The setup page shows the progress above the
questions (the step, a modpack's bar, and while the server installs the console's install banner
with Wings' progress), and "The chosen software is installed" once it is in place; that state is
kept 7 days, the running ones 3 hours.

**Finish setup** stores the answers on the row (`completed`, once: a second submit is 409), goes to
the console and says what happens next (installing while no pick installed the server yet or one is
being put in place, restart to apply, or written). The answers carry the software as picked (not as
changed), so the worker puts it in place when no pick was sent before (installing the server with
what it was created with, also when the setup had no software step) or it differs from the last
one. Once it is in place, the worker writes `online-mode`, turns
the whitelist on or off and adds the names (looked up at Mojang in online mode; names without an
account are listed as skipped), installs Geyser when asked, and starts the server. A part that
fails is listed and the rest still applied; an install that failed stops it ("reinstall it from
Settings"). The console shows each step (polled every 3 seconds, also while the server reinstalls;
kept in the cache 3 hours while running and an hour after), with the modpack's bar while it
installs one, then whether it worked, until closed. A worker that died with its panel instance (a
restart) is taken up again by the next look at the setup. Activity:
`server:minecraft.onboarding.complete` when it ends.

While the server installs, the routes the setup needs answer (the setup's own, and the reads of
Settings › Software, its versions and the modpack search, versions and progress), so the setup can
be answered and its progress followed during the installs it causes. Plugins & Mods' reads answer
too (`GET` of its lists, search, versions, icons, Bedrock and Modpacks); an install or change there
is still 409 "server is currently installing", like everything else.

### While a server installs

While a server installs or reinstalls (status `installing`; any server, not only Minecraft), its
sidebar shows only **Console**, where the install shows (Wings' output and progress, the install
banner with Cancel), and every other page of the server sends to the console (`ServerStateGuard`):
the page a player lands on keeps the install in view. A setup that waits keeps its own page and
shows only **Set up** instead (its progress and the install banner are on it). The console also
follows a modpack's install there (`ConsoleModpackCallout`, with `minecraft.content`): asked while
the server installs, it shows the pack's bar (the step, files and size) through the reinstall the
pack causes and its end ("Modpack installed" or failed, until closed), unless a setup shows the
pack in its own progress. Plugins & Mods is not open during installs any more: a pack installed
from it leaves the page for the console when its reinstall starts. A restore from a backup, a
failed install and a move keep upstream's screens.

### The egg

[`docs/eggs/minecraft-java.json`](../eggs/minecraft-java.json) is the Minecraft: Java Edition egg the
pages are made for: one egg for Purpur (Paper below 1.14.1), Fabric, Forge and NeoForge, chosen by
`MC_SOFTWARE`, with `MINECRAFT_VERSION` and `BUILD_NUMBER`, the `eula` feature and a startup command
per kind (jar, old Java, mod loader). Import it in Admin › Nests (a nest's Eggs tab, Import), then add it to
the games catalog (Admin › Settings › Hosting › Games) with `MC_SOFTWARE` as the software variable
and the choices `purpur`, `fabric`, `forge`, `neoforge`, each with its startup command. Other
Minecraft eggs work too; this one is the one the setup and Modpacks switch between softwares in.

## Game Settings

`/server/<id>/minecraft/settings`, permission `minecraft.settings` (read and change; the files hold
secrets such as Paper's Velocity secret, so reading needs it too). One tab per file that is on the
server:

| Tab | File | Shown on |
|---|---|---|
| server.properties | `server.properties` | every Minecraft server |
| bukkit.yml | `bukkit.yml` | plugin servers (Paper and the like) |
| spigot.yml | `spigot.yml` | plugin servers |
| paper-global.yml | `config/paper-global.yml`, else the older `paper.yml` | plugin servers |
| purpur.yml | `purpur.yml` | plugin servers |

A file the server has not written yet has no tab; with none at all the page says to start the
server once. Files are read up to 512 KB.

**server.properties**: every key except the ones the panel manages (`server-ip`, `server-port`,
`query.port`, `rcon.port`, `rcon.password`), as a switch (`true`/`false` keys and the known
toggles), a number (the known numeric keys, or a value that is a whole number), a choice (the
gamemode, difficulty, level type and the like, when the current value is one of the choices) or
text. Numbers and choices are checked before anything is written. Values are read and written
with Java's escapes, as the game writes them (`level-type=minecraft\:normal`, `\u00A7` in an
older `motd`), so the form shows `minecraft:normal` and `§`.

**The YAML files**: every single-line value (true/false, null, numbers, text) by its dotted path,
grouped under its top-level key. Lists, block values and values spread over several lines are not
shown; **Edit as Text** opens the file in the file editor for those (with `files.read-content` and
`files.update`). A value keeps its type: a number stays a number, text that would read as another
type is quoted.

**Save** sends only what changed (up to 1000 values). The panel reads the file again, changes those
lines and nothing else (comments, order, blank lines and keys it does not show stay as they are)
and writes it only when something differs; activity `server:minecraft.settings.update` with the
file and the count. The change applies when the server restarts: the restart button in the
header (with `control.restart`, icon-only like the console's power buttons, so Save stays the
page's one filled button) asks first, then restarts the server through the power route, so a start
gate holding the start sends the user to its page, as the Pelican panel's Game Settings restart
did.

## Players

`/server/<id>/minecraft/players`, permission `minecraft.players`, laid out like the Pelican panel's
Players page. The **Whitelist** section holds **Only allow whitelisted players**: `white-list` and
`enforce-whitelist` in `server.properties` (both set together), and `whitelist on`/`off` on the
console while the server runs. Under the switch, a server in offline mode says that anyone can join
under any name.

Below it, one table of everyone on the whitelist (`whitelist.json`), an operator (`ops.json`, with
the level), banned (`banned-players.json`, with the reason) or who has played (a file in
`<world>/playerdata`, named from `usercache.json`; "Name not known yet" when the cache has
forgotten them; the first 1000 files), sorted by name, with a search on the name and the UUID: the
player's head and name (a link to their [details](#player-details)) with **Online** while they
play, over the UUID (copied on a click) and "Last played" (when their file was last written),
Whitelisted (a check or a cross), Operator ("Level 4") and Banned (the reason on hover), "—" when
not. A row without a name has no actions: the lists are kept by name. The Banned column and the ban links are v3's own; Pelican
has no bans. **Add player** (the table's action) takes a Minecraft username (1 to 16 letters, digits
and `_`) and **Give them**: access to the server (the whitelist), operator powers, or both. A row's
text links whitelist or remove from the whitelist, make or remove an operator, ban with an optional
reason (up to 200 characters) or pardon. Taking something away, making an operator and banning ask
first. **Reload** in the header reads the files again. When the lists cannot be read (Wings does not
answer), the page shows only "Player lists unavailable".

How a change is made, like the game itself does it:

1. A server in online mode needs a real account: the name is looked up on Mojang
   (`api.mojang.com`, cached a day as `minecraft::profile::<name>`, a miss 5 minutes) and stored
   with Mojang's spelling and UUID; an unknown name is refused. In offline mode the UUID is the one
   the server computes itself (`OfflinePlayer:<name>`, version 3).
2. While the server runs and the caller also has `control.console`, the command is sent
   (`whitelist add`, `op`, `ban <name> <reason>`, `pardon`, …) and the server writes its own file.
3. Otherwise the panel edits the JSON file the way the server writes it (an operator at
   `op-permission-level`, a ban "forever" by "Server"); the server reads it at its next start.

A change that is already in place (adding someone who is on the list) does nothing. Every change is
in the activity log as `server:minecraft.players.{whitelist,unwhitelist,op,deop,ban,pardon}` with
the name, the reason and whether it went through the console; the switch as
`server:minecraft.players.enforce`.

### Player details

`/server/<id>/minecraft/players/<uuid>`, permission `minecraft.players`, opened from a row of the
table (not in the sidebar); `shared/src/minecraft/player_data.rs` and `player_images.rs`, the page
in `frontend/src/pages/server/minecraft/players/ServerMinecraftPlayer.tsx`. A UUID nobody knows (not
on a list, not in `usercache.json`, no data file) is a 404.

Where it comes from: the world is `level-name` in `server.properties` (a plain folder name), the
player's data `<world>/playerdata/<uuid>.dat` (gzip NBT, read with the `fastnbt` crate), the
statistics `<world>/stats/<uuid>.json`, all through Wings. A running server writes a player's file
every few minutes and when they leave, so the page shows the last save ("Last saved" in the header,
and a note while the server runs). A file that cannot be read shows a red callout; a player without
one shows only the header, Access and their statistics. Both item formats are read (`Count`/`tag`
before 1.20.5, `count`/`components` after, armour in `equipment` from 1.21.5), the old numeric
`Dimension`, both attribute names for maximum health, the old and new respawn fields, and the old
flat statistics (`stat.mineBlock.…`, before 1.13).

- **Header**: the head, the name, **Online**/**Offline** (only while the server runs and the caller
  has `control.console`), **Bedrock** for a Floodgate UUID, the UUID (copied on a click), the game
  mode (a choice), **All players** and **Reload**. Who is online is asked once when the page opens
  and on Reload, never on a timer: the console is sent `list uuids` (`minecraft:list uuids` on
  Paper, past plugins that replace `list`) and the answer, read from the console, is reused for
  10 seconds. On a server whose `list` has no UUIDs (before 1.13) the name decides.
- **Health and experience**: hearts and food as the game draws them (half icons; more hearts with a
  higher maximum health), the level with its bar and the total points. **Heal**
  (`effect give <uuid> minecraft:instant_health 1 20 true`), **Feed**
  (`effect give <uuid> minecraft:saturation 1 20 true`) and **Kill** (`kill <uuid>`, asks first)
  are console commands: they need the server running, the player online and `control.console`;
  otherwise they are disabled with the reason on hover. No Starve: it only serves griefing.
- **Access**: the Whitelisted, Operator and Banned switches make the table's changes (same
  confirmations, same activity); disabled while the server does not know the player's name.
- **Inventory**: armour and off hand, the 27 slots, the hotbar and the ender chest, each with its
  count, and the name (a renamed item's own), the enchantments and the id on hover. The icon comes
  through the panel (`/players/item-icon`): minecraft.wiki's inventory icon, else the item's or
  block's texture for the server's Minecraft version from mcasset.cloud; cached 7 days, a miss a
  day. An item without one (a mod's) shows its initials.
- **Position**: coordinates and dimension, the respawn point and the last death. **Teleport** to
  coordinates (in the dimension they are in, or another one), to the world spawn (`level.dat`) or to
  another player. While the server runs: `execute in <dimension> run tp <uuid> <x> <y> <z>` (or
  `tp <uuid> <x> <y> <z>`, `tp <uuid> <other uuid>`), the player online, `control.console`. While it
  is stopped: the file's `Pos` and `Dimension` change (and a ridden entity's position; fall
  distance reset), "to a player" being where that player was saved; `files.update`.
- **Game mode**: `gamemode <mode> <uuid>` while running, `playerGameType` in the file while stopped.
  With `force-gamemode=true` the server puts everyone back on the default when they join.
- **Statistics**: play time, player and mob kills, deaths, kills per death (deaths counted as at
  least one), the distance travelled by way of moving (centimetres shown as blocks), and the five
  blocks mined, items used and mobs killed most.
- **Delete player data** (only while the server is stopped; red section, one button, asks first):
  experience, inventory and armour, ender chest (edits in the data file, `files.update`), the whole
  player data file (the player starts over at the spawn), statistics, advancements (`files.delete`).
  What was not saved is greyed out.

An edit writes the file as the game does, keeping each tag's type (an `Int` stays an `Int`, a
`Float` a `Float`), and keeps the version before it as `<uuid>.dat_old`, the game's own backup name,
which it loads when the `.dat` is broken; deleting the data file deletes its `.dat_old` too, or the
game would load that. Deleted files go to the server's trash when it has one. Commands use the UUID,
so live changes need Minecraft 1.13 or newer.

Heads are 64×64 PNGs cut from the skin by the panel (face and hat layer): Mojang's session server for
an online-mode UUID, Geyser's skin API for a Bedrock (Floodgate) UUID, Mojang's profile by name
otherwise, the default skin when there is none; cached a day per UUID and name, 10 minutes after an
error. The browser only ever loads heads and icons from the panel.

Every change is in the activity log with the player's `uuid` and `name`:
`server:minecraft.players.{heal,feed,kill}`, `server:minecraft.players.gamemode` (`mode`, `live`),
`server:minecraft.players.teleport` (`destination`, `live`) and
`server:minecraft.players.delete-data` (`removed`).

## Worlds

`/server/<id>/minecraft/worlds`, permission `minecraft.worlds`, laid out like the Pelican panel's
Worlds page. A world is a folder in the server root with a `level.dat`; the `<world>_nether` and
`<world>_the_end` folders Paper-family servers keep beside it belong to it. Folders that are never
worlds (`plugins`, `mods`, `config`, `logs` …) and hidden ones are not looked into, and at most 12
folders are.

One card per world, the loaded one (`level-name` in `server.properties`) first, also before its
first start has generated it ("Not generated yet"), then the others by name with when they were last
saved. The badges say Active, Nether and The End (from the folders beside it). The loaded world's
card shows six tiles: the seed, the world type, the difficulty, the game mode (with "Hardcore"), the
structures and when it was last saved (`difficulty`, `gamemode` and `hardcore` are read from
`server.properties`, a number like `difficulty=0` by its name). Its actions:

- **Options**: name, seed (empty is random), generator settings (for superflat and single biome),
  world type, structures and data packs, written to `server.properties`; the server generates the
  world at its next start.
- **Generate**: the same world started over, with a new random seed (on by default) or the same one.
- The **upload** drop zone: drop or choose an archive, then **Upload and replace**. It empties
  `.world-upload`, uploads the archive there with the file manager's uploader (in parts, resumable,
  also in the uploads card; the button counts the percent) and, when the upload is done, starts the
  import. The panel unpacks it (Wings, in the foreground of a background task), finds the folder with
  `level.dat` (the top or up to two folders down, `__MACOSX` skipped), keeps or deletes the loaded
  world as below, moves the new one into its place (with `_nether`/`_the_end` siblings) and empties
  `.world-upload`. The page says "Importing the uploaded world…" and polls until it ends; a failure
  stays on the page for an hour. Archives: `.zip`, `.tar`, `.tar.gz`, `.tgz`, `.tar.xz`, `.tar.zst`.
  The import is started by the browser, so the tab has to stay open until the upload is done (also
  `files.create`).

These three need the server stopped (a yellow callout says so while it runs, and **Stop server** is
in the header with `control.stop`) and no import running. **Keep a copy of the current world** (on
by default) renames the loaded world's folders to `<world>-<date>` when the new one takes its name,
or leaves it as it is under another name; off, it is deleted (trash first when there is one). Either
way the kept world is a card of its own and can be loaded again, which is what Pelican's "keep a zip
copy" became.

Every card also has:

- **Use this world** (the other worlds): sets `level-name`; the server loads it from its next start
  (works while it runs).
- **Download**: one archive (zip) of the world and its dimension folders, streamed by Wings through
  the file manager's download (`files.read-content`). A running server is told `save-all flush`
  first when the caller also has `control.console`, so the archive has the last minutes of play.
- **Files**: the world's folder in the file manager (`files.read`).
- **Delete** (the other worlds): their folders go to the server's trash when it has one, else they
  are deleted.

Under the cards, three notes on bringing a singleplayer world, keeping a copy and switching worlds.
**Rescan** in the header reads the worlds again.

Activity: `server:minecraft.worlds.{create,activate,delete,import}`.

## Log check

Above the console of every Minecraft edition (a server, a proxy such as Velocity, Bedrock), for
whoever may read the console and files (`control.console` and `files.read-content`;
`shared/src/minecraft/log_check.rs`), like Aternos does it. The page asks every minute; the panel
then reads `logs/latest.log` through Wings (at most 4 MB) and, when there is none (Bedrock writes
none), it is empty or it is bigger, the console's last 100 lines Wings keeps, as the Pelican panel
did. It strips colour codes, masks secrets (`shared/src/redact.rs`: `key=value`, `key: value` and JSON
entries whose key looks secret such as passwords, RCON, tokens, API keys and webhooks; JWTs; Discord
bot tokens; the token half of Discord webhook URLs; `sk-`, `gsk_`, `ghp_`, `xox?-` keys) and uploads
it to mclo.gs (`api.mclo.gs/1/log`), which strips IP addresses itself. mclo.gs's analysis
(`/1/log/<id>?insights=1`) gives the problems and their first suggested fix.

One result per server, kept 24 hours (`minecraft::log_check::<server>`) and shared by everyone
watching. A log is uploaded only when it changed (MD5), a running server's at most every 2 minutes,
a stopped server's right away (the log with the crash); one upload at a time per server. It sits at
the top of the console page, above the title row, as on the Pelican panel. A clean log shows one quiet
line with a link; problems show as a card with up to three problems and their fixes, and at its end
"Ask neo to fix it" and the link to the whole log on mclo.gs; error lines without a known problem say
so. "Ask neo to fix it" shows when neo is offered (`settings.neo.enabled`) and the user has the
server's `neo.access`; it sends the window event `neo:ask` with `{ log: <mclo.gs id> }`, which the
neo chat answers by starting a chat on that log ([neo](neo.md)); neo's `read_mclogs` reads the
paste back through the same module (`log_check::paste`, `entries`). Without neo the card only links the
log. Admin › Settings › Hosting › Minecraft › Log Check turns it off (the console then shows nothing).

## Thread limit notice

The Pelican panel's `pid_limit` egg feature (eggs 1 Minecraft Java, 7 Velocity and 14 Bedrock carry
it): when the console of a starting or running server prints that it cannot create a thread
(`pthread_create failed`, `unable to create new native thread`, … the Pelican panel's
`PIDLimitSchema` list), a dialog opens once per run (`PidLimitModalFeature.tsx`). Admins read
"Memory or process limit reached" with the Wings setting to raise (`docker.container_pid_limit` in
`config.yml`, then restart Wings); everyone else "Possible resource limit reached" with the error to
pass on to the administrator. Any egg with the `pid_limit` feature gets it.

## Routes

Under `/api/client/servers/{server}/minecraft/content`, all with `minecraft.content`:

| Route | Does |
|---|---|
| `GET /` | The loader, its software value, the Minecraft version (as set and as resolved), the sources and kinds offered, the directory, whether modpacks are offered, the Minecraft versions to filter by (`game_versions`, the loader's) |
| `GET /search?source&kind&query&game_version&page` | One page of projects (`game_version` empty = any version, absent = the server's) |
| `GET /versions?source&project&kind` | The builds that fit, newest first, and whether the list is loose |
| `POST /install` `{source, project, version?}` | Pulls the file; 202 with the file and directory; activity `server:minecraft.content.install` |
| `GET /installed` | The jars and how many are still being identified |
| `DELETE /installed` `{file, with_data}` | Deletes the jar (and the plugin's folder); activity `server:minecraft.content.delete` |
| `POST /installed/toggle` `{file, enabled}` | Renames to or from `.disabled` |
| `POST /installed/update` `{file}` | Replaces the jar with Modrinth's newest build; 202 |
| `POST /installed/identify` `{file}` | Forgets what was remembered for the jar and identifies it again; answers its row (404 when it is gone; 10 per server a minute) |

Under `/api/client/servers/{server}/minecraft/settings`, with `minecraft.settings`:

| Route | Does |
|---|---|
| `GET /` | The files on the server, each with its fields (path, kind, value, choices) |
| `PUT /` `{file, edits: [{path, value}]}` | Changes those values; answers how many changed |

Under `/api/client/servers/{server}/minecraft/players`, with `minecraft.players` (the console is
used only with `control.console` too):

| Route | Does |
|---|---|
| `GET /` | The players (with everyone who has played and when they last did), whether the whitelist is on, online mode, the operator level, whether the server runs |
| `POST /whitelist`, `DELETE /whitelist` `{name}` | Adds to or removes from the whitelist; answers whether it applied live |
| `POST /operators`, `DELETE /operators` `{name}` | Makes or removes an operator |
| `POST /bans` `{name, reason?}`, `DELETE /bans` `{name}` | Bans or pardons |
| `PUT /enforce` `{enabled}` | Turns the whitelist on or off |
| `GET /online` | `{running, players: [{name, uuid?}], max}` from `list uuids`; `players` is null without `control.console` or when the console did not answer |
| `GET /item-icon?id&version` | An item's icon (PNG, cached by the browser a week); 404 when there is none, 400 for a bad id or version |
| `GET /{player}` | One player's [details](#player-details): lists, saved data, statistics, which files exist, whether the server runs or is stopped, whether deleting uses the trash; 404 for a player the server never knew |
| `GET /{player}/head?name` | The player's head (PNG, 64×64) |
| `POST /{player}/action` `{action: heal\|feed\|kill}` | The console command (also `control.console`; 409 when the server is not running or the player is not online) |
| `PUT /{player}/game-mode` `{mode}` | Live with `control.console`, or in the file of a stopped server with `files.update`; answers `{live}` |
| `POST /{player}/teleport` `{destination: {kind: coordinates, x, y, z, dimension?} \| {kind: spawn} \| {kind: player, uuid}}` | The same way; answers `{live}` |
| `DELETE /{player}/data` `{xp, inventory, ender_chest, player_data, statistics, advancements}` | Stopped server only (409 otherwise); edits need `files.update`, deleting files `files.delete` |

Under `/api/client/servers/{server}/minecraft/worlds`, with `minecraft.worlds`:

| Route | Does |
|---|---|
| `GET /` | The worlds, the generation settings, the difficulty, game mode and hardcore, the world types, whether the server runs, whether deleting uses the trash, the last import's state |
| `POST /` `{name, seed, level_type, structures, generator, datapacks, keep}` | A new world in place of the loaded one (server stopped); answers what was kept or deleted |
| `DELETE /` `{world}` | Deletes a world that is not the loaded one |
| `PUT /active` `{world}` | Loads that world from the next start |
| `POST /save` | `save-all flush` on a running server (also `control.console`) |
| `POST /upload` | Empties the upload folder (also `files.create`, server stopped) |
| `POST /import` `{archive, keep}` | Starts the import of the uploaded archive; 202 (also `files.create`) |

Under `/api/client/servers/{server}/minecraft/modpacks` (`minecraft.content`):

| Route | Does |
|---|---|
| `GET /` | The loaders a pack may be for, the sources, whether the server runs, the current install |
| `GET /search?source&query&game_version&loader&page` | One page of modpacks for those loaders (`loader`: only that one of them), for any Minecraft version unless `game_version` is given |
| `GET /versions?source&project` | The pack's versions, newest first |
| `POST /install` `{source, project, version, clean}` | Starts the install (also `settings.software`, server stopped); 202 with the install |

`/api/client/servers/{server}/minecraft/bedrock` (`minecraft.bedrock`): `GET` whether Geyser runs on
the software, the jar, the port and address; `POST` installs or updates (`{updated, floodgate, port,
address, restarted}`).

`/api/client/servers/{server}/minecraft/onboarding`: `GET` (`minecraft.settings`) whether the setup
waits, when it was answered, the progress (`step`, `software` and `software_done`, `installed`,
`problems`, `fatal`, `error`, `skipped`), the picked modpack's install (`modpack`, the Modpacks state), which
software choices and loaders run Geyser, and which software choices take modpacks with their loader
(`modpack_loaders`) (404 for a server without one); `PUT /software` the software picked so far
`{variant, version, modpack}`, put in place at once (`minecraft.settings` + `settings.software`, plus
`minecraft.content` for a modpack); 202, 409 when already answered; `POST` the answers `{variant,
version, modpack: {source, project, version}, bedrock, online_mode, private, players, operators}`
(`minecraft.settings` + `minecraft.players`, plus `settings.software` to change the software,
`minecraft.content` for a modpack, `minecraft.bedrock` for Bedrock); 202, 409 when already
answered.

`GET /api/client/servers/{server}/minecraft/log-check` (`control.console` + `files.read-content`):
`{enabled, result}`, the result being `{id, url, errors, problems: [{message, solution}], checked}`;
502 when the log could not be checked.

## Without noprofit.space

Nothing here uses noprofit.space.

## What to check

- A Paper server: Plugins & Mods appears after Files, titled "Plugins"; a Fabric server's is titled
  "Mods & Modpacks"; a FiveM or other server does not show it.
- Installed on this server: plugins identified (hash, name, " ~" for a name match), a turned-off jar
  shows Disabled, an old plugin shows the arrow badge and the Update button, a plugin without its
  dependency shows "needs y"; Identify on a row re-identifies it; Rescan reloads the list.
- The catalog: search, Filters › Source, Type and Minecraft version, Apply filters, remove an active
  filter; 1-Click Install and Versions; the file appears under Installed and in `/plugins`; the
  column manager hides Author and Categories.
- Admin › Settings › Hosting › Minecraft: store a CurseForge key, CurseForge appears as a source.
- Game Settings on a stopped Paper server: tabs for server.properties and the YAML files that
  exist; change a switch, a number and a choice, Save, and the file in the editor keeps its
  comments; a wrong number is refused; Edit as Text opens the file.
- Players on a running server: Add player with "Access and operator powers", ban with a reason
  (hover the Banned badge), pardon, Remove from whitelist (asks first); the console shows the
  commands and the table updates. The same on a stopped server writes the JSON files ("it applies
  the next time the server starts").
- The "Only allow whitelisted players" switch on and off; `server.properties` shows `white-list` and
  `enforce-whitelist`. Search finds a player by part of the name.
- An unknown name on an online-mode server is refused; any name works in offline mode.
- Players lists everyone who has played (with "Last played"), with their heads; Online shows next
  to whoever plays while the server runs; a name opens their details page.
- Player details on a running server with the player online: health, food and level match the game
  (after a save); Heal, Feed and Kill (asks first) work and the console shows the commands; the
  game mode choice changes it in the game; Teleport to coordinates in the Nether, to the spawn and
  to another player. With the player offline these are disabled with the reason on hover.
- The inventory, armour, off hand and ender chest match the game, with counts, names and
  enchantments on hover; a modded item shows its initials. A 1.20.4 and a 1.21.5+ server both work.
- Statistics: play time, kills, deaths, distances and the top blocks, items and mobs.
- On a stopped server: change the game mode and teleport (the toast says it applies on the next
  join; the player appears there); Delete player data with only the inventory ticked, then start
  and join: the inventory is empty and `<uuid>.dat_old` is next to the file. Ticking the player data
  file starts them over at the spawn; with the trash on, the files are in the trash.
- A subuser with `minecraft.players` but not `control.console` sees the details but no Online
  badge, and Heal/Feed/Kill are disabled.
- A subuser without `minecraft.settings` or `minecraft.players` does not see those pages.
- Game Settings: `level-type` shows as a choice (Normal etc.) on a server the game wrote
  `minecraft\:normal` into; a MOTD with `§` colours saves and the server shows the colours.
- Worlds on a running server: the yellow callout, Options, Generate and the drop zone are locked
  ("Stop the server first"), Stop server in the header stops it and they unlock.
- The loaded world's tiles match `server.properties` (seed, type, difficulty, game mode, Hardcore,
  structures); the Nether and The End badges show on a Paper server.
- Options on a stopped server with a seed and Keep on: the old world gets its own card as
  `world-<date>`; Use this world on it and start, the old world is back. Generate with a new seed
  starts the same name over.
- Upload: drop a zipped world (with and without a wrapping folder) on the drop zone, Upload and
  replace counts up, then "Importing the uploaded world…", then the card updates. A `.txt` is
  refused under the drop zone.
- Download on a running server: the zip has the world, `world_nether` and `world_the_end`.
- Delete a world that is not loaded: it shows up in the file manager's trash.
- Modpacks on a stopped Fabric server: Filters › Type Modpacks, clear the version, install a
  Modrinth pack for another Minecraft version; the callout above the list shows the pack
  downloading (its size); when the reinstall starts the page goes to the console, whose sidebar
  shows only Console, and the console shows the installing banner and the pack's bar:
  "Reinstalling the server…" with the mods already counting up (files of total and their size),
  then "Unpacking configs…", then "Modpack installed"; the sidebar is back once the reinstall
  ended; the server starts with the pack's mods and configs; Settings › Software shows the pack's
  version. A second install meanwhile, or Settings › Software, says the software is being changed.
- The same with a CurseForge pack (with a key) on a Forge server; a pack whose author blocks
  downloads lists the skipped mods.
- Modpacks on a running server: Install is disabled and its tooltip says to stop it.
- Bedrock on a Paper server: Add Bedrock support, Confirm; Network shows a new port noted "Bedrock (Geyser)";
  `plugins/` has Geyser and Floodgate; a Bedrock client joins on the shown address. Update Geyser
  keeps the same port.
- Bedrock on a Fabric server: Geyser-Fabric and Floodgate from Modrinth in `mods/`.
- The log check: start a server with a broken mod; at the top of the console page a card lists the
  problem and its fix, with "Ask neo to fix it" (with neo on and `neo.access`) and View log, a link
  to mclo.gs where passwords in the log show as `••••`. A clean start shows the one quiet line.
  Turning Log Check off in Admin › Settings hides it.
- Create a Minecraft server as a player: the create page opens Set up your server at once; the
  server does not install (no installing banner, no "server installed" mail or notification) and
  its files are empty. The sidebar shows only Set up; Console, Files, Schedules, Backups, Settings
  and a deep link such as `/server/<id>/schedules` typed by hand all go back to the setup with the
  warning toast; Start from the server list goes to the setup too. Walk the wizard: Fabric and an
  older version, no modpack, Bedrock yes, cracked clients, private with two names and an operator;
  Next on Server software starts the install at once (the setup page shows "Installing the server
  with the chosen software…" and the installing banner); Finish setup goes to the console, which
  shows installing, settings, Bedrock, starting, then "Your server is set up", with the whole
  sidebar back; `server.properties` has `online-mode=false`, `white-list=true`, the lists hold the
  names, Geyser is in `mods/` and the server runs. A made-up name in online mode is listed as not
  added.
- Keep the software the server was created with and press Next: it is installed all the same.
  Finish without a software step (a subuser without `settings.software`): the console shows the
  install, then the rest.
- The same with a modpack: the Modpack card shows popular packs with icons at once; a click on one
  starts it at once (search, the source switch and the version select work too), the setup page
  shows the pack's bar above the questions (downloading, installing with the mods counting up),
  also for a pack of the loader and version the server was created with, and "The chosen software
  is installed" once it is in place; Finish setup then only writes the settings and starts the
  server. With Purpur chosen the Modpack step is not there.
- Pick Fabric, Next: the install starts; go back, pick Purpur, Next: it switches after that
  install, never during it. Pick a large pack, and while its mods count up go back and pick no
  pack: the downloads stop, the pack's mods are deleted and the server gets the Fabric version
  picked.
- A subuser with Game Settings and Players opens a server still waiting for its setup: every page
  goes to the setup, like for its owner. A subuser without them sees the server's pages; Start
  goes to the setup page, which they may not open.
- A server an admin creates installs and starts as before and has no setup; while it installs (or
  any server reinstalls from Settings) the sidebar shows only Console and other pages go to the
  console.
- Which servers: a Paper server shows the Minecraft pages; a Velocity server and a Vanilla Bedrock
  server show none of them in the sidebar, and `/server/<id>/minecraft/settings` typed by hand goes
  to the not-found page; both still show the log check above the console.
- The log check on a Bedrock server (no `logs/latest.log`): after a start the card or quiet line
  comes from the console's last lines.
- Game Settings: the restart icon in the header asks first, then the console shows the restart; a
  subuser without `control.restart` has no icon. With the start queue holding starts, the restart
  goes to the queue page.
- Thread limit notice: on a running Minecraft server, send `say unable to create new native thread`
  in the console: the dialog opens once per run (a second `say` does not open it again; after a
  restart it does), as an admin with the Wings setting, as a player with the error to pass on.

### Core and Edge Bedrock networking

At configuration sync Core uses the same public IPv4 lookup as server subdomains, including the allocation alias for wildcard binds. Edge uses the node’s provider metadata. Atlas is excluded. If no usable IPv4 resolves, the panel skips the overrides.
Wings writes `server-public-ip` and `server-udp-ports` in Bedrock's server.properties at startup.
The UDP port matches the primary TCP allocation. Moving between Core and Edge nodes refreshes both values.

For Java servers and proxies, the panel appends Geyser's NetherNet and advertised address properties
to `JAVA_TOOL_OPTIONS`. These require a [compatible Geyser build](https://geysermc.org/blog/preparing-for-nethernet/).
The allocation marked `Bedrock (Geyser)` supplies the separate Geyser port. Manual installations
without that marker keep their configured port and need a forwarded allocation for it.
No plugin is installed by this step. Running servers pick up changes on their next start.
