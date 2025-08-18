1. Clone this repository.
2. Download and install Ollama from ```https://ollama.com/```
3.  Run the command ``` url http://localhost:11434```. If you see that the Ollama is running. Proceed to the next step.
4. Do ```cd ollama-api ```
5. Run ```npm install express axios cors```
6. Open cmd and run ```node server.js```. You will see that the server has started successfuly. Don't close this cmd window.
7. Make sure you have the LLM model you are trying to run ```ollama run qwen:1.8b```
8. Open a new cmd window and run the following code.

  ```
  curl -X POST http://localhost:3001/api/generate \
  -H "Content-Type: application/json" \
  -d '{"prompt": "Why is the sky blue?", "model": "qwen:1.8b"}'
  ```
7. You can change the prompt to any question and you will receive a reply.
8. If you are using any other LLM model, please make sure to modify the ```model parameter``` in ```server.js```
