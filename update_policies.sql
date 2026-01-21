-- Delete old policies
DROP POLICY IF EXISTS "Users can update their own deals." ON deals;
DROP POLICY IF EXISTS "Admins can update any deal." ON deals;
DROP POLICY IF EXISTS "Admins can delete any deal." ON deals;

-- Create new open policies for demo
CREATE POLICY "Anyone can update deals."
  ON deals FOR UPDATE
  USING ( true );

CREATE POLICY "Anyone can delete deals."
  ON deals FOR DELETE
  USING ( true );
