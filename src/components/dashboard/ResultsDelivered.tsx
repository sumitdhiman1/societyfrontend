"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import HttpClient from "@/lib/HttpClient";

interface ResultItem {
  metric: string;
  description: string;
  linkText: string;
  linkUrl: string;
  theme: "dark" | "light";
  span: "wide" | "narrow" | "half" | "full";
}

interface ResultsData {
  heading: string;
  ctaText: string;
  ctaLink: string;
  items: ResultItem[];
}

const DEFAULT_RESULTS: ResultsData = {
  heading: "Results we've delivered",
  ctaText: "View all case studies",
  ctaLink: "/portfolio",
  items: [
    {
      metric: "$1M+",
      description:
        "in revenue within 6 months of launching a new B2C website for Scalisi Produce Wholesale, a client for over 3 years.",
      linkText: "Read the case study",
      linkUrl: "/portfolio",
      theme: "dark",
      span: "wide",
    },
    {
      metric: "$2M+",
      description:
        "in revenue within 6 months of launching a new B2C website for Scalisi Produce.",
      linkText: "Read the case study",
      linkUrl: "/portfolio",
      theme: "light",
      span: "narrow",
    },
    {
      metric: "$2M+",
      description:
        "There are many variations of passages of Lorem Ipsum available, but the majority have suffered alteration in some form, by injected humour, or randomised words which don't look even slightly believable.",
      linkText: "Read the case study",
      linkUrl: "/portfolio",
      theme: "light",
      span: "full",
    },
  ],
};

const httpClient = new HttpClient();

export default function ResultsDelivered() {
  const [data, setData] = useState<ResultsData>(DEFAULT_RESULTS);

  useEffect(() => {
    const fetchResults = async () => {
      try {
        const res: any = await httpClient.get("/pages/home");
        const rd = res?.data?.results || res?.results;
        if (rd) {
          setData((prev) => ({
            heading: rd.heading || prev.heading,
            ctaText: rd.ctaText || prev.ctaText,
            ctaLink: rd.ctaLink || prev.ctaLink,
            items: Array.isArray(rd.items) && rd.items.length > 0 ? rd.items : prev.items,
          }));
        }
      } catch (err) {
        console.error("Failed to fetch Results section:", err);
      }
    };
    fetchResults();
  }, []);

  const getSpanClass = (span: ResultItem["span"]) => {
    switch (span) {
      case "wide":
        return "lg:col-span-7";
      case "narrow":
        return "lg:col-span-5";
      case "full":
        return "lg:col-span-12";
      case "half":
      default:
        return "lg:col-span-6";
    }
  };

  return (
    <section
      className="w-full py-[40px] flex flex-col gap-[32px] font-sans"
      style={{ fontFamily: "var(--font-inter), sans-serif" }}
    >
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <h2 className="text-[24px] sm:text-[36px] font-bold leading-none text-[#141A2E] tracking-[0px]">
          {data.heading}
        </h2>
        {data.ctaText && (
          <Link
            href={data.ctaLink || "/portfolio"}
            className="hidden sm:inline-block text-[16px] font-semibold leading-none text-[#3F3BD6] underline hover:opacity-80 shrink-0"
          >
            {data.ctaText}
          </Link>
        )}
      </div>

      {/* Results Grid (12-column responsive layout) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-[20px]">
        {data.items.map((item, idx) => {
          const isDark = item.theme === "dark";
          return (
            <div
              key={idx}
              className={`${getSpanClass(item.span)} rounded-[9px] p-[32px] min-h-[229px] flex flex-col justify-center gap-[12px] transition-shadow ${
                isDark
                  ? "bg-[#0E1A3A] text-white"
                  : "bg-white text-[#0E1A3A] border-2 border-dashed border-[#DCD8FE]"
              }`}
            >
              <div
                className={`text-[40px] sm:text-[56px] font-extrabold leading-none tracking-[0px] ${
                  isDark ? "text-white" : "text-[#0E1A3A]"
                }`}
              >
                {item.metric}
              </div>
              <p
                className={`text-[16px] font-normal leading-[1.5] ${
                  isDark ? "text-[#D6DAE8]" : "text-[#747984]"
                }`}
              >
                {item.description}
              </p>

              {item.linkText && (
                <div>
                  <Link
                    href={item.linkUrl || "/portfolio"}
                    className={`text-[16px] font-semibold leading-none underline hover:opacity-80 ${
                      isDark ? "text-white" : "text-[#4545F0]"
                    }`}
                  >
                    {item.linkText}
                  </Link>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Mobile Bottom Link (Figma mobile: 14px SemiBold Underline Center) */}
      {data.ctaText && (
        <div className="sm:hidden text-center">
          <Link
            href={data.ctaLink || "/portfolio"}
            className="text-[14px] font-semibold leading-none text-[#3F3BD6] underline hover:opacity-80"
          >
            {data.ctaText}
          </Link>
        </div>
      )}
    </section>
  );
}
