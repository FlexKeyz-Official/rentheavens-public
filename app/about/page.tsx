import Link from "next/link";
import fs from "fs";
import path from "path";
import ClientCertificates from "./ClientCertificates";

export const metadata = {
  title: "RentHeavens | About Us",
  description: "Learn more about RentHeavens and our global mission.",
  alternates: {
    canonical: "/about",
  },
  openGraph: {
    title: "RentHeavens | About Us",
    description: "Learn more about RentHeavens and our global mission.",
    url: "https://rentheavens.com/about",
    images: [{ url: "/About.png", width: 1200, height: 630 }],
  },
  twitter: {
    card: "summary_large_image",
    title: "RentHeavens | About Us",
    description: "Learn more about RentHeavens and our global mission.",
    images: ["/About.png"],
  },
};




export default function AboutPage() {
  const certDir = path.join(process.cwd(), "public", "certs");
  let certFiles: string[] = [];
  try {
    const allFiles = fs.readdirSync(certDir)
      .filter((f) => /\.(jpg|jpeg|png|webp)$/i.test(f))
      .filter((f) => !f.toLowerCase().includes("cyber"));
    
    // Sort to put "Starting A Small Business" first
    certFiles = allFiles.sort((a, b) => {
      if (a.toLowerCase().includes("starting")) return -1;
      if (b.toLowerCase().includes("starting")) return 1;
      return 0;
    });
  } catch (e) {
    certFiles = [];
  }

  return (
    <main className="max-w-4xl mx-auto py-8 px-6">
      <h1 className="text-3xl font-bold mb-4">About RentHeavens</h1>

      <p className="text-gray-700 mb-4">
        RentHeavens is on a mission to make finding and booking great homes simple,
        transparent, and delightful. We connect renters with trusted landlords
        and property owners, streamlining search, booking and communication.
      </p>

      <h2 className="text-xl font-semibold mb-2">Founder & CEO</h2>
      <p className="text-gray-700 mb-4">
        RentHeavens was founded by Ishmael Cudjoe, a Computer Science student based in the United States with a strong background in product development and modern web engineering.
        Driven by a desire to simplify how people find reliable rentals, he built RentHeavens to eliminate the stress and uncertainty that often come with property searches.
      </p>
      <p className="mb-2">
        Today, RentHeavens continues to grow on the principles of accessibility, transparency, and user-first design.
      </p>

      <h2 className="text-xl font-semibold mb-2">Our values</h2>
      <ul className="list-disc ml-6 text-gray-700 mb-6">
        <li>Trust & transparency — clear listings and honest communication.</li>
        <li>Simple experiences — fast search and straightforward booking flows.</li>
        <li>Community — supporting hosts and renters fairly.</li>
      </ul>

      <p className="text-sm text-gray-600">
        Want to work with us or learn more? Visit the <Link href="/contact" className="text-indigo-600 underline">contact page</Link>.
      </p>

      {certFiles.length > 0 && (
        <section className="mt-12">
          <h2 className="text-3xl font-semibold mb-6 text-center">Certifications & Credentials</h2>
          <p className="text-gray-700 mb-8 text-center max-w-2xl mx-auto">
            Below are my professional certificates and credentials that demonstrate expertise and commitment to quality service.
            These documents are displayed for verification purposes and cannot be downloaded.
          </p>
          <div className="space-y-8">
            <ClientCertificates certFiles={certFiles} />
          </div>
        </section>
      )}
    </main>
  );
}
