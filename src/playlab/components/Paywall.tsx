import { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { usePlayLab } from '../app/PlayLabContext';
import { ACTIVITIES, getActivity } from '../data/activities';
import { isValidOptionalEmail, parsePhone } from '../lib/contact';
import type { CreditDecision } from '../lib/credits';
import { unitsLabel } from '../lib/credits';
import { DEFAULT_PLAN_ID, PAYMENT_METHODS_LABEL, PLANS, findPlan } from '../lib/pricing';
import { springs } from '../motion/variants';
import { startCheckout } from '../services/paymentService';
import type { ActivityId } from '../types/learning';
import { Button } from './Button';
import { Companion } from './Companion';
import { Icon } from './Icon';
import { Illustration } from '../illustrations/Illustration';

interface PaywallProps {
  /** the activity the child was heading into (or finishing) when the trial ended */
  activityId: ActivityId;
  decision: CreditDecision;
  /** the purchase went through (or the demo unlock was used): remember it on this device */
  onUnlock: (grant: { planId?: string; orderId?: string }) => void;
  /** carry on with the lesson the child was previewing */
  onResume: () => void;
  onClose: () => void;
}

function makeQuestion(): { text: string; answer: number } {
  const a = 3 + Math.floor(Math.random() * 6);
  const b = 2 + Math.floor(Math.random() * 5);
  return { text: `${a} + ${b}`, answer: a + b };
}

type Step = 'plans' | 'contact' | 'paying';

/**
 * The end-of-trial wall. A grown-up chooses a plan, answers the sum, gives a phone number (and optionally an email), and pays through
 * Cashfree's checkout. The wall never decides a payment worked: the server does (services/paymentService.ts). It is shown over the
 * blurred lesson teaser (components/TrialPreviewGate), so it is semi-transparent.
 */
export function Paywall({ activityId, decision, onUnlock, onResume, onClose }: PaywallProps) {
  const { reducedMotion, audio, learner } = usePlayLab();
  const dialogRef = useRef<HTMLDivElement>(null);
  const answerRef = useRef<HTMLInputElement>(null);
  const phoneRef = useRef<HTMLInputElement>(null);
  const alive = useRef(true);
  const [question] = useState(makeQuestion);
  const [typed, setTyped] = useState('');
  const [wrong, setWrong] = useState(false);
  const [selected, setSelected] = useState<string>(DEFAULT_PLAN_ID);
  const [step, setStep] = useState<Step>('plans');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [fieldError, setFieldError] = useState<'phone' | 'email' | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const activity = getActivity(activityId);
  const plan = findPlan(selected) ?? PLANS[0]!;
  const freeNames = useMemo(() => ACTIVITIES.filter((a) => a.id !== 'alphabet').map((a) => a.title), []);

  useEffect(() => {
    dialogRef.current?.focus({ preventScroll: true });
    return () => {
      alive.current = false;
    };
  }, []);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      // Cashfree's own window handles Escape while a payment is open: the wall stays put until it comes back
      if (e.key === 'Escape' && step !== 'paying') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose, step]);
  useEffect(() => {
    if (step === 'contact') phoneRef.current?.focus();
  }, [step]);

  /** the grown-up question is passed: on to the contact details */
  const passGate = () => {
    if (Number.parseInt(typed.trim(), 10) === question.answer) {
      audio.sfx('pop');
      setStep('contact');
      return;
    }
    setWrong(true);
    setTyped('');
    answerRef.current?.focus();
  };

  const pay = async () => {
    const digits = parsePhone(phone);
    if (!digits) {
      setFieldError('phone');
      phoneRef.current?.focus();
      return;
    }
    if (!isValidOptionalEmail(email)) {
      setFieldError('email');
      return;
    }
    setFieldError(null);
    setNotice(null);
    setStep('paying');
    const result = await startCheckout({ planId: plan.id, phone: digits, email: email.trim() || undefined, learnerId: learner?.id });
    if (!alive.current) return;
    if (result.status === 'paid' || result.status === 'demo') {
      audio.sfx('celebrate');
      onUnlock({ planId: result.planId, orderId: result.status === 'paid' ? result.orderId : undefined });
      onResume();
      return;
    }
    setStep('contact');
    setNotice(result.status === 'cancelled' ? 'The payment was not completed, so you have not been charged. You can try again.' : result.message);
  };

  const paying = step === 'paying';

  return (
    <div className="fixed inset-0 z-[70] flex items-start justify-center overflow-y-auto bg-ink/70 p-3 backdrop-blur-sm sm:p-6" role="presentation">
      <motion.div
        ref={dialogRef} tabIndex={-1} role="dialog" aria-modal="true"
        aria-labelledby="pl-paywall-title" aria-describedby="pl-paywall-child" data-paywall="" data-step={step}
        initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 24, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }} transition={springs.bouncy}
        className="pl-board my-auto max-h-[calc(100dvh-1.5rem)] w-full max-w-4xl overflow-y-auto rounded-[2.2rem] p-4 text-center outline-none sm:max-h-[calc(100dvh-3rem)] sm:p-6"
      >
        <div className="grid gap-5 sm:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] sm:items-start">
          <div>
            <div className="flex items-start justify-between gap-3">
              <span className="pl-gem grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-sun-500 text-ink"><Icon name="star" size={28} filled /></span>
              <button type="button" onClick={onClose} disabled={paying} aria-label="Close and go back to playing" className="grid h-11 w-11 shrink-0 place-items-center rounded-full border-2 border-ink/30 bg-white text-ink shadow-sm hover:bg-cream-50 disabled:opacity-50"><Icon name="close" size={20} /></button>
            </div>
            <h2 id="pl-paywall-title" className="mt-2 font-display text-3xl font-bold leading-tight text-ink">Free trial complete!</h2>
            <p id="pl-paywall-child" className="mt-2 text-lg text-ink-soft">
              You finished {unitsLabel(decision.used, decision.noun)} and were about to start <strong>{activity.title}</strong>. Your progress is saved; a grown-up can unlock everything and carry on right here.
            </p>
            <ul className="mt-4 grid grid-cols-2 gap-3" aria-hidden="true">
              {(['phonics', 'word-builder', 'sentences', 'matching'] as ActivityId[]).map((id) => {
                const a = getActivity(id);
                return <li key={id} className="pl-paper flex flex-col items-center gap-1 rounded-[1.4rem] p-2"><Illustration name={a.illustration} className="h-12 w-12 opacity-60" /><span className="text-xs font-semibold text-ink-soft">{a.title}</span></li>;
              })}
            </ul>
            <div className="mt-4 flex items-center justify-center gap-2"><Companion mood="think" className="h-12 w-12" /><p className="max-w-[18rem] text-sm text-ink-soft">Pip will keep your stars and stickers safe.</p></div>
          </div>

          <div>
            <div className="rounded-[1.6rem] bg-white/90 p-4 text-left shadow-soft">
              {step === 'plans' ? (
                <>
                  <p className="font-display text-lg font-semibold text-ink">Choose a plan</p>
                  <div className="mt-3 grid gap-2" role="group" aria-label="Plans">
                    {PLANS.map((p) => (
                      <button key={p.id} type="button" aria-pressed={selected === p.id} onClick={() => setSelected(p.id)} className={`rounded-2xl border-2 p-3 text-left ${selected === p.id ? 'border-brand-600 bg-brand-50' : 'border-brand-100 bg-white'}`}>
                        <span className="flex flex-wrap items-center justify-between gap-x-2 font-display font-semibold text-ink">
                          <span>{p.name}</span>
                          <span>{p.price} <span className="text-sm font-normal">{p.period}</span></span>
                        </span>
                        {p.badge ? <span className="mt-1 inline-block rounded-full bg-sun-100 px-2 py-0.5 text-xs font-bold text-sun-700">{p.badge}</span> : null}
                        <span className="mt-1 block text-sm text-ink-soft">{p.billing}. {p.blurb}</span>
                      </button>
                    ))}
                  </div>
                  <p className="mt-3 text-center text-xs font-semibold text-ink-soft" data-payment-methods="">{PAYMENT_METHODS_LABEL}</p>

                  <p className="mt-4 font-display text-base font-semibold text-ink">Grown-ups: continue to payment</p>
                  <p className="mt-1 text-sm text-ink-soft">To continue, answer this quick question to show you’re a grown-up.</p>
                  <label htmlFor="pl-paywall-answer" className="mt-3 block font-display text-base font-semibold text-ink">What is {question.text}?</label>
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <input id="pl-paywall-answer" ref={answerRef} value={typed} onChange={(e) => { setTyped(e.target.value); setWrong(false); }} onKeyDown={(e) => { if (e.key === 'Enter') passGate(); }} inputMode="numeric" autoComplete="off" aria-invalid={wrong} aria-describedby={wrong ? 'pl-paywall-error' : undefined} className="min-h-[3rem] w-24 rounded-2xl border-[3px] border-brand-200 bg-white px-3 text-center font-display text-lg text-ink outline-none focus:border-brand-500" />
                    <Button variant="primary" accent="brand" onClick={passGate} disabled={typed.trim() === ''}>Continue to payment</Button>
                  </div>
                  {wrong ? <p id="pl-paywall-error" role="alert" className="mt-2 text-sm font-semibold text-coral-700">That’s not quite right. Try the sum again.</p> : null}
                </>
              ) : (
                <form onSubmit={(e) => { e.preventDefault(); void pay(); }} noValidate>
                  <p className="font-display text-lg font-semibold text-ink">{plan.name}: {plan.price} <span className="text-sm font-normal">{plan.period}</span></p>
                  <p className="mt-1 text-sm text-ink-soft">{plan.billing}. Pay safely with Cashfree.</p>
                  <p className="mt-3 text-sm text-ink-soft">We use your mobile number to send the payment receipt and to confirm the payment. PlayLab does not keep it.</p>

                  <label htmlFor="pl-paywall-phone" className="mt-3 block font-display text-base font-semibold text-ink">Parent’s mobile number</label>
                  <input id="pl-paywall-phone" ref={phoneRef} type="tel" inputMode="tel" autoComplete="tel-national" value={phone} disabled={paying} onChange={(e) => { setPhone(e.target.value); setFieldError(null); }} aria-invalid={fieldError === 'phone'} aria-describedby={fieldError === 'phone' ? 'pl-paywall-contact-error' : undefined} placeholder="98765 43210" className="mt-1 min-h-[3rem] w-full rounded-2xl border-[3px] border-brand-200 bg-white px-3 font-display text-lg text-ink outline-none focus:border-brand-500" />

                  <label htmlFor="pl-paywall-email" className="mt-3 block font-display text-base font-semibold text-ink">Parent’s email <span className="text-sm font-normal text-ink-soft">(optional)</span></label>
                  <input id="pl-paywall-email" type="email" inputMode="email" autoComplete="email" value={email} disabled={paying} onChange={(e) => { setEmail(e.target.value); setFieldError(null); }} aria-invalid={fieldError === 'email'} aria-describedby={fieldError === 'email' ? 'pl-paywall-contact-error' : undefined} className="mt-1 min-h-[3rem] w-full rounded-2xl border-[3px] border-brand-200 bg-white px-3 font-display text-lg text-ink outline-none focus:border-brand-500" />

                  {fieldError ? <p id="pl-paywall-contact-error" role="alert" className="mt-2 text-sm font-semibold text-coral-700">{fieldError === 'phone' ? 'Please enter a 10-digit mobile number.' : 'That email does not look right. Check it, or leave it empty.'}</p> : null}
                  {notice ? <p role="alert" className="mt-2 text-sm font-semibold text-coral-700">{notice}</p> : null}
                  {paying ? <p role="status" className="mt-2 text-sm font-semibold text-ink-soft">Opening the secure payment window…</p> : null}

                  <div className="mt-4 flex flex-wrap items-center gap-2">
                    <Button type="submit" variant="primary" accent="brand" disabled={paying}>Pay {plan.price} securely</Button>
                    <Button variant="ghost" accent="brand" icon="arrow-left" disabled={paying} onClick={() => { setStep('plans'); setNotice(null); setFieldError(null); }}>Change plan</Button>
                  </div>
                  <p className="mt-3 text-xs font-semibold text-ink-soft">{PAYMENT_METHODS_LABEL}</p>
                </form>
              )}
            </div>
            <div className="mt-4 flex flex-wrap items-center justify-center gap-3"><Button variant="secondary" accent="brand" icon="arrow-left" onClick={onClose} disabled={paying}>Not now, go to activities</Button></div>
          </div>
        </div>
        <span className="sr-only">Always free to play: Letter Playground and Discover sounds. Available with a plan: {freeNames.join(', ')}</span>
      </motion.div>
    </div>
  );
}
