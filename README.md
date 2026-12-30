# ChristmasCast

Christmas party games for the living room. The TV shows the game through a Chromecast, a laptop runs it, and every phone in the room is a controller. Nobody installs an app: scan the code on the TV and play.

## Play

You need a laptop with [Node.js](https://nodejs.org) 20 or newer, a Chromecast, and everyone on the same Wi-Fi.

```
git clone https://github.com/frankamp/christmascast
cd christmascast
npm install
npm start
```

1. The laptop lists the Chromecasts it finds. Type the number of your TV and press Enter. The first launch can take up to a minute on slow internet.
2. Scan the QR code on the TV with any phone, type a name and tap Join.
3. Vote for a game and lock it in. It starts when everyone is locked in, or shortly after most people are.

No Chromecast? Open the TV link it prints in any browser, for example on a laptop plugged into the TV. Laptops can also join as players, using WASD, the arrow keys and space.

To go straight to a TV next time: `npm start -- "Living Room TV"`

## How it works

- **Voting:** everyone picks a game on their phone. During a game, open Menu to vote to move on; it needs a majority.
- **Scoreboard:** points carry across every game and are saved in `data/scores.json` on the laptop. Delete that file to start again.
- **Recordings:** every match is saved in `data/games` on the laptop, with the names people typed, and nothing is sent anywhere. `node bench/replay.js` lists them, `node bench/replay.js last` tells the story of the newest, and `node bench/replay.js last watch` plays it again. Only the newest 300 are kept. Start with `NO_RECORDING=1 npm start` to record nothing.
- **Elves** fill empty places in action games when there are only a few of you.
- **Dropped phones** can rejoin within 20 seconds and keep their place.

## Games

| | |
|---|---|
| ![Snow Tanks](docs/snow-tanks.png) **Snow Tanks** | ![Ostrich Derby](docs/ostrich-derby.png) **Ostrich Derby** |
| ![Present Grab](docs/present-grab.png) **Present Grab** | ![Save the Tree](docs/save-the-tree.png) **Save the Tree** (co-op) |
| ![Christmas Survivors](docs/christmas-survivors.png) **Christmas Survivors** (co-op) | ![Levelling up in Christmas Survivors](docs/upgrade.png) Levelling up |
| ![Chimney Drop](docs/chimney-drop.png) **Chimney Drop** | ![Reindeer Dash](docs/reindeer-dash.png) **Reindeer Dash** |
| ![Christmas Quiz](docs/christmas-quiz.png) **Christmas Quiz** | ![Sketchy Santa](docs/sketchy-santa.png) **Sketchy Santa** |
| ![Great Minds](docs/great-minds.png) **Great Minds** | ![Too Many Drivers](docs/too-many-drivers.png) **Too Many Drivers** (co-op) |

**Everyone for themselves**

- **Snow Tanks:** drive with one thumb, aim and throw with the other. First to 10 wins.
- **Ostrich Derby:** jump the candy canes and hold to sprint, but do not run out of puff. Keep hold of your phone at the finish line.
- **Present Grab:** collect the most presents in a minute. Gold is worth 3. Run from the Grump, who steals them.
- **Chimney Drop:** your sleigh flies itself. Tap to drop presents into the chimneys below; narrow ones score more, and the star doubles it.
- **Reindeer Dash:** tap left, right, left, right as fast as you can. Three heats.
- **Christmas Quiz:** six questions, answered on your phone. Faster correct answers score more.
- **Sketchy Santa:** one person draws on their phone while everyone else guesses, one guess each. Needs two or more people.
- **Great Minds:** two choices, and you score by picking what most people pick. Needs three or more people.

**Together**

- **Christmas Survivors**: five levels with a boss in each. Your weapons fire themselves, so keep moving, collect sugar and pick an upgrade on your phone each time the team levels up. Upgrades come in four families (Frost, Spark, Sweet and Hearth) with bonuses for sticking to one, some pairs of weapons fuse into a new one when both reach level 2, and one player's frost sets up another's lightning or fire.
- **Save the Tree:** tower defence with 8 towers and 12 waves. One person places towers from their phone while everyone else fights and grabs coins. The builder changes every wave. Save the tree and a harder bonus level opens on a new icy track.
- **Too Many Drivers:** one sleigh, and everyone steers it at once. Collect presents and dodge the clouds and trees.

Co-op games give no points; the team plays to beat its own best run. The scoring games can be played one at a time or as a campaign, which plays them all in a row and crowns a champion.

## If something goes wrong

- **Phones cannot open the page:** check they are on the same Wi-Fi, not a guest network, and that the laptop firewall allows Node.
- **Wrong address in the QR code** (a VPN, or several networks): `HOST_IP=192.168.1.20 npm start`
- **Port in use:** `PORT=3100 npm start`
- **The TV shows an error on launch:** the Chromecast needs the internet to start. After that the game only uses your own network.

There are no passwords and no encryption, so run it on a home network you trust.

## Technical notes

The laptop runs the simulation at 30 steps a second and sends small position updates. The Chromecast draws them itself, so no video is streamed. It loads the page through [DashCast](https://github.com/stestagg/dashcast), a public Cast receiver, so there is no developer account to set up. That also means launching depends on DashCast staying online.

On an older Chromecast, sprites are cheap but getting pixels to the screen is not. One opaque WebGL canvas at half size, with nothing layered on top, beat every other approach we measured. Its processor is slow too, so the laptop works out the whole picture (`picture.js`) and sends it as plain numbers that the Chromecast's graphics chip reads directly.

A game is a class in `games/` with no networking in it: see `games/base.js` and `games/tanks.js`. Run the tests with `npm test`.
