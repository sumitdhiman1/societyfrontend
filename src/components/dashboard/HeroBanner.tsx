"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import HttpClient from "@/lib/HttpClient";
import { requestAnalysisService, savePendingAnalysisId } from "@/lib/requestAnalysisService";
import { authService } from "@/lib/authService";
import StatusPopup from "@/components/common/StatusPopup";
import Turnstile, { TurnstileRef } from "@/components/common/Turnstile";

interface HeroData {
  ratingScore: string;
  ratingLabel: string;
  title: string;
  subtitle: string;
  websiteLabel: string;
  websitePlaceholder: string;
  emailLabel: string;
  emailPlaceholder: string;
  buttonText: string;
  trustNotes: string;
  cardTitle: string;
  cardItems: string[];
  cardFooterText: string;
  guaranteeTitle: string;
  guaranteeText: string;
}

const DEFAULT_HERO: HeroData = {
  ratingScore: "5.0",
  ratingLabel: "from 50+ Google reviews",
  title: "Websites and marketing that pay for themselves.",
  subtitle:
    "Branding, websites, SEO, AI visibility and ads from one team in Tallinn and West Palm Beach. Start with a free, in-depth analysis of your website.",
  websiteLabel: "Your website",
  websitePlaceholder: "yourbusiness.com",
  emailLabel: "Your email",
  emailPlaceholder: "you@yourbusiness.com",
  buttonText: "Get my free analysis",
  trustNotes: "Free · Custom review by humans · 30+ pages · Delivered within 5 days · No obligation",
  cardTitle: "YOUR FREE ANALYSIS COVERS",
  cardItems: [
    "Brand and design",
    "User experience and functionality",
    "Google search rankings (SEO)",
    "AI search visibility",
    "Speed and tech stack",
    "Recommended next steps",
  ],
  cardFooterText:
    "Made by our team, not just an automated scan. Also available: a free second opinion on another agency's work.",
  guaranteeTitle: "Risk-free growth",
  guaranteeText:
    "On 6+ month plans, if our work doesn't pay for itself, you get your money back or we keep working for free until it does.",
};

const httpClient = new HttpClient();

