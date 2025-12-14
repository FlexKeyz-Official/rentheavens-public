"use client";

import { useEffect, useState, useRef } from "react";
import { Send, Search, MoreVertical, Phone, Video, Smile, Paperclip, Mic, Check, CheckCheck, ArrowLeft, User } from "lucide-react";

export default function MessagesPage() {
  const [chats, setChats] = useState<any[]>([]);
  const [active, setActive] = useState<any | null>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(true);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [showMobileChat, setShowMobileChat] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetchCurrentUser();
    fetchChats();
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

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
    setShowMobileChat(true);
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

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      send();
    }
  };

  const filteredChats = chats.filter(c => 
    c.listing?.title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    c.client?.email?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const formatTime = (date: string) => {
    return new Date(date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const formatDate = (date: string) => {
    const d = new Date(date);
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    
    if (d.toDateString() === today.toDateString()) return 'Today';
    if (d.toDateString() === yesterday.toDateString()) return 'Yesterday';
    return d.toLocaleDateString();
  };

  const getInitials = (email: string) => {
    return email ? email.charAt(0).toUpperCase() : 'U';
  };

  return (
    <section className="w-full h-[calc(100vh-120px)] md:h-[85vh] flex bg-gray-100 rounded-xl shadow-2xl overflow-hidden">
      {/* Conversations List - WhatsApp Style */}
      <div className={`w-full md:w-[35%] lg:w-[30%] border-r border-gray-200 flex flex-col bg-white ${showMobileChat ? 'hidden md:flex' : 'flex'}`}>
        {/* Header */}
        <div className="px-4 py-3 bg-gradient-to-r from-purple-600 to-purple-700 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-purple-400 flex items-center justify-center">
              <User size={20} className="text-white" />
            </div>
            <h2 className="font-semibold text-white text-lg">Chats</h2>
          </div>
          <div className="flex items-center gap-4">
            <button className="text-white/80 hover:text-white transition">
              <MoreVertical size={20} />
            </button>
          </div>
        </div>

        {/* Search Bar */}
        <div className="p-2 bg-white border-b">
          <div className="relative">
            <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search or start new chat"
              className="w-full pl-10 pr-4 py-2 bg-gray-100 rounded-lg text-sm focus:outline-none focus:bg-gray-200 transition"
            />
          </div>
        </div>

        {/* Chat List */}
        <div className="flex-1 overflow-y-auto">
          {loading && (
            <div className="flex items-center justify-center h-32">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-600"></div>
            </div>
          )}
          {!loading && filteredChats.length === 0 && (
            <div className="flex flex-col items-center justify-center h-48 text-gray-500">
              <Search size={48} className="mb-2 opacity-50" />
              <p>No conversations found</p>
            </div>
          )}
          {!loading && filteredChats.map((c) => (
            <div
              key={c.id}
              onClick={() => openChat(c)}
              className={`flex items-center gap-3 px-4 py-3 cursor-pointer border-b border-gray-100 hover:bg-gray-50 transition-colors ${
                active?.id === c.id ? "bg-purple-50" : ""
              }`}
            >
              {/* Avatar */}
              <div className="relative">
                <div className="w-12 h-12 rounded-full bg-gradient-to-br from-purple-400 to-purple-600 flex items-center justify-center text-white font-semibold text-lg shadow-md">
                  {getInitials(c.client?.email || '')}
                </div>
                {/* Online indicator */}
                <div className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 rounded-full border-2 border-white"></div>
              </div>

              {/* Chat Info */}
              <div className="flex-1 min-w-0">
                <div className="flex justify-between items-baseline">
                  <p className="font-semibold text-gray-900 truncate">{c.listing?.title || 'Listing'}</p>
                  <span className="text-xs text-gray-500 ml-2 flex-shrink-0">{formatTime(c.updatedAt)}</span>
                </div>
                <div className="flex items-center gap-1 mt-0.5">
                  <CheckCheck size={16} className="text-purple-500 flex-shrink-0" />
                  <p className="text-sm text-gray-500 truncate">{c.client?.email || 'No messages yet'}</p>
                </div>
              </div>

              {/* Unread badge placeholder */}
              {/* <div className="w-5 h-5 rounded-full bg-purple-500 text-white text-xs flex items-center justify-center">2</div> */}
            </div>
          ))}
        </div>
      </div>

      {/* Chat Window - WhatsApp Style */}
      <div className={`flex-1 flex flex-col ${!showMobileChat ? 'hidden md:flex' : 'fixed inset-0 z-50 md:relative md:z-auto flex'}`}>
        {active ? (
          <>
            {/* Chat Header */}
            <div className="px-4 py-2 bg-gradient-to-r from-purple-600 to-purple-700 flex items-center gap-3 shadow-sm">
              {/* Back button for mobile */}
              <button 
                onClick={() => setShowMobileChat(false)}
                className="md:hidden text-white p-1 hover:bg-purple-500 rounded-full transition"
              >
                <ArrowLeft size={24} />
              </button>
              
              <div className="w-10 h-10 rounded-full bg-purple-400 flex items-center justify-center text-white font-semibold shadow">
                {getInitials(active.client?.email || '')}
              </div>
              
              <div className="flex-1">
                <p className="font-semibold text-white">{active.listing?.title || 'Conversation'}</p>
                <p className="text-xs text-purple-200">online</p>
              </div>

              <div className="flex items-center gap-4">
                <button className="text-white/80 hover:text-white transition hidden sm:block">
                  <Video size={20} />
                </button>
                <button className="text-white/80 hover:text-white transition hidden sm:block">
                  <Phone size={20} />
                </button>
                <button className="text-white/80 hover:text-white transition">
                  <MoreVertical size={20} />
                </button>
              </div>
            </div>

            {/* Messages Display - WhatsApp Style with chat wallpaper */}
            <div 
              className="flex-1 overflow-y-auto p-4 space-y-1"
              style={{
                backgroundColor: '#efe7dd',
                backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23d4c9be' fill-opacity='0.4'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`,
              }}
            >
              {/* Date separator */}
              {messages.length > 0 && (
                <div className="flex justify-center mb-4">
                  <span className="bg-white/90 text-gray-600 text-xs px-3 py-1 rounded-lg shadow-sm">
                    {formatDate(messages[0]?.createdAt)}
                  </span>
                </div>
              )}

              {messages.map((m: any, index: number) => {
                const isOwn = m.senderId === currentUserId;
                const showTail = index === 0 || messages[index - 1]?.senderId !== m.senderId;
                
                return (
                  <div 
                    key={m.id} 
                    className={`flex ${isOwn ? 'justify-end' : 'justify-start'} ${showTail ? 'mt-2' : 'mt-0.5'}`}
                  >
                    <div 
                      className={`relative max-w-[75%] sm:max-w-[65%] px-3 py-2 rounded-lg shadow-sm ${
                        isOwn 
                          ? 'bg-purple-100 rounded-tr-none' 
                          : 'bg-white rounded-tl-none'
                      }`}
                    >
                      {/* Message tail */}
                      {showTail && (
                        <div 
                          className={`absolute top-0 w-3 h-3 ${
                            isOwn 
                              ? '-right-1.5 bg-purple-100' 
                              : '-left-1.5 bg-white'
                          }`}
                          style={{
                            clipPath: isOwn 
                              ? 'polygon(0 0, 100% 0, 0 100%)' 
                              : 'polygon(100% 0, 0 0, 100% 100%)'
                          }}
                        />
                      )}
                      
                      <p className="text-sm text-gray-800 whitespace-pre-wrap break-words">{m.content}</p>
                      
                      <div className={`flex items-center justify-end gap-1 mt-1 ${isOwn ? 'text-purple-400' : 'text-gray-400'}`}>
                        <span className="text-[11px]">{formatTime(m.createdAt)}</span>
                        {isOwn && <CheckCheck size={14} className="text-purple-500" />}
                      </div>
                    </div>
                  </div>
                );
              })}
              <div ref={messagesEndRef} />
            </div>

            {/* Input Box - WhatsApp Style - Fixed to bottom on mobile */}
            <div className="px-2 sm:px-4 py-3 pb-6 md:pb-3 bg-gray-100 flex items-end gap-2 border-t border-gray-200" style={{ paddingBottom: 'max(env(safe-area-inset-bottom, 16px), 16px)' }}>
              <button className="p-2 text-gray-500 hover:text-purple-600 transition hidden sm:block">
                <Smile size={24} />
              </button>
              <button className="p-2 text-gray-500 hover:text-purple-600 transition hidden sm:block">
                <Paperclip size={24} />
              </button>
              
              <div className="flex-1 relative">
                <textarea
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={handleKeyPress}
                  placeholder="Type a message"
                  rows={1}
                  className="w-full px-4 py-2.5 bg-white rounded-3xl text-sm focus:outline-none resize-none max-h-32 shadow-sm"
                  style={{ minHeight: '42px' }}
                />
              </div>
              
              {input.trim() ? (
                <button 
                  onClick={send} 
                  className="p-3 bg-purple-600 hover:bg-purple-700 text-white rounded-full transition-all shadow-lg hover:shadow-xl transform hover:scale-105"
                >
                  <Send size={20} />
                </button>
              ) : (
                <button className="p-3 bg-purple-600 hover:bg-purple-700 text-white rounded-full transition-all shadow-lg">
                  <Mic size={20} />
                </button>
              )}
            </div>
          </>
        ) : (
          /* Empty State - No chat selected */
          <div className="flex-1 flex flex-col items-center justify-center bg-gray-50">
            <div className="w-64 h-64 mb-6 relative">
              <div className="absolute inset-0 bg-gradient-to-br from-purple-100 to-purple-200 rounded-full animate-pulse"></div>
              <div className="absolute inset-4 bg-gradient-to-br from-purple-200 to-purple-300 rounded-full flex items-center justify-center">
                <Send size={64} className="text-purple-600 opacity-50" />
              </div>
            </div>
            <h3 className="text-2xl font-light text-gray-700 mb-2">RentHeavens Web</h3>
            <p className="text-gray-500 text-center max-w-sm">
              Send and receive messages about your listings. Select a conversation to start chatting.
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
