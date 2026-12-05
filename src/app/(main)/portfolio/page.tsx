"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { portfolioService, PortfolioItem } from "@/lib/portfolioService";
import FreeAnalysis from "@/components/dashboard/FreeAnalysis";
import SupportNewsletter from "@/components/dashboard/SupportNewsletter";

export default function PortfolioPage() {
  const [portfolios, setPortfolios] = useState<PortfolioItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const limit = 9;

  useEffect(() => {
    const fetchPortfolios = async () => {
      try {
        setIsLoading(true);
        const res: any = await portfolioService.getPortfolios(page, limit);
        const list = Array.isArray(res)
          ? res
          : Array.isArray(res?.data)
          ? res.data
          : res?.data?.portfolios || [];
        setPortfolios(list);
        const totalP =
          res?.pagination?.totalPages ||
          res?.data?.totalPages ||
          res?.totalPages ||
          1;
        setTotalPages(totalP);
        setError(null);
      } catch (err) {
        console.error("Failed to fetch portfolios:", err);
        setError("Failed to load portfolio items. Please try again later.");
      } finally {
        setIsLoading(false);
      }
    };

    fetchPortfolios();
  }, [page]);

  const getPaginationItems = (current: number, total: number) => {
    if (total <= 5) {
      return Array.from({ length: total }, (_, i) => i + 1);
    }
    const items: (number | string)[] = [];
    if (current <= 3) {
      items.push(1, 2, 3, "...", total);
    } else if (current >= total - 2) {
      items.push(1, "...", total - 2, total - 1, total);
    } else {
      items.push(1, "...", current, "...", total);
    }
    return items;
  };

  return (
    <div className="bg-[#F3F4F6] min-h-screen flex flex-col font-sans w-full max-w-full overflow-x-hidden pb-8 md:pb-12">
      {/* Hero Banner (Figma: #0D1939, height 167px, H1 48px Bold, line-height 62.4px, tracking -2.16px) */}
      <div className="bg-[#0D1939] text-white w-full h-[167px] flex items-center">
        <div className="w-full max-w-[1420px] mx-auto px-4 sm:px-6 2xl:px-0">
          <h1 className="text-[32px] sm:text-[40px] md:text-[48px] leading-[1.3] md:leading-[62.4px] font-bold text-white tracking-[-2.16px]">
            Portfolio
          </h1>
        </div>
      </div>

      {/* Main Content */}
      <main className="flex-grow w-full max-w-[1420px] mx-auto px-4 sm:px-6 2xl:px-0">
        {/* Breadcrumb (Figma: Layout / Resource type - 1420 Fill x 65 Fixed) */}
        <nav className="w-full h-[65px] flex items-center text-[12px] leading-[19.2px] tracking-[0px] font-normal">
          <Link href="/" className="text-[#4B40F5] hover:underline">
            Home
          </Link>
          <span className="w-[12.33px] text-center text-[#B0B4BD] select-none">/</span>
          <span className="text-[#747984]">Portfolio</span>
        </nav>

        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div
                key={idx}
                className="bg-white rounded-[8px] border border-slate-200/80 overflow-hidden animate-pulse"
              >
                <div className="h-[240px] bg-slate-200" />
                <div className="p-4 space-y-2">
                  <div className="h-5 bg-slate-200 rounded w-2/3" />
                  <div className="h-4 bg-slate-100 rounded w-1/2" />
                </div>
              </div>
            ))}
          </div>
        ) : error ? (
          <div className="bg-white rounded-[8px] border border-slate-200/80 p-12 text-center">
            <p className="text-red-500 text-sm font-medium mb-4">{error}</p>
            <button
              onClick={() => setPage(1)}
              className="px-5 py-2 rounded-lg bg-[#4B40F5] text-white text-sm font-semibold hover:bg-[#3a30d9] transition-colors cursor-pointer"
            >
              Retry
            </button>
          </div>
        ) : portfolios.length === 0 ? (
          <div className="bg-white rounded-[8px] border border-slate-200/80 p-14 text-center">
            <h2 className="text-xl font-bold text-[#0D1939] mb-2">No Portfolio Items Yet</h2>
            <p className="text-sm text-[#747984]">
              Check back soon to explore our latest client projects.
            </p>
          </div>
        ) : (
          <>
            {/* Figma: Frame 11 (1420px, vertical gap 25px) & Frame 9 (horizontal gap 20px, 3 x 460px = 1380 + 40 = 1420px) */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-[20px] gap-y-[25px] w-full">
              {portfolios.map((item) => (
                <Link
                  key={item._id}
                  href={`/portfolio/${item.slug || item._id}`}
                  className="group bg-white rounded-[8px] border border-[#E5E7EB] p-[13px] lg:h-[379px] shadow-xs hover:shadow-md transition-all flex flex-col justify-between"
                >
                  {/* Figma: Rectangle 1558 - 435px x 283px, Top 13px, Left 13px, Radius 7px */}
                  <div className="w-full h-[220px] lg:h-[283px] bg-slate-100 rounded-[7px] overflow-hidden">
                    {item.image ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={item.image}
                        alt={item.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-[#0D1939]/5 to-[#4B40F5]/10 text-[#4B40F5]/40 text-sm font-medium">
                        No Image
                      </div>
                    )}
                  </div>

                  <div className="pt-3">
                    {/* Figma: H2 - Inter 700, 17px, line-height 22.1px, letter-spacing -0.43px, #34383F */}
                    <h2 className="text-[17px] font-bold leading-[22.1px] tracking-[-0.43px] text-[#34383F] group-hover:text-[#4B40F5] transition-colors line-clamp-1">
                      {item.title}
                    </h2>
                    {/* Figma: li - Inter 400, 15px, line-height 24px, #5E6572 */}
                    {item.location && (
                      <p className="text-[15px] font-normal leading-[24px] tracking-[0px] text-[#5E6572] mt-0.5 line-clamp-1">
                        • {item.location}
                      </p>
                    )}
                  </div>
                </Link>
              ))}
            </div>

            {/* Figma: Pagination - 1417px x 104px, padding 10px, gap 20px, circle 64x64px (radius 100px), chevron 24x24px */}
            {totalPages > 1 && (
              <div className="w-full max-w-[1417px] mx-auto min-h-[104px] p-[10px] flex items-center justify-center gap-[8px] sm:gap-[20px] mt-4">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="w-[44px] h-[44px] sm:w-[64px] sm:h-[64px] rounded-[100px] flex items-center justify-center text-[#4B40F5] hover:bg-white/70 disabled:text-[#858896] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
                  aria-label="Previous page"
                >
                  <svg className="w-[24px] h-[24px]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M15 19l-7-7 7-7" />
                  </svg>
                </button>

                {getPaginationItems(page, totalPages).map((item, idx) =>
                  item === "..." ? (
                    <span
                      key={`dots-${idx}`}
                      className="w-[36px] h-[36px] sm:w-[64px] sm:h-[64px] flex items-center justify-center text-[14px] text-[#747984] select-none"
                    >
                      ...
                    </span>
                  ) : (
                    <button
                      type="button"
                      key={`page-${item}`}
                      onClick={() => setPage(Number(item))}
                      className={`w-[36px] h-[36px] sm:w-[64px] sm:h-[64px] rounded-[8px] flex items-center justify-center text-[14px] transition-colors cursor-pointer ${
                        page === item
                          ? "text-[#4B40F5] font-bold"
                          : "text-[#5E6572] hover:text-[#4B40F5] font-normal"
                      }`}
                    >
                      {item}
                    </button>
                  )
                )}

                <button
                  type="button"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="w-[44px] h-[44px] sm:w-[64px] sm:h-[64px] rounded-[100px] flex items-center justify-center text-[#4B40F5] hover:bg-white/70 disabled:text-[#858896] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
                  aria-label="Next page"
                >
                  <svg className="w-[24px] h-[24px]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M9 5l7 7-7 7" />
                  </svg>
                </button>
              </div>
            )}

            {/* Figma: Layout / topic-strip - 1420px x 111px outer, topic-strip 1420px x 91.39px inner, border-top 1px #DFE1E8 */}
            <div className="w-full lg:h-[111px] flex items-start">
              <div className="w-full lg:h-[91.39px] border-t border-[#DFE1E8] py-4 lg:py-0 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <p className="max-w-[311.98px] text-[13px] font-normal leading-[20.8px] tracking-[0px] text-[#747984]">
                  <span className="text-[#34383F] font-semibold block">
                    Looking for a little direction?
                  </span>
                  <span>Our user guides make your next step a simple one.</span>
                </p>
                <Link
                  href="/blog?type=user_guide"
                  className="inline-flex items-center justify-end gap-[6px] w-auto sm:w-[148.2px] h-[22px] text-[13px] leading-[20.8px] font-semibold text-[#4B40F5] hover:underline shrink-0"
                >
                  <span>Explore user guides</span>
                  <svg
                    className="w-[9.33px] h-[6.67px]"
                    viewBox="0 0 10 7"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <path
                      d="M0.5 3.5H9M9 3.5L6.2 0.7M9 3.5L6.2 6.3"
                      stroke="#4B40F5"
                      strokeWidth="1.13"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </Link>
              </div>
            </div>
          </>
        )}
      </main>

      {/* Free Analysis Section */}
      <FreeAnalysis />

      {/* Support & Newsletter Section */}
      <SupportNewsletter gridClassName="mt-0 md:mt-12" />
    </div>
  );
}
