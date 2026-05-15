# Groq AI Chatbot

A professional, responsive AI chatbot built with simple HTML, CSS, JavaScript, and a small Node.js backend. The app uses the Groq OpenAI-compatible Chat Completions API so the browser can talk to a real AI model while keeping your API key private on the server.

## Features

- Clean responsive chatbot UI
- Real AI replies through Groq API
- Conversation history support
- Typing indicator and loading states
- Backend API proxy to protect your API key
- No frontend framework required
- No server dependencies required
- Built-in `.env` loading

## Tech Stack

- HTML
- CSS
- JavaScript
- Node.js
- Groq Chat Completions API

## Project Structure

```text
.
+-- public/
|   +-- app.js
|   +-- index.html
|   +-- styles.css
+-- .env
+-- .env.example
+-- .gitignore
+-- package.json
+-- README.md
+-- server.js
```

## Requirements

- Node.js 18 or newer
- A Groq API key from https://console.groq.com/keys

## Setup

1. Open the project folder:

```powershell
cd D:\ai-chat
```

2. Create a `.env` file by copying `.env.example`:

```powershell
Copy-Item .env.example .env
```

3. Add your Groq API key to `.env`:

```env
GROQ_API_KEY=your_groq_api_key_here
GROQ_MODEL=llama-3.1-8b-instant
PORT=3000
```

4. Start the server:

```powershell
npm start
```

5. Open the app in your browser:

```text
http://localhost:3000
```

## Environment Variables

| Variable | Required | Default | Description |
| --- | --- | --- | --- |
| `GROQ_API_KEY` | Yes | None | Your Groq API key. Keep this private. |
| `GROQ_MODEL` | No | `llama-3.1-8b-instant` | The Groq model used for replies. |
| `PORT` | No | `3000` | Local server port. |

## How It Works

The frontend sends chat messages to the local backend route:

```text
POST /api/chat
```

The Node.js server then forwards the request to Groq:

```text
https://api.groq.com/openai/v1/chat/completions
```

This keeps `GROQ_API_KEY` out of the browser, which is important because frontend code is visible to users.

## API Route

### `POST /api/chat`

Request body:

```json
{
  "messages": [
    {
      "role": "user",
      "content": "Hello"
    }
  ]
}
```

Successful response:

```json
{
  "reply": "Hello! How can I help you today?"
}
```

## Common Problems

### `Missing GROQ_API_KEY`

Your `.env` file is missing the API key or the server was started before saving the file.

Fix:

```env
GROQ_API_KEY=your_groq_api_key_here
```

Then restart:

```powershell
npm start
```

### `Invalid API Key`

The value in `.env` is not a valid Groq key. Create or copy a key from:

```text
https://console.groq.com/keys
```

Make sure you are using `GROQ_API_KEY`, not `XAI_API_KEY`.

### `EADDRINUSE: address already in use :::3000`

Another server is already running on port `3000`.

Fix options:

Use another port:

```env
PORT=3001
```

Or stop the old Node process and restart the app.

### Model Not Found

The model name in `.env` may be unavailable or misspelled.

Use:

```env
GROQ_MODEL=llama-3.1-8b-instant
```

## Security Notes

- Never put your API key inside `public/app.js`.
- Never expose `.env` in a public repository.
- `.env` is already listed in `.gitignore`.
- If you accidentally shared an API key, delete it and create a new one from the Groq console.

## Available Script

Start the chatbot server:

```powershell
npm start
```

## Customization

You can change the assistant behavior in `server.js` by editing the system message:

```js
{
  role: "system",
  content: "You are Nova, a professional AI chatbot..."
}
```

You can customize the UI in:

```text
public/styles.css
```

You can customize frontend chat behavior in:

```text
public/app.js
```

## License

MIT
