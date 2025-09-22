'use client'
import { useEffect } from 'react'

interface MarkdownRendererProps {
  content: string
}

export default function MarkdownRenderer({ content }: MarkdownRendererProps) {
  const renderMarkdown = (text: string) => {
    let codeBlockId = 0
    return text
      .replace(/```(\w+)?\n([\s\S]*?)```/g, (match, lang, code) => {
        const id = `code-${codeBlockId++}`
        return `<div class="code-block-wrapper"><pre><code id="${id}" class="language-${lang || ''}">${code}</code></pre><button class="copy-btn" onclick="copyCode('${id}')">Copy</button></div>`
      })
      .replace(/`([^`]+)`/g, '<code>$1</code>')
      .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
      .replace(/\*(.*?)\*/g, '<em>$1</em>')
      .replace(/^### (.*$)/gm, '<h3>$1</h3>')
      .replace(/^## (.*$)/gm, '<h2>$1</h2>')
      .replace(/^# (.*$)/gm, '<h1>$1</h1>')
      .replace(/\n/g, '<br>')
  }

  useEffect(() => {
    // Add global copy function
    (window as any).copyCode = (id: string) => {
      const element = document.getElementById(id)
      const button = document.querySelector(`button[onclick="copyCode('${id}')"]`)
      if (element && button) {
        navigator.clipboard.writeText(element.textContent || '')
        button.textContent = 'Copied'
        setTimeout(() => {
          button.textContent = 'Copy'
        }, 2000)
      }
    }
  }, [])

  return (
    <div 
      className="markdown-content"
      dangerouslySetInnerHTML={{ __html: renderMarkdown(content) }}
    />
  )
}