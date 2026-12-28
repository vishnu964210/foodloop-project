import { useState } from "react";
import { Mail, MapPin, Phone, Send, CheckCircle2 } from "lucide-react";
import api, { extractErrorMessage } from "../../services/api";
import { useToast } from "../../context/ToastContext";

export default function ContactPage() {
  const { showToast } = useToast();
  const [form, setForm] = useState({ name: "", email: "", subject: "", message: "" });
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.post("/auth/contact/", form);
      setSubmitted(true);
      setForm({ name: "", email: "", subject: "", message: "" });
      showToast("Your message has been sent!");
    } catch (err) {
      showToast(extractErrorMessage(err), "error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-16 sm:px-6 lg:px-8">
      <div className="text-center max-w-xl mx-auto mb-12">
        <h1 className="text-4xl font-extrabold text-slate-900">Contact Us</h1>
        <p className="mt-3 text-slate-600">
          Have questions about partnering as a restaurant or NGO? Reach out to our team.
        </p>
      </div>

      <div className="grid gap-8 md:grid-cols-5">
        <div className="md:col-span-2 space-y-5">
          <div className="card p-5 flex items-start gap-3.5">
            <div className="rounded-xl bg-brand-50 p-2.5 text-brand-600">
              <Mail className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">Email</h3>
              <p className="text-sm text-slate-600">support@foodloop.org</p>
            </div>
          </div>
          <div className="card p-5 flex items-start gap-3.5">
            <div className="rounded-xl bg-brand-50 p-2.5 text-brand-600">
              <Phone className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">Helpline</h3>
              <p className="text-sm text-slate-600">+91 80 4000 0001</p>
            </div>
          </div>
          <div className="card p-5 flex items-start gap-3.5">
            <div className="rounded-xl bg-brand-50 p-2.5 text-brand-600">
              <MapPin className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">Headquarters</h3>
              <p className="text-sm text-slate-600">MG Road, Bengaluru, Karnataka, India</p>
            </div>
          </div>
        </div>

        <div className="md:col-span-3 card p-6 sm:p-8">
          {submitted ? (
            <div className="flex flex-col items-center py-10 text-center">
              <CheckCircle2 className="h-12 w-12 text-brand-600 mb-3" />
              <h3 className="text-xl font-bold text-slate-900">Message Received!</h3>
              <p className="mt-2 text-sm text-slate-600">
                Thank you for contacting FoodLoop. Our team will respond shortly.
              </p>
              <button onClick={() => setSubmitted(false)} className="btn-secondary mt-5">
                Send Another Message
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="label">Full Name</label>
                  <input
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className="input-field"
                    placeholder="Your name"
                  />
                </div>
                <div>
                  <label className="label">Email Address</label>
                  <input
                    required
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    className="input-field"
                    placeholder="you@example.com"
                  />
                </div>
              </div>
              <div>
                <label className="label">Subject</label>
                <input
                  required
                  value={form.subject}
                  onChange={(e) => setForm({ ...form, subject: e.target.value })}
                  className="input-field"
                  placeholder="How can we help?"
                />
              </div>
              <div>
                <label className="label">Message</label>
                <textarea
                  required
                  rows="4"
                  value={form.message}
                  onChange={(e) => setForm({ ...form, message: e.target.value })}
                  className="input-field"
                  placeholder="Tell us about your organization or question..."
                />
              </div>
              <button type="submit" disabled={submitting} className="btn-primary w-full">
                <Send className="h-4 w-4" />
                {submitting ? "Sending..." : "Send Message"}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
