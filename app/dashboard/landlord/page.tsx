"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function LandlordDashboard() {
  const [chats, setChats] = useState<any[]>([]);
  const [selected, setSelected] = useState<any | null>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchChats();
  }, []);

  async function fetchChats() {
    try {
      const res = await fetch('/api/chats', { credentials: 'include' });
      if (!res.ok) return;
      const data = await res.json();
      setChats(data.chats || []);
    } catch (err) {
      console.error('Failed to load chats', err);
    } finally {
      setLoading(false);
    }
  }

  async function openChat(c: any) {
    setSelected(c);
    try {
      const res = await fetch(`/api/messages?chatId=${c.id}`, { credentials: 'include' });
      if (!res.ok) return;
      const md = await res.json();
      setMessages(md.messages || []);
    } catch (err) {
      console.error('Failed to load messages', err);
    }
  }

  async function send() {
    if (!input.trim() || !selected) return;
    try {
      const res = await fetch('/api/messages', { method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'include', body: JSON.stringify({ chatId: selected.id, content: input }) });
      if (res.ok) {
        const d = await res.json();
        setMessages((m) => [...m, d.message]);
        setInput("");
      }
    } catch (err) {
      console.error('Failed to send', err);
    }
  }

  return (
    <div className="min-h-[60vh] bg-white rounded-lg shadow p-4">
      <h2 className="text-2xl font-semibold mb-4">Landlord Conversations</h2>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="col-span-1 border rounded-md p-3 h-[60vh] overflow-y-auto">
          {loading ? (
            <div>Loading...</div>
          ) : (
            chats.map((c) => (
              <button key={c.id} onClick={() => openChat(c)} className={`w-full text-left p-3 rounded-md hover:bg-gray-50 ${selected?.id === c.id ? 'bg-gray-100' : ''}`}>
                <div className="font-medium">{c.listing?.title || 'Listing'}</div>
                <div className="text-sm text-gray-500">Client: {c.client?.email || c.clientId}</div>
                <div className="text-xs text-gray-400">{new Date(c.updatedAt).toLocaleString()}</div>
              </button>
            ))
          )}
        </div>

        <div className="col-span-2 border rounded-md p-3 h-[60vh] flex flex-col">
          {!selected ? (
            <div className="m-auto text-gray-500">Select a conversation to view messages</div>
          ) : (
            <>
              <div className="flex-1 overflow-y-auto space-y-3 mb-3">
                {messages.map((m: any) => (
                  <div key={m.id} className={`p-2 rounded-md ${m.senderId === selected.landlordId ? 'bg-indigo-50 self-start' : 'bg-gray-100 self-end'}`}>
                    <div className="text-sm">{m.content}</div>
                    <div className="text-xs text-gray-400 mt-1">{new Date(m.createdAt).toLocaleString()}</div>
                  </div>
                ))}
              </div>

              <div className="flex gap-2">
                <input value={input} onChange={(e) => setInput(e.target.value)} className="flex-1 border rounded-md px-3 py-2" placeholder="Write a message..." />
                <button onClick={send} className="px-4 py-2 bg-indigo-600 text-white rounded-md">Send</button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
