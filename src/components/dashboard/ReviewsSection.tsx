"use client";

import React, { useState, useEffect } from "react";
import HttpClient from "@/lib/HttpClient";

const httpClient = new HttpClient();

interface ReviewItem {
  name: string;
  stars: number;
  text: string;
}

const DEFAULT_REVIEWS: ReviewItem[] = [
  {
    name: "Terje van Schaik, Greenspeed USA",
    stars: 5,
    text: "They helped our company's online store get more traffic. More customers are coming from Google. So the SEO plan they created worked!",
  },
  {
    name: "House of OM",
    stars: 5,
    text: "So honest, direct and result-oriented. They don't only bring you results, but actually educate you and show how to make your business thrive.",
  },
  {
    name: "Top Removals Victoria",
    stars: 5,
    text: "Would definitely recommend, the SEO optimization work Society Web Solutions did for my company actually showed results!",
  },
];

const VISIBLE_COUNT = 3;

export default function ReviewsSection() {
  const [items, setItems] = useState<ReviewItem[]>(DEFAULT_REVIEWS);
  const [index, setIndex] = useState(0);

  useEffect(() => {
    const loadTestimonials = async () => {
      try {
        const res = await httpClient.get<any>("/testimonials");
        const list = Array.isArray(res?.data)
          ? res.data
          : Array.isArray(res)
          ? res
          : [];

        if (list.length > 0) {
          const mapped: ReviewItem[] = list.map((t: any) => {
            const rawName = (t.name || "").trim();
            const rawCompany = (t.company || "").trim();
            let displayName = "Client Review";
            if (rawName && rawCompany) {
              displayName = rawName.toLowerCase().includes(rawCompany.toLowerCase())
                ? rawName
                : `${rawName}, ${rawCompany}`;
            } else if (rawName || rawCompany) {
              displayName = rawName || rawCompany;
            }

            return {
              name: displayName,
              stars: Math.min(5, Math.max(1, Number(t.rating) || 5)),
              text: (t.content || "").trim().replace(/^["“”]+|["“”]+$/g, ""),
            };
          });
          setItems(mapped);
        }
      } catch (err) {
        // Fallback to default reviews
      }
    };

    loadTestimonials();
  }, []);

  const maxIndex = Math.max(0, items.length - VISIBLE_COUNT);
  const prev = () => setIndex((i) => Math.max(0, i - 1));
  const next = () => setIndex((i) => Math.min(maxIndex, i + 1));

  const visibleCards = items.slice(index, index + VISIBLE_COUNT);
  const canPrev = index > 0;
  const canNext = index < maxIndex;

  return (
    <section
      className="w-full py-[40px] flex flex-col gap-[32px] font-sans"
      style={{ fontFamily: "var(--font-inter), sans-serif" }}
    >
      {/* Header Row */}
      <div className="flex items-center justify-between gap-4">
        <h2 className="text-[24px] sm:text-[36px] font-bold leading-none text-[#141A2E] tracking-[0px]">
          5.0 from 50+ Google reviews
        </h2>

        <div className="hidden md:flex items-center gap-[8px] shrink-0">
          <button
            type="button"
            onClick={prev}
            disabled={!canPrev}
            aria-label="Previous reviews"
            className={`w-[32px] h-[32px] rounded-full border flex items-center justify-center transition-colors ${
              canPrev
                ? "border-[#141A2E] text-[#141A2E] hover:bg-[#141A2E] hover:text-white cursor-pointer"
                : "border-[#C5C8D4] text-[#C5C8D4] cursor-not-allowed"
            }`}
          >
            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M15 18l-6-6 6-6" />
            </svg>
          </button>
          <button
            type="button"
            onClick={next}
            disabled={!canNext}
            aria-label="Next reviews"
            className={`w-[32px] h-[32px] rounded-full border flex items-center justify-center transition-colors ${
              canNext
                ? "border-[#141A2E] text-[#141A2E] hover:bg-[#141A2E] hover:text-white cursor-pointer"
                : "border-[#C5C8D4] text-[#C5C8D4] cursor-not-allowed"
            }`}
          >
            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M9 18l6-6-6-6" />
            </svg>
          </button>
        </div>
      </div>

      {/* Reviews Grid (3 columns) */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-[20px]">
        {visibleCards.map((review, i) => (
          <div
            key={`${index}-${i}`}
            className={`bg-white rounded-[9px] p-[28px] min-h-[217px] flex-col justify-between gap-[14px] ${
              i === 1 ? "hidden md:flex" : i === 2 ? "hidden lg:flex" : "flex"
            }`}
          >
            <div className="flex flex-col gap-[14px]">
              {/* Rating Stars */}
              <div className="flex items-center gap-[3px] h-[16px]" aria-label={`${review.stars} out of 5 stars`}>
                {Array.from({ length: review.stars }).map((_, starIdx) => (
                  <svg
                    key={starIdx}
                    className="w-[16px] h-[16px] text-[#F5B027] fill-current"
                    viewBox="0 0 20 20"
                    aria-hidden="true"
                  >
                    <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                  </svg>
                ))}
              </div>

              {/* Quote */}
              <p className="text-[16px] font-normal leading-[1.55] tracking-[0px] text-[#141A2E]">
                &ldquo;{review.text}&rdquo;
              </p>
            </div>

            {/* Name */}
            <p className="text-[14px] font-semibold leading-none tracking-[0px] text-[#535B70]">
              {review.name}
            </p>
          </div>
        ))}
      </div>

      {/* Mobile Bottom Pagination Arrows */}
      <div className="flex md:hidden items-center justify-center gap-[10px]">
        <button
          type="button"
          onClick={prev}
          disabled={!canPrev}
          aria-label="Previous reviews"
          className={`w-[32px] h-[32px] rounded-full border flex items-center justify-center transition-colors ${
            canPrev
              ? "border-[#141A2E] text-[#141A2E] hover:bg-[#141A2E] hover:text-white cursor-pointer"
              : "border-[#C5C8D4] text-[#C5C8D4] cursor-not-allowed"
          }`}
        >
          <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M15 18l-6-6 6-6" />
          </svg>
        </button>
        <button
          type="button"
          onClick={next}
          disabled={!canNext}
          aria-label="Next reviews"
          className={`w-[32px] h-[32px] rounded-full border flex items-center justify-center transition-colors ${
            canNext
              ? "border-[#141A2E] text-[#141A2E] hover:bg-[#141A2E] hover:text-white cursor-pointer"
              : "border-[#C5C8D4] text-[#C5C8D4] cursor-not-allowed"
          }`}
        >
          <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M9 18l6-6-6-6" />
          </svg>
        </button>
      </div>
    </section>
  );
}
