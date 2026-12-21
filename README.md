# Chatter-Box

**Chatter-Box** (branded **Wisp** in the UI) is a full-stack, real-time 1:1 chat application with friend requests, profile management, file sharing, and peer-to-peer video calling. It is a self-contained project built to explore the parts of a real-time app that are usually hidden behind a tutorial: authenticated WebSockets, token refresh and session restoration, optimistic chat UI, WebRTC signaling, and a containerized deployment behind HTTPS.

**Live demo:** [https://chatter-box-demo.duckdns.org](https://chatter-box-demo.duckdns.org)
The demo runs on a single small droplet for evaluation. See [Limitations, Scope & Future Work](#limitations-scope--future-work) for the deliberately deferred items.

---

## Screenshots

Selected screenshots from Wisp running in desktop browsers. The UI targets laptop and desktop screens; mobile is not supported yet. Implemented flows include account creation, profile editing, user search and friend requests, 1:1 messaging with file URLs, and peer-to-peer video calling. **Screen sharing and the in-call Mic / Camera / Share controls are not wired yet** — the current in-call screen renders the remote stream, local preview, and an **End call** button. See [Limitations](#limitations-scope--future-work).

### Authentication and profile

| Create account | Edit profile |
| --- | --- |
| ![Create account screen with brand panel](docs/screenshots/signup-desktop.png) | ![Edit profile modal with avatar, username, email, and password fields](docs/screenshots/edit-profile-desktop.png) |

### Friends, search, and messaging

| Welcome dashboard and user search | Incoming friend request |
| --- | --- |
| ![Welcome dashboard with user search result and Add Friend button](docs/screenshots/welcome-search-users-desktop.png) | ![Notifications panel with incoming friend request Accept and Decline buttons](docs/screenshots/friend-request-notification-desktop.png) |

| User search and declined request | Chat conversation and file sharing |
| --- | --- |
| ![User search results showing Add Friend and Request declined states](docs/screenshots/user-search-declined-request-desktop.png) | ![Chat conversation with messages and an uploaded file URL](docs/screenshots/chat-conversation-desktop.png) |

### Video calling

| Outgoing call | Incoming call |
| --- | --- |
| ![Outgoing call screen showing Calling and End call](docs/screenshots/outgoing-call-desktop.png) | ![Incoming call screen with Decline and Join actions](docs/screenshots/incoming-call-desktop.png) |

| In-call video | Live call between two browser windows |
| --- | --- |
| ![In-call screen with remote video, local picture-in-picture preview, and End call](docs/screenshots/in-call-desktop.png) | ![The same video call shown from two browser windows side by side](docs/screenshots/video-call-two-browsers-desktop.png) |

---

## Features

### Authentication and sessions

- Register with username, email, password, and an optional profile image.
- Passwords hashed with `bcryptjs`; login issues a short-lived access token (15 minutes) and a 30-day `httpOnly` refresh cookie.
- Automatic access-token refresh through an `x-access-token` response header, persisted by the client axios interceptor.
- Session restoration on hard refresh: the client restores a stored token or calls `/refresh` using the refresh cookie.
- Protected REST routes and authenticated Socket.IO connections through JWT middleware.
- Logout clears the refresh cookie and resets client state.

### Profiles

- View and update username, email, password (requires current password), and avatar.
- Avatar uploads are stored on Cloudinary.
- Profile modal is opened from the settings menu; account actions are available in the bottom-left user card.

### Friends and live notifications

- Debounced user search by username.
- Send friend requests; the receiver is notified in real time through a per-user Socket.IO room (`user:<id>`).
- Pending-request panel with Accept and Decline actions.
- Accepted requests appear in the friends list; declining marks the friendship as `blocked`, and the sender cannot immediately re-request.
- Friend-request updates are broadcast to both participants through `request-status`.

### 1:1 messaging

- Real-time messaging between friends over Socket.IO, persisted in MySQL.
- Chat history fetched from `GET /api/v0/chats` for the selected conversation and rendered with sender/receiver bubbles and relative timestamps.
- Hard-refreshing a selected conversation reloads its history correctly.
- Messages are emitted with sender/receiver IDs and message type; the receiving client appends messages for the currently open conversation.

### Files and images

- Attach an image or document from the chat input.
- Upload endpoint accepts images and documents up to 10 MB, stores them temporarily, uploads to Cloudinary, and returns the secure URL.
- The current UI inserts the uploaded Cloudinary URL into the message text; attachment metadata is also stored so a richer attachment UI can be added later.

### Video calling

- PeerJS signaling server hosted by the chat server at `/mypeerserver`.
- Socket.IO call signaling including `video-call-invite`, `join-call-invite`, `decline-call-invite`, `leave-call`, and `caller-decline-call`.
- Incoming-call screen with Accept/Join and Decline actions, outgoing ring screen, and in-call screen with remote video and local picture-in-picture preview.
- WebRTC media is negotiated peer-to-peer with `getUserMedia`, PeerJS calls, stream attachment, and track cleanup when the call ends or the component unmounts.
- Call state, participant metadata, and peer IDs are kept in Redux (`callSlice`).

### UI and UX

- Tailwind CSS + daisyUI dark interface with custom Wisp typography and color system, currently intended for laptop and desktop screens.
- Toast notifications for request, chat, and call errors/successes.
- Loading states for uploads, chat history, and app health; error screen with retry when the backend is unreachable.

---

## Tech stack

| Layer            | Technologies                                                                                                                                                             |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Frontend         | React 19, Vite 8, Tailwind CSS 4, daisyUI 5, Redux Toolkit + React Redux, TanStack Query 5, React Router 7, Axios, Socket.IO Client, PeerJS, React Toastify, React Icons |
| Backend          | Node.js 22, Express 5, Socket.IO 4, PeerJS Server (`peer`), JWT (`jsonwebtoken`), bcryptjs, cookie-parser, CORS, Multer, Cloudinary, Winston + Morgan                    |
| Database         | MySQL 8.4 via Sequelize 6 and `mysql2`                                                                                                                                   |
| Frontend tooling | ESLint, Prettier, Vite build                                                                                                                                             |
| Infrastructure   | Docker, Docker Compose, Nginx reverse proxy, Certbot (Let's Encrypt), DuckDNS                                                                                            |

---

## Architecture at a glance

```text
Browser (React SPA)
  │
  ├── REST /api/v0/*  ──────────────► Express server
  │                                     ├── routes → controllers → services → repositories → Sequelize → MySQL
  │                                     └── Cloudinary uploads
  │
  ├── Socket.IO (WebSocket) ───────► Express/Socket.IO server
  │                                     ├── JWT auth on handshake
  │                                     ├── per-user rooms: user:<id>
  │                                     └── message, friend, and call signaling events
  │
  └── PeerJS / WebRTC ─────────────► PeerJS server at /mypeerserver
                                        └── P2P audio/video streams between two browsers
```

- **`chat-client/`** — Vite React SPA. Redux slices hold messages, notifications, and call state; React Query handles REST queries/mutations; `socketMiddleware.js` bridges Redux actions to Socket.IO events; `utitlity.js` provides PeerJS and formatting helpers.
- **`chat-server/`** — Express API and Socket.IO server. REST is versioned under `/api/v0` and follows a layered `routes → controllers → services → repositories → schemas` structure. MySQL tables are created on startup with `sequelize.sync()`.
- **`docker-compose.yml`** — Runs `db`, `server`, and `client` services. MySQL data persists in the `mysql_data` named volume.
- **`deploy/nginx.conf`** — Host Nginx config that terminates HTTPS through Certbot and routes one domain to the client, API, Socket.IO, and PeerJS services.

### Realtime events

| Direction       | Events                                                                                                                                                                 |
| --------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Client → Server | `send-message`, `friend-request:accept`, `friend-request:decline`, `video-call-invite`, `decline-call-invite`, `join-call-invite`, `leave-call`, `caller-decline-call` |
| Server → Client | `receive-message`, `friend-request:received`, `request-status`, `incoming-video-call`, `starting-call`, `declining-invite`, `call-ended`, `call-ended-by-caller`       |

REST endpoints include auth routes under `/api/v0` (`/sign-up`, `/login`, `/logout`, `/refresh`, `/user`), home/friends routes (`/welcome`, `/users`, `/requests`, `/friends`, `/request`), chat routes (`/chats`, `/upload`), and the health check (`/health-check`).

---

## Local setup

### Prerequisites

- Node.js 22+ and npm
- MySQL 8.4 (or Docker to run MySQL locally)
- A Cloudinary account for avatar/attachment uploads
- A modern browser with camera and microphone access for calls

### 1. Clone the repository

```bash
git clone https://github.com/Aayush895/Chatter-Box.git
cd Chatter-Box
```

### 2. Start a local MySQL database

Either use an existing MySQL 8.4 instance or start one with Docker:

```bash
docker run --name chatterbox-mysql \
  -e MYSQL_DATABASE=chatterbox \
  -e MYSQL_USER=chat_user \
  -e MYSQL_PASSWORD=chat_password \
  -e MYSQL_ROOT_PASSWORD=root_password \
  -p 3306:3306 -d mysql:8.4
```

The server creates its tables on startup with `sequelize.sync()`. There is no migration or seed step.

### 3. Configure and run the server

```bash
cd chat-server
npm ci
```

Create `chat-server/.env`:

```env
PORT=3002
PEER_SERVER_PORT=3004
PEER_SERVER_PATH=/mypeerserver

CLIENT_ENDPOINT=http://localhost:5173
DB_URI=mysql://chat_user:chat_password@localhost:3306/chatterbox
DB_SSL=false

JWT_SECRET=replace-with-a-long-refresh-token-secret
JWT_ACC_SECRET=replace-with-a-long-access-token-secret
COOKIE_SECURE=false

CLOUDINARY_CLOUD_NAME=your-cloud-name
CLOUDINARY_API_KEY=your-api-key
CLOUDINARY_API_SECRET=your-api-secret
```

Start the server:

```bash
npm run start          # nodemon -L src/index.js
# or: node src/index.js
```

The API is available at `http://localhost:3002/api/v0`, and the PeerJS server listens on port `3004`.

### 4. Configure and run the client

```bash
cd ../chat-client
npm ci
```

Create `chat-client/.env`:

```env
VITE_BACKEND_ENDPOINT=http://localhost:3002/api/v0
VITE_SOCKET_ENDPOINT=http://localhost:3002
VITE_PEER_HOST=localhost
VITE_PEER_PORT=3004
VITE_LOCAL_PEER_SERVER_PATH=/mypeerserver
```

Start Vite:

```bash
npm run dev
```

Open [http://localhost:5173](http://localhost:5173). To test messaging or video calling, open a second browser or incognito window, register a second user, and use two tabs/windows.

> For camera/mic access, use `localhost` or HTTPS — browsers block `getUserMedia` on insecure remote origins. Calls are peer-to-peer and have no TURN relay configured, so both browsers must be able to reach each other on the local network or internet.

### Useful scripts

| Location      | Command                | Purpose                             |
| ------------- | ---------------------- | ----------------------------------- |
| `chat-client` | `npm run dev`          | Start Vite dev server               |
| `chat-client` | `npm run build`        | Production build to `dist/`         |
| `chat-client` | `npm run lint`         | Run ESLint                          |
| `chat-client` | `npm run format:check` | Check Prettier formatting in `src/` |
| `chat-server` | `npm run start`        | Run server with nodemon             |
| `chat-server` | `node src/index.js`    | Run server without nodemon          |
| `chat-server` | `npm run lint`         | Run ESLint                          |

---

## Deployment infrastructure

The demo is deployed on a single DigitalOcean droplet using Docker Compose, host Nginx, Certbot TLS, and DuckDNS. The live origin is `https://chatter-box-demo.duckdns.org`.

### Topology

```text
Internet
  │ HTTPS :443
  ▼
Host Nginx (TLS via Certbot)
  ├── /                 → 127.0.0.1:8080  (client container: Nginx serving the Vite build)
  ├── /api/             → 127.0.0.1:3002  (server container: Express API)
  ├── /socket.io/       → 127.0.0.1:3002  (server container: Socket.IO with WebSocket upgrade)
  └── /mypeerserver     → 127.0.0.1:3004  (server container: PeerJS signaling)

Docker Compose network
  ├── db      mysql:8.4, internal only, persistent mysql_data volume, healthcheck
  ├── server  Node 22, waits for db healthy, syncs schema with sequelize.sync()
  └── client  Node 22 build stage → nginx:alpine serving the SPA on port 80
```

Only loopback ports on the host expose the containers to Nginx; MySQL is not published outside the Compose network. The client image bakes `VITE_*` values at build time, so changing the public origin or PeerJS settings requires rebuilding the client image. Server runtime settings come from `.env`; database SSL is disabled for the local Compose MySQL via `DB_SSL=false`.

### Configuration

Copy `.env.example` to `.env` on the server and fill in real values:

```env
# Database
MYSQL_DATABASE=chatterbox
MYSQL_USER=chat_user
MYSQL_PASSWORD=change_me
MYSQL_ROOT_PASSWORD=change_me_root

# Public HTTPS origin (no trailing slash)
CLIENT_ORIGIN=https://yourdomain.com

# PeerJS (served through the same domain/Nginx)
PEER_HOST=yourdomain.com
PEER_PORT=443
PEER_PATH=/mypeerserver

# Server secrets
JWT_SECRET=change_me
JWT_ACC_SECRET=change_me
COOKIE_SECURE=true

# Cloudinary
CLOUDINARY_CLOUD_NAME=change_me
CLOUDINARY_API_KEY=change_me
CLOUDINARY_API_SECRET=change_me
```

`.env` is git-ignored; only `.env.example` is committed. Use long random values for both JWT secrets and keep `COOKIE_SECURE=true` behind HTTPS.

### Deploy or redeploy

```bash
# From the repository root on the server
cp .env.example .env         # first deploy only; edit values
docker compose up -d --build
docker compose ps
```

Configure host Nginx once:

```bash
sudo cp deploy/nginx.conf /etc/nginx/sites-available/chatterbox
sudo nano /etc/nginx/sites-available/chatterbox   # replace yourdomain.com
sudo ln -s /etc/nginx/sites-available/chatterbox /etc/nginx/sites-enabled/chatterbox
sudo nginx -t
sudo systemctl reload nginx
sudo certbot --nginx -d yourdomain.com
```

Certbot adds the HTTPS server block and HTTP → HTTPS redirect. For later app-code updates, rebuild/restart with `docker compose up -d --build`. README/documentation-only changes do not require rebuilding or restarting containers. The server uses the Docker Compose plugin; the legacy Python `docker-compose` v1 is not supported by this setup.

The deployed client build uses build args derived from `.env`:

```text
VITE_BACKEND_ENDPOINT=${CLIENT_ORIGIN}/api/v0
VITE_SOCKET_ENDPOINT=${CLIENT_ORIGIN}
VITE_PEER_HOST=${PEER_HOST}
VITE_PEER_PORT=${PEER_PORT}
VITE_LOCAL_PEER_SERVER_PATH=${PEER_PATH}
```

---

## Limitations, Scope & Future Work

Chatter-Box is an evaluation/demo project rather than a production-hardened messenger. The happy paths work, but several limitations are deliberately left in scope so the project stays focused on the core real-time flows. They are documented here honestly so reviewers know what is missing and what would be next.

### Known limitations and deliberately deferred items

| Area                                        | Current behavior                                                                                                                                                                                                                                                                                                                 | Future direction                                                                                                                                                                                                           |
| ------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Message delivery while offline**          | Sending adds an optimistic bubble immediately, but Socket.IO emits are no-ops when the socket is disconnected. If the server ack fails, a toast is shown, yet the local bubble remains and the message can be lost until a refresh. There are no client message IDs, retries, or offline queue.                                  | Add client-generated message IDs, pending/failed/sent states, an outbox with retry, and reconcile with server IDs on reconnect.                                                                                            |
| **Mobile support**                          | **The application is not mobile-ready yet.** It is built and tested for laptops and desktop browsers only. The small-screen layout, navigation, touch interactions, text readability, and call screens still need a dedicated mobile pass.                                                                                                                                                  | Finish a dedicated mobile layout and contrast pass across auth, chat, notifications, and calls; test on real iOS/Android devices before claiming mobile support.                                                         |
| **Incoming messages outside the open chat** | The `receive-message` listener only appends a live bubble when the sender matches the currently selected conversation. Messages from other friends are stored in MySQL but produce no unread badge or conversation preview; they appear after opening/refreshing that chat.                                                      | Move incoming events into a global store keyed by conversation, add unread counts, and show last-message previews in a real conversation list.                                                                             |
| **Possible duplicate live/query messages**  | Live messages are appended to `liveMessages`, while fetched history is rendered separately. A message can appear twice when the query refreshes after a live event because there is no dedupe step.                                                                                                                              | Include persisted message IDs in live events, merge/dedupe by ID, or update the React Query cache instead of maintaining a parallel live list.                                                                             |
| **Video call scope**                        | The implemented flow covers ring → accept/decline → P2P video with local preview → leave/end. There is no TURN server, so calls can fail behind strict NAT/firewalls. Permission denials are logged to the console rather than shown as an in-call error, and rapid repeated Join clicks can register duplicate PeerJS handlers. | Add STUN/TURN configuration, device toggles, screen sharing, ring timeout and busy handling, user-facing media/no-network recoveries, and safer PeerJS listener cleanup.                                                   |
| **Attachments**                             | Uploaded images/documents become Cloudinary URLs inserted into message text. Chat bubbles show the raw URL instead of an image preview or download card, and Cloudinary URLs are public. The allowed file types and 10 MB limit are enforced by Multer middleware.                                                               | Render attachment cards with previews/downloads, validate magic bytes server-side, and use signed or access-controlled delivery for private files.                                                                         |
| **User search**                             | Search is debounced and queries usernames only. Out-of-order responses can briefly show stale results, there is no pagination, and the response contains more user fields than the UI needs (including email).                                                                                                                   | Cancel/ignore stale requests, add pagination, return a minimal public user DTO, and add email search only if intentionally supported.                                                                                      |
| **Friend lifecycle**                        | Decline is stored as `blocked`, and there is no unblock, remove-friend, or block-list UI. Friend-request notifications are event/toast driven; the bell dot reflects the last fetched pending list rather than a persisted unread count.                                                                                         | Separate `declined` from `blocked`, add remove/unblock flows, and persist `readAt`/unread state for notifications.                                                                                                         |
| **Realtime authorization and validation**   | Socket handlers derive the user from the JWT handshake, but several events still accept sender/receiver IDs from the payload, and not every friendship/call room membership is re-checked server-side. There is no request schema validation layer, rate limiting, Helmet/security headers, or CSRF strategy.                    | Derive actor identity from `socket.userInfo`, authorize every room/mutation against the database, add schema validation, rate limits, security headers, and abuse protections.                                             |
| **Scale and operations**                    | Socket.IO rooms are in-memory in one server process. History and user lists are unpaginated. Schema changes use `sequelize.sync()` instead of migrations; there are no automated tests or CI workflow. Logs are file-based and have no rotation policy.                                                                          | Add Sequelize migrations, indexes and a conversation/pagination model, graceful shutdown and readiness checks, automated unit/integration/E2E tests with CI, and a Socket.IO adapter (e.g. Redis) if scaling horizontally. |
| **Presence and chat polish**                | No online/offline presence, typing indicators, read receipts, message status ticks, or live-updating timestamps. Relative timestamps are computed only on render. There is no conversation close/back navigation or group chat.                                                                                                  | Add presence and typing events, persisted read receipts, a ticking timestamp hook, conversation navigation, and optionally group chats/SFU for multi-party calls.                                                          |

### Prioritized future work

1. **Reliability:** client message IDs, delivery states, retry/offline queue, dedupe with fetched history, and unread state.
2. **Calling hardening:** TURN support, mute/camera toggles, screen sharing, ring timeout, busy handling, permission/error UI, and listener cleanup tests.
3. **Security:** server-authoritative socket mutations, validation schemas, rate limits, Helmet/CORS/CSRF hardening, and minimal public DTOs.
4. **Scale and quality:** Sequelize migrations, pagination and conversation model, automated tests + CI, container image build checks, and log rotation/structured logging.
5. **UX:** real inbox/conversation list with previews, inline attachment cards, search race fixes, unblock/remove friends, presence, and live relative timestamps.

---

## Author

**Aayush Kumar Jha**

- GitHub: [@Aayush895](https://github.com/Aayush895)
- Repository: [Aayush895/Chatter-Box](https://github.com/Aayush895/Chatter-Box)
- Live demo: [chatter-box-demo.duckdns.org](https://chatter-box-demo.duckdns.org)
