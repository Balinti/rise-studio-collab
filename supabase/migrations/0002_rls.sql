-- Row Level Security Policies for rise-studio-collab
-- Note: Public review access is handled via API routes, not RLS

-- Enable RLS on all tables
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE project_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE review_links ENABLE ROW LEVEL SECURITY;
ALTER TABLE comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE usage_counters ENABLE ROW LEVEL SECURITY;

-- Profiles: Users can read/write their own profile
CREATE POLICY "Users can view own profile" ON profiles
  FOR SELECT USING (user_id = auth.uid());

CREATE POLICY "Users can update own profile" ON profiles
  FOR UPDATE USING (user_id = auth.uid());

CREATE POLICY "Users can insert own profile" ON profiles
  FOR INSERT WITH CHECK (user_id = auth.uid());

-- Projects: Only members can access
CREATE POLICY "Project members can view projects" ON projects
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM project_members
      WHERE project_members.project_id = projects.id
      AND project_members.user_id = auth.uid()
    )
  );

CREATE POLICY "Project owners can update projects" ON projects
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM project_members
      WHERE project_members.project_id = projects.id
      AND project_members.user_id = auth.uid()
      AND project_members.role = 'owner'
    )
  );

CREATE POLICY "Users can create projects" ON projects
  FOR INSERT WITH CHECK (owner_id = auth.uid());

CREATE POLICY "Project owners can delete projects" ON projects
  FOR DELETE USING (owner_id = auth.uid());

-- Project members: Members can view, owners can manage
CREATE POLICY "Members can view project members" ON project_members
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM project_members pm2
      WHERE pm2.project_id = project_members.project_id
      AND pm2.user_id = auth.uid()
    )
  );

CREATE POLICY "Owners can manage project members" ON project_members
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM project_members pm2
      WHERE pm2.project_id = project_members.project_id
      AND pm2.user_id = auth.uid()
      AND pm2.role = 'owner'
    )
  );

-- Versions: Members can view/create
CREATE POLICY "Members can view versions" ON versions
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM project_members
      WHERE project_members.project_id = versions.project_id
      AND project_members.user_id = auth.uid()
    )
  );

CREATE POLICY "Members can create versions" ON versions
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM project_members
      WHERE project_members.project_id = versions.project_id
      AND project_members.user_id = auth.uid()
    )
  );

CREATE POLICY "Members can update versions" ON versions
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM project_members
      WHERE project_members.project_id = versions.project_id
      AND project_members.user_id = auth.uid()
    )
  );

-- Review links: Members can manage
CREATE POLICY "Members can view review links" ON review_links
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM versions v
      JOIN project_members pm ON pm.project_id = v.project_id
      WHERE v.id = review_links.version_id
      AND pm.user_id = auth.uid()
    )
  );

CREATE POLICY "Members can create review links" ON review_links
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM versions v
      JOIN project_members pm ON pm.project_id = v.project_id
      WHERE v.id = review_links.version_id
      AND pm.user_id = auth.uid()
    )
  );

-- Comments: Members can manage, public access via API
CREATE POLICY "Members can view comments" ON comments
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM versions v
      JOIN project_members pm ON pm.project_id = v.project_id
      WHERE v.id = comments.version_id
      AND pm.user_id = auth.uid()
    )
  );

CREATE POLICY "Members can create comments" ON comments
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM versions v
      JOIN project_members pm ON pm.project_id = v.project_id
      WHERE v.id = comments.version_id
      AND pm.user_id = auth.uid()
    )
  );

-- Tasks: Members can manage
CREATE POLICY "Members can view tasks" ON tasks
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM versions v
      JOIN project_members pm ON pm.project_id = v.project_id
      WHERE v.id = tasks.version_id
      AND pm.user_id = auth.uid()
    )
  );

CREATE POLICY "Members can manage tasks" ON tasks
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM versions v
      JOIN project_members pm ON pm.project_id = v.project_id
      WHERE v.id = tasks.version_id
      AND pm.user_id = auth.uid()
    )
  );

-- Subscriptions: Users can only view their own
CREATE POLICY "Users can view own subscription" ON subscriptions
  FOR SELECT USING (user_id = auth.uid());

-- Usage counters: Users can only view their own
CREATE POLICY "Users can view own usage" ON usage_counters
  FOR SELECT USING (user_id = auth.uid());

-- Create storage buckets (run separately or via Supabase dashboard)
-- INSERT INTO storage.buckets (id, name, public) VALUES ('handoff-bundles', 'handoff-bundles', false);
-- INSERT INTO storage.buckets (id, name, public) VALUES ('reference-bounces', 'reference-bounces', false);
