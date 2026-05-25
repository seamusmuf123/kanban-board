'use client'

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'

type Priority = 'low' | 'normal' | 'high'

type Task = {
  id: string
  title: string
  description: string | null
  status: string
  priority: Priority
  due_date: string | null
  created_at: string
}

const COLUMNS = [
  { id: 'todo', label: 'To Do', color: 'border-slate-400' },
  { id: 'in_progress', label: 'In Progress', color: 'border-blue-400' },
  { id: 'in_review', label: 'In Review', color: 'border-yellow-400' },
  { id: 'done', label: 'Done', color: 'border-green-400' },
]

const PRIORITY_STYLES: Record<Priority, string> = {
  low: 'bg-slate-700 text-slate-300',
  normal: 'bg-blue-900 text-blue-300',
  high: 'bg-red-900 text-red-300',
}

export default function KanbanBoard() {
  const [tasks, setTasks] = useState<Task[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [showModal, setShowModel] = useState(false)
  const [editingTask, setEditingTask] = useState<Task | null>(null)
  const [editForm, setEditForm] = useState({
    title: '',
    description: '',
    priority: 'normal' as Priority,
    due_date: '',
  })
  const [draggedTask, setDraggedTask] = useState<Task | null>(null)
  const [newTask, setNewTask] = useState({
    title: '',
    description: '',
    priority: 'normal' as Priority,
    due_date: '',
  })

  useEffect(() => {
    fetchTasks()
  }, [])

  const fetchTasks = async () => {
    setLoading(true)
    const { data, error } = await supabase
      .from('tasks')
      .select('*')
      .order('created_at', { ascending: true })
    if (!error && data) setTasks(data)
    setLoading(false)
  }

  const createTask = async () => {
    if (!newTask.title.trim()) return
    const { data: { user } } = await supabase.auth.getUser()
    const { error } = await supabase.from('tasks').insert({
      title: newTask.title.trim(),
      description: newTask.description || null,
      priority: newTask.priority,
      due_date: newTask.due_date || null,
      status: 'todo',
      user_id: user?.id,
    })
    if (!error) {
      setShowModel(false)
      setNewTask({ title: '', description: '', priority: 'normal', due_date: '' })
      fetchTasks()
    }
  }

  const openEdit = (task: Task) => {
    setShowModel(false)
    setEditingTask(task)
    setEditForm({
      title: task.title,
      description: task.description || '',
      priority: task.priority as Priority,
      due_date: task.due_date || '',
    })
  }

  const saveEdit = async () => {
    if (!editingTask || !editForm.title.trim()) return
    await supabase
      .from('tasks')
      .update({
        title: editForm.title.trim(),
        description: editForm.description || null,
        priority: editForm.priority,
        due_date: editForm.due_date || null,
      })
      .eq('id', editingTask.id)
    setEditingTask(null)
    fetchTasks()
  }

  const moveTask = async (taskId: string, newStatus: string) => {
    await supabase.from('tasks').update({ status: newStatus }).eq('id', taskId)
    setTasks(prev => prev.map(t => t.id === taskId ? { ...t, status: newStatus } : t))
  }

  const deleteTask = async (taskId: string) => {
    await supabase.from('tasks').delete().eq('id', taskId)
    setTasks(prev => prev.filter(t => t.id !== taskId))
  }

  const isOverdue = (due_date: string | null) => {
  if (!due_date) return false
  const [year, month, day] = due_date.split('-').map(Number)
  const due = new Date(year, month - 1, day)
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  return due < today
}

const isDueSoon = (due_date: string | null) => {
  if (!due_date) return false
  const [year, month, day] = due_date.split('-').map(Number)
  const due = new Date(year, month - 1, day)
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const twoDaysFromNow = new Date(today)
  twoDaysFromNow.setDate(today.getDate() + 2)
  return due >= today && due <= twoDaysFromNow
}

  const handleDragStart = (task: Task) => {
    setDraggedTask(task)
  }

  const handleDrop = (columnId: string) => {
    if (draggedTask && draggedTask.status !== columnId) {
      moveTask(draggedTask.id, columnId)
    }
    setDraggedTask(null)
  }

  const getColumnTasks = (columnId: string) =>
    tasks.filter(t =>
      t.status === columnId &&
      t.title.toLowerCase().includes(search.toLowerCase())
    )

  const completedCount = tasks.filter(t => t.status === 'done').length
  const overdueCount = tasks.filter(t => isOverdue(t.due_date)).length

  return (
    <div className="min-h-screen bg-gray-950 text-white">

      {/* Header */}
      <div className="border-b border-gray-800 px-8 py-4 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight">Kanban Board</h1>
          <div className="flex gap-4 mt-1">
            <p className="text-sm text-gray-400">{tasks.length} total</p>
            <p className="text-sm text-green-400">{completedCount} completed</p>
            {overdueCount > 0 && (
              <p className="text-sm text-red-400">{overdueCount} overdue</p>
            )}
          </div>
        </div>
        <div className="flex items-center gap-3">
          <input
            type="text"
            placeholder="Search tasks..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="bg-gray-800 border border-gray-700 rounded-lg px-4 py-2 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-indigo-500 w-56"
          />
          <button
            onClick={() => {
              setEditingTask(null)
              setShowModel(true)
            }}
            className="bg-indigo-600 hover:bg-indigo-500 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors"
          >
            + New Task
          </button>
        </div>
      </div>

      {/* Board */}
      <div className="p-8 grid grid-cols-4 gap-6">
        {COLUMNS.map(col => {
          const colTasks = getColumnTasks(col.id)
          return (
            <div
              key={col.id}
              onDragOver={e => e.preventDefault()}
              onDrop={() => handleDrop(col.id)}
              className="flex flex-col gap-3"
            >
              {/* Column Header */}
              <div className={`border-t-2 ${col.color} pt-3 flex items-center justify-between`}>
                <span className="font-semibold text-sm text-gray-200">{col.label}</span>
                <span className="text-xs bg-gray-800 text-gray-400 rounded-full px-2 py-0.5">
                  {colTasks.length}
                </span>
              </div>

              {/* Tasks */}
              <div className="flex flex-col gap-2 min-h-24">
                {loading ? (
                  <>
                    <div className="h-20 bg-gray-800 rounded-lg animate-pulse" />
                    <div className="h-16 bg-gray-800 rounded-lg animate-pulse" />
                  </>
                ) : colTasks.length === 0 ? (
                  <div className="border border-dashed border-gray-700 rounded-lg p-4 text-center text-gray-600 text-sm">
                    No tasks
                  </div>
                ) : (
                  colTasks.map(task => (
                    <div
                      key={task.id}
                      draggable
                      onDragStart={(e) => {
                        e.stopPropagation()
                        handleDragStart(task)
                      }}
                      className="bg-gray-800 border border-gray-700 rounded-lg p-3 cursor-grab active:cursor-grabbing group hover:border-gray-500 transition-colors"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-sm font-medium text-gray-100 leading-snug">
                          {task.title}
                        </p>
                        <div className="flex items-center gap-2">
                          <button
                            onClick={(e) => {
                              e.stopPropagation()
                              openEdit(task)
                            }}
                            className="text-indigo-400 hover:text-indigo-300 text-xs px-1.5 py-0.5 rounded bg-indigo-900/50 hover:bg-indigo-900 transition-colors"
                          >
                            Edit
                          </button>
                          <button
                            onClick={(e) => {
                              e.stopPropagation()
                              deleteTask(task.id)
                            }}
                            className="text-red-400 hover:text-red-300 text-xs px-1.5 py-0.5 rounded bg-red-900/50 hover:bg-red-900 transition-colors"
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                      {task.description && (
                        <p className="text-xs text-gray-500 mt-1 line-clamp-2">
                          {task.description}
                        </p>
                      )}
                      <div className="flex items-center gap-2 mt-2 flex-wrap">
                        <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${PRIORITY_STYLES[task.priority as Priority]}`}>
                          {task.priority}
                        </span>
                        {task.due_date && (
                          <span className={`text-xs px-2 py-0.5 rounded-full ${
                            isOverdue(task.due_date)
                              ? 'bg-red-900 text-red-300'
                              : isDueSoon(task.due_date)
                              ? 'bg-yellow-900 text-yellow-300'
                              : 'bg-gray-700 text-gray-400'
                          }`}>
                            {isOverdue(task.due_date) ? '! ' : ''}
                            {new Date(task.due_date + 'T00:00:00').toLocaleDateString()}
                          </span>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )
        })}
      </div>

      {/* Create Task Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50">
          <div className="bg-gray-900 border border-gray-700 rounded-xl p-6 w-full max-w-md shadow-2xl">
            <h2 className="text-lg font-semibold mb-4">New Task</h2>
            <div className="flex flex-col gap-3">
              <input
                type="text"
                placeholder="Task title"
                value={newTask.title}
                onChange={e => setNewTask(p => ({ ...p, title: e.target.value }))}
                className="bg-gray-800 border border-gray-600 rounded-lg px-3 py-2 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-indigo-500"
                autoFocus
              />
              <textarea
                placeholder="Description (optional)"
                value={newTask.description}
                onChange={e => setNewTask(p => ({ ...p, description: e.target.value }))}
                className="bg-gray-800 border border-gray-600 rounded-lg px-3 py-2 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-indigo-500 resize-none h-20"
              />
              <select
                value={newTask.priority}
                onChange={e => setNewTask(p => ({ ...p, priority: e.target.value as Priority }))}
                className="bg-gray-800 border border-gray-600 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-indigo-500"
              >
                <option value="low">Low Priority</option>
                <option value="normal">Normal Priority</option>
                <option value="high">High Priority</option>
              </select>
              <input
                type="date"
                value={newTask.due_date}
                onChange={e => setNewTask(p => ({ ...p, due_date: e.target.value }))}
                className="bg-gray-800 border border-gray-600 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-indigo-500"
              />
            </div>
            <div className="flex gap-2 mt-4 justify-end">
              <button
                onClick={() => setShowModel(false)}
                className="px-4 py-2 text-sm text-gray-400 hover:text-white transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={createTask}
                className="bg-indigo-600 hover:bg-indigo-500 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors"
              >
                Create Task
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Task Modal */}
      {editingTask && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50">
          <div className="bg-gray-900 border border-gray-700 rounded-xl p-6 w-full max-w-md shadow-2xl">
            <h2 className="text-lg font-semibold mb-4">Edit Task</h2>
            <div className="flex flex-col gap-3">
              <input
                type="text"
                placeholder="Task title"
                value={editForm.title}
                onChange={e => setEditForm(p => ({ ...p, title: e.target.value }))}
                className="bg-gray-800 border border-gray-600 rounded-lg px-3 py-2 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-indigo-500"
                autoFocus
              />
              <textarea
                placeholder="Description (optional)"
                value={editForm.description}
                onChange={e => setEditForm(p => ({ ...p, description: e.target.value }))}
                className="bg-gray-800 border border-gray-600 rounded-lg px-3 py-2 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-indigo-500 resize-none h-20"
              />
              <select
                value={editForm.priority}
                onChange={e => setEditForm(p => ({ ...p, priority: e.target.value as Priority }))}
                className="bg-gray-800 border border-gray-600 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-indigo-500"
              >
                <option value="low">Low Priority</option>
                <option value="normal">Normal Priority</option>
                <option value="high">High Priority</option>
              </select>
              <input
                type="date"
                value={editForm.due_date}
                onChange={e => setEditForm(p => ({ ...p, due_date: e.target.value }))}
                className="bg-gray-800 border border-gray-600 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-indigo-500"
              />
            </div>
            <div className="flex gap-2 mt-4 justify-between">
              <button
                onClick={() => {
                  deleteTask(editingTask.id)
                  setEditingTask(null)
                }}
                className="px-4 py-2 text-sm text-red-400 hover:text-red-300 transition-colors"
              >
                Delete
              </button>
              <div className="flex gap-2">
                <button
                  onClick={() => setEditingTask(null)}
                  className="px-4 py-2 text-sm text-gray-400 hover:text-white transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={saveEdit}
                  className="bg-indigo-600 hover:bg-indigo-500 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors"
                >
                  Save
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  )
}