"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.ChatbotManager = void 0;
const child_process_1 = require("child_process");
const electron_1 = require("electron");
const path = __importStar(require("path"));
class ChatbotManager {
    constructor() {
        this.pythonProcess = null;
        this.isReady = false;
        this.messageQueue = [];
        this.conversationHistory = [];
        this.initializeChatbot();
    }
    async initializeChatbot() {
        try {
            const isDev = !electron_1.app.isPackaged;
            const pythonScriptPath = isDev
                ? path.join(__dirname, '../../python-backend/chatbot_direct.py')
                : path.join(process.resourcesPath, 'python-backend/chatbot_direct.py');
            console.log('Starting Python chatbot process...');
            console.log('Script path:', pythonScriptPath);
            this.pythonProcess = (0, child_process_1.spawn)('python', [pythonScriptPath], {
                stdio: ['pipe', 'pipe', 'pipe'],
                env: {
                    ...process.env,
                    PYTHONIOENCODING: 'utf-8',
                    PYTHONUNBUFFERED: '1'
                }
            });
            this.pythonProcess.stdout?.on('data', (data) => {
                const output = data.toString('utf8').trim();
                console.log('Python output:', output);
                if (output === 'CHATBOT_READY') {
                    this.isReady = true;
                    console.log('Chatbot is ready!');
                    this.processQueue();
                }
                else if (output.startsWith('RESPONSE:')) {
                    const response = output.substring(9); // Remove 'RESPONSE:' prefix
                    this.handleResponse(response);
                }
            });
            this.pythonProcess.stderr?.on('data', (data) => {
                console.error('Python error:', data.toString('utf8'));
            });
            this.pythonProcess.on('close', (code) => {
                console.log(`Python process exited with code ${code}`);
                this.isReady = false;
            });
            this.pythonProcess.on('error', (error) => {
                console.error('Failed to start Python process:', error);
                this.isReady = false;
            });
        }
        catch (error) {
            console.error('Failed to initialize chatbot:', error);
        }
    }
    handleResponse(response) {
        if (this.messageQueue.length > 0) {
            const { callback } = this.messageQueue.shift();
            callback(response);
        }
    }
    processQueue() {
        while (this.messageQueue.length > 0 && this.isReady) {
            const { message } = this.messageQueue[0];
            this.sendToPython(message);
            break; // Process one at a time
        }
    }
    sendToPython(message) {
        if (this.pythonProcess && this.pythonProcess.stdin) {
            // Ensure message is properly encoded as UTF-8
            const buffer = Buffer.from(message + '\n', 'utf8');
            this.pythonProcess.stdin.write(buffer);
        }
    }
    async sendMessage(userMessage) {
        return new Promise((resolve, reject) => {
            if (!this.isReady) {
                reject(new Error('Chatbot not ready'));
                return;
            }
            // Add to conversation history
            this.conversationHistory.push({ role: 'user', content: userMessage });
            this.messageQueue.push({
                message: userMessage,
                callback: (response) => {
                    // Add assistant response to history
                    this.conversationHistory.push({ role: 'assistant', content: response });
                    resolve(response);
                }
            });
            if (this.isReady) {
                this.processQueue();
            }
        });
    }
    clearHistory() {
        this.conversationHistory = [];
        if (this.pythonProcess && this.pythonProcess.stdin) {
            this.pythonProcess.stdin.write('CLEAR_HISTORY\n');
        }
    }
    getHistory() {
        return [...this.conversationHistory];
    }
    isModelReady() {
        return this.isReady;
    }
    destroy() {
        if (this.pythonProcess) {
            this.pythonProcess.kill();
            this.pythonProcess = null;
        }
        this.isReady = false;
    }
}
exports.ChatbotManager = ChatbotManager;
