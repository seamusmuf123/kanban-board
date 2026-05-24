'use client'

import { useEffect } from 'react'
import { supabase } from '@/lib/supabase'
import KanbanBoard from './components/KanbanBoard'

export default function Home() {
  useEffect(() => {
    const init = async () => {
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) {
        await supabase.auth.signInAnonymously()
      }
    }
    init()
  }, [])

  return <KanbanBoard />
}