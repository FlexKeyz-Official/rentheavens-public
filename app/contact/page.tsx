export const metadata = {
  title: "RentHeavens | Contact",
  description: "Get in touch with the RentHeavens team for support or inquiries.",
  alternates: {
    canonical: "/contact",
  },
  openGraph: {
    title: "RentHeavens | Contact",
    description: "Get in touch with the RentHeavens team for support or inquiries.",
    url: "https://rentheavens.com/contact",
    images: [{ url: "/contact.png", width: 1200, height: 630 }],
  },
  twitter: {
    card: "summary_large_image",
    title: "RentHeavens | Contact",
    description: "Get in touch with the RentHeavens team for support or inquiries.",
    images: ["/contact.png"],
  },
};



export default function ContactPage() {
  return (
    <main className="max-w-3xl mx-auto py-8 px-6">
      <h1 className="text-3xl font-bold mb-4">Contact Us</h1>

      <p className="text-gray-700 mb-4">
        We'd love to hear from you. For general inquiries or support, reach out
        using the methods below and we'll get back to you as soon as possible.
      </p>

      <div className="space-y-3 text-sm text-gray-800">
        <div>
          <strong>Email:</strong>{' '}
          <a className="text-indigo-600 underline" href="mailto:flexkeyz01@gmail.com">flexkeyz01@gmail.com</a>
        </div>

        <div>
          <strong>WhatsApp:</strong>{' '}
          <a className="text-indigo-600 underline" href="https://wa.me/233246570672" target="_blank" rel="noreferrer">+233 24 657 0672</a>
        </div>

        <div>
          <strong>Explore:</strong>{' '}
          <a className="text-indigo-600 underline" href="/listings">Listings</a>
        </div>
      </div>
    </main>
  );
}
