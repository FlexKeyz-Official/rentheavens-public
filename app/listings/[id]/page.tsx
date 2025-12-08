"use client";

import { useEffect, useState, useRef } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Mail, MessageSquare, CalendarCheck } from "lucide-react";



export async function generateMetadata({ params }) {
  const listingId = params.id;
  // Fetch listing info from database if needed
  const listingTitle = `RentHeavens | Listing ${listingId}`;
  const listingDesc = "Check out this property on RentHeavens.";
  return {
    title: listingTitle,
    description: listingDesc,
    openGraph: {
      title: listingTitle,
      description: listingDesc,
      url: `https://www.rentheavens.com/listings/${listingId}`,
      images: [{ url: "/listing.png", width: 1200, height: 630 }],
    },
    twitter: {
      card: "summary_large_image",
      title: listingTitle,
      description: listingDesc,
      images: ["/listing.png"],
    },
  };
}



type Listing = {
  id: string;
  title: string;
  price: number;
  location: string;
  image?: string;
  images?: string[];
  mapUrl?: string | null;
  pricePeriod?: string;
  availability?: boolean;
  status: "PENDING" | "APPROVED" | "REJECTED";
  description?: string;
  amenities?: string[];
  category?: {
    id: string;
    name: string;
  } | null;
  owner?: string | { email?: string };
  workingDays?: string;
  workingHours?: string;
  createdAt: string;
};

