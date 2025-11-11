"use client";

import { useEffect, useState } from "react";
import { Send, Mail } from "lucide-react";

export default function MessagesPage() {
  const [chats, setChats] = useState<any[]>([]);
  const [active, setActive] = useState<any | null>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(true);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);

  useEffect(() => {
    fetchCurrentUser();
    fetchChats();
  }, []);

  async function fetchCurrentUser() {
    try {
      const res = await fetch('/api/me', { credentials: 'include' });
      if (!res.ok) return;
      const d = await res.json();
      const user = d.user ?? d;
      setCurrentUserId(user?.id ?? null);
    } catch (err) {
      console.error('Failed to load current user', err);
    }
  }

  async function fetchChats() {
    try {
      const res = await fetch('/api/chats', { credentials: 'include' });
      if (!res.ok) return;
      const d = await res.json();
      setChats(d.chats || []);
      if ((d.chats || []).length > 0 && !active) {
        setActive(d.chats[0]);
        fetchMessages(d.chats[0]);
      }
    } catch (err) {
      console.error('Failed to load chats', err);
    } finally {
      setLoading(false);
    }
  }

  async function fetchMessages(c: any) {
    try {
      const res = await fetch(`/api/messages?chatId=${c.id}`, { credentials: 'include' });
      if (!res.ok) return;
      const md = await res.json();
      setMessages(md.messages || []);
    } catch (err) {
      console.error('Failed to load messages', err);
    }
  }

  async function openChat(c: any) {
    setActive(c);
    fetchMessages(c);
  }

  async function send() {
    if (!input.trim() || !active) return;
    try {
      const res = await fetch('/api/messages', { method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'include', body: JSON.stringify({ chatId: active.id, content: input }) });
      if (res.ok) {
        const d = await res.json();
        setMessages((m) => [...m, d.message]);
        setInput("");
      }
    } catch (err) {
      console.error('Failed to send message', err);
    }
  }

  return (
    <section className="w-full h-[85vh] flex bg-white rounded-xl shadow-lg overflow-hidden">
      {/* Conversations List */}
      <div className="w-1/3 border-r hidden md:flex flex-col">
        <div className="p-4 border-b bg-gray-50">
          <h2 className="font-semibold text-gray-700">Messages</h2>
        </div>

        <div className="flex-1 overflow-y-auto">
          {loading && <div className="p-4">Loading...</div>}
          {!loading && chats.map((c) => (
            <div
              key={c.id}
              onClick={() => openChat(c)}
              className={`flex items-center gap-3 p-4 cursor-pointer border-b hover:bg-purple-50 transition ${
                active?.id === c.id ? "bg-purple-100" : ""
              }`}
            >
              <div className="w-10 h-10 rounded-full bg-gray-200 flex items-center justify-center text-gray-600">
                <Mail size={18} />
              </div>

              <div className="flex-1">
                <p className="font-medium text-gray-800">{c.listing?.title || 'Listing'}</p>
                <p className="text-xs text-gray-500 truncate">Client: {c.client?.email || c.clientId}</p>
              </div>

              <div className="text-xs text-gray-400">{new Date(c.updatedAt).toLocaleString()}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Chat Window */}
      <div className="flex-1 flex flex-col">
        <div className="p-4 border-b flex items-center gap-3 bg-gray-50">
          <div className="w-10 h-10 rounded-full bg-gray-200 flex items-center justify-center text-gray-600">
            <Mail size={18} />
          </div>
          <p className="font-medium text-gray-800">{active?.listing?.title || (active ? 'Conversation' : 'No conversation selected')}</p>
        </div>

        {/* Messages Display */}
        <div className="flex-1 p-4 overflow-y-auto space-y-3 bg-gray-100">
          {messages.map((m: any) => (
            <div key={m.id} className={`p-3 rounded-lg max-w-xs ${m.senderId === currentUserId ? 'bg-purple-600 text-white self-end ml-auto' : 'bg-white self-start'} shadow`}>
              <div className="text-sm">{m.content}</div>
              <div className="text-xs text-gray-400 mt-1">{new Date(m.createdAt).toLocaleString()}</div>
            </div>
          ))}
        </div>

        {/* Input Box */}
        <div className="p-4 border-t bg-gray-50 flex gap-2">
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            type="text"
            placeholder="Type a message..."
            className="flex-1 p-2 rounded-lg border focus:outline-none focus:ring-2 focus:ring-purple-500"
          />
          <button onClick={send} className="bg-purple-600 hover:bg-purple-700 text-white p-3 rounded-lg transition">
            <Send size={18} />
          </button>
        </div>
      </div>
    </section>
  );
}
