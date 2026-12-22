-- Briefkit schema (PostgreSQL 15+).
-- Applied automatically by docker-compose on first boot, or run manually:
--   psql "$DATABASE_URL" -f db/schema.sql

CREATE EXTENSION IF NOT EXISTS pgcrypto; -- gen_random_uuid()

-- ---------- auth ----------

CREATE TABLE IF NOT EXISTS users (
  id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email               text NOT NULL UNIQUE,
  password_hash       text NOT NULL,
  name                text NOT NULL DEFAULT '',
  password_changed_at timestamptz NOT NULL DEFAULT now(),
  created_at          timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_users_email_ci ON users (lower(email));

CREATE TABLE IF NOT EXISTS password_reset_tokens (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash text NOT NULL,
  expires_at timestamptz NOT NULL,
  used       boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_prt_token_hash ON password_reset_tokens(token_hash);

-- ---------- workspaces & team ----------

CREATE TABLE IF NOT EXISTS workspaces (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id      uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name          text NOT NULL,
  service_type  text,              -- primary service (back-compat)
  service_types text[] NOT NULL DEFAULT '{}',
  description   text,
  logo          text,              -- small data URL
  created_at    timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_workspaces_owner ON workspaces(owner_id);

CREATE TABLE IF NOT EXISTS workspace_members (
  workspace_id uuid NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  user_id      uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role         text NOT NULL DEFAULT 'member', -- 'owner' | 'admin' | 'member'
  created_at   timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (workspace_id, user_id)
);
CREATE INDEX IF NOT EXISTS idx_wm_user ON workspace_members(user_id);

-- Per-workspace profile (the public freelancer/agency profile card).
CREATE TABLE IF NOT EXISTS profiles (
  workspace_id uuid PRIMARY KEY REFERENCES workspaces(id) ON DELETE CASCADE,
  name    text NOT NULL DEFAULT '',
  title   text NOT NULL DEFAULT '',
  bio     text NOT NULL DEFAULT '',
  photo   text,
  phone   text,
  links   jsonb NOT NULL DEFAULT '[]',   -- [{label,url}]
  visible boolean NOT NULL DEFAULT true
);

-- Per-workspace email notification preferences.
CREATE TABLE IF NOT EXISTS email_prefs (
  workspace_id uuid PRIMARY KEY REFERENCES workspaces(id) ON DELETE CASCADE,
  submissions boolean NOT NULL DEFAULT true,
  projects    boolean NOT NULL DEFAULT true,
  team        boolean NOT NULL DEFAULT true
);

-- ---------- clients ----------

CREATE TABLE IF NOT EXISTS clients (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id   uuid NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  name           text NOT NULL,
  email          text,
  phone          text,
  company        text,
  dob            text,
  gender         text,
  contact_method text,
  notes          text,
  created_at     timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_clients_ws ON clients(workspace_id);
CREATE UNIQUE INDEX IF NOT EXISTS idx_clients_ws_email ON clients(workspace_id, lower(email)) WHERE email IS NOT NULL;

-- ---------- briefs ----------

CREATE TABLE IF NOT EXISTS briefs (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id  uuid NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  template_slug text NOT NULL DEFAULT '',
  title         text NOT NULL DEFAULT '',
  description   text NOT NULL DEFAULT '',
  questions     jsonb NOT NULL DEFAULT '[]',
  tags          text[] NOT NULL DEFAULT '{}',
  status        text NOT NULL DEFAULT 'draft', -- draft | published | archived
  token         text UNIQUE,
  expires_at    timestamptz,
  created_at    timestamptz NOT NULL DEFAULT now(),
  updated_at    timestamptz NOT NULL DEFAULT now(),
  published_at  timestamptz
);
CREATE INDEX IF NOT EXISTS idx_briefs_ws ON briefs(workspace_id);

-- ---------- submissions ----------

CREATE TABLE IF NOT EXISTS submissions (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id uuid NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  brief_id     uuid REFERENCES briefs(id) ON DELETE SET NULL,
  brief_title  text NOT NULL DEFAULT '',
  questions    jsonb NOT NULL DEFAULT '[]', -- snapshot at submit time
  answers      jsonb NOT NULL DEFAULT '{}',
  client_id    uuid REFERENCES clients(id) ON DELETE SET NULL,
  status       text NOT NULL DEFAULT 'New', -- New | In Review | Accepted | Rejected
  read         boolean NOT NULL DEFAULT false,
  submitted_at timestamptz NOT NULL DEFAULT now(),
  sample       boolean NOT NULL DEFAULT false
);
CREATE INDEX IF NOT EXISTS idx_submissions_ws ON submissions(workspace_id);

-- ---------- projects ----------

CREATE TABLE IF NOT EXISTS projects (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id  uuid NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  name          text NOT NULL,
  client_id     uuid REFERENCES clients(id) ON DELETE SET NULL,
  description   text NOT NULL DEFAULT '',
  status        text NOT NULL DEFAULT 'New', -- New | In Progress | On Hold | Completed
  start_date    text NOT NULL DEFAULT '',
  deadline      text,
  brief_id      uuid REFERENCES briefs(id) ON DELETE SET NULL,
  submission_id uuid REFERENCES submissions(id) ON DELETE SET NULL,
  notes         text NOT NULL DEFAULT '',
  pinned        boolean NOT NULL DEFAULT false,
  cover         text,
  tags          text[] NOT NULL DEFAULT '{}',
  created_at    timestamptz NOT NULL DEFAULT now(),
  updated_at    timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_projects_ws ON projects(workspace_id);

-- ---------- tasks ----------

CREATE TABLE IF NOT EXISTS tasks (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id uuid NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  name         text NOT NULL,
  assignee     text,
  client_id    uuid REFERENCES clients(id) ON DELETE SET NULL,
  project_id   uuid REFERENCES projects(id) ON DELETE SET NULL,
  due_date     text,
  duration     integer,
  billable     boolean NOT NULL DEFAULT false,
  priority     text NOT NULL DEFAULT 'Medium', -- Low | Medium | High
  status       text NOT NULL DEFAULT 'To Do',  -- To Do | In Progress | Review | Completed
  draft        boolean NOT NULL DEFAULT false,
  description  text NOT NULL DEFAULT '',
  created_at   timestamptz NOT NULL DEFAULT now(),
  updated_at   timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_tasks_ws ON tasks(workspace_id);

-- ---------- client reviews ----------

CREATE TABLE IF NOT EXISTS reviews (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id  uuid NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  project_id    uuid NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  client_id     uuid REFERENCES clients(id) ON DELETE SET NULL,
  version       integer NOT NULL,
  title         text NOT NULL,
  work_url      text NOT NULL,
  message       text,
  token         text NOT NULL UNIQUE,
  status        text NOT NULL DEFAULT 'Pending Review',
  feedback      text,
  reference_url text,
  created_by    text NOT NULL DEFAULT '',
  created_at    timestamptz NOT NULL DEFAULT now(),
  decided_at    timestamptz,
  revoked_at    timestamptz
);
CREATE INDEX IF NOT EXISTS idx_reviews_ws ON reviews(workspace_id);
CREATE INDEX IF NOT EXISTS idx_reviews_project ON reviews(project_id);

-- ---------- notifications & activity ----------

CREATE TABLE IF NOT EXISTS notifications (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id uuid NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  kind         text NOT NULL,
  text         text NOT NULL,
  href         text NOT NULL DEFAULT '',
  read         boolean NOT NULL DEFAULT false,
  created_at   timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_notifications_ws ON notifications(workspace_id);

CREATE TABLE IF NOT EXISTS activity (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id uuid NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  text         text NOT NULL,
  href         text,
  created_at   timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_activity_ws ON activity(workspace_id);
