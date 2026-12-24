# Open Line: a WebSocket chat you can see

Type a message and watch it fly from you, through the server, to everyone in the room at the same moment.

<a href="https://saiganesh-dinavahi.netlify.app/open-line/"><img src="docs/open-demo.svg" alt="Open live demo" height="52"></a>

**Live demo: [saiganesh-dinavahi.netlify.app/open-line](https://saiganesh-dinavahi.netlify.app/open-line/)** (a practice room with four scripted friends; run the server to chat with real people)

![The room: a message flies from one person through the server to everyone](docs/screenshots/room.png)

A normal web page has to keep asking "anything new?". With a **WebSocket** the page opens one line and leaves it open, like a phone call, so both sides can speak at any time. This project shows that idea in a picture, with a real chat behind it.

| Pick a face and join | At night the room gets dark by itself |
|---|---|
| ![Join screen](docs/screenshots/join.png) | ![Practice room at night](docs/screenshots/night.png) |

## Try it in one minute

You need [Node.js](https://nodejs.org) 20 or newer.

```bash
git clone https://github.com/SaiGaneshhtml/websocket-chat-demo.git
cd websocket-chat-demo
npm install
npm start
```

Open **http://localhost:3000** in two windows and talk to yourself. To chat with a friend on the same Wi-Fi, give them your computer's address instead of `localhost`.

No server running? Any static host can serve the `app` folder. The page then opens a **practice room** with four scripted friends, and says so.

## What it does

- Live messages, a list of who is here, "is typing" dots, and a note when someone joins or leaves
- Shows the real round trip time of your line, in milliseconds
- Reconnects by itself, waiting a little longer after each try, and keeps the message you were writing
- New people see the last 30 messages. Nothing is saved to a disk, so a restart clears the room
- Day and night colours from the visitor's clock, and it works on phones

## How it works

```mermaid
sequenceDiagram
  participant You
  participant Server
  participant Others
  You->>Server: GET /ws (please upgrade this to a WebSocket)
  Server-->>You: 101 Switching Protocols, the line is open
  You->>Server: { type: "join", name: "Sai" }
  Server-->>You: { type: "welcome", people, history }
  You->>Server: { type: "say", text: "Hello" }
  Server-->>You: { type: "message", from, text }
  Server-->>Others: { type: "message", from, text }
```

| File | What it holds |
|---|---|
| [`app/room.js`](app/room.js) | The rules of the room. It has no network code, so the server **and** the practice room in the browser use the same file |
| [`server/app.js`](server/app.js) | One small web server for the page and the WebSocket, with a heartbeat that removes dead lines |
| [`app/line.js`](app/line.js) | Connects, reconnects, and runs the practice room |
| [`app/stage.js`](app/stage.js) | The picture: seats, lines and flying envelopes |
| [`app/main.js`](app/main.js) | The page: joining, messages and typing |

No framework and one dependency, [`ws`](https://github.com/websockets/ws).

## Messages

| You send | Everyone gets |
|---|---|
| `{ type: "join", name, color, shape }` | `joined` (and you get `welcome`) |
| `{ type: "say", text }` | `message` with `id`, `from`, `text`, `at` |
| `{ type: "typing", on }` | `typing` with `id`, `on` |
| `{ type: "ping", t }` | only you: `pong` with the same `t` |

## Kept safe

- Messages are shown as plain text, never as HTML, so nobody can slip code into the page
- The server decides who a message is from. You cannot speak in another name
- Names, messages and packets have a maximum size, a room holds 50 people, and sending too fast is slowed down

It has no accounts or private rooms, so treat it as a public room.

## Tests

```bash
npm test     # 12 tests: the rules of the room, two real connections talking, and the file server
```

## Put it online

The repo has a [`render.yaml`](render.yaml). On [Render](https://render.com) choose **New > Blueprint**, pick this repo, and it runs on the free plan.

## Credits

Built by [Sai Ganesh Dinavahi](https://saiganesh-dinavahi.netlify.app). It started from a small WebSocket demo by [Fireship](https://fireship.io). Font: [Fredoka](https://fonts.google.com/specimen/Fredoka), SIL Open Font License.
