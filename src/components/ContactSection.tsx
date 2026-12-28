import { useEffect, useRef, useState } from 'react';
import {
  Mail,
  MessageCircle,
  Send,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
} from 'lucide-react';
import {
  SUPPORTED_CURRENCIES,
  type ContactInfo,
  type ContactSubmissionInput,
  type Language,
  type SupportedCurrency,
} from '../types/portfolio';
import { UI_COPY } from '../data/i18n';
import {
  buildWhatsAppUrl,
  pickLocalized,
  sanitizeSafeUrl,
  validateContactInput,
} from '../utils/portfolioLogic';
import { submitContactInquiry } from '../lib/dataService';
import { trackEvent } from '../lib/analytics';

interface ContactSectionProps {
  contact: ContactInfo;
  lang: Language;
}

export function ContactSection({ contact, lang }: ContactSectionProps) {
  const isAr = lang === 'ar';
  const copy = UI_COPY[lang].contact;
  const nameInputRef = useRef<HTMLInputElement>(null);

  const [form, setForm] = useState<ContactSubmissionInput>({
    name: '',
    email: '',
    projectType: copy.projectTypes[0],
    budgetAmount: '',
    currency: contact.defaultCurrency || (isAr ? 'EGP' : 'USD'),
    discussBudget: false,
    deadline: '',
    referenceLinks: '',
    message: '',
  });
  const [errors, setErrors] = useState<Partial<Record<keyof ContactSubmissionInput, string>>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitResult, setSubmitResult] = useState<{
    ok: boolean;
    referenceId?: string;
    destination?: string;
    error?: string;
  } | null>(null);

  useEffect(() => {
    setForm((prev) => ({
      ...prev,
      projectType: copy.projectTypes[0],
      currency: contact.defaultCurrency || prev.currency,
    }));
    setErrors({});
  }, [lang, copy.projectTypes, contact.defaultCurrency]);

  const whatsappUrl = buildWhatsAppUrl(
    contact.whatsappNumber,
    isAr
      ? 'مرحباً سمير، شاهدت معرض أعمالك وأرغب في مناقشة مشروع.'
      : 'Hi Samir, I saw your portfolio and would love to discuss a project.'
  );

  const displayAvailability = pickLocalized(
    lang,
    contact.availabilityLabel,
    contact.availabilityLabelAr
  );
  const displayLocation = pickLocalized(lang, contact.locationLabel, contact.locationLabelAr);
  const activeSocials = contact.socials.filter((s) => Boolean(sanitizeSafeUrl(s.url)));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitResult(null);

    const validation = validateContactInput(form, lang);
    if (!validation.valid) {
      setErrors(validation.errors);
      return;
    }

    const formattedBudget = form.discussBudget
      ? isAr
        ? 'أفضل مناقشة الميزانية لاحقًا'
        : 'Prefer to discuss budget'
      : form.budgetAmount?.trim()
      ? `${form.budgetAmount.trim()} ${form.currency || 'USD'}`
      : 'Not specified';

    const submissionPayload: ContactSubmissionInput = {
      name: form.name.trim(),
      email: form.email.trim(),
      projectType: form.projectType,
      budgetRange: formattedBudget,
      budgetAmount: form.discussBudget ? '' : form.budgetAmount?.trim() || '',
      currency: form.discussBudget ? undefined : form.currency,
      discussBudget: Boolean(form.discussBudget),
      deadline: form.deadline?.trim() || '',
      referenceLinks: form.referenceLinks?.trim() || '',
      message: form.message.trim(),
    };

    setErrors({});
    setSubmitting(true);
    try {
      const result = await submitContactInquiry(submissionPayload);
      setSubmitResult(result);
      if (result.ok) {
        trackEvent('contact_form_submit', { project_type: form.projectType });
        setForm({
          name: '',
          email: '',
          projectType: copy.projectTypes[0],
          budgetAmount: '',
          currency: isAr ? 'EGP' : 'USD',
          discussBudget: false,
          deadline: '',
          referenceLinks: '',
          message: '',
        });
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section
      id="contact"
      className="relative z-10 scroll-mt-16 py-20 md:py-28 px-5 md:px-10 bg-[#070709] overflow-hidden"
    >
      <div
        aria-hidden="true"
        className="absolute inset-0 comic-halftone opacity-30 pointer-events-none"
      />
      <div className="relative z-10 mx-auto max-w-[1360px] grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-start">
        <div className="lg:col-span-5">
          <h2
            className={`font-bold text-[#F1E9D8] text-balance mb-6 ${
              isAr
                ? 'font-ar-display font-black text-[clamp(2.4rem,4.4vw,3.6rem)] leading-[1.28]'
                : 'font-display uppercase text-[clamp(2.6rem,4.6vw,4.2rem)] leading-[0.94]'
            }`}
          >
            <span
              className={`text-[#DC1E26] font-mono-tabular text-xl sm:text-2xl align-middle ${
                isAr ? 'ml-3' : 'mr-3'
              }`}
            >
              {copy.index}
            </span>{' '}
            {copy.headlineLead}{' '}
            <span className="text-[#DC1E26]">{copy.headlineAccent}</span>
          </h2>

          <p className="text-sm sm:text-base text-[#CFC5B3] leading-relaxed mb-8 max-w-[44ch]">
            {displayAvailability}. {copy.subtitleSuffix}
          </p>

          <div className="flex flex-wrap items-center gap-3 mb-10">
            <button
              type="button"
              onClick={() => {
                trackEvent('contact_click', { source: 'contact_section' });
                nameInputRef.current?.focus();
              }}
              className={`comic-btn inline-flex items-center gap-2 px-5 py-3 text-xs font-bold bg-[#DC1E26] text-[#FBF7EF] border-2 border-[#070709] hover:bg-[#EF2A33] cursor-pointer ${
                isAr ? '' : 'tracking-[0.06em] uppercase'
              }`}
            >
              <span>{copy.contactBtn}</span>
            </button>

            {whatsappUrl ? (
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => trackEvent('whatsapp_click', { source: 'contact_section' })}
                className={`inline-flex items-center gap-2 px-5 py-3 text-xs font-semibold bg-[#16A34A] text-white rounded-md hover:bg-[#15803D] transition-colors ${
                  isAr ? '' : 'tracking-[0.06em] uppercase'
                }`}
              >
                <MessageCircle className="w-4 h-4" />
                <span>{copy.whatsappBtn}</span>
              </a>
            ) : (
              <a
                href={`mailto:${contact.email}?subject=WhatsApp%20%2F%20Project%20Inquiry`}
                onClick={() => trackEvent('whatsapp_click', { source: 'contact_unconfigured' })}
                className={`inline-flex items-center gap-2 px-5 py-3 text-xs font-semibold bg-[#14532D]/55 border border-emerald-500/35 text-emerald-100 rounded-md hover:bg-[#166534]/80 transition-colors ${
                  isAr ? '' : 'tracking-[0.06em] uppercase'
                }`}
              >
                <MessageCircle className="w-4 h-4" />
                <span>{copy.whatsappBtn}</span>
              </a>
            )}

            <a
              href={`mailto:${contact.email}`}
              onClick={() => trackEvent('email_click', { source: 'contact_section' })}
              className={`inline-flex items-center gap-2 px-5 py-3 text-xs font-semibold border border-[#F1E9D8]/25 text-[#F1E9D8] bg-[#121115] rounded-md hover:border-[#DC1E26] hover:text-white transition-colors ${
                isAr ? '' : 'tracking-[0.06em] uppercase'
              }`}
            >
              <Mail className="w-4 h-4" />
              <span>{copy.emailBtn}</span>
            </a>
          </div>

          <div className="pt-6 border-t border-[#F1E9D8]/[0.1] space-y-4 text-sm">
            <div>
              <span className="text-[#8F877B] block text-xs mb-0.5">
                {copy.directEmailLabel}
              </span>
              <a
                href={`mailto:${contact.email}`}
                dir="ltr"
                className="text-[#F1E9D8] hover:text-[#DC1E26] transition-colors inline-block"
              >
                {contact.email}
              </a>
            </div>
            <div>
              <span className="text-[#8F877B] block text-xs mb-0.5">{copy.baseLabel}</span>
              <span className="text-[#CFC5B3]">{displayLocation}</span>
            </div>
            <div>
              <span className="text-[#8F877B] block text-xs mb-1.5">{copy.socialsLabel}</span>
              {activeSocials.length > 0 ? (
                <div className="flex flex-wrap items-center gap-2.5">
                  {activeSocials.map((soc) => (
                    <a
                      key={soc.label}
                      href={sanitizeSafeUrl(soc.url)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#F1E9D8] bg-[#121115] border border-[#F1E9D8]/[0.16] hover:border-[#DC1E26] hover:text-[#DC1E26] transition-colors"
                    >
                      <span>{soc.label}</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-[#8F877B]">
                  {contact.socials.map((s) => s.label).join(' · ')} — {copy.socialsPending}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Flexible Client Inquiry Form — graphic-novel back-cover panel */}
        <form
          onSubmit={handleSubmit}
          noValidate
          className="comic-panel lg:col-span-7 p-6 sm:p-8 bg-[#121115] space-y-5"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label htmlFor="contact-name" className="block text-xs font-medium text-[#E3DAC8] mb-2">
                {copy.nameLabel}
              </label>
              <input
                ref={nameInputRef}
                id="contact-name"
                type="text"
                autoComplete="name"
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                placeholder={copy.namePlaceholder}
                className="w-full px-4 py-3 text-sm bg-[#09090B] border border-[#F1E9D8]/[0.15] rounded-md text-[#F1E9D8] placeholder-[#7A7267] focus:border-[#DC1E26] focus:outline-none"
              />
              {errors.name && <p className="mt-1.5 text-xs text-rose-400">{errors.name}</p>}
            </div>

            <div>
              <label htmlFor="contact-email" className="block text-xs font-medium text-[#E3DAC8] mb-2">
                {copy.emailLabel}
              </label>
              <input
                id="contact-email"
                type="email"
                dir="ltr"
                autoComplete="email"
                value={form.email}
                onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                placeholder={copy.emailPlaceholder}
                className="w-full px-4 py-3 text-sm bg-[#09090B] border border-[#F1E9D8]/[0.15] rounded-md text-[#F1E9D8] placeholder-[#7A7267] focus:border-[#DC1E26] focus:outline-none"
              />
              {errors.email && <p className="mt-1.5 text-xs text-rose-400">{errors.email}</p>}
            </div>
          </div>

          <div>
            <label htmlFor="contact-type" className="block text-xs font-medium text-[#E3DAC8] mb-2">
              {copy.typeLabel}
            </label>
            <select
              id="contact-type"
              value={form.projectType}
              onChange={(e) => setForm((f) => ({ ...f, projectType: e.target.value }))}
              className="w-full px-4 py-3 text-sm bg-[#09090B] border border-[#F1E9D8]/[0.15] rounded-md text-[#F1E9D8] focus:border-[#DC1E26] focus:outline-none"
            >
              {copy.projectTypes.map((pt) => (
                <option key={pt} value={pt}>
                  {pt}
                </option>
              ))}
            </select>
            {errors.projectType && (
              <p className="mt-1.5 text-xs text-rose-400">{errors.projectType}</p>
            )}
          </div>

          {/* Flexible Optional Budget Block */}
          <div className="p-4 sm:p-5 rounded-md border border-[#F1E9D8]/[0.1] bg-[#0B0A0D] space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[#F1E9D8]">
                {copy.budgetSectionLabel}{' '}
                <span className="text-[#8F877B] font-normal">({copy.optionalTag})</span>
              </span>

              <label className="inline-flex items-center gap-2 text-xs text-[#E3DAC8] cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={Boolean(form.discussBudget)}
                  onChange={(e) =>
                    setForm((f) => ({
                      ...f,
                      discussBudget: e.target.checked,
                      budgetAmount: e.target.checked ? '' : f.budgetAmount,
                    }))
                  }
                  className="w-4 h-4 accent-[#DC1E26] rounded cursor-pointer"
                />
                <span>{copy.discussBudgetLabel}</span>
              </label>
            </div>

            {form.discussBudget ? (
              <p className="text-xs text-[#CFC5B3]">{copy.discussBudgetHint}</p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label
                    htmlFor="contact-currency"
                    className="block text-[11px] text-[#8F877B] mb-1.5"
                  >
                    {copy.currencyLabel}
                  </label>
                  <select
                    id="contact-currency"
                    value={form.currency}
                    onChange={(e) =>
                      setForm((f) => ({
                        ...f,
                        currency: e.target.value as SupportedCurrency,
                      }))
                    }
                    className="w-full px-3 py-2.5 text-sm bg-[#121115] border border-[#F1E9D8]/[0.15] rounded-md text-[#F1E9D8] focus:border-[#DC1E26] focus:outline-none"
                  >
                    {SUPPORTED_CURRENCIES.map((cur) => (
                      <option key={cur} value={cur}>
                        {cur}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label
                    htmlFor="contact-budget-amount"
                    className="block text-[11px] text-[#8F877B] mb-1.5"
                  >
                    {copy.budgetAmountLabel}
                  </label>
                  <input
                    id="contact-budget-amount"
                    type="text"
                    inputMode="decimal"
                    dir="ltr"
                    value={form.budgetAmount}
                    onChange={(e) => setForm((f) => ({ ...f, budgetAmount: e.target.value }))}
                    placeholder={copy.budgetAmountPlaceholder}
                    className="w-full px-3.5 py-2.5 text-sm bg-[#121115] border border-[#F1E9D8]/[0.15] rounded-md text-[#F1E9D8] placeholder-[#7A7267] focus:border-[#DC1E26] focus:outline-none"
                  />
                  {errors.budgetAmount && (
                    <p className="mt-1.5 text-xs text-rose-400">{errors.budgetAmount}</p>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Optional Deadline & Reference Links */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label htmlFor="contact-deadline" className="block text-xs font-medium text-[#E3DAC8] mb-2">
                {copy.deadlineLabel}{' '}
                <span className="text-[#8F877B] font-normal">({copy.optionalTag})</span>
              </label>
              <input
                id="contact-deadline"
                type="text"
                value={form.deadline}
                onChange={(e) => setForm((f) => ({ ...f, deadline: e.target.value }))}
                placeholder={copy.deadlinePlaceholder}
                className="w-full px-4 py-3 text-sm bg-[#09090B] border border-[#F1E9D8]/[0.15] rounded-md text-[#F1E9D8] placeholder-[#7A7267] focus:border-[#DC1E26] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="contact-references" className="block text-xs font-medium text-[#E3DAC8] mb-2">
                {copy.referenceLabel}{' '}
                <span className="text-[#8F877B] font-normal">({copy.optionalTag})</span>
              </label>
              <input
                id="contact-references"
                type="url"
                dir="ltr"
                value={form.referenceLinks}
                onChange={(e) => setForm((f) => ({ ...f, referenceLinks: e.target.value }))}
                placeholder={copy.referencePlaceholder}
                className="w-full px-4 py-3 text-sm bg-[#09090B] border border-[#F1E9D8]/[0.15] rounded-md text-[#F1E9D8] placeholder-[#7A7267] focus:border-[#DC1E26] focus:outline-none"
              />
              {errors.referenceLinks && (
                <p className="mt-1.5 text-xs text-rose-400">{errors.referenceLinks}</p>
              )}
            </div>
          </div>

          <div>
            <label htmlFor="contact-message" className="block text-xs font-medium text-[#E3DAC8] mb-2">
              {copy.messageLabel}
            </label>
            <textarea
              id="contact-message"
              rows={5}
              value={form.message}
              onChange={(e) => setForm((f) => ({ ...f, message: e.target.value }))}
              placeholder={copy.messagePlaceholder}
              className="w-full px-4 py-3 text-sm bg-[#09090B] border border-[#F1E9D8]/[0.15] rounded-md text-[#F1E9D8] placeholder-[#7A7267] focus:border-[#DC1E26] focus:outline-none resize-y"
            />
            {errors.message && <p className="mt-1.5 text-xs text-rose-400">{errors.message}</p>}
          </div>

          {submitResult?.ok && (
            <div
              role="status"
              className="p-4 rounded-md border border-emerald-500/35 bg-emerald-500/10 text-emerald-200 text-sm flex items-start gap-3"
            >
              <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5 text-emerald-400" />
              <div>
                <p className="font-medium">{copy.successTitle}</p>
                <p className="text-xs text-emerald-200/80 mt-1">
                  {copy.refLabel}{' '}
                  <span className="font-mono-tabular" dir="ltr">
                    {submitResult.referenceId}
                  </span>
                  {submitResult.destination === 'email+inbox'
                    ? copy.destEmailInbox
                    : submitResult.destination === 'formspree'
                    ? copy.destFormspree
                    : copy.destInbox}
                </p>
              </div>
            </div>
          )}

          {submitResult && !submitResult.ok && (
            <div
              role="alert"
              className="p-4 rounded-md border border-rose-500/35 bg-rose-500/10 text-rose-200 text-sm flex items-start gap-3"
            >
              <AlertCircle className="w-5 h-5 shrink-0 mt-0.5 text-rose-400" />
              <span>{submitResult.error}</span>
            </div>
          )}

          <div className="pt-2 flex flex-wrap items-center justify-between gap-4">
            <p className="text-xs text-[#8F877B] max-w-[44ch]">{copy.formNote}</p>
            <button
              type="submit"
              disabled={submitting}
              className={`comic-btn inline-flex items-center gap-2 px-7 py-3.5 text-xs font-bold bg-[#DC1E26] text-[#FBF7EF] border-2 border-[#070709] hover:bg-[#EF2A33] disabled:opacity-60 cursor-pointer ${
                isAr ? '' : 'tracking-[0.08em] uppercase'
              }`}
            >
              <Send className={`w-3.5 h-3.5 ${isAr ? '-scale-x-100' : ''}`} />
              <span>{submitting ? copy.sendingBtn : copy.sendBtn}</span>
            </button>
          </div>
        </form>
      </div>
    </section>
  );
}
