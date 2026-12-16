import CommunicationsConsent from "@/components/shared/CommunicationsConsent";
import { consentVersion, type ConsentSelection } from "../../supabase/functions/_shared/communications-consent";
import { usesSupabaseEventEnquiries } from "@/lib/enquiryTransport";
import { protectUnsavedForm } from "@/lib/unsavedForm";
import { EnquiryDeliveryError } from "@/lib/enquiryTransport";
import { useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import ReCAPTCHA from "react-google-recaptcha";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage, useFormField } from "@/components/ui/form";
import { toast } from "@/hooks/use-toast";
import useEnquiryVerification from "@/hooks/useEnquiryVerification";
import { contactSchema, sendContact, type ContactData } from "@/lib/contact";
import partnersContent from "@/content/partners.json";

function ContactControl(props: React.ComponentProps<typeof FormControl>) {
  const { error, formMessageId } = useFormField();
  return <FormControl aria-describedby={error ? formMessageId : undefined} {...props} />;
}

export default function ContactForm({ open, onOpenChange, context, enquirySubject }: {
  enquirySubject?: string;
  context?: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const captchaRef = useRef<ReCAPTCHA>(null);
  const submissionLock = useRef(false);
  const cancelAttempt = useRef<(() => void) | null>(null);
  const recoveryFocus = useRef<"retry" | "submit" | null>(null);
  const verificationStatus = useRef<HTMLParagraphElement>(null);
  const cancelVerification = () => cancelAttempt.current?.();
  const verification = useEnquiryVerification(open);
  const captchaReady = verification.ready;
  const [submissionError, setSubmissionError] = useState("");
  const [submissionPhase, setSubmissionPhase] = useState<"idle" | "verifying" | "sending">("idle");
  const isSubmitting = submissionPhase !== "idle";
  const [agreed, setAgreed] = useState<ConsentSelection>([]);
  const [submitted, setSubmitted] = useState(false);
  const form = useForm<ContactData>({
    resolver: zodResolver(contactSchema),
    defaultValues: { fullName: "", email: "", message: "" },
  });

  // Includes retained, closed forms and cross-tab consent withdrawal. No data is persisted.
  useEffect(() => {
    if (form.formState?.isDirty && !submitted) return protectUnsavedForm(window);
  }, [form.formState?.isDirty, submitted]);

  const changeOpen = (value: boolean) => {
    if (submissionPhase === "verifying") {
      cancelVerification();
      return;
    }
    if (isSubmitting) return;
    if (!value) {
      if (submitted) {
        form.reset();
        setAgreed([]);
        setSubmitted(false);
        setSubmissionError("");
      }
      captchaRef.current?.reset();
    }
    onOpenChange(value);
  };

  const submit = async (data: ContactData) => {
    if (submissionLock.current || !captchaReady || captchaRef.current?.getWidgetId() == null) return;
    submissionLock.current = true;
    let cancelled = false;
    setSubmissionPhase("verifying");
    setSubmissionError("");
    let timeout: ReturnType<typeof setTimeout>;
    try {
      const token = await Promise.race([
        captchaRef.current?.executeAsync(),
        new Promise<never>((_, reject) => {
          cancelAttempt.current = () => {
            cancelled = true;
            cancelAttempt.current = null;
            reject(new Error("Verification cancelled"));
          };
          timeout = setTimeout(() => reject(new Error("Verification timed out")), 60000);
        }),
      ]);
      cancelAttempt.current = null;
      if (!token) throw new Error("Verification unavailable");
      setSubmissionPhase("sending");
      const message = enquirySubject ? enquirySubject + "\n\n" + data.message : data.message;
      const saved = await sendContact({ ...data, message }, token, usesSupabaseEventEnquiries && agreed.length ?
        { version: consentVersion, purposes: agreed, requestId: crypto.randomUUID() } : undefined);
      if (saved === false) toast({ description: "Your enquiry was sent, but your email preferences could not be saved." });
      setSubmitted(true);
    } catch (error) {
      if (cancelled) {
        recoveryFocus.current = "retry";
        verification.failed();
        setSubmissionError("Verification cancelled. Your entries are kept.");
        return;
      }
      if (!(error instanceof EnquiryDeliveryError)) verification.failed();
      const message = error instanceof EnquiryDeliveryError ? error.message : "Verification could not be completed. Try verification again; your entries are kept.";
      setSubmissionError(message);
      toast({ title: "Unable to confirm", description: message, variant: "destructive" });
    } finally {
      cancelAttempt.current = null;
      clearTimeout(timeout!);
      captchaRef.current?.reset();
      submissionLock.current = false;
      setSubmissionPhase("idle");
    }
  };

  return (
    <Dialog modal={false} open={open} onOpenChange={changeOpen}>
      <DialogContent externalVerification onVerificationCancel={submissionPhase === "verifying" ? cancelVerification : undefined} className="max-h-[90dvh] w-[calc(100%-2rem)] overflow-y-auto overscroll-contain p-4 sm:max-w-[540px] sm:p-6">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl">Contact us</DialogTitle>
          <DialogDescription>{context || "Send us a general enquiry."}</DialogDescription>
        </DialogHeader>
        {submitted ? <div role="status" className="space-y-4 py-4">
          <h3 className="font-display text-xl">Enquiry sent</h3>
          <p>Your enquiry has been received.</p>
          <p>Your details are used to respond to your enquiry. This is separate from requesting an event invitation.</p>
          <Button variant="brand" onClick={() => changeOpen(false)}>Close</Button>
        </div> : <Form {...form}>
          <form onSubmit={form.handleSubmit(submit)} className="space-y-5">
            <FormField control={form.control} name="fullName" render={({ field }) => (
              <FormItem>
                <FormLabel>Name</FormLabel>
                <ContactControl><Input autoComplete="name" maxLength={100} required disabled={isSubmitting} {...field} /></ContactControl>
                <FormMessage />
              </FormItem>
            )} />
            <FormField control={form.control} name="email" render={({ field }) => (
              <FormItem>
                <FormLabel>Email</FormLabel>
                <ContactControl><Input type="email" autoComplete="email" maxLength={255} required disabled={isSubmitting} {...field} /></ContactControl>
                <FormMessage />
              </FormItem>
            )} />
            <FormField control={form.control} name="message" render={({ field }) => (
              <FormItem>
                <FormLabel>Message</FormLabel>
                <ContactControl><Textarea rows={5} maxLength={enquirySubject ? 4998 - enquirySubject.length : 5000} required disabled={isSubmitting} {...field} /></ContactControl>
                <FormMessage />
              </FormItem>
            )} />
            <p className="text-base leading-relaxed text-muted-foreground">
              We use your details to respond to your enquiry. Read our <a href="/privacy-policy" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary">Privacy Policy<span className="sr-only"> (opens in a new tab)</span></a>.
            </p>
            {usesSupabaseEventEnquiries && <CommunicationsConsent checked={agreed} onChange={setAgreed} />}
            {verification.siteKey && <ReCAPTCHA
              key={verification.attempt}
              ref={captchaRef}
              sitekey={verification.siteKey}
              size="invisible"
              badge="inline"
              asyncScriptOnLoad={() => {
                if (captchaRef.current?.getWidgetId() != null) verification.loaded();
                else verification.failed();
              }}
              onErrored={verification.failed}
            />}
            {!captchaReady && <div className="space-y-2">
              <p ref={verificationStatus} tabIndex={-1} role="status" className="text-base text-muted-foreground">{verification.message}</p>
              {verification.canRetry && <Button type="button" variant="ghost" ref={button => {
                if (button && recoveryFocus.current) {
                  recoveryFocus.current = null;
                  button.focus();
                }
              }} onClick={() => {
                verificationStatus.current?.focus();
                recoveryFocus.current = "submit";
                setSubmissionError("");
                verification.retry();
              }}>Try verification again</Button>}
            </div>}
            {submissionError && <div role="alert" className="space-y-2 text-base text-destructive">
              <p>{submissionError}</p>
              <p><a href={partnersContent.hero.primaryCta.url} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary">Arrange a call<span className="sr-only"> (opens in a new tab)</span></a> if you need help.</p>
            </div>}
            {isSubmitting && <p role="status" className="text-base text-muted-foreground">{submissionPhase === "verifying" ? "Verifying… If reCAPTCHA asks you to complete a challenge, follow its instructions to continue." : "Sending… Please wait for confirmation before closing this form."}</p>}
            {submissionPhase === "verifying" && <Button type="button" variant="ghost" onClick={cancelVerification}>Cancel verification</Button>}
            <Button type="submit" ref={button => {
              if (button && !button.disabled && recoveryFocus.current === "submit") {
                recoveryFocus.current = null;
                button.focus();
              }
            }} variant="brand" className="rounded-full" disabled={isSubmitting || !captchaReady}>
              {isSubmitting ? submissionPhase === "verifying" ? "Verifying…" : "Sending…" : "Submit"}
            </Button>
          </form>
        </Form>}
      </DialogContent>
    </Dialog>
  );
}
