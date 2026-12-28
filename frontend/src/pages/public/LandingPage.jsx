import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  ChevronDown,
  Clock,
  Leaf,
  MapPin,
  Package,
  ShieldCheck,
  Sprout,
  Store,
  TrendingUp,
  Users,
  Wind,
} from "lucide-react";
import api from "../../services/api";
import { useAuth } from "../../context/AuthContext";
import AnimatedCounter from "../../components/AnimatedCounter";
import StatusBadge from "../../components/StatusBadge";
import RevealCard from "../../components/RevealCard";
import SectionProgressRail from "../../components/SectionProgressRail";
import { categoryLabel, formatQty, timeUntil, unitLabel } from "../../utils/formatters";

const HOME_SECTIONS = [
  { id: "hero", label: "Overview" },
  { id: "available", label: "Available Food" },
  { id: "workspaces", label: "Workspaces" },
  { id: "how-it-works", label: "How It Works" },
  { id: "faq", label: "FAQ" },
  { id: "join", label: "Join Now" },
];

const ROLE_TABS = {
  RESTAURANT: {
    label: "For Restaurants",
    icon: Store,
    headline: "Honor every harvest by turning surplus meals into meaningful community good.",
    points: [
      "Publish food listings with photos, preparation/expiry timestamps, and pickup windows.",
      "Approve or reject incoming NGO requests with automatic, transaction-safe quantity locking.",
      "Track pickup progress, receive expiring-soon alerts, and measure lifetime waste saved.",
    ],
    ctaLabel: "Register Your Restaurant",
    ctaTo: "/register?role=RESTAURANT",
  },
  NGO: {
    label: "For NGOs & Charities",
    icon: Building2,
    headline: "Discover fresh, nearby food donations sorted by real geographical distance.",
    points: [
      "Filter by food category, keyword, and configurable kilometer radius on OpenStreetMap.",
      "Submit quantity-validated pickup requests with your intended arrival time and notes.",
      "Confirm pickups and completed deliveries with instant in-app notifications.",
    ],
    ctaLabel: "Register Your NGO",
    ctaTo: "/register?role=NGO",
  },
  ADMIN: {
    label: "For Administrators",
    icon: ShieldCheck,
    headline: "Monitor city-wide food rescue velocity, partner health, and environmental impact.",
    points: [
      "Live KPIs across users, restaurants, NGOs, active listings, and expired donations.",
      "Interactive trend and category analytics charts powered directly by live database records.",
      "Verify partners, moderate listings, and audit every donation status transition.",
    ],
    ctaLabel: "Admin Sign In",
    ctaTo: "/login",
  },
};

const FAQS = [
  {
    q: "Is FoodLoop free for restaurants and NGOs?",
    a: "Yes. FoodLoop uses free, open-source technology — including Leaflet and OpenStreetMap — with no paid API fees or hidden charges.",
  },
  {
    q: "How do you prevent multiple NGOs from claiming the same food?",
    a: "Approvals run inside atomic database transactions with row-level locking. Remaining quantities are updated safely and competing requests that exceed remaining supply are automatically declined.",
  },
  {
    q: "What happens if food expires before it is picked up?",
    a: "Overdue listings are automatically marked expired, excluded from NGO discovery, and blocked from new requests. Restaurants also receive an alert 2 hours before expiry.",
  },
  {
    q: "How does nearby donation matching work?",
    a: "Restaurants and NGOs save their latitude and longitude on the map. FoodLoop calculates exact great-circle distance in kilometers using the Haversine formula and sorts available food nearest-first.",
  },
];

