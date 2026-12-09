import CommunicationsConsent from "@/components/shared/CommunicationsConsent";
import { consentVersion, type ConsentSelection } from "../../supabase/functions/_shared/communications-consent";
import { EVENT_UPDATES_CONSENT_TEXT, getEventUpdatesMetadata } from "@/lib/eventUpdates";
import { protectUnsavedForm } from "@/lib/unsavedForm";
import { sendEnquiry, EnquiryDeliveryError, usesSupabaseEventEnquiries } from "@/lib/enquiryTransport";
import { useState, useRef, useEffect, useMemo, type ComponentProps } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import ReCAPTCHA from "react-google-recaptcha";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { Check, ChevronRight, ChevronLeft, X } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage, useFormField } from "@/components/ui/form";
import { toast } from "@/hooks/use-toast";
import useEnquiryVerification from "@/hooks/useEnquiryVerification";

import { getRegistrationOptions, type EventItem } from "@/lib/events";
import { getAttendanceOptions, getAttendanceSelection, getAttendanceStages } from "@/lib/attendance";
import partnersContent from "@/content/partners.json";

function RegistrationControl(props: ComponentProps<typeof FormControl>) {
  const { error, formMessageId } = useFormField();
  return <FormControl aria-describedby={error ? formMessageId : undefined} {...props} />;
}

const legacyEventOptions = getRegistrationOptions();
const engagementOptions = [{
  id: "attend",
  label: "Attend"
}, {
  id: "sponsor",
  label: "Sponsor"
}, {
  id: "co-host",
  label: "Co-host"
}, {
  id: "notifications",
  label: "Receive new event notifications"
}];

