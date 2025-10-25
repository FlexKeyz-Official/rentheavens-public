import Link from "next/link";
import { Facebook, Twitter, Instagram, Mail } from "lucide-react";

export default function Footer() {
  return (
    <footer
      className="text-gray-200 mt-16 pt-10 pb-6"
      style={{
        background: "linear-gradient(135deg, #5314BE 0%, #F306AE 100%)",
      }}
    >
      <div className="max-w-7xl mx-auto px-6 grid grid-cols-1 md:grid-cols-4 gap-10">
        <div>
          <h2 className="text-xl font-semibold mb-4">RentHeavens</h2>
          <p className="text-sm text-gray-300">
            Your smart gateway to great homes.
          </p>
        </div>

        <div>
          <h3 className="font-semibold mb-3">Explore</h3>
          <ul className="space-y-2 text-sm">
            {["Home", "Explore", "Listings", "Dashboard"].map((item) => (
              <li key={item}>
                <Link
                  className="hover:text-white transition-colors"
                  href={"/" + item.toLowerCase()}
                >
                  {item}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className="font-semibold mb-3">Support</h3>
          <ul className="space-y-2 text-sm">
            <li>
              <Link className="hover:text-white transition-colors" href="/about">
                About Us
              </Link>
            </li>
            <li>
              <Link className="hover:text-white transition-colors" href="/contact">
                Contact
              </Link>
            </li>
            <li>
              <Link className="hover:text-white transition-colors" href="/terms">
                Terms & Conditions
              </Link>
            </li>
            <li>
              <Link className="hover:text-white transition-colors" href="/privacy">
                Privacy Policy
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="font-semibold mb-3">Get In Touch</h3>
          <ul className="flex gap-4">
            <a className="hover:text-white transition-transform hover:scale-110" href="#">
              <Facebook size={20} />
            </a>
            <a className="hover:text-white transition-transform hover:scale-110" href="#">
              <Twitter size={20} />
            </a>
            <a className="hover:text-white transition-transform hover:scale-110" href="#">
              <Instagram size={20} />
            </a>
            <a className="hover:text-white transition-transform hover:scale-110" href="#">
              <Mail size={20} />
            </a>
          </ul>
        </div>
      </div>

      <hr className="border-gray-500 my-6" />

      <div className="text-center text-sm">
        © {new Date().getFullYear()} RentHeavens. Crafted with 💚 Ghana.
      </div>
    </footer>
  );
}
