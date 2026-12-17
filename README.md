# The Divinity Games

Ten rivals enter the court of the Universal Heart. Choose one champion, win five seals, and see what she wishes for when the throne wakes.

## Play

Start **Story mode** for the five-trial campaign. Each win saves the next trial in the current browser. Retry defeats or draws. Completing a journey records a crown for that character. **Quick play** lets you choose any game and CPU rival. **Two players** is local multiplayer on one shared screen. It works best with a shared keyboard or tablet. There is no online matchmaking.

| Control | P1 | P2 |
| --- | --- | --- |
| Move, aim, jump or block | WASD | Arrow keys |
| A / B / C | F / G / H | J / K / L |
| Pause and review controls | Esc | Esc |

On phones, rotate to landscape for a wider view. Touch pads support simultaneous presses. Jewel Rush also accepts direct drags and taps. Use the speaker control to mute or restore audio. Audio begins after your first input.

| Trial | Win condition | Actions |
| --- | --- | --- |
| Heart Duel | Win two rounds by knockout or health | Strike, kick, power. Down blocks, Down + Strike uses a technique, A A B chains a finisher. |
| Skybound | Reach the far heart gate first | Jump twice, dash, use five gems to cast. |
| Heartvault | Bank the most treasure across three chambers | Slash, dash, cast. Bring keys back to the chest. |
| Jewel Rush | Score the most points in 75 seconds | Pick adjacent accessories, reveal hint, cast. |
| Star Games | Win the most medals across Sunrun, Moonshot and Crownfall | Actions A and B change by event. C triggers your champion’s boon. |

## Run locally

Use Node.js 22 or newer. There are no runtime packages, external services or keys.

- `npm start` serves the game on http://127.0.0.1:4110.
- `npm test` exercises controls, audio, powers, local outcomes and CPU simulations.
- `npm run build` creates a static site in `dist/`. Run `node serve.js dist` to preview it.

The browser loads ES modules and local artwork over HTTP. Vercel uses the static build from vercel.json. The roster and animation mapping live in court.js. Game logic uses a fixed 60 Hz step. Each module under games/ exposes the same update, draw and result contract. The soundtrack and effects use Web Audio.

The art is original fantasy pixel art derived from user-supplied references. Source photographs are excluded. Font licenses accompany the three local fonts in assets/.
