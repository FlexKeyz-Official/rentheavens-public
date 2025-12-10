"use client";
import { usePathname } from "next/navigation";
import { Menu, UserCircle } from "lucide-react";
import { useTranslations } from "@/components/LanguageProvider";

interface DashboardHeaderProps {
  onOpenSidebar?: () => void;
}

export default function DashboardHeader({ onOpenSidebar }: DashboardHeaderProps) {
  const pathname = usePathname();
  const { t } = useTranslations();
  
  // Get the current page title from the pathname
  const getPageTitle = () => {
    const path = pathname.split("/").pop();
    if (!path || path === "dashboard") return t ? t('Dashboard') : 'Dashboard';
    return path.charAt(0).toUpperCase() + path.slice(1);
  };

  return (
    <header className="sticky top-[60px] z-30 w-full py-4 px-4 md:px-6 flex items-center justify-between bg-white/80 backdrop-blur-xl border-b">
      <div className="flex items-center gap-4">
        {onOpenSidebar && (
          <button
            onClick={onOpenSidebar}
            className="p-2 -ml-2 rounded-lg hover:bg-gray-100 md:hidden"
            aria-label="Open menu"
          >
            <Menu size={24} />
          </button>
        )}
        <h1 className="text-lg font-semibold md:hidden">{getPageTitle()}</h1>
      </div>

      <div className="flex items-center gap-3">
        <p className="text-sm text-gray-600 hidden md:block">{t ? t('Hi, welcome back') : 'Hi, welcome back'}</p>
        <UserCircle size={32} className="text-gray-700" />
      </div>
    </header>
  );
}