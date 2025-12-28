export const metadata = {
  title: "Terms of Service",
  description: "Read RentHeavens terms, conditions, and acceptable use.",
  alternates: {
    canonical: "/terms",
  },
  openGraph: {
    title: "Terms of Service",
    description: "Our terms and conditions for using RentHeavens.",
    url: "https://rentheavens.com/terms",
    siteName: "RentHeavens",
    images: [{ url: "/og-image.png", width: 1200, height: 630 }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Terms of Service",
    description: "Please review our terms.",
    images: ["/og-image.png"],
  },
} as const;
export default function TermsPage() {
  return (
    <main className="max-w-4xl mx-auto py-8 px-6">
      <h1 className="text-3xl font-bold mb-4">Terms & Conditions</h1>

      <p className="text-gray-700 mb-4">
        These Terms & Conditions govern your use of RentHeavens. By using the
        site you agree to comply with our policies and any applicable laws.
      </p>

      <h2 className="text-lg font-semibold mt-4 mb-2">Bookings</h2>
      <p className="text-gray-700 mb-2">
        Booking a listing is an agreement between the renter and the host.
        RentHeavens facilitates the process but is not a party to rental
        contracts unless otherwise specified.
      </p>

      <h2 className="text-lg font-semibold mt-4 mb-2">Payments</h2>
      <p className="text-gray-700 mb-2">
        Payments and refunds are governed by the payment provider used on the
        site. Hosts and renters are responsible for confirming terms before
        completing payments.
      </p>

      <p className="text-sm text-gray-600 mt-6">This is a short summary—please contact us for full terms.</p>
    </main>
  );
}
