const chatForm = document.querySelector("#chatForm");
const messageInput = document.querySelector("#messageInput");
const sendButton = document.querySelector("#sendButton");
const chatMessages = document.querySelector("#chatMessages");

const conversation = [];

function scrollToLatest() {
  chatMessages.scrollTop = chatMessages.scrollHeight;
}

function resizeInput() {
  messageInput.style.height = "auto";
  messageInput.style.height = `${Math.min(messageInput.scrollHeight, 150)}px`;
}

function createMessage(role, content) {
  const article = document.createElement("article");
  article.className = `message ${role}-message`;

  if (role === "assistant") {
    const avatar = document.createElement("div");
    avatar.className = "message-avatar";
    avatar.setAttribute("aria-hidden", "true");
    avatar.textContent = "N";
    article.appendChild(avatar);
  }

  const bubble = document.createElement("div");
  bubble.className = "bubble";

  const paragraph = document.createElement("p");
  paragraph.textContent = content;
  bubble.appendChild(paragraph);
  article.appendChild(bubble);

  chatMessages.appendChild(article);
  scrollToLatest();
}

function createTypingIndicator() {
  const article = document.createElement("article");
  article.className = "message assistant-message typing";
  article.innerHTML = `
    <div class="message-avatar" aria-hidden="true">N</div>
    <div class="bubble" aria-label="Assistant is typing">
      <span></span><span></span><span></span>
    </div>
  `;
  chatMessages.appendChild(article);
  scrollToLatest();
  return article;
}

function setLoading(isLoading) {
  sendButton.disabled = isLoading;
  messageInput.disabled = isLoading;
  sendButton.querySelector("span").textContent = isLoading ? "Thinking" : "Send";
}

async function sendMessage(content) {
  conversation.push({ role: "user", content });
  createMessage("user", content);

  const typingIndicator = createTypingIndicator();
  setLoading(true);

  try {
    const response = await fetch("/api/chat", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ messages: conversation })
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || "The AI service is unavailable.");
    }

    conversation.push({ role: "assistant", content: data.reply });
    typingIndicator.remove();
    createMessage("assistant", data.reply);
  } catch (error) {
    typingIndicator.remove();
    createMessage(
      "assistant",
      `I could not reach the AI service. ${error.message}`
    );
  } finally {
    setLoading(false);
    messageInput.focus();
  }
}

messageInput.addEventListener("input", resizeInput);

messageInput.addEventListener("keydown", (event) => {
  if (event.key === "Enter" && !event.shiftKey) {
    event.preventDefault();
    chatForm.requestSubmit();
  }
});

chatForm.addEventListener("submit", (event) => {
  event.preventDefault();

  const content = messageInput.value.trim();

  if (!content) {
    return;
  }

  messageInput.value = "";
  resizeInput();
  sendMessage(content);
});

resizeInput();
