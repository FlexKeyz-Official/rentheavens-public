"use client";

import Link from "next/link";
import { Facebook, Twitter, Instagram, Mail } from "lucide-react";
import { useTranslations } from "@/components/LanguageProvider";

export default function Footer() {
  const { t } = useTranslations();
  return (
    <footer
      className="text-gray-200 pt-10 pb-6"
      style={{
        background: "linear-gradient(135deg, #5314BE 0%, #F306AE 100%)",
      }}
    >
      <div className="max-w-7xl mx-auto px-6 grid grid-cols-1 md:grid-cols-4 gap-10">
        <div>
          <h2 className="text-xl font-semibold mb-4">Rent Heavens</h2>
          <p className="text-sm text-gray-300">{t ? t('Your smart gateway to great homes.') : 'Your smart gateway to great homes.'}</p>
        </div>
        <div>
          <h3 className="font-semibold mb-3">{t ? t('Explore') : 'Explore'}</h3>
          <ul className="space-y-2 text-sm">
            <li>
              <Link className="hover:text-white transition-colors" href="/">
                {t ? t('Home') : 'Home'}
              </Link>
            </li>
            <li>
              <Link className="hover:text-white transition-colors" href="/listings">
                {t ? t('Listings') : 'Listings'}
              </Link>
            </li>
            <li>
              <Link className="hover:text-white transition-colors" href="/dashboard">
                {t ? t('Dashboard') : 'Dashboard'}
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="font-semibold mb-3">{t ? t('Support') : 'Support'}</h3>
          <ul className="space-y-2 text-sm">
            <li>
              <Link className="hover:text-white transition-colors" href="/about">
                {t ? t('About Us') : 'About Us'}
              </Link>
            </li>
            <li>
              <Link className="hover:text-white transition-colors" href="/contact">
                {t ? t('Contact') : 'Contact'}
              </Link>
            </li>
            <li>
              <Link className="hover:text-white transition-colors" href="/terms">
                {t ? t('Terms & Conditions') : 'Terms & Conditions'}
              </Link>
            </li>
            <li>
              <Link className="hover:text-white transition-colors" href="/privacy">
                {t ? t('Privacy Policy') : 'Privacy Policy'}
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="font-semibold mb-3">{t ? t('Get In Touch') : 'Get In Touch'}</h3>
          <p className="text-sm text-gray-300 mb-3">{t ? t("Questions? We're here to help.") : "Questions? We're here to help."}</p>
          <ul className="space-y-2 text-sm">
            <li>
              <a
                className="hover:text-white transition-colors inline-flex items-center gap-2"
                href="mailto:flexkeyz01@gmail.com"
                aria-label="Email FlexKeyz"
              >
                <Mail size={16} />
                flexkeyz01@gmail.com
              </a>
            </li>
            <li>
              <a
                className="hover:text-white transition-colors inline-flex items-center gap-2"
                href="https://wa.me/233246570672"
                target="_blank"
                rel="noreferrer"
                aria-label="WhatsApp FlexKeyz"
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="lucide lucide-message-circle" aria-hidden>
                  <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 1 1-3.8-11.4 8.38 8.38 0 0 1 3.8.9"></path>
                  <path d="M22 2l-5 5"></path>
                </svg>
                +233 24 657 0672
              </a>
            </li>
            <li className="pt-2">
              <div className="text-xs text-gray-300">{t ? t('Follow us') : 'Follow us'}</div>
              <div className="flex gap-4 mt-2">
                <a className="hover:text-white transition-transform hover:scale-110" href="#" aria-label="Facebook">
                  <Facebook size={18} />
                </a>
                <a className="hover:text-white transition-transform hover:scale-110" href="#" aria-label="Twitter">
                  <Twitter size={18} />
                </a>
                <a className="hover:text-white transition-transform hover:scale-110" href="#" aria-label="Instagram">
                  <Instagram size={18} />
                </a>
              </div>
            </li>
          </ul>
        </div>
      </div>

      <hr className="border-gray-500 my-6" />

      <div className="text-center text-sm">
        © {new Date().getFullYear()} RentHeavens. Crafted by FlexKeyz, Inc 👨‍💻.
      </div>
    </footer>
  );
}