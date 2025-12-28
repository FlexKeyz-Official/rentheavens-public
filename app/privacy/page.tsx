export const metadata = {
  title: "Privacy Policy",
  description: "Read the RentHeavens privacy policy and data practices.",
  alternates: {
    canonical: "/privacy",
  },
  openGraph: {
    title: "Privacy Policy",
    description: "How we handle your data at RentHeavens.",
    url: "https://rentheavens.com/privacy",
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
import PrivacyImageClient from "./PrivacyImageClient";

export default function PrivacyPage() {
  return (
          <main className="max-w-4xl mx-auto py-8 px-6">
            <h1 className="text-3xl font-bold mb-4">Privacy Policy</h1>

            <p className="text-gray-700 mb-4">
              We respect your privacy. This site collects only the information
              necessary to provide booking services (contact details, booking data,
              and any information you choose to share in messages). We use industry
              standard practices to protect data and keep user information confidential.
            </p>

            {/* Privacy hero image (client-side) */}
            <section className="mb-8">
              <PrivacyImageClient src="/privacy/privacy-hero.jpg" name="Privacy Policy" />
            </section>

            <h2 className="text-lg font-semibold mt-4 mb-2">Data use</h2>
            <p className="text-gray-700 mb-2">
              Personal data is used to process bookings, communicate with users, and
              to improve the service. We do not sell personal information to
              third-parties. We retain data only as long as necessary to provide
              services and comply with legal obligations.
            </p>

            <h2 className="text-lg font-semibold mt-6 mb-2">Cyber Security Expertise</h2>
            <p className="text-gray-700 mb-2">
              Ishmael has formal training and practical experience in cyber security
              best practices, and applies these principles to RentHeavens' platform.
              Key areas of knowledge include:
            </p>
            <ul className="list-disc ml-6 text-gray-700 mb-4">
              <li>Secure authentication and session management</li>
              <li>Data encryption in transit and at rest</li>
              <li>Input validation and protection against injection attacks</li>
              <li>Secure deployment practices and dependency management</li>
              <li>Incident response basics and responsible disclosure</li>
            </ul>

            <p className="text-gray-700 mb-4">
              Where appropriate, RentHeavens uses encrypted connections (HTTPS/TLS),
              follows least-privilege access patterns for internal services, and
              performs regular updates to dependencies. If you have questions about
              security practices or want to report a potential issue, please do not hesitate
              to reach out.
            </p>

            <h2 className="text-lg font-semibold mt-4 mb-2">Contact</h2>
            <p className="text-gray-700">Questions about privacy can be sent to <a href="mailto:flexkeyz01@gmail.com" className="text-indigo-600 underline">flexkeyz01@gmail.com</a>.</p>
          </main>
  );
}
