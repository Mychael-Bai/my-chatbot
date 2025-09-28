import sys
import json
import os
from llama_cpp import Llama

# Set UTF-8 encoding for stdout and stderr
if sys.platform == "win32":
    # On Windows, ensure UTF-8 encoding
    os.environ["PYTHONIOENCODING"] = "utf-8"
    sys.stdout.reconfigure(encoding='utf-8')
    sys.stderr.reconfigure(encoding='utf-8')

class DirectChatbot:
    def __init__(self):
        self.llm = None
        self.conversation_history = []
        self.system_instruction = (
            "your responses should always in English, and in plain English."
            "Don't include parentheses in your responses. "
            "Respond in plain text only, without any markdown formatting, bold, italics, lists, code blocks, or other markup."
        )
        self.load_model()
        
    def load_model(self):
        """Load the model and initialize it"""
        try:
            # Update this path to match your model location
            model_path = "d:/my_models/gemma-3-1b-it-UD-Q4_K_XL.gguf"
            
            print("Loading model...", file=sys.stderr, flush=True)
            
            self.llm = Llama(
                model_path=model_path,
                n_ctx=16384,
                n_gpu_layers=0,  # Set to -1 if you have a compatible GPU
                chat_format="gemma",
                verbose=False
            )
            
            print("Model loaded successfully!", file=sys.stderr, flush=True)
            
            # Signal that the chatbot is ready
            print("CHATBOT_READY", flush=True)
            
        except Exception as e:
            print(f"ERROR: Failed to load model: {e}", file=sys.stderr, flush=True)
            sys.exit(1)
    
    def generate_response(self, user_message):
        """Generate a response to the user message"""
        try:
            # On the first turn, prepend the system instruction
            if not self.conversation_history:
                message_content = f"{self.system_instruction}\n\n{user_message}"
            else:
                message_content = user_message
            
            # Add user message to history
            self.conversation_history.append({"role": "user", "content": message_content})
            
            # Generate response
            response = self.llm.create_chat_completion(
                messages=self.conversation_history,
                max_tokens=6000,
                temperature=1.5,
                top_k=64,
                top_p=0.95,
                min_p=0.0,
                stream=False  # Don't stream for direct integration
            )
            
            assistant_response = response['choices'][0]['message']['content']
            
            # Add assistant response to history
            self.conversation_history.append({"role": "assistant", "content": assistant_response})
            
            return assistant_response
            
        except Exception as e:
            print(f"Error in generate_response: {e}", file=sys.stderr, flush=True)
            return f"Error generating response: {e}"
    
    def clear_history(self):
        """Clear the conversation history"""
        self.conversation_history = []
        print("History cleared", file=sys.stderr, flush=True)
    
    def run(self):
        """Main loop to handle input from Electron"""
        print("Starting chatbot main loop...", file=sys.stderr, flush=True)
        
        while True:
            try:
                line = input().strip()
                
                if line == "CLEAR_HISTORY":
                    self.clear_history()
                    continue
                
                if line:
                    print(f"Processing message: {line[:50]}...", file=sys.stderr, flush=True)
                    response = self.generate_response(line)
                    # Ensure response is properly encoded
                    try:
                        # Clean the response to remove problematic characters
                        cleaned_response = response.encode('utf-8', errors='replace').decode('utf-8')
                        print(f"RESPONSE:{cleaned_response}", flush=True)
                    except UnicodeEncodeError:
                        # Fallback: replace problematic characters
                        safe_response = response.encode('ascii', errors='replace').decode('ascii')
                        print(f"RESPONSE:{safe_response}", flush=True)
                    
            except EOFError:
                print("EOF received, exiting...", file=sys.stderr, flush=True)
                break
            except Exception as e:
                print(f"ERROR in main loop: {e}", file=sys.stderr, flush=True)
                print(f"RESPONSE:Error processing your message: {e}", flush=True)

if __name__ == "__main__":
    print("Starting Direct Chatbot...", file=sys.stderr, flush=True)
    chatbot = DirectChatbot()
    chatbot.run()