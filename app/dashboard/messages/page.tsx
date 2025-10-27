"use client";

import { useState } from "react";
import { Send, Mail } from "lucide-react";

const conversations = [
  {
    id: 1,
    user: "Landlord - Accra",
    avatar: "https://i.pravatar.cc/100?img=1",
    lastMessage: "Sure, when would you like to come?",
    unread: true,
  },
  {
    id: 2,
    user: "Agent - Kumasi",
    avatar: "https://i.pravatar.cc/100?img=11",
    lastMessage: "The place is still available ✅",
    unread: false,
  },
  {
    id: 3,
    user: "Hostel Warden",
    avatar: "https://i.pravatar.cc/100?img=32",
    lastMessage: "Okay, see you soon!",
    unread: false,
  },
];

export default function MessagesPage() {
  const [activeChat, setActiveChat] = useState(conversations[0]);

  return (
    <section className="w-full h-[85vh] flex bg-white rounded-xl shadow-lg overflow-hidden">
      
      {/* Conversations List */}
      <div className="w-1/3 border-r hidden md:flex flex-col">
        <div className="p-4 border-b bg-gray-50">
          <h2 className="font-semibold text-gray-700">Messages</h2>
        </div>

        <div className="flex-1 overflow-y-auto">
          {conversations.map((conv) => (
            <div
              key={conv.id}
              onClick={() => setActiveChat(conv)}
              className={`flex items-center gap-3 p-4 cursor-pointer border-b hover:bg-purple-50 transition ${
                activeChat.id === conv.id ? "bg-purple-100" : ""
              }`}
            >
              <img
                src={conv.avatar}
                className="w-10 h-10 rounded-full object-cover"
              />

              <div className="flex-1">
                <p className="font-medium text-gray-800">{conv.user}</p>
                <p className="text-xs text-gray-500 truncate">{conv.lastMessage}</p>
              </div>

              {conv.unread && (
                <span className="w-2 h-2 bg-purple-600 rounded-full"></span>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Chat Window */}
      <div className="flex-1 flex flex-col">
        <div className="p-4 border-b flex items-center gap-3 bg-gray-50">
          <img
            src={activeChat.avatar}
            className="w-10 h-10 rounded-full object-cover"
          />
          <p className="font-medium text-gray-800">{activeChat.user}</p>
        </div>

        {/* Messages Display */}
        <div className="flex-1 p-4 overflow-y-auto space-y-3 bg-gray-100">
          <div className="bg-white max-w-xs p-3 rounded-lg shadow">
            Hello! Is the apartment still available?
          </div>
          <div className="bg-purple-600 text-white max-w-xs p-3 rounded-lg shadow ml-auto">
            Yes! Would you like to schedule a viewing?
          </div>
          <div className="bg-white max-w-xs p-3 rounded-lg shadow">
            Sure, tomorrow works for me.
          </div>
        </div>

        {/* Input Box */}
        <div className="p-4 border-t bg-gray-50 flex gap-2">
          <input
            type="text"
            placeholder="Type a message..."
            className="flex-1 p-2 rounded-lg border focus:outline-none focus:ring-2 focus:ring-purple-500"
          />
          <button className="bg-purple-600 hover:bg-purple-700 text-white p-3 rounded-lg transition">
            <Send size={18} />
          </button>
        </div>
      </div>
    </section>
  );
}
