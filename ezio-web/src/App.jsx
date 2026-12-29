
import { useState } from "react";
import {
  Send,
  Mic,
  Plus,
  Menu,
  Sparkles,
  Bot,
  Lock,
  ArrowRight
} from "lucide-react";

import "./App.css";

function App() {
  const [token, setToken] = useState(
    () => sessionStorage.getItem("ezio_token") || ""
  );

  const [accessCode, setAccessCode] = useState("");
  const [loginLoading, setLoginLoading] = useState(false);
  const [loginError, setLoginError] = useState("");

  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);

  // PRIVATE LOGIN

  async function login() {
    if (!accessCode.trim() || loginLoading) return;

    setLoginLoading(true);
    setLoginError("");

    try {
      const response = await fetch(
        "https://ezio-9cf8.noconfig.online/login",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            access_code: accessCode
          })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.detail || "Incorrect access code."
        );
      }

      sessionStorage.setItem("ezio_token", data.token);
      setToken(data.token);
      setAccessCode("");

    } catch (error) {
      setLoginError(error.message);

    } finally {
      setLoginLoading(false);
    }
  }

  // LOGOUT

  function logout() {
    sessionStorage.removeItem("ezio_token");
    setToken("");
    setMessages([]);
    setMessage("");
  }

  // SEND MESSAGE

  async function sendMessage() {
    const text = message.trim();

    if (!text || loading || !token) return;

    const updatedMessages = [
      ...messages,
      { role: "user", content: text }
    ];

    setMessages(updatedMessages);
    setMessage("");
    setLoading(true);

    try {
      const response = await fetch(
        "https://ezio-9cf8.noconfig.online/chat",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${token}`
          },
          body: JSON.stringify({
            messages: updatedMessages
          })
        }
      );

      const data = await response.json();

      if (response.status === 401) {
        logout();
        setLoginError(
          "Your session expired. Please enter the access code again."
        );
        return;
      }

      if (!response.ok) {
        throw new Error("EZIO could not respond.");
      }

      setMessages([
        ...updatedMessages,
        {
          role: "assistant",
          content: data.reply
        }
      ]);

    } catch (error) {
      setMessages([
        ...updatedMessages,
        {
          role: "assistant",
          content:
            "I couldn't connect to EZIO. Please check that the backend is running."
        }
      ]);

    } finally {
      setLoading(false);
    }
  }

  // PRIVATE ACCESS SCREEN

  if (!token) {
    return (
      <div className="login-screen">

        <div className="login-card">

          <div className="login-logo">
            <Bot size={35} />
          </div>

          <p className="eyebrow">
            PRIVATE ACCESS
          </p>

          <h1>
            Welcome to <span>EZIO.</span>
          </h1>

          <p className="login-description">
            Enter your private access code
            to continue to your AI assistant.
          </p>

          <div className="login-input-wrapper">

            <Lock size={19} />

            <input
              type="password"
              placeholder="Enter access code..."
              value={accessCode}
              onChange={(e) => setAccessCode(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") login();
              }}
            />

          </div>

          {loginError && (
            <p className="login-error">
              {loginError}
            </p>
          )}

          <button
            className="login-button"
            onClick={login}
            disabled={loginLoading || !accessCode.trim()}
          >
            {loginLoading ? (
              "Verifying..."
            ) : (
              <>
                Enter EZIO
                <ArrowRight size={18} />
              </>
            )}
          </button>

          <p className="login-footer">
            <Lock size={13} />
            PRIVATE AI ASSISTANT
          </p>

        </div>

      </div>
    );
  }

  // MAIN EZIO INTERFACE

  return (
    <div className="app">

      <aside className="sidebar">

        <div className="brand">
          <div className="brand-icon">
            <Bot size={25} />
          </div>
          <span>EZIO</span>
        </div>

        <button
          className="new-chat"
          onClick={() => {
            if (!loading) {
              setMessages([]);
              setMessage("");
            }
          }}
        >
          <Plus size={18} />
          New conversation
        </button>

        <div className="sidebar-label">
          YOUR ASSISTANT
        </div>

        <div className="side-item active">
          <Sparkles size={18} />
          AI Assistant
        </div>

        <button
          className="new-chat"
          onClick={logout}
        >
          <Lock size={17} />
          Lock EZIO
        </button>

        <div className="sidebar-bottom">
          <div className="status-dot"></div>
          <span>EZIO is ready</span>
        </div>

      </aside>

      <main className="main">

        <header className="topbar">

          <button className="mobile-menu">
            <Menu />
          </button>

          <div className="model-name">
            <span className="online-dot"></span>
            EZIO AI
          </div>

          <div className="version">
            PRIVATE EDITION
          </div>

        </header>

        <section className="chat-area">

          {messages.length === 0 ? (

            <div className="welcome">

              <div className="orb-container">
                <div className="orb-ring ring-one"></div>
                <div className="orb-ring ring-two"></div>

                <div className="orb-core">
                  <Sparkles size={43} />
                </div>
              </div>

              <p className="eyebrow">
                YOUR PERSONAL AI ASSISTANT
              </p>

              <h1>
                I'm <span>EZIO.</span>
              </h1>

              <p className="welcome-text">
                Intelligence designed around you.
                <br />
                What would you like to do today?
              </p>

            </div>

          ) : (

            <div className="messages">

              {messages.map((item, index) => (

                <div
                  key={index}
                  className={`message ${item.role}`}
                >

                  <div className="message-label">
                    {item.role === "user" ? "YOU" : "EZIO"}
                  </div>

                  <div className="message-content">
                    {item.content}
                  </div>

                </div>

              ))}

              {loading && (
                <div className="message assistant">

                  <div className="message-label">
                    EZIO
                  </div>

                  <div className="thinking">
                    EZIO is thinking

                    <span className="thinking-dots">
                      <span>.</span>
                      <span>.</span>
                      <span>.</span>
                    </span>
                  </div>

                </div>
              )}

            </div>

          )}

        </section>

        <footer className="composer-area">

          <div className="composer">

            <input
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") sendMessage();
              }}
              placeholder="Message EZIO..."
            />

            <button
              className="mic-button"
              title="Voice input coming soon"
            >
              <Mic size={19} />
            </button>

            <button
              className="send-button"
              onClick={sendMessage}
              disabled={loading || !message.trim()}
            >
              <Send size={19} />
            </button>

          </div>

          <p className="disclaimer">
            EZIO can make mistakes. Verify important information.
          </p>

        </footer>

      </main>

    </div>
  );
}

export default App;
