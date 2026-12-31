<h1 align="center">Askbrief</h1>

<p align="center">
  Open-source client briefing and project management tool for freelancers and agencies.
  <br />
  Collect structured briefs, manage clients, track projects and tasks — self-hosted, no paywalls.
</p>

<p align="center">
  <a href="https://github.com/Intoroot/askbrief/blob/main/LICENSE"><img src="https://img.shields.io/github/license/Intoroot/askbrief?color=blue" alt="License" /></a>
  <a href="https://github.com/Intoroot/askbrief/stargazers"><img src="https://img.shields.io/github/stars/Intoroot/askbrief?style=social" alt="Stars" /></a>
  <a href="https://github.com/Intoroot/askbrief/issues"><img src="https://img.shields.io/github/issues/Intoroot/askbrief" alt="Issues" /></a>
</p>

<p align="center">
  <a href="#features">Features</a> ·
  <a href="#quick-start">Quick Start</a> ·
  <a href="#self-hosting">Self-Hosting</a> ·
  <a href="#cloudflare-tunnel">Cloudflare Tunnel</a> ·
  <a href="#templates">Templates</a> ·
  <a href="#tech-stack">Tech Stack</a> ·
  <a href="#contributing">Contributing</a> ·
  <a href="#license">License</a>
</p>

---

<p align="center">
  <a href="https://www.youtube.com/watch?v=uwKIRbz_FiM">
    <img src="https://img.youtube.com/vi/uwKIRbz_FiM/maxresdefault.jpg" width="720" alt="Askbrief Demo Video" />
  </a>
  <br />
  <sub>Watch the demo</sub>
</p>

---

## What is Askbrief?

Askbrief replaces the spreadsheets, Google Forms, and scattered emails freelancers use to collect project requirements from clients. Build a brief from a template (or from scratch), share a public link, and get structured submissions you can turn into projects.

It's built for people who do client work: designers, developers, video editors, copywriters, and agencies of any size.

## Features

**Briefs**
- Create briefs from 15 industry templates or build your own
- 8 question types: short text, long text, email, phone, single choice, multiple choice, date, file upload
- Publish briefs with a shareable public link
- Set expiration dates on published briefs
- Tag and organize briefs

**Submissions**
- Clients fill out briefs on a clean, public-facing form
- Review submissions with status tracking (New → In Review → Accepted → Rejected)
- Link submissions directly to projects

**Client Management**
- Client directory with contact details, company, and notes
- Track gender, preferred contact method, and date of birth
- See the submissions and projects for each client

**Projects**
- Kanban-style project board (New → In Progress → On Hold → Completed)
- Attach briefs, submissions, and clients to projects
- Pin important projects, add cover images and tags
- Project notes for internal documentation

**Tasks**
- Task board with status columns (To Do → In Progress → Review → Completed)
- Set due dates, priorities, duration, and billable status
- Link tasks to clients and projects

**Client Reviews**
- Send work for client approval via shareable review links
- Clients can approve or request changes with written feedback
- Version tracking — supersede old reviews with new versions
- Revoke review access when needed

**More**
- Profile editor with bio, photo, and social links
- Tags for briefs and projects
- Recent activity and in-app notifications
- Onboarding flow for new users

## Quick Start