export default function LandingPage() {
  const { isAuthenticated, user } = useAuth();
  const [stats, setStats] = useState(null);
  const [preview, setPreview] = useState([]);
  const [activeTab, setActiveTab] = useState("RESTAURANT");
  const [openFaq, setOpenFaq] = useState(0);

  useEffect(() => {
    api
      .get("/auth/impact-stats/")
      .then(({ data }) => setStats(data))
      .catch(() => setStats(null));
    api
      .get("/donations/public-preview/")
      .then(({ data }) => setPreview(Array.isArray(data) ? data : data.results || []))
      .catch(() => setPreview([]));
  }, []);

  const currentRole = ROLE_TABS[activeTab];
  const RoleIcon = currentRole.icon;

  const findFoodLink =
    isAuthenticated && user?.role === "NGO" ? "/ngo/explore" : "/register?role=NGO";
  const donateFoodLink =
    isAuthenticated && user?.role === "RESTAURANT"
      ? "/restaurant/create-donation"
      : "/register?role=RESTAURANT";

  return (
    <div>
      <SectionProgressRail sections={HOME_SECTIONS} />

      {/* 1. PREMIUM TWO-COLUMN NATURE-INSPIRED HERO */}
      <section id="hero" className="relative scroll-mt-20 overflow-hidden min-h-[88vh] flex items-center">
        <div className="mx-auto max-w-7xl px-4 pb-20 pt-10 sm:px-6 lg:grid lg:grid-cols-12 lg:items-center lg:gap-12 lg:px-8 lg:pb-28 lg:pt-14">
          {/* Left Column */}
          <div className="lg:col-span-7 animate-fade-up">
            <span className="inline-flex items-center gap-2 rounded-full border border-forest/15 bg-warm/80 px-4 py-1.5 text-xs font-semibold text-forest shadow-sm backdrop-blur dark:border-sage/30 dark:bg-deep/70 dark:text-lime">
              <Sprout className="h-3.5 w-3.5 text-forest dark:text-lime" />
              Sustainable Surplus Food Redistribution
            </span>

            <h1 className="mt-6 font-display text-4xl font-bold leading-[1.08] tracking-tight text-deep dark:text-warm sm:text-5xl lg:text-[3.8rem]">
              Good Food Deserves a{" "}
              <span className="relative inline-block text-forest dark:text-lime">
                Second Chance.
                <svg
                  className="absolute -bottom-2 left-0 w-full text-sage dark:text-lime/60"
                  viewBox="0 0 280 12"
                  fill="none"
                  preserveAspectRatio="none"
                >
                  <path
                    d="M2 9.5C68 3 190 2 278 8"
                    stroke="currentColor"
                    strokeWidth="3.5"
                    strokeLinecap="round"
                  />
                </svg>
              </span>
            </h1>

            <p className="mt-6 max-w-xl text-lg leading-relaxed text-deep/75 dark:text-cream/80">
              Connecting surplus food from restaurants with communities that need it, reducing
              waste and creating meaningful impact.
            </p>

            <div className="mt-8 flex flex-wrap gap-3.5">
              <Link to={donateFoodLink} className="btn-primary px-7 py-3.5 text-[15px]">
                Start Donating Food
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link to={findFoodLink} className="btn-secondary px-7 py-3.5 text-[15px]">
                Find Available Food
              </Link>
            </div>

            {/* Small inline live impact stats */}
            <div className="mt-10 grid max-w-lg grid-cols-3 gap-4 border-t border-forest/10 pt-6 dark:border-sage/20">
              <div className="animate-fade-up stagger-1">
                <p className="font-display text-2xl font-bold text-deep dark:text-lime">
                  {stats ? <AnimatedCounter value={Math.round(stats.meals_redistributed)} /> : "—"}
                </p>
                <p className="text-xs font-medium text-deep/65 dark:text-cream/70">Meals Shared</p>
              </div>
              <div className="animate-fade-up stagger-2">
                <p className="font-display text-2xl font-bold text-deep dark:text-lime">
                  {stats ? <AnimatedCounter value={stats.food_saved_kg} decimals={1} suffix=" kg" /> : "—"}
                </p>
                <p className="text-xs font-medium text-deep/65 dark:text-cream/70">Waste Saved</p>
              </div>
              <div className="animate-fade-up stagger-3">
                <p className="font-display text-2xl font-bold text-deep dark:text-lime">
                  {stats ? <AnimatedCounter value={stats.restaurants + stats.ngos} /> : "—"}
                </p>
                <p className="text-xs font-medium text-deep/65 dark:text-cream/70">Active Partners</p>
              </div>
            </div>
          </div>

          {/* Right Column — Sculpted Botanical Impact Card */}
          <div className="relative mt-14 lg:col-span-5 lg:mt-0 animate-fade-up stagger-2">
            {/* Soft organic sage aura behind card */}
            <div className="absolute -inset-4 -z-10 rounded-[2.5rem] bg-gradient-to-br from-sage/40 via-lime/25 to-earth/20 blur-2xl" />

            <div className="card shine-card animate-float p-7 space-y-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-forest text-lime">
                    <Leaf className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-earth dark:text-sage">
                      Live Harvest Board
                    </p>
                    <p className="font-display text-lg font-bold text-deep dark:text-warm">
                      Today&apos;s Rescue Snapshot
                    </p>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-lime/40 px-2.5 py-1 text-[11px] font-bold text-deep dark:bg-lime/20 dark:text-lime">
                  <span className="h-2 w-2 rounded-full bg-forest dark:bg-lime animate-pulse" />
                  Active
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3.5">
                <div className="rounded-2xl border border-sage/35 bg-brand-50/80 p-4 dark:border-sage/20 dark:bg-deep/60">
                  <Store className="h-4 w-4 text-forest dark:text-lime mb-2" />
                  <p className="font-display text-2xl font-bold text-deep dark:text-warm">
                    {stats ? <AnimatedCounter value={stats.restaurants} /> : "—"}
                  </p>
                  <p className="text-xs text-deep/65 dark:text-cream/70">Partner Kitchens</p>
                </div>
                <div className="rounded-2xl border border-sage/35 bg-brand-50/80 p-4 dark:border-sage/20 dark:bg-deep/60">
                  <Building2 className="h-4 w-4 text-earth dark:text-sage mb-2" />
                  <p className="font-display text-2xl font-bold text-deep dark:text-warm">
                    {stats ? <AnimatedCounter value={stats.ngos} /> : "—"}
                  </p>
                  <p className="text-xs text-deep/65 dark:text-cream/70">Verified NGOs</p>
                </div>
              </div>

              <div className="rounded-2xl border border-forest/10 bg-cream/90 p-4 dark:border-sage/20 dark:bg-deep/75">
                <div className="flex items-center justify-between text-xs font-semibold text-deep dark:text-cream">
                  <span>Active Donations Ready</span>
                  <span className="text-forest dark:text-lime font-bold">
                    {preview.length} Open
                  </span>
                </div>
                <div className="mt-3 space-y-2.5">
                  {(preview.slice(0, 2) || []).map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-2 rounded-xl bg-warm/90 px-3 py-2 text-xs shadow-sm dark:bg-forest/55"
                    >
                      <span className="truncate font-semibold text-deep dark:text-warm">
                        {item.food_name}
                      </span>
                      <span className="shrink-0 font-bold text-forest dark:text-lime">
                        {formatQty(item.available_quantity)} {unitLabel(item.unit)}
                      </span>
                    </div>
                  ))}
                  {preview.length === 0 && (
                    <p className="text-xs text-deep/60 dark:text-cream/65">
                      New surplus listings appear here in real time.
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* Subtle floating trust pill */}
            <div className="hidden sm:flex items-center gap-2 rounded-full border border-forest/15 bg-warm/95 px-4 py-2 text-xs font-semibold text-deep shadow-lg backdrop-blur absolute -bottom-4 -left-4 dark:border-sage/30 dark:bg-deep/95 dark:text-lime">
              <MapPin className="h-3.5 w-3.5 text-earth dark:text-lime" />
              Haversine Local Matching
            </div>
          </div>
        </div>
      </section>

      {/* 2. SOFT CREAM BAND — Sequential Cards of Live Available Donations */}
      <section id="available" className="band-cream scroll-mt-16 min-h-[82vh] flex items-center py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <RevealCard className="flex flex-wrap items-end justify-between gap-4">
            <div className="max-w-xl">
              <span className="text-xs font-bold uppercase tracking-widest text-earth">
                Fresh From Partner Kitchens
              </span>
              <h2 className="mt-2 font-display text-3xl font-bold text-deep sm:text-4xl">
                Available Surplus Food
              </h2>
              <p className="mt-2 text-sm text-slate-600">
                Real, unclaimed food listings ready for pickup by verified NGOs in your city.
              </p>
            </div>
            <Link to={findFoodLink} className="btn-primary">
              Explore All Listings
              <ArrowRight className="h-4 w-4" />
            </Link>
          </RevealCard>

          {preview.length === 0 ? (
            <RevealCard delay={120} className="card mt-10 p-10 text-center">
              <Package className="mx-auto h-10 w-10 text-forest mb-3" />
              <p className="font-display text-lg font-bold text-deep">All current donations are claimed</p>
              <p className="mt-1 text-sm text-slate-600">Restaurants publish new surplus food throughout the day.</p>
            </RevealCard>
          ) : (
            <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {preview.map((d, idx) => (
                <RevealCard key={d.id} delay={idx * 120}>
                  <div className="card shine-card flex h-full flex-col overflow-hidden hover:-translate-y-1.5">
                    {d.image_url ? (
                      <img src={d.image_url} alt={d.food_name} className="h-44 w-full object-cover" />
                    ) : (
                      <div className="flex h-36 items-center justify-center bg-gradient-to-br from-brand-50 via-sage/25 to-lime/30 text-forest">
                        <Leaf className="h-10 w-10 opacity-75" />
                      </div>
                    )}
                    <div className="flex flex-1 flex-col p-5">
                      <div className="flex items-start justify-between gap-2">
                        <span className="rounded-full bg-sage/30 px-2.5 py-0.5 text-[11px] font-bold text-deep">
                          {categoryLabel(d.category)}
                        </span>
                        <StatusBadge status={d.status} />
                      </div>
                      <h3 className="mt-3 font-display text-lg font-bold text-deep">{d.food_name}</h3>
                      <p className="text-xs font-medium text-earth">{d.restaurant_name}</p>
                      <div className="mt-3 space-y-1.5 text-xs text-slate-600">
                        <p className="font-bold text-forest">
                          {formatQty(d.available_quantity)} {unitLabel(d.unit)} available
                        </p>
                        <p className="flex items-center gap-1.5">
                          <MapPin className="h-3.5 w-3.5 shrink-0 text-earth" />
                          <span className="truncate">{d.pickup_address}</span>
                        </p>
                        <p className="flex items-center gap-1.5 font-medium text-earth">
                          <Clock className="h-3.5 w-3.5 shrink-0" />
                          {timeUntil(d.expiry_time)}
                        </p>
                      </div>
                      <div className="mt-auto pt-4">
                        <Link
                          to={isAuthenticated && user?.role === "NGO" ? `/ngo/donations/${d.id}` : "/login"}
                          className="inline-flex items-center gap-1 text-xs font-bold text-forest hover:underline"
                        >
                          Request pickup <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                      </div>
                    </div>
                  </div>
                </RevealCard>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 3. DEEP FOREST GREEN BAND — Role Solutions Switcher */}
      <section id="workspaces" className="band-forest scroll-mt-16 min-h-[82vh] flex items-center py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <RevealCard className="text-center max-w-2xl mx-auto">
            <span className="text-xs font-bold uppercase tracking-widest text-lime">
              Built for Every Stakeholder
            </span>
            <h2 className="mt-2 font-display text-3xl font-bold text-warm sm:text-4xl">
              Three Dedicated Workspaces
            </h2>
          </RevealCard>

          <RevealCard delay={120} className="mt-8 flex flex-wrap justify-center gap-3">
            {Object.entries(ROLE_TABS).map(([key, tab]) => {
              const Icon = tab.icon;
              const active = activeTab === key;
              return (
                <button
                  key={key}
                  onClick={() => setActiveTab(key)}
                  className={`inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold transition-all duration-300 ${
                    active
                      ? "bg-lime text-deep shadow-[0_10px_28px_-8px_rgba(200,230,160,0.45)]"
                      : "border border-sage/30 bg-deep/50 text-cream/85 backdrop-blur hover:border-lime/60 hover:bg-forest/70"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {tab.label}
                </button>
              );
            })}
          </RevealCard>

          <RevealCard delay={220} className="mt-10 rounded-3xl border border-sage/25 bg-warm/10 p-8 backdrop-blur-xl shadow-2xl sm:p-10">
            <div className="grid gap-8 md:grid-cols-5 md:items-center">
              <div className="md:col-span-3 space-y-5">
                <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-lime/20 text-lime ring-1 ring-lime/35">
                  <RoleIcon className="h-6 w-6" />
                </div>
                <h3 className="font-display text-2xl font-bold text-warm leading-snug">
                  {currentRole.headline}
                </h3>
                <ul className="space-y-3">
                  {currentRole.points.map((pt) => (
                    <li key={pt} className="flex items-start gap-2.5 text-sm text-cream/85">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-lime" />
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>
                <Link to={currentRole.ctaTo} className="btn-lime mt-2">
                  {currentRole.ctaLabel}
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
              <div className="md:col-span-2 grid grid-cols-2 gap-3.5">
                {[
                  { label: "Security", val: "JWT Auth", icon: ShieldCheck },
                  { label: "Matching", val: "Haversine", icon: MapPin },
                  { label: "Concurrency", val: "Atomic DB", icon: TrendingUp },
                  { label: "Freshness", val: "Auto Alerts", icon: Clock },
                ].map(({ label, val, icon: I }) => (
                  <div
                    key={label}
                    className="rounded-2xl border border-sage/20 bg-deep/55 p-4 text-center backdrop-blur transition hover:-translate-y-1 hover:border-lime/45"
                  >
                    <I className="mx-auto mb-2 h-5 w-5 text-lime" />
                    <p className="text-sm font-bold text-warm">{val}</p>
                    <p className="text-[11px] text-sage">{label}</p>
                  </div>
                ))}
              </div>
            </div>
          </RevealCard>
        </div>
      </section>

      {/* 4. HOW IT WORKS + ENVIRONMENTAL IMPACT (Sequential cards) */}
      <section id="how-it-works" className="mx-auto max-w-7xl scroll-mt-16 min-h-[82vh] flex flex-col justify-center px-4 py-20 sm:px-6 lg:px-8">
        <RevealCard className="text-center max-w-2xl mx-auto">
          <span className="text-xs font-bold uppercase tracking-widest text-earth dark:text-sage">
            Simple, Transparent Process
          </span>
          <h2 className="mt-2 font-display text-3xl font-bold text-deep dark:text-warm sm:text-4xl">
            How FoodLoop Works
          </h2>
        </RevealCard>

        <div className="mt-12 grid gap-6 md:grid-cols-4">
          {[
            { step: "01", title: "Publish Surplus", desc: "Restaurants add food details, quantity, photos, and best-before windows.", icon: Store },
            { step: "02", title: "Match Nearby", desc: "Haversine matching ranks fresh donations closest to each NGO.", icon: MapPin },
            { step: "03", title: "Approve Safely", desc: "Atomic transactions deduct approved quantities with zero overlap.", icon: ShieldCheck },
            { step: "04", title: "Track Delivery", desc: "Pickups and completions update live dashboards and waste metrics.", icon: CheckCircle2 },
          ].map(({ step, title, desc, icon: Icon }, i) => (
            <RevealCard key={step} delay={i * 140}>
              <div className="card shine-card h-full p-6 hover:-translate-y-1.5">
                <div className="flex items-center justify-between mb-4">
                  <div className="rounded-2xl bg-sage/30 p-3 text-forest dark:bg-lime/15 dark:text-lime">
                    <Icon className="h-5 w-5" />
                  </div>
                  <span className="font-display text-sm font-bold text-earth dark:text-sage">{step}</span>
                </div>
                <h3 className="font-display text-lg font-bold text-deep dark:text-warm">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-deep/70 dark:text-cream/75">{desc}</p>
              </div>
            </RevealCard>
          ))}
        </div>

        {/* Sequential Impact Highlight Row */}
        <div className="mt-14 grid gap-5 sm:grid-cols-3">
          {[
            { icon: Leaf, value: stats?.food_saved_kg, decimals: 1, suffix: " kg", label: "Total Food Rescued" },
            { icon: Wind, value: stats ? stats.food_saved_kg * 2.5 : null, decimals: 1, suffix: " kg", label: "Estimated CO₂e Prevented" },
            { icon: Users, value: stats ? stats.restaurants + stats.ngos : null, decimals: 0, suffix: "", label: "Active Partner Organizations" },
          ].map(({ icon: I, value, decimals, suffix, label }, i) => (
            <RevealCard key={label} delay={i * 140}>
              <div className="card shine-card flex items-center gap-4 p-6 hover:-translate-y-1">
                <div className="rounded-2xl bg-forest p-3.5 text-lime dark:bg-lime dark:text-deep">
                  <I className="h-6 w-6" />
                </div>
                <div>
                  <p className="font-display text-2xl font-bold text-deep dark:text-warm">
                    {value != null ? <AnimatedCounter value={value} decimals={decimals} suffix={suffix} /> : "—"}
                  </p>
                  <p className="text-xs font-medium text-earth dark:text-sage">{label}</p>
                </div>
              </div>
            </RevealCard>
          ))}
        </div>
      </section>

      {/* 5. SOFT CREAM BAND — FAQ Accordion */}
      <section id="faq" className="band-cream scroll-mt-16 min-h-[76vh] flex items-center py-20">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
          <RevealCard className="text-center mb-10">
            <span className="text-xs font-bold uppercase tracking-widest text-earth">FAQ</span>
            <h2 className="mt-2 font-display text-3xl font-bold text-deep sm:text-4xl">
              Frequently Asked Questions
            </h2>
          </RevealCard>

          <div className="space-y-3.5">
            {FAQS.map((item, idx) => {
              const open = openFaq === idx;
              return (
                <RevealCard key={item.q} delay={idx * 90}>
                  <div className="card overflow-hidden">
                    <button
                      type="button"
                      onClick={() => setOpenFaq(open ? -1 : idx)}
                      className="flex w-full items-center justify-between gap-4 px-6 py-4 text-left"
                    >
                      <span className="text-sm font-bold text-deep">{item.q}</span>
                      <ChevronDown
                        className={`h-4 w-4 shrink-0 text-forest transition-transform duration-300 ${
                          open ? "rotate-180" : ""
                        }`}
                      />
                    </button>
                    {open && (
                      <div className="border-t border-forest/10 px-6 py-4 text-sm leading-relaxed text-slate-600">
                        {item.a}
                      </div>
                    )}
                  </div>
                </RevealCard>
              );
            })}
          </div>
        </div>
      </section>

      {/* 6. FINAL CTA */}
      <section id="join" className="mx-auto max-w-7xl scroll-mt-16 px-4 py-20 sm:px-6 lg:px-8">
        <RevealCard>
          <div className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-deep via-forest to-[#2e5e49] px-8 py-16 text-center text-warm shadow-[0_24px_60px_-14px_rgba(22,56,43,0.45)]">
            <div className="pointer-events-none absolute -right-14 -top-14 h-60 w-60 rounded-full bg-sage/20 blur-3xl animate-mist" />
            <div className="pointer-events-none absolute -bottom-16 -left-16 h-64 w-64 rounded-full bg-lime/15 blur-3xl animate-mist animation-delay-2000" />
            <div className="relative">
              <div className="mx-auto mb-5 flex h-12 w-12 items-center justify-center rounded-2xl bg-lime/20 text-lime">
                <Leaf className="h-6 w-6" />
              </div>
              <h2 className="font-display text-3xl font-bold sm:text-4xl">
                Every Meal Saved Matters.
              </h2>
              <p className="mx-auto mt-3 max-w-xl text-cream/80">
                Join local restaurants and community organizations turning surplus harvests into shared nourishment.
              </p>
              <div className="mt-8 flex flex-wrap justify-center gap-3.5">
                <Link to="/register?role=RESTAURANT" className="btn-lime">
                  <Store className="h-4 w-4" /> Register Restaurant
                </Link>
                <Link
                  to="/register?role=NGO"
                  className="inline-flex items-center gap-2 rounded-full border border-sage/45 bg-warm/10 px-6 py-3 text-sm font-semibold text-warm backdrop-blur transition-all hover:-translate-y-0.5 hover:bg-warm/20"
                >
                  <Building2 className="h-4 w-4" /> Register NGO
                </Link>
              </div>
            </div>
          </div>
        </RevealCard>
      </section>
    </div>
  );
}
