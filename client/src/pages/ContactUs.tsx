import { useState } from "react";
import { Link } from "wouter";
import { toast } from "sonner";
import { trpc } from "@/lib/trpc";

const initialForm = { name: "", email: "", subject: "", message: "", website: "" };

export default function ContactUs() {
  const [form, setForm] = useState(initialForm);
  const submitContact = trpc.contact.submit.useMutation({
    onSuccess: () => {
      setForm(initialForm);
      toast.success("Your message was sent to the SpeechBuddy team.");
    },
    onError: (error) => toast.error(error.message || "We could not send your message. Please try again later."),
  });

  const update = (field: keyof typeof form, value: string) => setForm((current) => ({ ...current, [field]: value }));
  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    submitContact.mutate(form);
  };

  return <div className="min-h-screen bg-gradient-to-br from-purple-50 via-pink-50 to-orange-50 pb-14">
    <header className="sticky top-0 z-20 border-b border-purple-100 bg-white/90 backdrop-blur-sm">
      <div className="mx-auto flex max-w-3xl items-center gap-3 px-4 py-3">
        <Link href="/" className="text-xl text-purple-600 transition-colors hover:text-purple-800" aria-label="Back to home">←</Link>
        <div><h1 className="text-lg font-black text-gray-900">Contact Us</h1><p className="text-xs font-medium text-gray-500">Questions, feedback, or partnership ideas</p></div>
      </div>
    </header>
    <main className="mx-auto max-w-3xl space-y-6 px-4 pt-7">
      <section className="rounded-3xl bg-gradient-to-br from-purple-700 to-pink-600 p-6 text-white shadow-sm">
        <span className="text-5xl" aria-hidden="true">✉️</span>
        <h2 className="mt-4 text-3xl font-black">We would like to hear from you</h2>
        <p className="mt-3 text-sm leading-6 text-purple-100">Send a question or suggestion and it will be delivered to <strong className="text-white">docsheraz@gmail.com</strong>. Please do not include sensitive medical information or a child’s full name.</p>
      </section>
      <section className="rounded-3xl border border-purple-100 bg-white p-6 shadow-sm">
        <form onSubmit={submit} className="space-y-5" noValidate>
          <div className="grid gap-5 sm:grid-cols-2">
            <label className="block text-sm font-bold text-gray-700">Your name<input required maxLength={120} value={form.name} onChange={(event) => update("name", event.target.value)} className="mt-2 min-h-12 w-full rounded-xl border border-gray-200 px-4 outline-none focus:border-purple-500 focus:ring-2 focus:ring-purple-200" autoComplete="name" /></label>
            <label className="block text-sm font-bold text-gray-700">Email address<input required type="email" maxLength={320} value={form.email} onChange={(event) => update("email", event.target.value)} className="mt-2 min-h-12 w-full rounded-xl border border-gray-200 px-4 outline-none focus:border-purple-500 focus:ring-2 focus:ring-purple-200" autoComplete="email" /></label>
          </div>
          <label className="block text-sm font-bold text-gray-700">Subject<input required maxLength={160} value={form.subject} onChange={(event) => update("subject", event.target.value)} className="mt-2 min-h-12 w-full rounded-xl border border-gray-200 px-4 outline-none focus:border-purple-500 focus:ring-2 focus:ring-purple-200" /></label>
          <label className="block text-sm font-bold text-gray-700">Message<textarea required minLength={10} maxLength={4000} rows={7} value={form.message} onChange={(event) => update("message", event.target.value)} className="mt-2 w-full rounded-xl border border-gray-200 px-4 py-3 outline-none focus:border-purple-500 focus:ring-2 focus:ring-purple-200" aria-describedby="message-help" /><span id="message-help" className="mt-1 block text-xs font-medium text-gray-500">Please share enough detail for us to understand your question. Do not send private health information.</span></label>
          <label className="absolute -left-[9999px] h-px w-px overflow-hidden" aria-hidden="true">Website<input tabIndex={-1} autoComplete="off" value={form.website} onChange={(event) => update("website", event.target.value)} /></label>
          <button type="submit" disabled={submitContact.isPending} className="min-h-12 w-full rounded-xl bg-purple-600 px-5 py-3 font-black text-white transition hover:bg-purple-700 disabled:cursor-not-allowed disabled:opacity-60">{submitContact.isPending ? "Sending…" : "Send message"}</button>
        </form>
      </section>
      <footer className="flex flex-wrap justify-center gap-4 pb-3 text-center text-xs font-bold text-purple-700"><Link href="/" className="hover:text-purple-900">Return home</Link><Link href="/about" className="hover:text-purple-900">About SpeechBuddy</Link><Link href="/privacy" className="hover:text-purple-900">Privacy Policy</Link></footer>
    </main>
  </div>;
}