// Form schemas for each stage
const stage1Schema = z.object({
  fullName: z.string().trim().min(1, "Full name is required").max(100, "Name must be less than 100 characters"),
  companyName: z.string().trim().min(1, "Company name is required").max(100, "Company name must be less than 100 characters"),
  email: z.string().trim().email("Please enter a valid email address").max(255, "Email must be less than 255 characters")
});
const stage2Schema = z.object({
  interestedEvents: z.array(z.string()).min(1, "Please select at least one event")
});
const stage3Schema = z.object({
  engagementTypes: z.array(z.string()).min(1, "Please select at least one engagement type")
});
const stage4Schema = z.object({
  gdprConsent: z.boolean().refine(val => val === true, "You must consent to continue")
});
const fullSchema = stage1Schema.merge(stage2Schema).merge(stage3Schema).merge(stage4Schema);
const enquiryNoticeSchema = fullSchema.extend({ gdprConsent: z.boolean() });
const enquiryNoticeVersion = "enquiry-privacy-v1";
type FormData = z.infer<typeof fullSchema>;
interface EventRegistrationFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  preselectedEvent?: string;
  attendanceOnly?: boolean;
  eventUpdatesOnly?: boolean;
  onCloseAutoFocus?: ComponentProps<typeof DialogContent>["onCloseAutoFocus"];
  event?: EventItem;
}
const stageLabels = ["Details", "Events", "Engagement", "Consent"];
const ProgressIndicator = ({
  currentStage,
  totalStages,
  labels = stageLabels
}: {
  currentStage: number;
  totalStages: number;
  labels?: string[];
}) => <>
  <p role="status" aria-live="polite" className="sr-only">Step {currentStage} of {totalStages}: {labels[currentStage - 1]}</p>
  <ol aria-label="Form progress" className="flex items-center justify-center gap-2 mb-4 sm:mb-8">
    {Array.from({
    length: totalStages
  }, (_, i) => <li key={i} aria-current={i + 1 === currentStage ? "step" : undefined} className="flex items-center">
        <div className="flex flex-col items-center">
          <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium transition-all duration-300 ${i + 1 < currentStage ? "bg-primary text-primary-foreground" : i + 1 === currentStage ? "bg-primary text-primary-foreground ring-2 ring-primary ring-offset-2 ring-offset-background" : "bg-muted text-muted-foreground"}`}>
            {i + 1 < currentStage ? <Check className="w-4 h-4" /> : i + 1}
          </div>
          <span className={`text-sm mt-1.5 transition-colors duration-300 ${i + 1 <= currentStage ? "text-foreground" : "text-muted-foreground"}`}>
            {labels[i]}
          </span>
        </div>
        {i < totalStages - 1 && <div className={`w-8 h-0.5 mx-1 mb-5 transition-all duration-300 ${i + 1 < currentStage ? "bg-primary" : "bg-muted"}`} />}
      </li>)}
  </ol>
  </>;
const EventRegistrationForm = ({
  open,
  onOpenChange,
  preselectedEvent,
  attendanceOnly = false,
  eventUpdatesOnly = false,
  onCloseAutoFocus,
  event
}: EventRegistrationFormProps) => {
  const usesEnquiryNotice = usesSupabaseEventEnquiries;
  const privacyStep = usesEnquiryNotice ? "Privacy" : "Consent";
  const eventOptions = useMemo(() => attendanceOnly ? getAttendanceOptions() : legacyEventOptions, [attendanceOnly]);
  const selectedId = eventUpdatesOnly ? "all-events" : attendanceOnly ? getAttendanceSelection(event) ?? preselectedEvent : preselectedEvent;
  const stages = eventUpdatesOnly ? [1, 4] : attendanceOnly ? getAttendanceStages(!!getAttendanceSelection(event)) : [1, 2, 3, 4];
  const labels = stages.map(stage => stage === 1 ? "Details" : stage === 2 ? "Event" : stage === 3 ? "Engagement" : privacyStep);
  const [currentStage, setCurrentStage] = useState(1);
  const reducedMotion = useReducedMotion();
  const verification = useEnquiryVerification(open && currentStage === 4);
  const captchaReady = verification.ready;
  const [submissionError, setSubmissionError] = useState("");
  const lastSelectedId = useRef(selectedId);
  const submissionLock = useRef(false);
  const cancelAttempt = useRef<(() => void) | null>(null);
  const recoveryFocus = useRef<"retry" | "submit" | null>(null);
  const verificationStatus = useRef<HTMLParagraphElement>(null);
  const cancelVerification = () => cancelAttempt.current?.();
  const updatesRequestId = useRef<string>();
  const [submissionPhase, setSubmissionPhase] = useState<"idle" | "verifying" | "sending">("idle");
  const isSubmitting = submissionPhase !== "idle";
  const [agreed, setAgreed] = useState<ConsentSelection>([]);
  const [submitted, setSubmitted] = useState(false);
  const captchaRef = useRef<ReCAPTCHA>(null);
  const form = useForm<FormData>({
    resolver: zodResolver(usesEnquiryNotice ? enquiryNoticeSchema : fullSchema),
    defaultValues: {
      fullName: "",
      companyName: "",
      email: "",
      engagementTypes: eventUpdatesOnly ? ["notifications"] : attendanceOnly ? ["attend"] : [],
      interestedEvents: eventOptions.some(option => option.id === selectedId) ? [selectedId] : [],
      gdprConsent: false
    },
    mode: "onChange"
  });
  // Includes retained, closed forms and cross-tab consent withdrawal. No data is persisted.
  useEffect(() => {
    if (form.formState?.isDirty && !submitted) return protectUnsavedForm(window);
  }, [form.formState?.isDirty, submitted]);

  const { setValue } = form;
  useEffect(() => {
    if (open) {
      if (eventUpdatesOnly) setValue("engagementTypes", ["notifications"], { shouldValidate: false });
      else if (attendanceOnly) setValue("engagementTypes", ["attend"], { shouldValidate: false });
      if (lastSelectedId.current !== selectedId) {
        setCurrentStage(1);
        setValue("interestedEvents", eventOptions.some(option => option.id === selectedId) ? [selectedId] : [], { shouldValidate: false });
        lastSelectedId.current = selectedId;
      }
    }
  }, [open, selectedId, attendanceOnly, eventUpdatesOnly, eventOptions, setValue]);

  const validateCurrentStage = async () => {
    let isValid = false;
    if (currentStage === 1) {
      isValid = await form.trigger(["fullName", "companyName", "email"], { shouldFocus: true });
    } else if (currentStage === 2) {
      isValid = await form.trigger(["interestedEvents"], { shouldFocus: true });
    } else if (currentStage === 3) {
      isValid = await form.trigger(["engagementTypes"], { shouldFocus: true });
    } else if (currentStage === 4) {
      isValid = usesEnquiryNotice || await form.trigger(["gdprConsent"], { shouldFocus: true });
    }
    return isValid;
  };
  const nextStage = async () => {
    const isValid = await validateCurrentStage();
    if (isValid && currentStage < 4) {
      setCurrentStage(stages[stages.indexOf(currentStage) + 1]);
    }
  };
  const prevStage = () => {
    if (currentStage > 1) {
      setCurrentStage(stages[stages.indexOf(currentStage) - 1]);
    }
  };
  const handleFormSubmit = async () => {
    if (submissionLock.current || !captchaReady || captchaRef.current?.getWidgetId() == null) return;
    submissionLock.current = true;
    let cancelled = false;
    let verificationTimeout: ReturnType<typeof setTimeout> | undefined;
    try {
      if (!await form.trigger(undefined, { shouldFocus: true })) return;
      setSubmissionError("");
      setSubmissionPhase("verifying");
      const token = await Promise.race([
        captchaRef.current?.executeAsync(),
        new Promise<never>((_, reject) => {
          cancelAttempt.current = () => {
            cancelled = true;
            cancelAttempt.current = null;
            reject(new Error("Verification cancelled"));
          };
          verificationTimeout = setTimeout(() => reject(new Error("Verification timed out")), 60000);
        }),
      ]);
      cancelAttempt.current = null;
      if (!token) throw new Error("Verification unavailable");
      await submitForm(form.getValues(), token);
    } catch {
      if (cancelled) recoveryFocus.current = "retry";
      verification.failed();
      setSubmissionError(cancelled
        ? "Verification cancelled. Your entries are kept."
        : "Verification could not be completed. Try verification again; your entries are kept.");
    } finally {
      cancelAttempt.current = null;
      clearTimeout(verificationTimeout);
      captchaRef.current?.reset();
      submissionLock.current = false;
      setSubmissionPhase("idle");
    }
  };

  const submitForm = async (data: Omit<FormData, 'captchaToken'>, captchaToken: string) => {
    try {
      const eventLabels = data.interestedEvents
        .map(id => {
          const option = eventOptions.find(event => event.id === id);
          const seriesEnquiry = usesSupabaseEventEnquiries && !attendanceOnly && !eventUpdatesOnly;
          return (seriesEnquiry ? option?.displayLabel : option?.label) || id;
        })
        .join(", ");

      const engagementLabels = data.engagementTypes
        .map(id => engagementOptions.find(e => e.id === id)?.label || id)
        .join(", ");

      const webhookData = {
        fullName: data.fullName,
        companyName: data.companyName,
        emailAddress: data.email,
        event: eventLabels,
        howEngage: engagementLabels,
        ...(usesEnquiryNotice
          ? { privacyNoticeVersion: enquiryNoticeVersion }
          : { consent: data.gdprConsent ? "Y" : "N" }),
        ...(eventUpdatesOnly ? usesSupabaseEventEnquiries ? { formType: "communications-newsletter" } : getEventUpdatesMetadata(updatesRequestId.current ??= crypto.randomUUID()) : {}),
        ...(usesSupabaseEventEnquiries && agreed.length ? { marketing: { version: consentVersion, purposes: agreed, requestId: updatesRequestId.current ??= crypto.randomUUID(), eventId: data.interestedEvents.length === 1 ? data.interestedEvents[0] : undefined } } : {}),
        "g-recaptcha-response": captchaToken,
      };

      setSubmissionPhase("sending");
      const saved = await sendEnquiry(webhookData);
      if (saved === false) toast({ description: "Your email preferences could not be saved. Please try again from your account or contact us." });

      setSubmitted(true);
      captchaRef.current?.reset();
    } catch (error) {
      console.error("Webhook submission error:", error);
      setSubmissionError(error instanceof EnquiryDeliveryError ? error.message : "We couldn’t send your enquiry. Please try again.");
      toast({
        title: "Unable to send",
        description: error instanceof EnquiryDeliveryError ? error.message : "We couldn’t send your enquiry. Please try again.",
        variant: "destructive"
      });
    }
  };
  const handleClose = () => {
    if (submissionPhase === "verifying") {
      cancelVerification();
      return;
    }
    if (isSubmitting) return;
    if (submitted) {
      setAgreed([]);
      form.reset({ fullName: "", companyName: "", email: "", engagementTypes: eventUpdatesOnly ? ["notifications"] : attendanceOnly ? ["attend"] : [],
        interestedEvents: eventOptions.some(option => option.id === selectedId) ? [selectedId] : [], gdprConsent: false });
      setCurrentStage(1);
      setSubmitted(false);
      updatesRequestId.current = undefined;
      setSubmissionError("");
    }
    captchaRef.current?.reset();
    onOpenChange(false);
  };
  const slideVariants = {
    enter: (direction: number) => ({
      x: reducedMotion ? 0 : direction > 0 ? 50 : -50,
      opacity: reducedMotion ? 1 : 0
    }),
    center: {
      x: 0,
      opacity: 1
    },
    exit: (direction: number) => ({
      x: reducedMotion ? 0 : direction < 0 ? 50 : -50,
      opacity: reducedMotion ? 1 : 0
    })
  };
  return <Dialog modal={false} open={open} onOpenChange={handleClose}>
      <DialogContent externalVerification onVerificationCancel={submissionPhase === "verifying" ? cancelVerification : undefined} onCloseAutoFocus={onCloseAutoFocus} className="w-[calc(100%-2rem)] sm:max-w-[540px] max-h-[90dvh] overflow-y-auto overscroll-contain bg-background border-border p-4 sm:p-6 gap-3 sm:gap-4">
        <DialogHeader className={attendanceOnly || eventUpdatesOnly ? "pr-6" : "sr-only"}>
          <DialogTitle>{eventUpdatesOnly ? "Be the first to hear about new events" : attendanceOnly ? "Request an invitation" : "Register interest or enquire"}</DialogTitle>
          <DialogDescription>{eventUpdatesOnly ? "Subscribe to emails announcing new Media Collective events. This does not request an event invitation." : "Send your details so we can review your request. Submitting does not confirm attendance."}</DialogDescription>
        </DialogHeader>

        {submitted ? <div role="status" className="space-y-4 py-4">
          <h3 className="font-display text-xl">{eventUpdatesOnly ? usesSupabaseEventEnquiries ? agreed.length ? "Check your email to confirm" : "No email preference recorded" : "Event updates requested" : attendanceOnly ? "Request sent" : "Enquiry sent"}</h3>
          <p>Your request has been received.</p>
          <p>{eventUpdatesOnly && usesSupabaseEventEnquiries ? "You can manage your email preferences from your account or contact us." : eventUpdatesOnly ? "Your request to receive new-event emails has been received. If your address needs verification, follow the link in the confirmation email. This does not request or confirm attendance at an event." : attendanceOnly ? "Requests are reviewed. If accepted, you receive a link to register. Sending a request does not confirm attendance." : "Sending an enquiry does not confirm attendance or a partnership. Your details are used to respond to your enquiry."}</p>
          <Button variant="brand" onClick={handleClose}>Close</Button>
        </div> : <>
        {attendanceOnly && <div className="mb-2"><p className="mt-1 text-base text-muted-foreground">{event && getAttendanceSelection(event) ? eventOptions.find(option => option.id === selectedId)?.displayLabel : "Choose an upcoming event or express interest in future gatherings."}</p></div>}
        <ProgressIndicator currentStage={stages.indexOf(currentStage) + 1} totalStages={stages.length} labels={labels} />

        <Form {...form}>
          <form onSubmit={(e) => { e.preventDefault(); handleFormSubmit(); }} className="min-w-0 space-y-4 sm:space-y-6">
            <fieldset disabled={isSubmitting} className="min-w-0 space-y-4 sm:space-y-6">
            <AnimatePresence mode="wait" custom={currentStage}>
              {/* Stage 1: Personal Details */}
              {currentStage === 1 && <motion.div key="stage1" custom={1} variants={slideVariants} initial="enter" animate="center" exit="exit" transition={{
              duration: reducedMotion ? 0 : 0.3
            }} className="space-y-4 sm:space-y-6">
                  <div className="text-center mb-3 sm:mb-6">
                    <h3 className="font-display text-xl uppercase tracking-wide text-foreground">Your details</h3>
                  </div>

                  <FormField control={form.control} name="fullName" render={({
                field
              }) => <FormItem>
                        <FormLabel className="text-foreground">Full Name *</FormLabel>
                        <RegistrationControl>
                          <Input autoComplete="name" required placeholder="Enter your full name" {...field} className="bg-background border-input" />
                        </RegistrationControl>
                        <FormMessage />
                      </FormItem>} />

                  <FormField control={form.control} name="companyName" render={({
                field
              }) => <FormItem>
                        <FormLabel className="text-foreground">Company Name *</FormLabel>
                        <RegistrationControl>
                          <Input autoComplete="organization" required placeholder="Enter your company name" {...field} className="bg-background border-input" />
                        </RegistrationControl>
                        <FormMessage />
                      </FormItem>} />

                  <FormField control={form.control} name="email" render={({
                field
              }) => <FormItem>
                        <FormLabel className="text-foreground">Email Address *</FormLabel>
                        <RegistrationControl>
                          <Input autoComplete="email" required type="email" placeholder="Enter your email address" {...field} className="bg-background border-input" />
                        </RegistrationControl>
                        <FormMessage />
                      </FormItem>} />
                </motion.div>}

              {/* Stage 2: Event Interest */}
              {currentStage === 2 && <motion.div key="stage2" custom={2} variants={slideVariants} initial="enter" animate="center" exit="exit" transition={{
              duration: reducedMotion ? 0 : 0.3
            }} className="space-y-4 sm:space-y-6">
                  <div className="text-center mb-3 sm:mb-6">
                    <h3 className="font-display text-xl uppercase tracking-wide text-foreground">{attendanceOnly ? "Which event interests you?" : "Which event series interest you?"}</h3>
                    <p className="text-muted-foreground text-base mt-2">{attendanceOnly ? "Select the upcoming events you would like to attend, or choose future gatherings." : "Select the event series you’re interested in hearing about for future editions. Select all that apply."}</p>
                  </div>

                  <div className="p-3 bg-muted/50 rounded-lg text-base text-muted-foreground leading-relaxed text-center">
                    <p>{attendanceOnly ? "Submitting a request does not guarantee an invitation." : "This records interest in future editions, not attendance at a past event. Dates and invitations are not confirmed by submitting this form."}</p>
                  </div>

                  <FormField control={form.control} name="interestedEvents" render={() => <FormItem>
                        <div className="grid grid-cols-1 gap-3">
                          {eventOptions.map(event => <FormField key={event.id} control={form.control} name="interestedEvents" render={({
                    field
                  }) => <FormItem className="flex items-center space-x-3 space-y-0 p-3 rounded-lg border border-input hover:border-primary transition-colors cursor-pointer">
                                  <RegistrationControl>
                                    <Checkbox checked={field.value?.includes(event.id)} onCheckedChange={checked => {
                        const selected = field.value || [];
                        const newValue = checked
                          ? attendanceOnly
                            ? event.id === "all-events" ? [event.id] : [...selected.filter(id => id !== "all-events"), event.id]
                            : [...selected, event.id]
                          : selected.filter(id => id !== event.id);
                        field.onChange(newValue);
                      }} />
                                  </RegistrationControl>
                                  <FormLabel className="font-normal cursor-pointer flex-1 text-base text-foreground">
                                    {event.displayLabel}
                                  </FormLabel>
                                </FormItem>} />)}
                        </div>
                        <FormMessage />
                      </FormItem>} />
                </motion.div>}

              {/* Stage 3: Engagement Types */}
              {currentStage === 3 && <motion.div key="stage3" custom={3} variants={slideVariants} initial="enter" animate="center" exit="exit" transition={{
              duration: reducedMotion ? 0 : 0.3
            }} className="space-y-4 sm:space-y-6">
                  <div className="text-center mb-3 sm:mb-6">
                    <h3 className="font-display text-xl uppercase tracking-wide text-foreground">What are you interested in?</h3>
                    <p className="text-muted-foreground text-base mt-2">Select all that apply. These choices express your interest; they do not confirm attendance or a partnership.</p>
                  </div>

                  <FormField control={form.control} name="engagementTypes" render={() => <FormItem>
                        <div className="grid grid-cols-1 gap-3">
                          {engagementOptions.filter(option => option.id !== "notifications").map(option => <FormField key={option.id} control={form.control} name="engagementTypes" render={({
                    field
                  }) => <FormItem className="flex items-center space-x-3 space-y-0 p-3 rounded-lg border border-input hover:border-primary transition-colors cursor-pointer">
                                  <RegistrationControl>
                                    <Checkbox checked={field.value?.includes(option.id)} onCheckedChange={checked => {
                        const newValue = checked ? [...(field.value || []), option.id] : field.value?.filter(val => val !== option.id) || [];
                        field.onChange(newValue);
                      }} />
                                  </RegistrationControl>
                                  <FormLabel className="font-normal cursor-pointer flex-1 text-foreground">
                                    {option.label}
                                  </FormLabel>
                                </FormItem>} />)}
                        </div>
                        <FormMessage />
                      </FormItem>} />
                </motion.div>}

              {/* Stage 4: GDPR Consent & Submit */}
              {currentStage === 4 && <motion.div key="stage4" custom={4} variants={slideVariants} initial="enter" animate="center" exit="exit" transition={{
              duration: reducedMotion ? 0 : 0.3
            }} className="space-y-4 sm:space-y-6">
                  <div className="text-center mb-3 sm:mb-6">
                    <h3 className="font-display text-xl uppercase tracking-wide text-foreground">{usesEnquiryNotice ? "Privacy notice" : "Privacy and consent"}</h3>
                  </div>


                  <div className="p-4 bg-muted/50 rounded-lg text-base text-muted-foreground leading-relaxed">
                    <p>
                      {usesEnquiryNotice
                        ? eventUpdatesOnly ? "Your email choice is optional. Read our " : "We use your details to review your request and contact you about it. Read our "
                        : <>{eventUpdatesOnly ? "We use your details to record your request for emails announcing new Media Collective events." : "We use the details you provide to handle your enquiry and any relevant event follow-up."} Contact information is not automatically shared with all partners. Any sharing remains subject to explicit consent and our Privacy Policy. You can withdraw your consent at any time by contacting us. For full details, please review our{" "}</>}
                      <a href="/privacy-policy" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary">Privacy Policy<span className="sr-only"> (opens in a new tab)</span></a>.
                    </p>
                  </div>

                  {!usesEnquiryNotice && <FormField control={form.control} name="gdprConsent" render={({
                field
              }) => <FormItem className="flex items-start space-x-3 space-y-0">
                        <RegistrationControl>
                          <Checkbox checked={field.value} onCheckedChange={field.onChange} />
                        </RegistrationControl>
                        <div className="space-y-1 leading-none">
                          <FormLabel className="text-foreground">
                            {eventUpdatesOnly ? EVENT_UPDATES_CONSENT_TEXT : "I consent to the processing of my personal data to handle this enquiry, as described above."}
                          </FormLabel>
                          <FormMessage />
                        </div>
                      </FormItem>} />}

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
                </motion.div>}
            </AnimatePresence>

            {currentStage === 4 && !captchaReady && <div className="space-y-2">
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
            {/* Navigation Buttons */}
            <div className="flex justify-between gap-2 pt-4 border-t border-border">
              {currentStage > 1 ? <Button type="button" disabled={isSubmitting} variant="ghost" onClick={prevStage} className="gap-2">
                  <ChevronLeft className="w-4 h-4" />
                  Previous
                </Button> : <div />}

              {currentStage < 4 ? <Button key="next" type="button" onClick={nextStage} className="gap-2 bg-primary text-primary-foreground hover:bg-primary/90">
                  Next
                  <ChevronRight className="w-4 h-4" />
                </Button> : <Button key="submit" type="submit" ref={button => {
              if (button && !button.disabled && recoveryFocus.current === "submit") {
                recoveryFocus.current = null;
                button.focus();
              }
            }} disabled={isSubmitting || !captchaReady} className="h-auto min-h-10 whitespace-normal gap-2 bg-primary text-primary-foreground hover:bg-primary/90">
                  {isSubmitting ? submissionPhase === "verifying" ? "Verifying…" : "Sending…" : eventUpdatesOnly ? usesSupabaseEventEnquiries ? "Save email choice" : "Subscribe to event updates" : attendanceOnly ? "Request an invitation" : "Submit enquiry"}
                </Button>}
            </div>
            </fieldset>
            {submissionPhase === "verifying" && <Button type="button" variant="ghost" onClick={cancelVerification}>Cancel verification</Button>}
          </form>
        </Form>
        </>}
      </DialogContent>
    </Dialog>;
};
export default EventRegistrationForm;
