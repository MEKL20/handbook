'use client'

import { useState, useEffect } from 'react'
import MarkdownRenderer from './components/MarkdownRenderer'

interface Note {
  id: number
  title: string
  content: string
}

export default function Home() {
  const [notes, setNotes] = useState<Note[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [modal, setModal] = useState(false)
  const [editId, setEditId] = useState<number | null>(null)
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [isAdmin, setIsAdmin] = useState(false)
  const [mounted, setMounted] = useState(false)
  const [expandedId, setExpandedId] = useState<number | null>(null)
  const [showDetail, setShowDetail] = useState(false)
  const [viewNote, setViewNote] = useState<Note | null>(null)

  useEffect(() => {
    setMounted(true)
    const savedAdmin = localStorage.getItem('isAdmin') === 'true'
    setIsAdmin(savedAdmin)
    fetchNotes()
  }, [])

  const fetchNotes = async () => {
    try {
      const response = await fetch('/api/notes')
      const data = await response.json()
      setNotes(Array.isArray(data) ? data : [])
    } catch (error) {
      console.error('Error fetching notes:', error)
      setNotes([])
    } finally {
      setLoading(false)
    }
  }

  const save = async () => {
    if (!title.trim() || !content.trim()) return
    
    try {
      const response = editId 
        ? await fetch(`/api/notes/${editId}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ title, content })
          })
        : await fetch('/api/notes', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ title, content })
          })
      
      if (response.ok) {
        await fetchNotes()
        closeModal()
      }
    } catch (error) {
      console.error('Error saving note:', error)
    }
  }

  const openModal = (note?: Note) => {
    if (note) {
      setTitle(note.title)
      setContent(note.content)
      setEditId(note.id)
    } else {
      setTitle('')
      setContent('')
      setEditId(null)
    }
    setModal(true)
  }

  const closeModal = () => {
    setModal(false)
    setTitle('')
    setContent('')
    setEditId(null)
  }

  const deleteNote = async (id: number) => {
    if (confirm('Delete this note?')) {
      try {
        await fetch(`/api/notes/${id}`, { method: 'DELETE' })
        fetchNotes()
      } catch (error) {
        console.error('Error deleting note:', error)
      }
    }
  }

  const checkPassword = async (password: string) => {
    try {
      const response = await fetch('/api/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password })
      })
      const data = await response.json()
      if (data.success) {
        setIsAdmin(true)
        localStorage.setItem('isAdmin', 'true')
      } else {
        alert('Wrong password!')
      }
    } catch (error) {
      alert('Authentication failed')
    }
  }

  useEffect(() => {
    const handleKeyPress = (e: KeyboardEvent) => {
      if (e.ctrlKey && e.shiftKey && e.key === 'A') {
        const pwd = prompt('Enter admin password:')
        if (pwd) checkPassword(pwd)
      }
    }
    window.addEventListener('keydown', handleKeyPress)
    return () => window.removeEventListener('keydown', handleKeyPress)
  }, [])

  useEffect(() => {
    if (mounted) {
      localStorage.setItem('isAdmin', isAdmin.toString())
    }
  }, [isAdmin, mounted])

  const filtered = search 
    ? (notes || []).filter(n => 
        n.title.toLowerCase().includes(search.toLowerCase()) ||
        n.content.toLowerCase().includes(search.toLowerCase())
      ).sort((a, b) => b.id - a.id)
    : (notes || []).sort((a, b) => b.id - a.id)



  return (
    <div className="app">
      <nav className="navbar navbar-dark future-nav">
        <div className="container-fluid">
          <span className="navbar-brand mb-0 h1">📝 Edwin's Handbooks</span>
          <div className="d-flex">
            <input 
              className="form-control me-2" 
              type="search" 
              placeholder="Search..." 
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            {mounted && isAdmin && (
              <div className="d-flex">
                <button className="btn btn-primary me-2" onClick={() => openModal()}>New</button>
                <button className="btn btn-outline-light" onClick={() => {
                  setIsAdmin(false)
                  localStorage.removeItem('isAdmin')
                }}>Logout</button>
              </div>
            )}
          </div>
        </div>
      </nav>
      
      <div className="container mt-4">
        {loading ? (
          <div className="text-center">
            <div className="spinner-border" role="status">
              <span className="visually-hidden">Loading...</span>
            </div>
          </div>
        ) : filtered.length === 0 ? (
          <div className="empty text-center">
            <h2>No notes found</h2>
            <p>Create your first note to get started</p>
          </div>
        ) : (
          <div className="notes-grid">
            {filtered.map(note => (
              <div key={note.id} className="note-card future-card" onClick={() => { setViewNote(note); setShowDetail(true); }}>
                <div className="note-header">
                  <h3 className="note-title">{note.title}</h3>
                  {mounted && isAdmin && (
                    <div className="note-actions" onClick={(e) => e.stopPropagation()}>
                      <button className="btn-action" onClick={() => openModal(note)}>✏️</button>
                      <button className="btn-action" onClick={() => deleteNote(note.id)}>🗑️</button>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {showDetail && viewNote && (
        <div className="popup-overlay" onClick={() => setShowDetail(false)}>
          <div className="popup-content" onClick={(e) => e.stopPropagation()}>
            <h2>{viewNote.title}</h2>
            <div className="popup-body">
              <MarkdownRenderer content={viewNote.content} />
            </div>
          </div>
        </div>
      )}

      {modal && (
        <div className="modal d-block" tabIndex={-1}>
          <div className="modal-dialog modal-lg">
            <div className="modal-content future-card">
              <div className="modal-header">
                <h5 className="modal-title">{editId ? 'Edit Note' : 'New Note'}</h5>
                <button type="button" className="btn-close" onClick={closeModal}></button>
              </div>
              <div className="modal-body">
                <div className="mb-3">
                  <input 
                    type="text" 
                    className="form-control" 
                    placeholder="Title" 
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    autoFocus
                  />
                </div>
                <div className="mb-3">
                  <div className="editor-toolbar mb-2">
                    <button type="button" className="btn btn-sm btn-outline-secondary me-1" onClick={() => {
                      const textarea = document.querySelector('.form-control[rows="10"]') as HTMLTextAreaElement
                      const start = textarea.selectionStart
                      const end = textarea.selectionEnd
                      const text = textarea.value
                      const before = text.substring(0, start)
                      const selected = text.substring(start, end)
                      const after = text.substring(end)
                      const newText = before + '**' + selected + '**' + after
                      setContent(newText)
                      setTimeout(() => {
                        textarea.focus()
                        textarea.setSelectionRange(start + 2, end + 2)
                      }, 0)
                    }}>**Bold**</button>
                    <button type="button" className="btn btn-sm btn-outline-secondary me-1" onClick={() => {
                      const textarea = document.querySelector('.form-control[rows="10"]') as HTMLTextAreaElement
                      const start = textarea.selectionStart
                      const end = textarea.selectionEnd
                      const text = textarea.value
                      const before = text.substring(0, start)
                      const selected = text.substring(start, end)
                      const after = text.substring(end)
                      const newText = before + '*' + selected + '*' + after
                      setContent(newText)
                      setTimeout(() => {
                        textarea.focus()
                        textarea.setSelectionRange(start + 1, end + 1)
                      }, 0)
                    }}>*Italic*</button>
                    <button type="button" className="btn btn-sm btn-outline-secondary me-1" onClick={() => {
                      const textarea = document.querySelector('.form-control[rows="10"]') as HTMLTextAreaElement
                      const start = textarea.selectionStart
                      const text = textarea.value
                      const before = text.substring(0, start)
                      const after = text.substring(start)
                      const newText = before + '```\n\n```' + after
                      setContent(newText)
                      setTimeout(() => {
                        textarea.focus()
                        textarea.setSelectionRange(start + 4, start + 4)
                      }, 0)
                    }}>```Code```</button>
                    <button type="button" className="btn btn-sm btn-outline-secondary me-1" onClick={() => {
                      const textarea = document.querySelector('.form-control[rows="10"]') as HTMLTextAreaElement
                      const start = textarea.selectionStart
                      const end = textarea.selectionEnd
                      const text = textarea.value
                      const before = text.substring(0, start)
                      const selected = text.substring(start, end)
                      const after = text.substring(end)
                      const newText = before + '`' + selected + '`' + after
                      setContent(newText)
                      setTimeout(() => {
                        textarea.focus()
                        textarea.setSelectionRange(start + 1, end + 1)
                      }, 0)
                    }}>`code`</button>
                  </div>
                  <textarea 
                    className="form-control" 
                    rows={10}
                    placeholder="Start writing..." 
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={closeModal}>Cancel</button>
                <button type="button" className="btn btn-primary" onClick={save}>Save</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}