<h1 align="center">askbrief</h1>

<p align="center">
  Open-source client briefing tool for freelancers and agencies.
  <br />
  Collect structured briefs, manage clients, track projects and tasks.
  <br />
  Self-hosted. No paywalls. No accounts for your clients.
</p>

<p align="center">
  <a href="https://github.com/Intoroot/askbrief/blob/main/LICENSE"><img src="https://img.shields.io/github/license/Intoroot/askbrief?color=blue" alt="License" /></a>
  <a href="https://github.com/Intoroot/askbrief/stargazers"><img src="https://img.shields.io/github/stars/Intoroot/askbrief?style=social" alt="Stars" /></a>
  <a href="https://github.com/Intoroot/askbrief/issues"><img src="https://img.shields.io/github/issues/Intoroot/askbrief" alt="Issues" /></a>
</p>

<p align="center">
  <img src="screenshots/dashboard.png" alt="askbrief dashboard" width="800" />
</p>

<p align="center">
  <video src="https://github.com/Intoroot/askbrief/raw/main/demo/askbrief-demo.mp4" width="800" autoplay loop muted playsinline>
    <a href="https://github.com/Intoroot/askbrief/raw/main/demo/askbrief-demo.mp4">Watch the demo video</a>
  </video>
</p>

<p align="center">
  <a href="#quick-start">Quick Start</a> ·
  <a href="#features">Features</a> ·
  <a href="#templates">Templates</a> ·
  <a href="#sharing-briefs-with-clients">Sharing Briefs</a> ·
  <a href="#contributing">Contributing</a> ·
  <a href="https://intoroot.com/products/askbrief">Website</a>
</p>

---

## Why askbrief?

If you do client work, you know the problem. You send an email asking for project details, get half the information you need, follow up three times, and start the project with gaps. Google Forms works but gives you a spreadsheet, not a workflow.

askbrief gives you a structured brief your client fills out, connected to a project you can track from intake to completion. Everything in one place, running on your own machine.

## Quick Start

```bash
git clone https://github.com/Intoroot/askbrief.git
cd askbrief
docker compose up -d
cp .env.example .env
npm install
npm run dev
```

Edit `.env` and set your `SESSION_SECRET`:

```env
DATABASE_URL=postgres://briefkit:briefkit@localhost:5433/briefkit
SESSION_SECRET=<run: openssl rand -hex 32>
```

Open [http://localhost:3000](http://localhost:3000), create an account, and start building briefs.

> **Prerequisites:** Node.js 22+ and Docker (for PostgreSQL), or an existing PostgreSQL 15+ instance.

## Features

- **15+ brief templates** for logo, brand, website, video, photography, marketing, and more
- **8 question types**: short text, long text, email, phone, single/multiple choice, date, file upload
- **Shareable brief links** that clients fill out without needing an account
- **Submission tracking** with status workflow (New, In Review, Accepted, Rejected)
- **Project board** with Kanban view and status columns
- **Task management** with assignments, priorities, and due dates
- **Client directory** linked to projects, briefs, and submissions
- **Client reviews** with approval/change-request flow via shareable links
- **Notifications** and activity feed
- **Dark theme**
- **Self-hosted**: your data stays in your PostgreSQL database

### Template library

<p align="center">
  <img src="screenshots/templates.png" alt="Brief templates" width="800" />
</p>

### My Briefs

<p align="center">
  <img src="screenshots/briefs.png" alt="Briefs list" width="800" />
</p>

### Public brief form (what your client sees)

<p align="center">
  <img src="screenshots/brief-form.png" alt="Public brief form" width="800" />
</p>

### Submissions

<p align="center">
  <img src="screenshots/submissions.png" alt="Submissions list" width="800" />
</p>

## How It Works

1. **Create a brief** from a template or from scratch
2. **Publish and share** the link with your client
3. **Client fills it out** on a clean form, no account needed
4. **Review the submission**, then turn it into a project with tasks
5. **Send work for approval** via shareable review links

## Templates

askbrief ships with 15 ready-to-use brief templates:

| Category | Templates |
|----------|-----------|
| Design | Logo Design, Brand Identity, Packaging Design |
| Web | Website Design, Landing Page, App UI Design |
| Video | Video Editing, Motion Graphics |
| Photography | Photoshoot, Product Photography |
| Marketing | Social Media Design, SEO Audit, Email Campaign |
| Content | Copywriting, Blog Content |

Each template has pre-built questions tailored to the project type. You can also create custom briefs from scratch.

## Sharing Briefs with Clients

When you publish a brief, askbrief generates a shareable link like `/b/abc123`. Clients open the link, fill out the form, and submit. No account needed.

**On localhost**, that link only works on your machine. To share it with actual clients:

### Cloudflare Tunnel (free, quick setup)

```bash
# Install cloudflared (Debian/Ubuntu)
curl -L https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-linux-amd64.deb -o cloudflared.deb
sudo dpkg -i cloudflared.deb

# macOS
brew install cloudflare/cloudflare/cloudflared

# Start a tunnel
cloudflared tunnel --url http://localhost:3000
```

You'll get a public URL like `https://random-words.trycloudflare.com`.

Add it to `.env` so brief links use it automatically:

```env
NEXT_PUBLIC_APP_URL=https://random-words.trycloudflare.com
```

Restart the app. All brief links will now use your public URL.

> **Note:** The free quick tunnel gives a random URL that changes every time you restart `cloudflared`. Update `NEXT_PUBLIC_APP_URL` and restart the app when it changes. For a permanent URL, [create a named tunnel](https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/get-started/create-remote-tunnel/) in your Cloudflare dashboard.

### Deploy to a server

Deploy askbrief to any VPS or cloud provider with Node.js and PostgreSQL. Set `NEXT_PUBLIC_APP_URL` to your domain.

For production, build first:

```bash
npm run build
npm start
```

## Environment Variables

| Variable | Required | Description |
|----------|----------|-------------|
| `DATABASE_URL` | Yes | PostgreSQL connection string |
| `SESSION_SECRET` | Yes | Random string for signing sessions |
| `NEXT_PUBLIC_APP_URL` | No | Public URL when behind a reverse proxy or tunnel |
| `NEXT_PUBLIC_SITE_URL` | No | Public site URL |
| `NEXT_PUBLIC_COOKIE_DOMAIN` | No | Cookie domain for subdomains |

## Tech Stack

- [Next.js](https://nextjs.org) 16 + TypeScript
- [Tailwind CSS](https://tailwindcss.com) 4
- PostgreSQL via [pg](https://node-postgres.com)
- [jose](https://github.com/panva/jose) + [bcryptjs](https://github.com/dcodeIO/bcrypt.js) for auth
- [Lucide](https://lucide.dev) icons

## Contributing

Contributions are welcome.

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
