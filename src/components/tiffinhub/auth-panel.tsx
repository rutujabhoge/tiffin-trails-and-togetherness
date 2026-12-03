import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { LovableMark } from "@lovable.dev/cloud-auth-js/react";
import { LoaderCircle, LockKeyhole, Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { lovable } from "@/integrations/lovable";
import { supabase } from "@/integrations/supabase/client";
import { checkTiffinAdmin } from "@/lib/tiffinhub-admin.functions";

export function AuthPanel() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<"sign_in" | "sign_up">("sign_in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function continueAfterSignIn() {
    const isAdmin = await checkTiffinAdmin();
    if (isAdmin) {
      await navigate({ to: "/admin" });
      return;
    }
    setMessage("This account is signed in, but it does not have kitchen access.");
  }

  async function handleEmailSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage("");

    try {
      if (mode === "sign_up") {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: { emailRedirectTo: window.location.origin },
        });
        if (error) throw error;
        if (!data.session) {
          setMessage("Check your email to verify this account before signing in.");
          return;
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (error) throw error;
      }
      await continueAfterSignIn();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Sign-in could not be completed.");
    } finally {
      setBusy(false);
    }
  }

  async function handleSocialSignIn(provider: "google" | "lovable") {
    setBusy(true);
    setMessage("");
    try {
      const result = await lovable.auth.signInWithOAuth(provider, { redirect_uri: window.location.origin });
      if (result.error) throw result.error;
      if (result.redirected) return;
      await continueAfterSignIn();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Sign-in could not be completed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="w-full max-w-md rounded-md border border-border bg-card p-6 shadow-sm sm:p-8">
      <div className="mb-6">
        <span className="inline-flex h-10 w-10 items-center justify-center rounded-sm bg-forest text-forest-foreground"><LockKeyhole className="h-5 w-5" /></span>
        <p className="mt-4 text-xs font-semibold uppercase text-forest">Kitchen staff</p>
        <h1 className="mt-1 font-serif text-3xl">{mode === "sign_in" ? "Sign in" : "Create staff account"}</h1>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">Only verified accounts on TiffinHub’s kitchen access list can open the administration area.</p>
      </div>

      <form onSubmit={(event) => void handleEmailSubmit(event)} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="staff-email">Email address</Label>
          <div className="relative">
            <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input id="staff-email" type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} className="pl-9" required />
          </div>
        </div>
        <div className="space-y-2">
          <Label htmlFor="staff-password">Password</Label>
          <Input id="staff-password" type="password" autoComplete={mode === "sign_in" ? "current-password" : "new-password"} minLength={8} value={password} onChange={(event) => setPassword(event.target.value)} required />
        </div>
        <Button type="submit" className="w-full" disabled={busy}>
          {busy ? <LoaderCircle className="animate-spin" /> : null}
          {mode === "sign_in" ? "Sign in with email" : "Create account"}
        </Button>
      </form>

      <div className="my-5 flex items-center gap-3 text-xs text-muted-foreground"><span className="h-px flex-1 bg-border" />or continue with<span className="h-px flex-1 bg-border" /></div>
      <div className="grid gap-3">
        <Button type="button" variant="outline" className="h-11 w-full border-input bg-background text-foreground" disabled={busy} onClick={() => void handleSocialSignIn("google")}>
          <svg aria-hidden="true" viewBox="0 0 24 24" className="h-[18px] w-[18px]">
            <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z" />
            <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z" />
            <path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z" />
            <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z" />
          </svg>
          Continue with Google
        </Button>
        <Button type="button" variant="outline" className="h-11 w-full" disabled={busy} onClick={() => void handleSocialSignIn("lovable")}>
          <LovableMark /> Continue with Lovable
        </Button>
      </div>

      {message && <p role="status" className="mt-4 rounded-sm bg-muted px-3 py-2 text-sm text-muted-foreground">{message}</p>}
      <p className="mt-5 text-center text-xs text-muted-foreground">
        {mode === "sign_in" ? "Need a kitchen account?" : "Already have an account?"}{" "}
        <Button type="button" variant="link" size="sm" className="h-auto p-0" onClick={() => { setMode(mode === "sign_in" ? "sign_up" : "sign_in"); setMessage(""); }}>
          {mode === "sign_in" ? "Create one" : "Sign in"}
        </Button>
      </p>
      <div className="mt-5 text-center"><Link to="/" className="text-xs text-muted-foreground underline underline-offset-4">Return to TiffinHub</Link></div>
    </section>
  );
}