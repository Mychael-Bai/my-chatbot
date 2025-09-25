import { spawn, ChildProcess } from 'child_process'
import { app } from 'electron'
import * as path from 'path'

export interface ChatMessage {
  role: 'user' | 'assistant'
  content: string
}

export class ChatbotManager {
  private pythonProcess: ChildProcess | null = null
  private isReady = false
  private messageQueue: Array<{ message: string; callback: (response: string) => void }> = []
  private conversationHistory: ChatMessage[] = []

  constructor() {
    this.initializeChatbot()
  }

  private async initializeChatbot(): Promise<void> {
    try {
      const isDev = !app.isPackaged
      const pythonScriptPath = isDev 
        ? path.join(__dirname, '../../python-backend/chatbot_direct.py')
        : path.join(process.resourcesPath, 'python-backend/chatbot_direct.py')

      console.log('Starting Python chatbot process...')
      console.log('Script path:', pythonScriptPath)
      
      this.pythonProcess = spawn('python', [pythonScriptPath], {
        stdio: ['pipe', 'pipe', 'pipe'],
        env: {
          ...process.env,
          PYTHONIOENCODING: 'utf-8',
          PYTHONUNBUFFERED: '1'
        }
      })

      this.pythonProcess.stdout?.on('data', (data) => {
        const output = data.toString('utf8').trim()
        console.log('Python output:', output)
        
        if (output === 'CHATBOT_READY') {
          this.isReady = true
          console.log('Chatbot is ready!')
          this.processQueue()
        } else if (output.startsWith('RESPONSE:')) {
          const response = output.substring(9) // Remove 'RESPONSE:' prefix
          this.handleResponse(response)
        }
      })

      this.pythonProcess.stderr?.on('data', (data) => {
        console.error('Python error:', data.toString('utf8'))
      })

      this.pythonProcess.on('close', (code) => {
        console.log(`Python process exited with code ${code}`)
        this.isReady = false
      })

      this.pythonProcess.on('error', (error) => {
        console.error('Failed to start Python process:', error)
        this.isReady = false
      })

    } catch (error) {
      console.error('Failed to initialize chatbot:', error)
    }
  }

  private handleResponse(response: string): void {
    if (this.messageQueue.length > 0) {
      const { callback } = this.messageQueue.shift()!
      callback(response)
    }
  }

  private processQueue(): void {
    while (this.messageQueue.length > 0 && this.isReady) {
      const { message } = this.messageQueue[0]
      this.sendToPython(message)
      break // Process one at a time
    }
  }

  private sendToPython(message: string): void {
    if (this.pythonProcess && this.pythonProcess.stdin) {
      // Ensure message is properly encoded as UTF-8
      const buffer = Buffer.from(message + '\n', 'utf8')
      this.pythonProcess.stdin.write(buffer)
    }
  }

  public async sendMessage(userMessage: string): Promise<string> {
    return new Promise((resolve, reject) => {
      if (!this.isReady) {
        reject(new Error('Chatbot not ready'))
        return
      }

      // Add to conversation history
      this.conversationHistory.push({ role: 'user', content: userMessage })

      this.messageQueue.push({
        message: userMessage,
        callback: (response: string) => {
          // Add assistant response to history
          this.conversationHistory.push({ role: 'assistant', content: response })
          resolve(response)
        }
      })

      if (this.isReady) {
        this.processQueue()
      }
    })
  }

  public clearHistory(): void {
    this.conversationHistory = []
    if (this.pythonProcess && this.pythonProcess.stdin) {
      this.pythonProcess.stdin.write('CLEAR_HISTORY\n')
    }
  }

  public getHistory(): ChatMessage[] {
    return [...this.conversationHistory]
  }

  public isModelReady(): boolean {
    return this.isReady
  }

  public destroy(): void {
    if (this.pythonProcess) {
      this.pythonProcess.kill()
      this.pythonProcess = null
    }
    this.isReady = false
  }
}