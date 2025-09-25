import { contextBridge, ipcRenderer } from 'electron'

// Define the API that will be exposed to the renderer process
const electronAPI = {
  chatbot: {
    sendMessage: (message: string) => ipcRenderer.invoke('chatbot:send-message', message),
    clearHistory: () => ipcRenderer.invoke('chatbot:clear-history'),
    getHistory: () => ipcRenderer.invoke('chatbot:get-history'),
    isReady: () => ipcRenderer.invoke('chatbot:is-ready'),
  },
  getAppVersion: () => ipcRenderer.invoke('get-app-version'),
}

// Expose the API to the renderer process
contextBridge.exposeInMainWorld('electronAPI', electronAPI)

// Type declaration for TypeScript (this will be used in the renderer)
declare global {
  interface Window {
    electronAPI: typeof electronAPI
  }
}