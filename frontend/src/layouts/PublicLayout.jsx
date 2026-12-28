import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import { Leaf, Mail, MapPin, Menu, Phone, X } from "lucide-react";
import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import ThemeToggle from "../components/ThemeToggle";

export default function PublicLayout() {
  const { isAuthenticated, getDashboardPath } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const location = useLocation();
  const isHome = location.pathname === "/";

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const navLinks = [
    { to: "/", label: "Home", end: true },
    { to: "/about", label: "About" },
    { to: "/contact", label: "Contact" },
  ];

  const isTransparent = isHome && !scrolled && !menuOpen;

  return (
    <div className="flex min-h-screen flex-col bg-transparent">
      <header
        className={`sticky top-0 z-40 transition-all duration-300 ${
          isTransparent
            ? "border-b border-transparent bg-transparent"
            : "border-b border-forest/10 bg-cream/85 shadow-[0_6px_28px_-14px_rgba(22,56,43,0.22)] backdrop-blur-xl dark:border-sage/15 dark:bg-deep/85"
        }`}
      >
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6 lg:px-8">
          <Link
            to="/"
            className="flex items-center gap-2.5 rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest group"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-forest text-lime shadow-[0_6px_18px_-6px_rgba(22,56,43,0.5)] transition duration-300 group-hover:scale-105 group-hover:-rotate-3 dark:bg-lime dark:text-deep">
              <Leaf className="h-5 w-5" />
            </div>
            <span className="font-display text-2xl font-bold tracking-tight text-deep dark:text-warm">
              Food<span className="text-forest dark:text-lime">Loop</span>
            </span>
          </Link>

          <nav className="hidden items-center gap-9 md:flex" aria-label="Main navigation">
            {navLinks.map(({ to, label, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                className={({ isActive }) =>
                  `text-sm font-semibold rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest ${
                    isActive
                      ? "text-forest dark:text-lime"
                      : "text-deep/75 hover:text-forest dark:text-cream/80 dark:hover:text-lime"
                  }`
                }
              >
                {({ isActive }) => (
                  <span data-active={isActive ? "true" : "false"} className="nav-link-underline">
                    {label}
                  </span>
                )}
              </NavLink>
            ))}
          </nav>

          <div className="hidden items-center gap-3 md:flex">
            <ThemeToggle />
            {isAuthenticated ? (
              <Link to={getDashboardPath()} className="btn-primary">
                Go to Dashboard
              </Link>
            ) : (
              <>
                <Link to="/login" className="btn-secondary">
                  Log in
                </Link>
                <Link to="/register" className="btn-primary">
                  Get Started
                </Link>
              </>
            )}
          </div>

          <div className="flex items-center gap-2.5 md:hidden">
            <ThemeToggle />
            <button
              className="rounded-xl p-2 text-deep transition hover:bg-forest/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest dark:text-cream dark:hover:bg-sage/15"
              onClick={() => setMenuOpen((o) => !o)}
              aria-label="Toggle menu"
              aria-expanded={menuOpen}
            >
              {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Smooth mobile menu */}
        <div
          className={`overflow-hidden transition-all duration-300 ease-out md:hidden ${
            menuOpen ? "max-h-96 opacity-100" : "max-h-0 opacity-0"
          }`}
        >
          <div className="border-t border-forest/10 bg-warm/95 px-5 py-5 backdrop-blur-xl dark:border-sage/15 dark:bg-deep/95">
            <div className="flex flex-col gap-3">
              {navLinks.map(({ to, label, end }) => (
                <NavLink
                  key={to}
                  to={to}
                  end={end}
                  onClick={() => setMenuOpen(false)}
                  className={({ isActive }) =>
                    `rounded-xl px-3 py-2 text-sm font-semibold transition ${
                      isActive
                        ? "bg-sage/25 text-forest dark:bg-sage/15 dark:text-lime"
                        : "text-deep/80 hover:bg-forest/5 dark:text-cream/85 dark:hover:bg-sage/10"
                    }`
                  }
                >
                  {label}
                </NavLink>
              ))}
              <div className="mt-2 flex flex-col gap-2.5 border-t border-forest/10 pt-3 dark:border-sage/15">
                {isAuthenticated ? (
                  <Link
                    to={getDashboardPath()}
                    onClick={() => setMenuOpen(false)}
                    className="btn-primary w-full"
                  >
                    Go to Dashboard
                  </Link>
                ) : (
                  <>
                    <Link to="/login" onClick={() => setMenuOpen(false)} className="btn-secondary w-full">
                      Log in
                    </Link>
                    <Link to="/register" onClick={() => setMenuOpen(false)} className="btn-primary w-full">
                      Get Started
                    </Link>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      {/* Deep Forest Green Footer */}
      <footer className="band-forest">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
          <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
            <div className="space-y-4">
              <Link to="/" className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-lime text-deep shadow">
                  <Leaf className="h-5 w-5" />
                </div>
                <span className="font-display text-xl font-bold text-warm">
                  Food<span className="text-lime">Loop</span>
                </span>
              </Link>
              <p className="text-sm leading-relaxed text-cream/75">
                Nourishing communities and honoring every harvest by connecting surplus restaurant
                meals with nearby NGOs.
              </p>
            </div>

            <div>
              <h4 className="mb-4 font-sans text-xs font-bold uppercase tracking-wider text-lime">Platform</h4>
              <ul className="space-y-2.5 text-sm text-cream/80">
                <li><Link to="/" className="hover:text-lime transition">Home</Link></li>
                <li><Link to="/about" className="hover:text-lime transition">About Us</Link></li>
                <li><Link to="/register?role=RESTAURANT" className="hover:text-lime transition">For Restaurants</Link></li>
                <li><Link to="/register?role=NGO" className="hover:text-lime transition">For NGOs</Link></li>
              </ul>
            </div>

            <div>
              <h4 className="mb-4 font-sans text-xs font-bold uppercase tracking-wider text-lime">Account</h4>
              <ul className="space-y-2.5 text-sm text-cream/80">
                <li><Link to="/login" className="hover:text-lime transition">Sign In</Link></li>
                <li><Link to="/register" className="hover:text-lime transition">Create Account</Link></li>
                <li><Link to="/contact" className="hover:text-lime transition">Contact Support</Link></li>
              </ul>
            </div>

            <div>
              <h4 className="mb-4 font-sans text-xs font-bold uppercase tracking-wider text-lime">Contact</h4>
              <ul className="space-y-3 text-sm text-cream/80">
                <li className="flex items-center gap-2.5">
                  <Mail className="h-4 w-4 text-sage shrink-0" />
                  <span>support@foodloop.org</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <Phone className="h-4 w-4 text-sage shrink-0" />
                  <span>+91 80 4000 0001</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <MapPin className="h-4 w-4 text-sage shrink-0" />
                  <span>MG Road, Bengaluru, India</span>
                </li>
              </ul>
            </div>
          </div>

          <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-sage/20 pt-6 text-xs text-cream/65 sm:flex-row">
            <p>&copy; {new Date().getFullYear()} FoodLoop. All rights reserved.</p>
            <p>Crafted with OpenStreetMap &amp; Leaflet • Built for a zero-waste future.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
