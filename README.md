# Chatbot GUI - Electron + React Application

A desktop GUI application for your local chatbot using Electron, React, and TypeScript. This application provides a modern chat interface that communicates directly with your local llama_cpp-based chatbot without needing a separate server.

## Features

- **Direct Model Integration**: Model loads once into memory and stays loaded for instant responses
- **Modern Chat Interface**: Beautiful gradient UI with real-time messaging
- **Electron Desktop App**: Cross-platform desktop application  
- **React Frontend**: Modern React interface with TypeScript
- **No Server Required**: Direct communication with Python backend via process communication
- **Real-time Status**: Visual indicator showing when model is loading vs ready
- **Message History**: Persistent chat history with clear functionality
- **Loading States**: Clear feedback during model initialization

## Prerequisites

- Node.js (v16 or higher)
- Python 3.8+ with llama_cpp_python installed
- Your local chatbot model file (GGUF format)

## Project Structure

```
chatbot-gui/
├── src/
│   ├── main/                    # Electron main process
│   │   ├── main.ts              # Main Electron process
│   │   ├── preload.ts           # Preload script for IPC
│   │   └── chatbot-manager.ts   # Direct Python integration manager
│   └── renderer/                # React frontend
│       ├── src/
│       │   ├── App.tsx          # Main React component
│       │   ├── main.tsx         # React entry point
│       │   ├── index.css        # Global styles
│       │   └── types.d.ts       # TypeScript definitions
│       └── index.html           # HTML template
├── python-backend/              # Python backend files
│   ├── chatbot_direct.py        # Direct integration chatbot script
│   └── local_chatbot_1b_q4.py  # Original server-mode script
├── dist/                        # Built files
├── package.json
├── tsconfig.json               # TypeScript config for renderer
├── tsconfig.main.json          # TypeScript config for main process
├── tsconfig.node.json          # TypeScript config for Vite
└── vite.config.ts              # Vite configuration
```

## Setup Instructions

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Model Path

Edit the model path in `python-backend/chatbot_direct.py`:

```python
model_path = "path/to/your/model.gguf"
```

### 3. Development

To run the application in development mode:

```bash
npm run dev
```

This will:
1. Start the Vite dev server for React (port 5173)
2. Compile the Electron main process
3. Launch the Electron application
4. Automatically load your model into memory

### 4. Building for Production

To build the application:

```bash
npm run build
```

To create distributable packages:

```bash
npm run dist
```

## How It Works

### Architecture Overview

1. **Electron Main Process**: Manages the application window and starts the Python chatbot process
2. **ChatbotManager**: Handles direct communication with Python via stdin/stdout
3. **Python Backend**: Loads the model once and keeps it in memory, processing messages directly
4. **React Frontend**: Provides the chat interface and communicates via IPC

### Direct Model Integration

Unlike traditional server-based approaches, this application:

- **Loads the model once** when the application starts
- **Keeps the model in memory** for instant responses
- **Uses direct process communication** instead of HTTP requests
- **Eliminates server overhead** and network latency
- **Provides better resource management** and performance

### Process Communication Flow

```
React UI → IPC → Electron Main → ChatbotManager → Python Process → Model
```

1. User types message in React interface
2. Message sent via IPC to Electron main process
3. ChatbotManager forwards message to Python process via stdin
4. Python process generates response using loaded model
5. Response sent back via stdout and displayed in UI

## Configuration

### Model Settings

Update these settings in `python-backend/chatbot_direct.py`:

```python
self.llm = Llama(
    model_path=model_path,
    n_ctx=16384,        # Context window size
    n_gpu_layers=0,     # Set to -1 for GPU acceleration
    chat_format="gemma", # Model format
    verbose=False
)
```

### UI Customization

The interface can be customized by modifying the CSS variables in `src/renderer/src/index.css`:

```css
:root {
  --primary: #667eea;
  --secondary: #764ba2;
  --background: #f8fafc;
  /* ... other variables ... */
}
```

## Troubleshooting

### Model Loading Issues
- Ensure the model path is correct in `chatbot_direct.py`
- Check that you have enough RAM for your model size
- Verify llama_cpp_python is properly installed: `pip install llama-cpp-python`

### Application Startup Issues
- Clear `node_modules` and reinstall: `rm -rf node_modules && npm install`
- Ensure Python is available in your system PATH
- Check the console logs in the Electron app for error messages

### Performance Optimization
- **Enable GPU acceleration**: Set `n_gpu_layers=-1` if you have a compatible GPU
- **Adjust context size**: Reduce `n_ctx` if you're running out of memory
- **Model size**: Use smaller quantized models (Q4, Q5) for better performance

### Development Tips
- Use Chrome DevTools in Electron for debugging the React interface
- Check the terminal output for Python backend logs and errors
- The model loading process is shown in the UI with a loading spinner

## Differences from Server Mode

| Feature | Direct Integration | Server Mode |
|---------|-------------------|-------------|
| **Startup Time** | Model loads once | Model loads per request |
| **Response Time** | Instant | HTTP overhead |
| **Memory Usage** | Constant | Variable |
| **Process Management** | Single process | Multiple processes |
| **Resource Efficiency** | High | Lower |
| **Complexity** | Lower | Higher |

## License

MIT License - feel free to modify and distribute as needed.