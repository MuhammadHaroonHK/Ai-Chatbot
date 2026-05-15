const http = require("http");
const fs = require("fs");
const path = require("path");

loadEnvFile();

const PORT = Number(process.env.PORT || 3000);
const GROQ_API_KEY = normalizeApiKey(process.env.GROQ_API_KEY || process.env.XAI_API_KEY);
const GROQ_MODEL = process.env.GROQ_MODEL || "llama-3.1-8b-instant";
const GROQ_URL = "https://api.groq.com/openai/v1/chat/completions";

const publicDir = path.join(__dirname, "public");

function loadEnvFile() {
  const envPath = path.join(__dirname, ".env");

  if (!fs.existsSync(envPath)) {
    return;
  }

  const lines = fs.readFileSync(envPath, "utf8").split(/\r?\n/);

  for (const line of lines) {
    const trimmed = line.trim();

    if (!trimmed || trimmed.startsWith("#")) {
      continue;
    }

    const equalsIndex = trimmed.indexOf("=");

    if (equalsIndex === -1) {
      continue;
    }

    const key = trimmed.slice(0, equalsIndex).trim();
    let value = trimmed.slice(equalsIndex + 1).trim();

    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }

    if (key && !process.env[key]) {
      process.env[key] = value;
    }
  }
}

function normalizeApiKey(apiKey) {
  if (!apiKey) {
    return "";
  }

  return apiKey.trim().replace(/^Bearer\s+/i, "");
}

function getApiErrorMessage(statusCode, data) {
  const rawMessage =
    data.error?.message ||
    data.error ||
    data.message ||
    data.detail ||
    "The Grok API request failed.";
  const message = typeof rawMessage === "string" ? rawMessage : JSON.stringify(rawMessage);

  if (statusCode === 401 || statusCode === 403) {
    return `Groq rejected this request (${statusCode}). Check that GROQ_API_KEY is valid and the model "${GROQ_MODEL}" is available for your Groq account. API message: ${message}`;
  }

  if (statusCode === 404) {
    return `Groq could not find the model or endpoint. Check GROQ_MODEL="${GROQ_MODEL}". API message: ${message}`;
  }

  if (statusCode === 429) {
    return `Groq rate limit reached. Wait a moment and try again. API message: ${message}`;
  }

  return `Groq API error (${statusCode}): ${message}`;
}

const mimeTypes = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon"
};

function sendJson(res, statusCode, data) {
  const payload = JSON.stringify(data);
  res.writeHead(statusCode, {
    "Content-Type": "application/json; charset=utf-8",
    "Content-Length": Buffer.byteLength(payload)
  });
  res.end(payload);
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let body = "";

    req.on("data", (chunk) => {
      body += chunk;

      if (body.length > 1024 * 1024) {
        req.destroy();
        reject(new Error("Request body is too large."));
      }
    });

    req.on("end", () => resolve(body));
    req.on("error", reject);
  });
}

function cleanMessages(messages) {
  if (!Array.isArray(messages)) {
    return [];
  }

  return messages
    .filter((message) => {
      return (
        message &&
        ["user", "assistant"].includes(message.role) &&
        typeof message.content === "string" &&
        message.content.trim()
      );
    })
    .slice(-16)
    .map((message) => ({
      role: message.role,
      content: message.content.trim().slice(0, 6000)
    }));
}

async function handleChat(req, res) {
  if (!GROQ_API_KEY) {
    sendJson(res, 500, {
      error: "Missing GROQ_API_KEY. Add it to your .env file before starting the server."
    });
    return;
  }

  try {
    const body = await readBody(req);
    const parsed = JSON.parse(body || "{}");
    const messages = cleanMessages(parsed.messages);

    if (messages.length === 0 || messages[messages.length - 1].role !== "user") {
      sendJson(res, 400, { error: "Send at least one user message." });
      return;
    }

    const groqResponse = await fetch(GROQ_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${GROQ_API_KEY}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: GROQ_MODEL,
        messages: [
          {
            role: "system",
            content:
              "You are Nova, a professional AI chatbot. Be helpful, clear, warm, and concise. Ask a follow-up question when the user's goal is ambiguous."
          },
          ...messages
        ],
        temperature: 0.7,
        max_completion_tokens: 900
      })
    });

    const data = await groqResponse.json().catch(() => ({}));

    if (!groqResponse.ok) {
      console.error("Groq API error", {
        status: groqResponse.status,
        model: GROQ_MODEL,
        error: data.error || data.message || data
      });

      sendJson(res, groqResponse.status, {
        error: getApiErrorMessage(groqResponse.status, data)
      });
      return;
    }

    const reply = data.choices?.[0]?.message?.content?.trim();

    if (!reply) {
      sendJson(res, 502, { error: "The Groq API returned an empty response." });
      return;
    }

    sendJson(res, 200, { reply });
  } catch (error) {
    const message = error instanceof SyntaxError ? "Invalid JSON request." : error.message;
    sendJson(res, 500, { error: message || "Something went wrong." });
  }
}

function serveStatic(req, res) {
  const requestPath = req.url === "/" ? "/index.html" : decodeURIComponent(req.url.split("?")[0]);
  const resolvedPath = path.normalize(path.join(publicDir, requestPath));

  if (!resolvedPath.startsWith(publicDir)) {
    res.writeHead(403);
    res.end("Forbidden");
    return;
  }

  fs.readFile(resolvedPath, (error, file) => {
    if (error) {
      res.writeHead(404);
      res.end("Not found");
      return;
    }

    const ext = path.extname(resolvedPath);
    res.writeHead(200, {
      "Content-Type": mimeTypes[ext] || "application/octet-stream",
      "Cache-Control": "no-store"
    });
    res.end(file);
  });
}

const server = http.createServer((req, res) => {
  if (req.method === "POST" && req.url === "/api/chat") {
    handleChat(req, res);
    return;
  }

  if (req.method === "GET" || req.method === "HEAD") {
    serveStatic(req, res);
    return;
  }

  sendJson(res, 405, { error: "Method not allowed." });
});

server.listen(PORT, () => {
  console.log(`Groq AI chatbot running at http://localhost:${PORT}`);
});
