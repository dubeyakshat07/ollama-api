// server.js

// Import necessary modules
// 'express' is for creating the server and API endpoints.
// 'axios' is for making HTTP requests to the Ollama API.
// 'cors' is for enabling Cross-Origin Resource Sharing, allowing your frontend to call this backend.
const express = require('express');
const axios = require('axios');
const cors = require('cors');

// --- Basic Setup ---
// Create an instance of an Express application
const app = express();
// Define the port the server will run on. You can change this if needed.
const PORT = 3001;
// Define the URL for the Ollama API. This assumes Ollama is running on the default port.
const OLLAMA_API_URL = 'http://localhost:11434/api/generate';

// --- Middleware ---
// Enable CORS for all routes. This allows requests from any origin.
// For production, you might want to restrict this to specific domains.
app.use(cors());
// Enable the Express app to parse JSON formatted request bodies.
// This is crucial for receiving data from the frontend.
app.use(express.json());


// --- API Endpoint ---
// Define a POST endpoint at '/api/generate'.
// This is where the frontend will send its requests.
app.post('/api/generate', async (req, res) => {
    try {
        // Destructure the 'prompt' and 'model' from the request body.
        // We'll default to the 'qwen:1.8b' model if none is provided.
        const { prompt, model = 'qwen:1.8b' } = req.body;

        // Validate that a prompt was actually provided.
        if (!prompt) {
            return res.status(400).json({ error: 'Prompt is required' });
        }

        console.log(`Received request for model: ${model} with prompt: "${prompt}"`);

        // Prepare the data payload for the Ollama API.
        const payload = {
            model: model,
            prompt: prompt,
            stream: true // We'll handle a streaming response.
        };

        // Use axios to make a POST request to Ollama.
        // 'responseType: 'stream'' is key to handling the response chunk by chunk.
        const ollamaResponse = await axios.post(OLLAMA_API_URL, payload, {
            responseType: 'stream'
        });

        // Set the appropriate headers for a streaming response.
        res.setHeader('Content-Type', 'text/plain');
        res.setHeader('Transfer-Encoding', 'chunked');

        let fullResponse = "";

        // Listen for 'data' events on the response stream from Ollama.
        ollamaResponse.data.on('data', (chunk) => {
            try {
                // Each chunk is a buffer. Convert it to a string.
                const chunkStr = chunk.toString();
                
                // Sometimes multiple JSON objects can come in one chunk, so we split by newline.
                const jsonResponses = chunkStr.split('\n').filter(line => line.length > 0);

                jsonResponses.forEach(jsonStr => {
                    // Parse the JSON string from the stream.
                    const parsed = JSON.parse(jsonStr);
                    // Extract the 'response' field, which contains the generated text token.
                    if (parsed.response) {
                        // Write the token directly to the client response stream.
                        res.write(parsed.response);
                        fullResponse += parsed.response; // Also build the full response server-side if needed
                    }
                    // If Ollama indicates it's done, end the client response stream.
                    if (parsed.done) {
                        console.log("Stream finished.");
                        res.end();
                    }
                });

            } catch (error) {
                console.error('Error parsing chunk:', error);
            }
        });

        // Listen for the 'end' event to know when the Ollama stream has closed.
        ollamaResponse.data.on('end', () => {
            console.log('Ollama stream ended.');
            // Ensure the response is ended if it hasn't been already.
            if (!res.writableEnded) {
                res.end();
            }
            console.log("Full response:", fullResponse);
        });

        // Handle any errors from the Ollama stream itself.
        ollamaResponse.data.on('error', (err) => {
            console.error('Error in Ollama stream:', err);
            if (!res.headersSent) {
                res.status(500).json({ error: 'Error streaming data from Ollama' });
            } else if (!res.writableEnded) {
                res.end();
            }
        });

    } catch (error) {
        // Handle errors in making the initial request to Ollama.
        console.error('Error calling Ollama API:', error.message);
        // Check if the error is from a network issue or an Ollama server error.
        if (error.response) {
            res.status(error.response.status).json({ error: error.response.data });
        } else if (error.request) {
            res.status(500).json({ error: 'Could not connect to Ollama API. Is it running?' });
        } else {
            res.status(500).json({ error: 'An unexpected error occurred.' });
        }
    }
});


// --- Start the Server ---
// Make the app listen on the specified port.
app.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
    console.log('Ready to receive requests for Ollama.');
});
