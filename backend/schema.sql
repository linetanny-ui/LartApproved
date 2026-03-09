-- Supabase Schema for Lark-to-PEAK Bridge

-- 1. Create expenses table
CREATE TABLE expenses (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  lark_submission_id TEXT UNIQUE NOT NULL,
  employee_name TEXT NOT NULL,
  employee_id TEXT,
  merchant TEXT,
  amount DECIMAL(10, 2),
  currency TEXT DEFAULT 'USD',
  expense_date DATE,
  category TEXT,
  receipt_url TEXT,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  ai_confidence_score DECIMAL(5, 4),
  ai_processed BOOLEAN DEFAULT false,
  peak_sync_status TEXT DEFAULT 'pending' CHECK (peak_sync_status IN ('pending', 'synced', 'failed')),
  peak_sync_id TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 2. Create Row Level Security (RLS) policies
ALTER TABLE expenses ENABLE ROW LEVEL SECURITY;

-- Allow read access for authenticated accountants
CREATE POLICY "Allow read access for authenticated users" 
  ON expenses FOR SELECT 
  TO authenticated 
  USING (true);

-- Allow update access for authenticated accountants
CREATE POLICY "Allow update access for authenticated users" 
  ON expenses FOR UPDATE
  TO authenticated 
  USING (true);

-- 3. Create a function to automatically update updated_at timestamp
CREATE OR REPLACE FUNCTION update_modified_column()
RETURNS TRIGGER AS $$
BEGIN
   NEW.updated_at = now();
   RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_expenses_modtime
BEFORE UPDATE ON expenses
FOR EACH ROW
EXECUTE FUNCTION update_modified_column();

-- 4. Storage Bucket Setup
-- Note: You should create a public storage bucket named 'receipts' in the Supabase Dashboard.
-- Alternatively, if using the SQL editor:
INSERT INTO storage.buckets (id, name, public) VALUES ('receipts', 'receipts', true) ON CONFLICT DO NOTHING;
