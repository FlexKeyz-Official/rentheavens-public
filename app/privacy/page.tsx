export const metadata = {
  title: "Privacy Policy",
  description: "Read the RentHeavens privacy policy and data practices.",
  openGraph: {
    title: "Privacy Policy",
    description: "How we handle your data at RentHeavens.",
    url: "https://www.rentheavens.com/privacy",
    siteName: "RentHeavens",
    images: [{ url: "/og-image.png", width: 1200, height: 630 }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Privacy Policy",
    description: "Your privacy matters.",
    images: ["/og-image.png"],
  },
} as const;
export default function PrivacyPage() {
  return (
    <main className="max-w-4xl mx-auto py-16 px-6">
      <h1 className="text-3xl font-bold mb-4">Privacy Policy</h1>

      <p className="text-gray-700 mb-4">
        We respect your privacy. This site collects only the information
        necessary to provide booking services (contact details, booking data,
        and any information you choose to share in messages).
      </p>

      <h2 className="text-lg font-semibold mt-4 mb-2">Data use</h2>
      <p className="text-gray-700 mb-2">
        Personal data is used to process bookings, communicate with users, and
        to improve the service. We do not sell personal information to
        third-parties.
      </p>

      <h2 className="text-lg font-semibold mt-4 mb-2">Contact</h2>
      <p className="text-gray-700">Questions about privacy can be sent to <a href="mailto:flexkeyz01@gmail.com" className="text-indigo-600 underline">flexkeyz01@gmail.com</a>.</p>
    </main>
  );
}
