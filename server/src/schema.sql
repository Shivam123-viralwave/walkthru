CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  credits INT NOT NULL DEFAULT 0,
  plan TEXT NOT NULL DEFAULT 'free',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS credit_tx (
  id SERIAL PRIMARY KEY,
  user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  amount INT NOT NULL,
  reason TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS assets (
  id SERIAL PRIMARY KEY,
  user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  kind TEXT NOT NULL CHECK (kind IN ('photo','logo','music')),
  path TEXT NOT NULL,
  thumb TEXT,
  name TEXT,
  width INT, height INT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS brand_kits (
  user_id INT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  agent_name TEXT, brokerage TEXT, phone TEXT,
  color TEXT NOT NULL DEFAULT '#C8553D',
  logo_asset_id INT REFERENCES assets(id) ON DELETE SET NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS videos (
  id SERIAL PRIMARY KEY,
  user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL DEFAULT '',
  price TEXT, location TEXT, beds TEXT, baths TEXT, area TEXT,
  highlights TEXT,
  caption TEXT,
  template TEXT NOT NULL DEFAULT 'classic',
  seconds REAL,
  transition TEXT,
  music TEXT NOT NULL DEFAULT 'calm',
  captions BOOLEAN NOT NULL DEFAULT true,
  views INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS video_photos (
  video_id INT NOT NULL REFERENCES videos(id) ON DELETE CASCADE,
  position INT NOT NULL,
  asset_id INT NOT NULL REFERENCES assets(id) ON DELETE CASCADE,
  caption TEXT,
  PRIMARY KEY (video_id, position)
);
CREATE TABLE IF NOT EXISTS renders (
  id SERIAL PRIMARY KEY,
  video_id INT NOT NULL REFERENCES videos(id) ON DELETE CASCADE,
  user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  format TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'queued' CHECK (status IN ('queued','rendering','ready','failed')),
  progress REAL NOT NULL DEFAULT 0,
  error TEXT,
  path TEXT, poster TEXT,
  size INT, duration REAL,
  cost INT NOT NULL DEFAULT 1,
  watermark BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  finished_at TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS renders_video_idx ON renders(video_id);
CREATE TABLE IF NOT EXISTS leads (
  id SERIAL PRIMARY KEY,
  video_id INT NOT NULL REFERENCES videos(id) ON DELETE CASCADE,
  kind TEXT NOT NULL DEFAULT 'whatsapp_click',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
-- AI room analysis (cached per photo) and free local photo checks
ALTER TABLE assets ADD COLUMN IF NOT EXISTS ai JSONB;
ALTER TABLE assets ADD COLUMN IF NOT EXISTS phash TEXT;
ALTER TABLE assets ADD COLUMN IF NOT EXISTS stats JSONB;

-- "Request a demo" leads from the marketing site
CREATE TABLE IF NOT EXISTS demo_requests (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT NOT NULL,
  company TEXT NOT NULL DEFAULT '',
  message TEXT NOT NULL DEFAULT '',
  page TEXT,
  ip TEXT,
  user_agent TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
