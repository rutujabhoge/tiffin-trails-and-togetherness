import { createFileRoute } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { useServerFn } from "@tanstack/react-start";
import { MapPin, MessageCircle, Phone } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { PageIntro } from "@/components/tiffinhub/page-intro";
import { sendContactMessage } from "@/lib/tiffinhub.functions";
import { tiffinPageHead } from "@/lib/seo";

export const Route = createFileRoute("/contact")({
  head: () => tiffinPageHead("Contact TiffinHub | Nagpur Meal Support", "Contact TiffinHub about meal delivery, subscriptions, and customer support in Nagpur."),
  component: ContactRoute,
});

function ContactRoute() {
  const submitMessage = useServerFn(sendContactMessage);
  const [busy, setBusy] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    setBusy(true);
    try {
      await submitMessage({
        data: {
          name: String(values.get("name") ?? ""),
          contact: String(values.get("contact") ?? ""),
          message: String(values.get("message") ?? ""),
        },
      });
      form.reset();
      toast.success("Your message has been received.");
    } catch {
      toast.error("We couldn’t send that message. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <section className="border-b border-border bg-muted/40">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <PageIntro eyebrow="Get in touch" title="We’re here to help with your dabba" description="Ask about delivery, a meal plan, or a customer order. The kitchen support line is open every day." />
        </div>
      </section>
      <section className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-[0.9fr_1.1fr] lg:px-8">
        <div className="space-y-7">
          <div>
            <div className="flex items-center gap-2 text-forest"><Phone className="h-4 w-4" /><h2 className="font-semibold">Phone & WhatsApp</h2></div>
            <a href="tel:+919876543210" className="mt-2 inline-block text-lg font-semibold">+91 98765 43210</a>
            <p className="mt-1 text-sm text-muted-foreground">Daily, 8:00 AM–10:00 PM</p>
          </div>
          <div>
            <div className="flex items-center gap-2 text-forest"><MapPin className="h-4 w-4" /><h2 className="font-semibold">Central kitchen</h2></div>
            <p className="mt-2 max-w-sm text-sm leading-6 text-muted-foreground">42, WHC Road, near Shankar Nagar Square, Dharampeth, Nagpur 440010</p>
          </div>
          <a href="https://wa.me/919876543210" className="inline-flex items-center gap-2 text-sm font-semibold text-forest underline underline-offset-4"><MessageCircle className="h-4 w-4" />Message on WhatsApp</a>
        </div>
        <form onSubmit={(event) => void handleSubmit(event)} className="space-y-4 rounded-md border border-border bg-card p-5 sm:p-7">
          <h2 className="font-serif text-2xl">Send a message</h2>
          <div className="space-y-2"><Label htmlFor="contact-name">Your name</Label><Input id="contact-name" name="name" autoComplete="name" required maxLength={120} /></div>
          <div className="space-y-2"><Label htmlFor="contact-method">Phone or email</Label><Input id="contact-method" name="contact" required maxLength={150} /></div>
          <div className="space-y-2"><Label htmlFor="contact-message">Message</Label><Textarea id="contact-message" name="message" required minLength={5} maxLength={2000} rows={5} /></div>
          <Button type="submit" disabled={busy}>{busy ? "Sending…" : "Send message"}</Button>
        </form>
      </section>
    </>
  );
}