import { useState } from 'react';
import { Menu, ShoppingBag, X } from 'lucide-react';

interface HeaderProps {
  activeView: 'store' | 'admin';
  cartCount: number;
  onNavigateSection: (sectionId: string) => void;
  onSwitchView: (view: 'store' | 'admin') => void;
  onOpenCart: () => void;
}

const NAV_LINKS = [
  { label: 'Products', target: 'products' },
  { label: 'Services', target: 'services' },
  { label: 'About', target: 'about' },
  { label: 'Location', target: 'location' },
];

export function Header({
  activeView,
  cartCount,
  onNavigateSection,
  onSwitchView,
  onOpenCart,
}: HeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleNavClick = (target: string) => {
    setMobileMenuOpen(false);
    onNavigateSection(target);
  };

  const handleAdminClick = () => {
    setMobileMenuOpen(false);
    onSwitchView(activeView === 'admin' ? 'store' : 'admin');
  };

  return (
    <header className="sticky top-0 z-40 bg-[#F8F9F6]/95 backdrop-blur-sm border-b border-[#DFE3DA]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single text element wordmark */}
        <button
          type="button"
          onClick={() => {
            setMobileMenuOpen(false);
            onSwitchView('store');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          className="font-display text-lg sm:text-xl font-semibold tracking-tight text-[#1A231C] whitespace-nowrap shrink-0 cursor-pointer"
        >
          Ganesh Krushi
        </button>

        {/* Zone 2: Concise single-line navigation links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-[#566159]"
        >
          {NAV_LINKS.map((item) => (
            <button
              key={item.target}
              type="button"
              onClick={() => handleNavClick(item.target)}
              className="hover:text-[#1A231C] hover:underline underline-offset-4 decoration-[#1F4E35] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {item.label}
            </button>
          ))}
          <button
            type="button"
            onClick={handleAdminClick}
            className={`transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeView === 'admin'
                ? 'text-[#1F4E35] font-semibold underline underline-offset-4'
                : 'hover:text-[#1A231C] hover:underline underline-offset-4 decoration-[#1F4E35]'
            }`}
          >
            {activeView === 'admin' ? 'Storefront' : 'Admin'}
          </button>
        </nav>

        {/* Zone 3: Single primary action */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenCart}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#1F4E35] rounded-md hover:bg-[#163B27] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            aria-label={`Open cart with ${cartCount} items`}
          >
            <ShoppingBag className="w-4 h-4 shrink-0" />
            <span className="tabular-nums">Cart ({cartCount})</span>
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-md text-[#1A231C] hover:bg-[#EFF2EC] transition-colors cursor-pointer"
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile navigation drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-[#DFE3DA] bg-[#FFFFFF] px-4 py-3">
          <nav className="flex flex-col divide-y divide-[#EFF2EC]" aria-label="Mobile navigation">
            {NAV_LINKS.map((item) => (
              <button
                key={item.target}
                type="button"
                onClick={() => handleNavClick(item.target)}
                className="py-3 text-left text-base font-medium text-[#1A231C] hover:text-[#1F4E35] transition-colors whitespace-nowrap"
              >
                {item.label}
              </button>
            ))}
            <button
              type="button"
              onClick={handleAdminClick}
              className="py-3 text-left text-base font-medium text-[#1F4E35] transition-colors whitespace-nowrap"
            >
              {activeView === 'admin' ? 'Back to Storefront' : 'Admin Dashboard'}
            </button>
          </nav>
        </div>
      )}
    </header>
  );
}
