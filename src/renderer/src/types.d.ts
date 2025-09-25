// Type definitions for the Electron API
declare global {
  interface Window {
    electronAPI: {
      chatbot: {
        sendMessage: (message: string) => Promise<string>
        clearHistory: () => Promise<void>
        getHistory: () => Promise<Array<{ role: 'user' | 'assistant'; content: string }>>
        isReady: () => Promise<boolean>
      }
      getAppVersion: () => Promise<string>
    }
  }
}

export {}