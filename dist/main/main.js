"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const electron_1 = require("electron");
const path_1 = require("path");
const chatbot_manager_1 = require("./chatbot-manager");
let mainWindow = null;
let chatbotManager = null;
const isDev = process.env.NODE_ENV === 'development';
function createWindow() {
    mainWindow = new electron_1.BrowserWindow({
        width: 700,
        height: 800,
        minWidth: 600,
        minHeight: 600,
        webPreferences: {
            nodeIntegration: false,
            contextIsolation: true,
            preload: (0, path_1.join)(__dirname, 'preload.js'),
        },
        titleBarStyle: 'default',
        show: false,
    });
    if (isDev) {
        mainWindow.loadURL('http://localhost:5173');
        mainWindow.webContents.openDevTools();
    }
    else {
        mainWindow.loadFile((0, path_1.join)(__dirname, '../renderer/index.html'));
    }
    mainWindow.once('ready-to-show', () => {
        mainWindow?.show();
    });
    mainWindow.on('closed', () => {
        mainWindow = null;
    });
}
electron_1.app.whenReady().then(() => {
    // Initialize chatbot manager
    console.log('Initializing chatbot manager...');
    chatbotManager = new chatbot_manager_1.ChatbotManager();
    createWindow();
    electron_1.app.on('activate', () => {
        if (electron_1.BrowserWindow.getAllWindows().length === 0) {
            createWindow();
        }
    });
});
electron_1.app.on('window-all-closed', () => {
    if (chatbotManager) {
        console.log('Destroying chatbot manager...');
        chatbotManager.destroy();
        chatbotManager = null;
    }
    if (process.platform !== 'darwin') {
        electron_1.app.quit();
    }
});
electron_1.app.on('before-quit', () => {
    if (chatbotManager) {
        chatbotManager.destroy();
        chatbotManager = null;
    }
});
// IPC handlers for chatbot communication
electron_1.ipcMain.handle('chatbot:send-message', async (_, message) => {
    if (!chatbotManager) {
        throw new Error('Chatbot not initialized');
    }
    return await chatbotManager.sendMessage(message);
});
electron_1.ipcMain.handle('chatbot:clear-history', async () => {
    if (chatbotManager) {
        chatbotManager.clearHistory();
    }
});
electron_1.ipcMain.handle('chatbot:get-history', async () => {
    if (!chatbotManager) {
        return [];
    }
    return chatbotManager.getHistory();
});
electron_1.ipcMain.handle('chatbot:is-ready', async () => {
    if (!chatbotManager) {
        return false;
    }
    return chatbotManager.isModelReady();
});
electron_1.ipcMain.handle('get-app-version', () => {
    return electron_1.app.getVersion();
});
