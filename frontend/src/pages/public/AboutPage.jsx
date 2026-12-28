import { HeartHandshake, Leaf, ShieldCheck, Target } from "lucide-react";
import RevealCard from "../../components/RevealCard";

export default function AboutPage() {
  return (
    <div>
      <section className="mx-auto max-w-5xl px-4 py-16 sm:px-6 lg:px-8 text-center animate-fade-up">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-forest/15 bg-warm/80 px-3.5 py-1 text-xs font-semibold text-forest backdrop-blur dark:border-sage/30 dark:bg-deep/70 dark:text-lime">
          <Leaf className="h-3.5 w-3.5" /> Our Mission
        </span>
        <h1 className="mt-4 font-display text-4xl font-bold text-deep dark:text-warm sm:text-5xl">
          About FoodLoop
        </h1>
        <p className="mx-auto mt-4 max-w-2xl text-lg text-deep/75 dark:text-cream/80">
          Every day, tons of fresh, edible food go to waste while communities nearby face food
          insecurity. FoodLoop bridges that gap with calm, thoughtful logistics built for speed,
          safety, and accountability.
        </p>
      </section>

      <section className="band-cream py-16">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-6 md:grid-cols-3">
            {[
              {
                icon: Target,
                title: "Precision Matching",
                desc: "Using the Haversine geographical formula, we match surplus food with the closest NGOs within their active service radius.",
              },
              {
                icon: ShieldCheck,
                title: "Safety & Integrity",
                desc: "Strict expiry enforcement, transaction-safe quantity allocation, and full audit trails guarantee transparent redistribution.",
              },
              {
                icon: HeartHandshake,
                title: "Zero Cost to Join",
                desc: "Built on open-source tools including Django, React, MySQL, and OpenStreetMap — no paid APIs or hidden fees.",
              },
            ].map(({ icon: Icon, title, desc }, i) => (
              <RevealCard key={title} delay={i * 120}>
                <div className="card shine-card h-full p-6 hover:-translate-y-1">
                  <div className="mb-3 inline-flex rounded-2xl bg-sage/30 p-3 text-forest">
                    <Icon className="h-6 w-6" />
                  </div>
                  <h3 className="font-display text-lg font-bold text-deep">{title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">{desc}</p>
                </div>
              </RevealCard>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-5xl px-4 py-16 sm:px-6 lg:px-8">
        <RevealCard>
          <div className="card p-8">
            <h2 className="font-display text-2xl font-bold text-deep dark:text-warm text-center">
              End-to-End Donation Workflow
            </h2>
            <div className="mt-6 grid gap-3 sm:grid-cols-5">
              {["AVAILABLE", "REQUESTED", "APPROVED", "PICKED UP", "COMPLETED"].map((step, i) => (
                <div
                  key={step}
                  className="rounded-2xl border border-sage/35 bg-brand-50/75 p-4 text-center dark:border-sage/25 dark:bg-deep/65"
                >
                  <span className="text-xs font-bold text-earth dark:text-lime">
                    Step {i + 1}
                  </span>
                  <p className="mt-1 text-sm font-bold text-deep dark:text-warm">{step}</p>
                </div>
              ))}
            </div>
          </div>
        </RevealCard>
      </section>
    </div>
  );
}
