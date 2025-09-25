import { app, BrowserWindow, ipcMain } from 'electron'
import { join } from 'path'
import { ChatbotManager } from './chatbot-manager'

let mainWindow: BrowserWindow | null = null
let chatbotManager: ChatbotManager | null = null

const isDev = process.env.NODE_ENV === 'development'

function createWindow(): void {
  mainWindow = new BrowserWindow({
    width: 700,
    height: 800,
    minWidth: 600,
    minHeight: 600,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: join(__dirname, 'preload.js'),
    },
    titleBarStyle: 'default',
    show: false,
  })

  if (isDev) {
    mainWindow.loadURL('http://localhost:5173')
    mainWindow.webContents.openDevTools()
  } else {
    mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
  }

  mainWindow.once('ready-to-show', () => {
    mainWindow?.show()
  })

  mainWindow.on('closed', () => {
    mainWindow = null
  })
}

app.whenReady().then(() => {
  // Initialize chatbot manager
  console.log('Initializing chatbot manager...')
  chatbotManager = new ChatbotManager()

  createWindow()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow()
    }
  })
})

app.on('window-all-closed', () => {
  if (chatbotManager) {
    console.log('Destroying chatbot manager...')
    chatbotManager.destroy()
    chatbotManager = null
  }

  if (process.platform !== 'darwin') {
    app.quit()
  }
})

app.on('before-quit', () => {
  if (chatbotManager) {
    chatbotManager.destroy()
    chatbotManager = null
  }
})

// IPC handlers for chatbot communication
ipcMain.handle('chatbot:send-message', async (_, message: string) => {
  if (!chatbotManager) {
    throw new Error('Chatbot not initialized')
  }
  return await chatbotManager.sendMessage(message)
})

ipcMain.handle('chatbot:clear-history', async () => {
  if (chatbotManager) {
    chatbotManager.clearHistory()
  }
})

ipcMain.handle('chatbot:get-history', async () => {
  if (!chatbotManager) {
    return []
  }
  return chatbotManager.getHistory()
})

ipcMain.handle('chatbot:is-ready', async () => {
  if (!chatbotManager) {
    return false
  }
  return chatbotManager.isModelReady()
})

ipcMain.handle('get-app-version', () => {
  return app.getVersion()
})