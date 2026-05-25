import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://bjcevolojameuypbxfej.supabase.co'
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImJqY2V2b2xvamFtZXV5cGJ4ZmVqIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzk2NDE0NTIsImV4cCI6MjA5NTIxNzQ1Mn0.-G4wAmB4fLsYqIh_lPEdwuDVcxjnYBYRubQL6k_Y8q8'

export const supabase = createClient(supabaseUrl, supabaseKey)