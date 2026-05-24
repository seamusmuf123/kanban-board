import { createClient } from '@supabase/supabase-js'

export const supabase = createClient(
  'https://bjcevolojameuypbxfej.supabase.co',
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImJqY2V2b2xvamFtZXV5cGJ4ZmVqIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzk2NDE0NTIsImV4cCI6MjA5NTIxNzQ1Mn0.-G4wAmB4fLsYqIh_lPEdwuDVcxjnYBYRubQL6k_Y8q8'
)