export default function ListingPage() {
  const params = useParams<{ id: string }>();
  const listingId = params.id;

  const [listing, setListing] = useState<Listing | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [chatOpen, setChatOpen] = useState(false);
  const [chat, setChat] = useState<any | null>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [loadingChat, setLoadingChat] = useState(false);
  const messagesRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    async function fetchListing() {
      try {
        const res = await fetch(`/api/listings/${listingId}`);
        if (!res.ok) throw new Error("Failed to fetch listing");
        const data = await res.json();

        if (data.listing?.status === "APPROVED") {
          setListing(data.listing);
          const images = [data.listing.image, ...(data.listing.images || [])].filter(Boolean);
          setSelectedImage(images[0] || null);
        } else {
          setListing(null);
        }
      } catch (err) {
        console.error("Failed to load listing:", err);
        setListing(null);
      } finally {
        setLoading(false);
      }
    }

    fetchListing();
  }, [listingId]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-100 py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="text-center">
            <p className="text-lg text-gray-600">Loading...</p>
          </div>
        </div>
      </div>
    );
  }

  if (!listing) {
    return (
      <div className="min-h-screen bg-gray-100 py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="text-center">
            <h1 className="text-3xl font-bold text-gray-900">Listing not found or pending approval</h1>
            <div className="mt-6">
              <Link href="/" className="text-indigo-600 hover:text-indigo-500">
                Return home
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const allImages = [listing.image, ...(listing.images?.filter((img) => img !== listing.image) || [])].filter(Boolean) as string[];
  const ownerEmail = typeof listing.owner === "string" ? undefined : listing.owner?.email;

  function mapPricePeriod(period?: string) {
    if (!period) return undefined;
    const p = period.toUpperCase();
    switch (p) {
      case 'PER_MONTH':
      case 'MONTHLY':
        return 'month';
      case 'PER_NIGHT':
        return 'night';
      case 'ANNUALLY':
      case 'YEARLY':
        return 'year';
      case 'WEEKLY':
        return 'week';
      case 'DAILY':
        return 'day';
      default:
        return period.toLowerCase();
    }
  }

  function formatPrice(value: number | string) {
    const n = typeof value === 'number' ? value : Number(value);
    if (isNaN(n)) return String(value);
    return n.toLocaleString();
  }

  return (
    <div className="min-h-screen bg-gray-100">
      <div className="max-w-7xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
        <nav className="mb-4">
          <Link href="/listings" className="inline-flex items-center gap-2 text-indigo-700 hover:text-indigo-600" aria-label="Back to explore listings">
            <span className="p-1 bg-white/80 rounded-full shadow-sm">
              <ArrowLeft className="text-indigo-700" size={20} aria-hidden />
            </span>
            <span className="ml-2 text-base font-semibold">Back to Explore</span>
          </Link>
        </nav>

        {/* Image Gallery: render mobile stacked version under lg, and desktop grid at lg+ */}
        {/* Mobile / small screens: stacked gallery (same as previous UI) */}
        <div className="mb-6 rounded-lg overflow-hidden bg-white shadow-xl lg:hidden">
          <div className="p-4">
            <div className="rounded-lg overflow-hidden bg-gray-900">
              <div className="aspect-video">
                {selectedImage ? (
                  <img src={selectedImage} alt={listing.title} className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full bg-gray-200 flex items-center justify-center">
                    <span className="text-gray-400">No image available</span>
                  </div>
                )}
              </div>
            </div>

            {allImages.length > 1 && (
              <div className="mt-4 grid grid-cols-4 sm:grid-cols-6 gap-2">
                {allImages.map((img, index) => (
                  <button
                    key={index}
                    onClick={() => setSelectedImage(img)}
                    className={`aspect-square rounded-md overflow-hidden ${selectedImage === img ? "ring-2 ring-indigo-500" : "hover:opacity-75"}`}
                  >
                    <img src={img} alt={`${listing.title} - Image ${index + 1}`} className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Desktop / large screens: left big image + right thumbnails */}
        <div className="hidden lg:block mb-6 rounded-lg overflow-hidden bg-white shadow-xl">
          <div className="grid grid-cols-12 gap-4 p-4 items-start">
            <div className="col-span-8">
              <div className="rounded-lg overflow-hidden bg-gray-900 h-96">
                {selectedImage ? (
                  <img src={selectedImage} alt={listing.title} className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full bg-gray-200 flex items-center justify-center">
                    <span className="text-gray-400">No image available</span>
                  </div>
                )}
              </div>
            </div>
            <div className="col-span-4">
              <div className="grid grid-cols-2 gap-3">
                {allImages.map((img, index) => (
                  <button key={index} onClick={() => setSelectedImage(img)} className={`rounded-md overflow-hidden ${selectedImage === img ? "ring-2 ring-indigo-500" : "hover:opacity-90"}`}>
                    <div className="w-full h-24 overflow-hidden">
                      <img src={img} alt={`${listing.title} - Image ${index + 1}`} className="w-full h-full object-cover" />
                    </div>
                  </button>
                ))}
              </div>
              {allImages.length > 4 && (
                <div className="mt-3">
                  <button className="w-full flex items-center justify-center px-3 py-2 bg-white border rounded-md shadow-sm text-sm hover:bg-gray-50">Show all photos</button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Details card (separate) */}
        <div className="bg-white rounded-lg shadow-xl p-6 space-y-6">
          <div className="border-b pb-6">
            <div className="flex justify-between items-start">
              <div>
                <h1 className="text-3xl font-bold text-gray-900">{listing.title}</h1>
                <p className="mt-2 text-gray-500">{listing.location}</p>
                {!listing.availability && <p className="mt-2 text-sm text-red-600 font-semibold">Not available</p>}
                {listing.category && (
                  <Link href={`/categories/${listing.category.id}`} className="inline-block mt-0 text-sm text-indigo-600 hover:text-indigo-500">
                    {listing.category.name}
                  </Link>
                )}
                <p className="mt-2 text-gray-500">Owner: {typeof listing.owner === 'string' ? listing.owner : listing.owner?.email ?? 'Unassigned'}</p>
              </div>
              <div className="text-right">
                <p className="text-3xl font-bold text-indigo-600 flex flex-col sm:flex-row items-end justify-end">
                  <span className="whitespace-nowrap">GH₵{formatPrice(listing.price)}</span>
                  {listing.pricePeriod && <span className="mt-1 sm:mt-0 sm:ml-2 text-base text-gray-600 font-medium block sm:inline">/{mapPricePeriod(listing.pricePeriod)}</span>}
                </p>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="text-gray-700"><span className="font-semibold">Working Days:</span> {listing.workingDays || 'Not specified'}</div>
              <div className="text-gray-700"><span className="font-semibold">Working Hours:</span> {listing.workingHours || 'Not specified'}</div>
            </div>
          </div>

          <div className="prose max-w-none">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">About this property</h2>
            <p className="text-gray-700 break-words whitespace-pre-wrap">{listing.description || 'No description provided for this listing.'}</p>
          </div>

          {listing.mapUrl && (
            <div className="border-t pt-6">
              <h2 className="text-xl font-semibold text-gray-900 mb-4">Location on map</h2>
              <div className="w-full rounded-lg overflow-hidden bg-gray-100">
                <iframe src={listing.mapUrl} title={`Map for ${listing.title}`} className="w-full h-80 border-0" loading="lazy" referrerPolicy="no-referrer-when-downgrade" aria-label="Location map" />
              </div>
            </div>
          )}

          <div className="border-t pt-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">Amenities</h2>
            {listing.amenities && listing.amenities.length > 0 ? (
              <ul className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                {listing.amenities.map((amenity) => (
                  <li key={amenity} className="flex items-center gap-2"><span>✓</span><span>{amenity}</span></li>
                ))}
              </ul>
            ) : (
              <p className="text-gray-600">No amenities listed for this property.</p>
            )}
          </div>

          <div className="border-t pt-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">Contact Information</h2>
            <div className="bg-gray-50 rounded-lg p-4">
              {ownerEmail ? (
                listing.availability ? (
                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-start">
                    <div className="col-span-2">
                      <p className="text-gray-700 mb-2">Contact the owner to learn more about this property:</p>
                      <p className="text-sm text-gray-500">You can email, start a chat or reserve directly. Response times depend on the owner.</p>
                    </div>
                    <div className="col-span-1 flex flex-col gap-3">
                      <a href={`mailto:${ownerEmail}`} className="w-full flex items-center gap-3 px-4 py-3 bg-white border border-gray-200 rounded-lg shadow-sm hover:shadow-md transition">
                        <span className="p-2 bg-indigo-50 rounded-md"><Mail className="text-indigo-600" size={18} /></span>
                        <div className="text-left">
                          <div className="font-semibold text-gray-900">Email Owner</div>
                          <div className="text-xs text-gray-500">Send a message via email</div>
                        </div>
                      </a>

                      <button onClick={async () => {
                        setLoadingChat(true);
                        try {
                          const res = await fetch(`/api/chats`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ listingId: listing.id }) });
                          if (res.status === 401) { window.location.href = '/auth/login'; return; }
                          const data = await res.json();
                          setChat(data.chat || data);
                          setChatOpen(true);
                          if (data.chat?.id) {
                            const mres = await fetch(`/api/messages?chatId=${data.chat.id}`);
                            if (mres.ok) {
                              const md = await mres.json();
                              setMessages(md.messages || []);
                            }
                          }
                        } catch (err) {
                          console.error('Failed to open chat', err);
                        } finally {
                          setLoadingChat(false);
                        }
                      }} className="w-full flex items-center gap-3 px-4 py-3 bg-white border border-gray-200 rounded-lg shadow-sm hover:shadow-md transition">
                        <span className="p-2 bg-green-50 rounded-md"><MessageSquare className="text-green-600" size={18} /></span>
                        <div className="text-left">
                          <div className="font-semibold text-gray-900">Start Chat</div>
                          <div className="text-xs text-gray-500">Instant message with the owner</div>
                        </div>
                      </button>

                      <Link href={`/reserve/${listing.id}`} className="w-full inline-flex items-center gap-3 px-4 py-3 bg-gradient-to-r from-pink-500 to-pink-600 text-white rounded-lg shadow-md hover:from-pink-600 hover:to-pink-700 transition">
                        <span className="p-2 bg-white/20 rounded-md"><CalendarCheck className="text-white" size={18} /></span>
                        <div className="text-left">
                          <div className="font-semibold">Reserve</div>
                          <div className="text-xs">Hold this listing now</div>
                        </div>
                      </Link>
                    </div>
                  </div>
                ) : (
                  <p className="text-gray-700 mb-4">This listing is currently not available for requests.</p>
                )
              ) : (
                <p className="text-gray-500">Contact information unavailable</p>
              )}
            </div>
          </div>
        </div>
      </div>

      {chatOpen && (
        <ChatModal open={chatOpen} onClose={() => setChatOpen(false)} chatId={chat?.id} messages={messages} setMessages={setMessages} />
      )}
    </div>
  );
}

export function ListingChatPortal({ open, onClose, chat, messages, setMessages }: any) {
  return <ChatModal open={open} onClose={onClose} chatId={chat?.id} messages={messages} setMessages={setMessages} />;
}

function ChatModal({ open, onClose, chatId, messages, setMessages }: any) {
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);

  useEffect(() => {
    setInput("");
  }, [chatId]);

  async function send() {
    if (!input.trim()) return;
    setSending(true);
    try {
      const res = await fetch('/api/messages', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ chatId, content: input }) });
      if (res.ok) {
        const data = await res.json();
        setMessages((m: any[]) => [...m, data.message]);
        setInput("");
      } else if (res.status === 401) {
        window.location.href = '/auth/login';
      }
    } catch (err) {
      console.error('Failed to send message', err);
    } finally {
      setSending(false);
    }
  }

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center">
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />
      <div className="relative bg-white w-full max-w-3xl rounded-t-lg md:rounded-lg shadow-xl overflow-hidden">
        <div className="p-4 border-b flex justify-between items-center">
          <h3 className="font-semibold">Conversation</h3>
          <button onClick={onClose} className="text-sm text-gray-600">Close</button>
        </div>
        <div className="p-4 h-80 overflow-y-auto space-y-3" id="messages-list">
          {messages && messages.length ? (
            messages.map((m: any) => (
              <div key={m.id} className={`p-2 rounded-md ${m.senderId ? 'bg-gray-100' : 'bg-indigo-50'}`}>
                <div className="text-sm text-gray-700 whitespace-pre-wrap">{m.content}</div>
                <div className="text-xs text-gray-400 mt-1">{new Date(m.createdAt).toLocaleString()}</div>
              </div>
            ))
          ) : (
            <div className="text-gray-500">No messages yet.</div>
          )}
        </div>
        <div className="p-4 border-t flex gap-2">
          <input value={input} onChange={(e) => setInput(e.target.value)} className="flex-1 border rounded-md px-3 py-2" placeholder="Write a message..." />
          <button onClick={send} disabled={sending} className="px-4 py-2 bg-indigo-600 text-white rounded-md">{sending ? 'Sending...' : 'Send'}</button>
        </div>
      </div>
    </div>
  );
}