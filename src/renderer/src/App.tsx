import React, { useState, useEffect, useRef } from 'react'

interface Message {
  role: 'user' | 'assistant'
  content: string
}

const App: React.FC = () => {
  const [messages, setMessages] = useState<Message[]>([])
  const [inputValue, setInputValue] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [isModelReady, setIsModelReady] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  // Focus input when model becomes ready
  useEffect(() => {
    if (isModelReady && inputRef.current) {
      inputRef.current.focus()
    }
  }, [isModelReady])

  // Focus input after loading finishes (when response is received)
  useEffect(() => {
    if (!isLoading && isModelReady && inputRef.current) {
      // Small delay to ensure DOM updates are complete
      const timer = setTimeout(() => {
        inputRef.current?.focus()
      }, 100)
      return () => clearTimeout(timer)
    }
  }, [isLoading, isModelReady])

  useEffect(() => {
    // Clear any existing history on startup to remove old timestamp data
    const initializeApp = async () => {
      try {
        // Clear history first to remove any old messages with timestamps
        await window.electronAPI.chatbot.clearHistory()
        setMessages([])
        console.log('Cleared history on startup')
      } catch (error) {
        console.error('Error clearing history on startup:', error)
      }
    }

    // Check if model is ready
    const checkModelStatus = async () => {
      try {
        const ready = await window.electronAPI.chatbot.isReady()
        setIsModelReady(ready)
        
        if (!ready) {
          // Check again in 2 seconds if not ready
          setTimeout(checkModelStatus, 2000)
        }
      } catch (error) {
        console.error('Error checking model status:', error)
        setTimeout(checkModelStatus, 2000)
      }
    }

    initializeApp()
    checkModelStatus()
  }, [])

  const handleSendMessage = async () => {
    if (!inputValue.trim() || isLoading || !isModelReady) return

    const userMessage: Message = {
      role: 'user',
      content: inputValue.trim(),
    }

    setMessages(prev => [...prev, userMessage])
    setInputValue('')
    setIsLoading(true)
    
    // Focus input immediately after clearing it
    requestAnimationFrame(() => {
      inputRef.current?.focus()
    })

    try {
      const response = await window.electronAPI.chatbot.sendMessage(userMessage.content)
      
      const assistantMessage: Message = {
        role: 'assistant',
        content: response,
      }

      setMessages(prev => [...prev, assistantMessage])
    } catch (error) {
      console.error('Error sending message:', error)
      const errorMessage: Message = {
        role: 'assistant',
        content: 'Sorry, there was an error processing your message.',
      }
      setMessages(prev => [...prev, errorMessage])
    } finally {
      setIsLoading(false)
    }
  }

  const handleClearHistory = async () => {
    try {
      await window.electronAPI.chatbot.clearHistory()
      setMessages([])
    } catch (error) {
      console.error('Error clearing history:', error)
    }
  }

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSendMessage()
    }
  }

  const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setInputValue(e.target.value)
    
    // Auto-resize textarea
    const textarea = e.target
    textarea.style.height = 'auto'
    textarea.style.height = `${textarea.scrollHeight}px`
  }

  // Reset textarea height when input is cleared
  useEffect(() => {
    if (inputValue === '' && inputRef.current) {
      inputRef.current.style.height = '50px'
    }
  }, [inputValue])

  return (
    <div className="app">
      <div className="header">
        <h1>Local Chatbot - DEV</h1>
        <div className="status">
          <div className={`status-indicator ${isModelReady ? 'ready' : 'loading'}`}></div>
          <span>{isModelReady ? 'Model Ready' : 'Loading Model...'}</span>
          <button onClick={handleClearHistory} className="clear-btn" disabled={!isModelReady}>
            Clear History
          </button>
        </div>
      </div>

      <div className="chat-container">
        <div className="messages">
          {!isModelReady && (
            <div className="system-message">
              <div className="loading-spinner"></div>
              <p>Loading AI model into memory, please wait...</p>
            </div>
          )}
          
          {messages.map((message, index) => (
            <div key={index} className={`message ${message.role}`}>
              <div className="message-content">
                <div className="message-text">{message.content}</div>
              </div>
            </div>
          ))}
          
          {isLoading && (
            <div className="message assistant">
              <div className="message-content">
                <div className="typing-indicator">
                  <span></span>
                  <span></span>
                  <span></span>
                </div>
              </div>
            </div>
          )}
          
          <div ref={messagesEndRef} />
        </div>

        <div className="input-container">
          <div className="input-wrapper">
            <textarea
              ref={inputRef}
              value={inputValue}
              onChange={handleInputChange}
              onKeyPress={handleKeyPress}
              placeholder={isModelReady ? "Type your message..." : "Waiting for model to load..."}
              className="message-input"
              disabled={isLoading || !isModelReady}
              rows={1}
            />
            <button
              onClick={handleSendMessage}
              disabled={!inputValue.trim() || isLoading || !isModelReady}
              className="send-button"
            >
              ↑
            </button>
          </div>

        </div>
      </div>
    </div>
  )
}

export default App