"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const electron_1 = require("electron");
// Define the API that will be exposed to the renderer process
const electronAPI = {
    chatbot: {
        sendMessage: (message) => electron_1.ipcRenderer.invoke('chatbot:send-message', message),
        clearHistory: () => electron_1.ipcRenderer.invoke('chatbot:clear-history'),
        getHistory: () => electron_1.ipcRenderer.invoke('chatbot:get-history'),
        isReady: () => electron_1.ipcRenderer.invoke('chatbot:is-ready'),
    },
    getAppVersion: () => electron_1.ipcRenderer.invoke('get-app-version'),
};
// Expose the API to the renderer process
electron_1.contextBridge.exposeInMainWorld('electronAPI', electronAPI);