You need [Docker](https://docs.docker.com/get-docker/) with Compose.

```bash
git clone https://github.com/Intoroot/askbrief.git
cd askbrief
docker compose up -d
```

The first start takes a few minutes. Then open [http://localhost:3000](http://localhost:3000) and you are in your dashboard. There is no account and no password.

- **Port already in use?** Create a file named `.env` with the line `PORT=4000`, run `docker compose up -d` again, and open `http://localhost:4000`. For the database port, add `DB_PORT=5434`.
- **Stop it:** `docker compose down`. Your data stays. Don't add `-v`, because that deletes your briefs and files.
- **Update it:** make a [backup](#back-up-docker), then run `git pull` and `docker compose up -d --build`.

This setup is for one person on their own computer. On a server, see [Self-Hosting](#self-hosting).

### Back up (Docker)

```bash
docker compose exec -T db pg_dump -U briefkit briefkit > askbrief-backup.sql
docker compose cp app:/data/uploads ./askbrief-files
```

## Run It with Node.js

You need Node.js 22+ and a PostgreSQL database. Docker can run only the database for you:

```bash
npm install
cp .env.example .env.local
docker compose up -d db
```

In `.env.local`, set `DATABASE_URL=postgres://briefkit:briefkit@localhost:5433/briefkit` and a `SESSION_SECRET` from `openssl rand -hex 32`. Then start Askbrief as shown below, or use `npm run dev` to work on the code.

## Only for You, on Your Computer

Local mode is for when Askbrief runs on your own computer and you are the only user. There is no account and no password. Docker uses it already. With Node.js, start it like this:

```bash
npm run build
npm run local
```

Open [http://localhost:3000](http://localhost:3000) and you are in your dashboard.

- Only this computer can open the dashboard. Everyone using this computer can open it, so lock your screen.
- Through a [Cloudflare Tunnel](#cloudflare-tunnel), people can only open the brief and review links you send. Everything else is blocked.
- Already have an account? Local mode opens the oldest one. To choose another, set `LOCAL_USER=you@example.com` in `.env.local`.

On a server, use `npm start` instead. It keeps the login.

## Self-Hosting

Askbrief needs two things: **Node.js 22+** and **PostgreSQL 15+**.

### Environment Variables

Copy `.env.example` to `.env.local` and configure:

| Variable | Required | Description |
|----------|----------|-------------|
| `DATABASE_URL` | Yes | PostgreSQL connection string |
| `SESSION_SECRET` | Yes | Random string for signing sessions (`openssl rand -hex 32`) |
| `NEXT_PUBLIC_APP_URL` | No | App URL when behind a reverse proxy |
| `NEXT_PUBLIC_SITE_URL` | No | Public site URL |
| `NEXT_PUBLIC_COOKIE_DOMAIN` | No | Cookie domain for subdomains |
| `TRUST_PROXY` | No | Set to `1` behind a proxy or tunnel, so limits count each visitor separately. `npm run local` sets it for you |
| `LOCAL_USER` | No | Which account `npm run local` opens (default: the oldest one) |
| `UPLOAD_DIR` | No | Folder for files clients upload (default: `uploads` in the project). Back it up with the database |

### Production Build

```bash
npm run build
npm start
```

### Files from clients

Files clients upload are saved in the `uploads` folder, up to 10 files per question and 10 MB each. Set `UPLOAD_DIR` to use another folder. Uploads are refused when the disk has less than 500 MB free.

Back up this folder together with your database.

## Cloudflare Tunnel

Expose your self-hosted Askbrief instance to the internet securely using [Cloudflare Tunnel](https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/) — no port forwarding or public IP needed.

### Quick (temporary URL)

```bash
# Install cloudflared
# Debian/Ubuntu:
curl -L https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-linux-amd64.deb -o cloudflared.deb
sudo dpkg -i cloudflared.deb

# Start Askbrief. With Docker, it is already running, so skip these two commands.
# Don't use "npm run dev" with a tunnel: Next.js blocks parts of the page for outside visitors.
npm run build
npm run local

# In another terminal — get a temporary public URL
cloudflared tunnel --url http://localhost:3000
```

You'll get a URL like `https://random-name.trycloudflare.com`. In Askbrief, open Settings and save it as your public address. The brief links you copy will then use it.

The address changes each time you start a temporary tunnel, so save the new one in Settings. Old brief links stop working. For links that last, use your own domain as shown below.

> **Warning:** Do NOT set `NEXT_PUBLIC_COOKIE_DOMAIN` to a shared tunnel domain (`.trycloudflare.com`, `.ngrok.io`). Session cookies would leak to every other user on that domain.

### Persistent (custom domain)

```bash
# Login to Cloudflare
cloudflared tunnel login

# Create a named tunnel
cloudflared tunnel create askbrief

# Configure the tunnel
cat > ~/.cloudflared/config.yml << EOF
tunnel: askbrief
credentials-file: /home/$USER/.cloudflared/<TUNNEL_ID>.json

ingress:
  - hostname: briefs.yourdomain.com
    service: http://localhost:3000
  - service: http_status:404
EOF

# Add DNS record (run once)
cloudflared tunnel route dns askbrief briefs.yourdomain.com

# Start the tunnel
cloudflared tunnel run askbrief
```

With `npm run local`, save `https://briefs.yourdomain.com` as your public address in Settings, and you are done.

With `npm start`, update your `.env.local` instead:

```env
NEXT_PUBLIC_APP_URL=https://briefs.yourdomain.com
NEXT_PUBLIC_SITE_URL=https://briefs.yourdomain.com
NEXT_PUBLIC_COOKIE_DOMAIN=briefs.yourdomain.com
TRUST_PROXY=1
```

Run `npm run build` again after changing these, then restart Askbrief.

`TRUST_PROXY=1` lets limits on sign-in and uploads count each visitor separately. Without it, all your clients share the same limits.

### Run as a service

```bash
sudo cloudflared service install
sudo systemctl enable cloudflared
sudo systemctl start cloudflared
```

The tunnel will start automatically on boot.

## Templates

Askbrief ships with 15 ready-to-use brief templates:

| Category | Templates |
|----------|-----------|
| Design | Logo Design, Brand Identity, Packaging Design |
| Web | Website Design, Landing Page, App UI Design |
| Video | Video Editing, Motion Graphics |
| Photography | Photoshoot, Product Photography |
| Marketing | Social Media Design, SEO Audit, Email Campaign |
| Content | Copywriting, Blog Content |

Each template comes with pre-built questions tailored to the project type. You can also create custom briefs with any combination of question types.

## Tech Stack

- **Framework**: [Next.js](https://nextjs.org) 16
- **Language**: TypeScript
- **Styling**: [Tailwind CSS](https://tailwindcss.com) 4
- **Database**: PostgreSQL (via [pg](https://node-postgres.com))
- **Auth**: [jose](https://github.com/panva/jose) (JWT) + [bcryptjs](https://github.com/dcodeIO/bcrypt.js)
- **Icons**: [Lucide](https://lucide.dev)

## Project Structure

```
app/
├── dashboard/          # Main app: briefs, projects, clients, tasks, etc.
├── b/[token]/          # Public brief submission page
├── r/[token]/          # Public client review page
├── login/              # Authentication pages
├── signup/
├── onboarding/
└── page.tsx            # Opens the dashboard or login

components/
├── app/                # Dashboard components (sidebar, topbar, settings)
├── briefs/             # Brief builder, templates, public brief form
├── clients/            # Client management
├── projects/           # Project board and details
├── tasks/              # Task board
├── reviews/            # Client review system
├── submissions/        # Submission viewer
└── ui/                 # Shared UI components (modal, tabs, toast)

lib/
├── briefs/             # Brief types and template library
├── store/              # Data layer
└── urls.ts             # URL helpers
```

## Contributing

Contributions are welcome. Here's how to get started:

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/my-feature`)
3. Make your changes
4. Commit (`git commit -m "Add my feature"`)
5. Push to your branch (`git push origin feature/my-feature`)
6. Open a Pull Request

Please open an issue first for major changes so we can discuss the approach.

## License

[Apache License 2.0](LICENSE)

---

<p align="center">
  Built by <a href="https://intoroot.com">Intoroot</a>
</p>