export default function HeroBanner() {
  const [hero, setHero] = useState<HeroData>(DEFAULT_HERO);
  const [website, setWebsite] = useState("");
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<{
    type: "success" | "error";
    title: string;
    message: string;
  } | null>(null);

  const turnstileRef = useRef<TurnstileRef>(null);
  const tokenRef = useRef<string | null>(null);

  const handleTurnstileVerify = useCallback((token: string) => {
    tokenRef.current = token;
  }, []);

  const handleTurnstileExpire = useCallback(() => {
    tokenRef.current = null;
  }, []);

  const handleTurnstileError = useCallback(() => {
    tokenRef.current = null;
  }, []);

  useEffect(() => {
    const fetchHero = async () => {
      try {
        const res: any = await httpClient.get("/pages/home");
        const data = res?.data?.hero || res?.hero;
        if (data) {
          setHero((prev) => ({
            ratingScore: data.ratingScore || prev.ratingScore,
            ratingLabel: data.ratingLabel || prev.ratingLabel,
            title: data.title || prev.title,
            subtitle: data.subtitle || prev.subtitle,
            websiteLabel: data.websiteLabel || prev.websiteLabel,
            websitePlaceholder: data.websitePlaceholder || prev.websitePlaceholder,
            emailLabel: data.emailLabel || prev.emailLabel,
            emailPlaceholder: data.emailPlaceholder || prev.emailPlaceholder,
            buttonText: data.buttonText || prev.buttonText,
            trustNotes: data.trustNotes || prev.trustNotes,
            cardTitle: data.cardTitle || prev.cardTitle,
            cardItems:
              Array.isArray(data.cardItems) && data.cardItems.length > 0
                ? data.cardItems
                : prev.cardItems,
            cardFooterText: data.cardFooterText || prev.cardFooterText,
            guaranteeTitle: data.guaranteeTitle || prev.guaranteeTitle,
            guaranteeText: data.guaranteeText || prev.guaranteeText,
          }));
        }
      } catch (err) {
        console.error("Failed to fetch home hero section:", err);
      }
    };
    fetchHero();
  }, []);

  useEffect(() => {
    const syncUserEmail = () => {
      const user = authService.getUser();
      if (user?.email) {
        setEmail(user.email);
      }
    };
    syncUserEmail();
    window.addEventListener("auth:login", syncUserEmail);
    const handleLogout = () => setEmail("");
    window.addEventListener("auth:logout", handleLogout);
    return () => {
      window.removeEventListener("auth:login", syncUserEmail);
      window.removeEventListener("auth:logout", handleLogout);
    };
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedWebsite = website.trim();
    const trimmedEmail = email.trim();

    if (!trimmedWebsite || !trimmedEmail) return;

    const urlPattern = /^(https?:\/\/)?([\da-z\.-]+)\.([a-z\.]{2,6})([\/\w \.-]*)*\/?$/i;
    if (!urlPattern.test(trimmedWebsite)) {
      setStatus({
        type: "error",
        title: "Invalid Website URL",
        message: "Please enter a valid website domain or URL (e.g., yourbusiness.com).",
      });
      return;
    }

    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailPattern.test(trimmedEmail)) {
      setStatus({
        type: "error",
        title: "Invalid Email",
        message: "Please enter a valid email address.",
      });
      return;
    }

    setLoading(true);
    try {
      let activeToken = tokenRef.current || turnstileRef.current?.getResponse();
      if (!activeToken) {
        try {
          turnstileRef.current?.execute();
        } catch {
          /* ignore */
        }
        for (let i = 0; i < 100; i++) {
          await new Promise((resolve) => setTimeout(resolve, 100));
          activeToken = tokenRef.current || turnstileRef.current?.getResponse();
          if (activeToken) break;
        }
      }

      if (!activeToken) {
        throw new Error(
          "Security verification could not complete. Please refresh the page and try again."
        );
      }

      const user = authService.getUser();
      let clientName: string | undefined;
      let clientId: string | undefined;
      let phoneNumber: string | undefined;
      let companyName: string | undefined;

      if (user) {
        const computedName = (
          user.fullName || `${user.firstName || ""} ${user.lastName || ""}`
        ).trim();
        if (computedName && !["unknown", "prospect", "client"].includes(computedName.toLowerCase())) {
          clientName = computedName;
        }
        clientId = user.id || user._id;
        phoneNumber = user.phoneNumber || undefined;
        companyName = user.companyName || undefined;
      }

      const res: any = await requestAnalysisService.submitRequest({
        email: trimmedEmail,
        websiteUrl: trimmedWebsite,
        clientName,
        fullName: clientName,
        clientId,
        phoneNumber,
        companyName,
        turnstileToken: activeToken,
      });

      if (res.statusCode === 201 || res.isSuccessful) {
        if (res.data?._id || res.data?.id) {
          savePendingAnalysisId(res.data._id || res.data.id);
        }
        setStatus({
          type: "success",
          title: "Request Received",
          message: "We've received your request and will email you the analysis soon!",
        });
        setWebsite("");
        const currentUser = authService.getUser();
        setEmail(currentUser?.email || "");
        tokenRef.current = null;
        turnstileRef.current?.reset();
      } else {
        setStatus({
          type: "error",
          title: "Submission Failed",
          message: res.message || "Something went wrong. Please try again later.",
        });
        tokenRef.current = null;
        turnstileRef.current?.reset();
      }
    } catch (error: any) {
      console.error("Error submitting hero analysis request:", error);
      setStatus({
        type: "error",
        title: "Submission Failed",
        message:
          error?.response?.data?.message ||
          error?.message ||
          "An unexpected error occurred. Please try again.",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="w-full relative">
      <StatusPopup
        isOpen={!!status}
        onClose={() => setStatus(null)}
        type={status?.type || "success"}
        title={status?.title || ""}
        message={status?.message || ""}
      />

      <Turnstile
        ref={turnstileRef}
        size="invisible"
        onVerify={handleTurnstileVerify}
        onExpire={handleTurnstileExpire}
        onError={handleTurnstileError}
      />

      {/* Dark Navy Hero Background (aligned to Navbar & HomeClient container: max-w-[1536px] lg:pl-[54px] lg:pr-[62px]) */}
      <div className="w-full bg-[#0E1A3A] text-white">
        <div className="max-w-[1536px] w-full mx-auto px-5 md:px-8 lg:pl-[54px] lg:pr-[62px] pt-[27px] lg:pt-[56px] pb-14 lg:pb-[100px] flex flex-col lg:flex-row items-start lg:items-center justify-between gap-7 lg:gap-[48px]">
          {/* Left Column: Hero Copy (Figma: 752px desktop, 336px mobile) */}
          <div className="w-full lg:max-w-[752px] flex flex-col gap-[12px] sm:gap-[20px]">
            {/* Rating Row (Figma mobile: 12px, desktop: 14px) */}
            <div className="flex items-center gap-2 sm:gap-2.5 flex-wrap">
              <div className="flex items-center gap-[3px]" aria-label="5 out of 5 stars">
                {Array.from({ length: 5 }).map((_, i) => (
                  <svg
                    key={i}
                    className="w-4 h-4 text-[#F5A623]"
                    viewBox="0 0 20 20"
                    fill="currentColor"
                  >
                    <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                  </svg>
                ))}
              </div>
              <p className="text-[12px] sm:text-[14px] leading-none">
                <span className="font-extrabold text-white">{hero.ratingScore}</span>{" "}
                <span className="font-medium text-[#D6DAE8]">{hero.ratingLabel}</span>
              </p>
            </div>

            {/* H1 (Figma mobile: 22px ExtraBold lh 28.6px ls -0.55px; desktop: 52px lh 108% ls -1px) */}
            <h1 className="text-[22px] sm:text-[42px] lg:text-[52px] font-extrabold leading-[1.3] lg:leading-[1.08] tracking-[-0.55px] lg:tracking-[-1px] text-white">
              {hero.title}
            </h1>

            {/* Subtitle (Figma mobile: 13px 150%; desktop: 19px 150% #D6DAE8) */}
            <p className="text-[13px] sm:text-[18px] lg:text-[19px] font-normal leading-[1.5] text-[#D6DAE8]">
              {hero.subtitle}
            </p>

            {/* Analysis Form (Figma mobile: h 46px r 5px border #D7D5EA 13px; desktop: h 52px r 8px 16px) */}
            <form onSubmit={handleSubmit} className="space-y-3 sm:space-y-4 pt-1">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-[10px]">
                <div className="flex flex-col gap-[6px]">
                  <label className="hidden sm:block text-[13px] font-medium leading-none text-[#D6DAE8]">
                    {hero.websiteLabel}
                  </label>
                  <input
                    type="text"
                    required
                    suppressHydrationWarning
                    value={website}
                    onChange={(e) => setWebsite(e.target.value)}
                    placeholder={hero.websitePlaceholder}
                    className="w-full h-[46px] sm:h-[52px] px-[14px] rounded-[5px] sm:rounded-[8px] border border-[#D7D5EA] sm:border-0 bg-white text-[#0E1A3A] placeholder:text-[#757575] sm:placeholder:text-[#6B7280] text-[13px] sm:text-[16px] leading-none outline-none focus:ring-2 focus:ring-[#4B47E6]"
                  />
                </div>
                <div className="flex flex-col gap-[6px]">
                  <label className="hidden sm:block text-[13px] font-medium leading-none text-[#D6DAE8]">
                    {hero.emailLabel}
                  </label>
                  <input
                    type="email"
                    required
                    suppressHydrationWarning
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder={hero.emailPlaceholder}
                    className="w-full h-[46px] sm:h-[52px] px-[14px] rounded-[5px] sm:rounded-[8px] border border-[#D7D5EA] sm:border-0 bg-white text-[#0E1A3A] placeholder:text-[#757575] sm:placeholder:text-[#6B7280] text-[13px] sm:text-[16px] leading-none outline-none focus:ring-2 focus:ring-[#4B47E6]"
                  />
                </div>
              </div>

              <div>
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full sm:w-auto h-[46px] sm:h-[52px] px-[24px] rounded-[8px] bg-[#4B47E6] hover:bg-[#3c38d1] text-white font-semibold sm:font-bold text-[14px] sm:text-[16px] leading-none transition-colors cursor-pointer disabled:opacity-60 inline-flex items-center justify-center"
                >
                  {loading ? (
                    <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                  ) : (
                    hero.buttonText
                  )}
                </button>
              </div>
            </form>

            {/* Trust Notes (Figma mobile: 10px lh 16px center #73718B; desktop: 14px lh 100% left #B9BFD3) */}
            {hero.trustNotes && (
              <p className="text-[10px] sm:text-[14px] font-normal leading-[16px] sm:leading-none text-center sm:text-left text-[#73718B] sm:text-[#B9BFD3] max-w-[295px] sm:max-w-none mx-auto sm:mx-0">
                {hero.trustNotes}
              </p>
            )}
          </div>

          {/* Right Column: Analysis card (Figma mobile: r 7px, 14px items, 12px footer #535B70; desktop: 400px, r 9px, p 28px, gap 14px) */}
          <div className="w-full lg:w-[400px] shrink-0 bg-white rounded-[7px] sm:rounded-[9px] p-[28px] flex flex-col gap-[14px] text-[#141A2E] shadow-xl">
            <h2 className="text-[12px] font-bold leading-none uppercase tracking-[1.5px] text-[#3F3BD6]">
              {hero.cardTitle}
            </h2>

            <ul className="space-y-3 pb-4 border-b border-[#E5E7EB]">
              {hero.cardItems.map((item, idx) => (
                <li
                  key={idx}
                  className="flex items-center gap-2.5 text-[14px] sm:text-[16px] font-normal leading-none text-[#141A2E]"
                >
                  <svg
                    className="w-4 h-4 text-[#3F3BD6] shrink-0"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={2.3}
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                  </svg>
                  <span>{item}</span>
                </li>
              ))}
            </ul>

            <p className="text-[12px] sm:text-[12.5px] leading-[1.45] sm:leading-[1.5] text-[#535B70] sm:text-[#747984]">
              {hero.cardFooterText}
            </p>
          </div>
        </div>
      </div>

      {/* Bottom Overlapping Guarantee Banner (Figma mobile: r 7px, gap 10px, 18px/14px lh 152%; desktop: r 9px, gap 32px, 22px/16px) */}
      {(hero.guaranteeTitle || hero.guaranteeText) && (
        <div className="max-w-[1536px] w-full mx-auto px-5 md:px-8 lg:pl-[54px] lg:pr-[62px] -mt-[39px] relative z-10">
          <div className="min-h-[79px] bg-white rounded-[7px] sm:rounded-[9px] border-2 border-[#4B47E6] px-[28px] py-[24px] shadow-sm flex flex-col sm:flex-row sm:items-center gap-[10px] sm:gap-[32px]">
            <span className="text-[18px] sm:text-[22px] font-bold leading-none text-[#141A2E] shrink-0">
              {hero.guaranteeTitle}
            </span>
            <p className="text-[14px] sm:text-[16px] font-normal leading-[1.52] sm:leading-[1.5] text-[#2A3149]">
              {hero.guaranteeText}
            </p>
          </div>
        </div>
      )}
    </section>
  );
}
