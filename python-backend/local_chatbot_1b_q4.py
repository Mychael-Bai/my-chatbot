from llama_cpp import Llama
import sys
import subprocess

# This class is the "check function" requested by the user.
# It's placed before the 'while True' block for management purposes.
class WordWrapPrinter:
    """
    A stateful class to handle streaming word wrap.
    It buffers tokens to form words and prints them without breaking them across lines.
    This version ensures no information from the model response is lost or modified,
    preserving all original whitespace.
    """
    def __init__(self, line_length=70):
        self.line_length = line_length
        self.current_pos = 0
        self.buffer = ""

    def set_initial_pos(self, pos):
        """Sets the initial cursor position (e.g., to account for a prefix like 'Bot: ')."""
        self.current_pos = pos

    def print_token(self, token):
        """
        Processes an incoming token, preserving all whitespace and wrapping only when necessary.
        """
        self.buffer += token
        
        while True:
            # First, process and print any leading whitespace in the buffer.
            leading_ws_count = 0
            for char in self.buffer:
                if not char.isspace():
                    break
                leading_ws_count += 1
            
            if leading_ws_count > 0:
                ws_chunk = self.buffer[:leading_ws_count]
                for char in ws_chunk:
                    if char == '\n':
                        print(end='\n', flush=True)
                        self.current_pos = 0
                    else:
                        print(char, end='', flush=True)
                        self.current_pos += 1
                self.buffer = self.buffer[leading_ws_count:]

            if not self.buffer:
                break

            # Now, the buffer starts with a non-whitespace character.
            # Find the next whitespace to identify a full word.
            try:
                split_idx = min(
                    i for i in (self.buffer.find(' '), self.buffer.find('\n')) if i != -1
                )
            except ValueError:
                # No more whitespace, so it's a partial word. Wait for more tokens.
                break

            word = self.buffer[:split_idx]
            
            # Check if the word needs to be wrapped.
            if self.current_pos > 0 and (self.current_pos + len(word)) > self.line_length:
                print(end='\n', flush=True)
                self.current_pos = 0
            
            print(word, end='', flush=True)
            self.current_pos += len(word)
            
            self.buffer = self.buffer[split_idx:]

    def flush(self):
        """Prints any remaining text in the buffer at the end of the stream."""
        if self.buffer:
            if self.current_pos > 0 and (self.current_pos + len(self.buffer)) > self.line_length:
                print(end='\n', flush=True)
            
            print(self.buffer, end='', flush=True)
            self.buffer = ""

def chat_mode():
    # --- 1. Load the Model ---
    # Set the path to your downloaded GGUF model file
    model_path = "d:/my_models/gemma-3-1b-it-UD-Q4_K_XL.gguf"

    # Initialize the Llama model from the GGUF file
    llm = Llama(
        model_path=model_path,
        n_ctx=16384,          # The context window size. 8192 is a good default for Gemma 3.
        n_gpu_layers=0,     # -1 means offload all possible layers to the GPU. Set to 0 if you only have a CPU.
        chat_format="gemma", # This is crucial for Gemma models!
        verbose=False        # Set to True to see more detailed output during loading.
    )

    # --- 2. Create the Chat Loop ---
    print("Simple Chatbot started. Type '/quit' to end or '/cls' to reset the history.")
    print()

    # Hard-coded system instruction
    SYSTEM_INSTRUCTION = (
        "You are a helpful assistant."
        "Don't include parentheses in your responses."
        "Respond in plain text only, without any markdown formatting, bold, italics, lists, code blocks, or other markup."
    )
    
    # Store the conversation history
    conversation_history = []

    while True:
        # Get user input from the terminal
        user_input = input("You: ")
        print()
        
        # Skip if input is empty
        if not user_input.strip():
            continue

        # Check for special commands
        if user_input.lower() == '/quit':
            print("Chatbot session ended.")
            break
        
        if user_input.lower() == '/cls':
            # Clear history
            conversation_history.clear()
            print("Chat history has been cleared.")
            print()
            continue

        # On the first turn, prepend the system instruction to the user's message.
        if not conversation_history: # An empty history means it's the first turn
            message_content = f"{SYSTEM_INSTRUCTION}\n\n{user_input}"
        else:
            message_content = user_input

        # Add the user's message to the history
        conversation_history.append({"role": "user", "content": message_content})

        # --- 3. Generate a Response ---
        # Use the model to create a chat completion
        response = llm.create_chat_completion(
            messages=conversation_history,
            max_tokens=6000, # The maximum number of tokens to generate

            temperature=1.5, # Controls the randomness of the output, 1.0 is officially recommended
            top_k=64,
            top_p=0.95,
            min_p=0.0,

            stream=True      # Stream the response token by token
        )

        # --- 4. Print the Response and Update History ---
        print("Bot: ", end="", flush=True)
        
        # Use the wrapper to handle streaming output correctly
        printer = WordWrapPrinter(line_length=60)
        printer.set_initial_pos(5) # Account for "Bot: " prefix

        assistant_response = ""
        for chunk in response:
            delta = chunk['choices'][0]['delta']
            if 'content' in delta:
                token = delta['content']
                assistant_response += token
                # The check function is called here, as requested
                printer.print_token(token)
        
        printer.flush() # Print any remaining text in the buffer
        
        print() # Newline after the full response is printed
        print()


        # Add the assistant's complete response to the history
        conversation_history.append({"role": "assistant", "content": assistant_response})

def server_mode():
    model_path = "d:/my_models/gemma-3-1b-it-UD-Q4_K_XL.gguf"
    cmd = [
        sys.executable,
        "-m", "llama_cpp.server",
        "--model", model_path,
        "--host", "127.0.0.1",
        "--port", "8000",
        "--n_ctx", "8192",
        "--n_gpu_layers", "0",
        "--chat_format", "gemma",
    ]
    print("Starting server with command:")
    print(" ".join(cmd))
    subprocess.run(cmd)

if __name__ == "__main__":
    if "--server" in sys.argv:
        server_mode()
    else:
        chat_mode()