"use client";

import React, { useState, useEffect, use } from "react";
import Link from "next/link";
import { portfolioService, PortfolioItem } from "@/lib/portfolioService";
import SupportNewsletter from "@/components/dashboard/SupportNewsletter";

export default function PortfolioDetailPage({
  params: paramsPromise,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = use(paramsPromise);
  const [portfolio, setPortfolio] = useState<PortfolioItem | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lightboxImage, setLightboxImage] = useState<string | null>(null);

  useEffect(() => {
    const fetchDetail = async () => {
      try {
        setIsLoading(true);
        const res: any = await portfolioService.getPortfolioBySlug(slug);
        const data = res?.data || res;
        if (data && data.title) {
          setPortfolio(data);
          setError(null);
        } else {
          setError("Portfolio item not found.");
        }
      } catch (err) {
        console.error("Failed to fetch portfolio detail:", err);
        setError("Portfolio item not found.");
      } finally {
        setIsLoading(false);
      }
    };

    fetchDetail();
  }, [slug]);

  return (
    <div className="bg-[#F3F4F6] min-h-screen flex flex-col font-sans w-full max-w-full overflow-x-hidden pb-8 md:pb-12">
      {/* Hero Banner (Figma: #0D1939, height 167px, H1 Portfolio 48px Bold, line-height 62.4px, tracking -2.16px) */}
      <div className="bg-[#0D1939] text-white w-full h-[167px] flex items-center">
        <div className="w-full max-w-[1420px] mx-auto px-4 sm:px-6 2xl:px-0">
          <h1 className="text-[32px] sm:text-[40px] md:text-[48px] leading-[1.3] md:leading-[62.4px] font-bold text-white tracking-[-2.16px]">
            Portfolio
          </h1>
        </div>
      </div>

      {/* Main Content */}
      <main className="flex-grow w-full max-w-[1420px] mx-auto px-4 sm:px-6 2xl:px-0">
        {/* Breadcrumb (Figma: Layout / breadcrumb - 1420 Fill x 44.2 Fixed, inner breadcrumb 1420 Fill x 19.2 Fixed) */}
        <div className="w-full h-[44.2px] flex items-center">
          <nav className="w-full h-[19.2px] flex items-center text-[12px] leading-[19.2px] tracking-[0px] font-normal">
            <Link href="/" className="text-[#4B40F5] hover:underline pr-[2px]">
              Home
            </Link>
            <span className="w-[12.33px] text-center text-[#B0B4BD] select-none">/</span>
            <Link href="/portfolio" className="text-[#4B40F5] hover:underline pr-[2px]">
              Portfolio
            </Link>
            <span className="w-[12.33px] text-center text-[#B0B4BD] select-none">/</span>
            <span className="text-[#747984] truncate max-w-[260px]">
              {portfolio?.title || "Portfolio Details"}
            </span>
          </nav>
        </div>

        {isLoading ? (
          <div className="space-y-6 animate-pulse pt-2">
            <div className="h-9 bg-slate-200 rounded w-1/3" />
            <div className="h-4 bg-slate-200 rounded w-1/5" />
            <div className="border-t border-[#DFE1E8] pt-5 space-y-3">
              <div className="h-4 bg-slate-200 rounded w-full" />
              <div className="h-4 bg-slate-200 rounded w-5/6" />
              <div className="h-4 bg-slate-200 rounded w-4/6" />
            </div>
            <div className="h-[460px] bg-slate-200 rounded-[8px]" />
          </div>
        ) : error || !portfolio ? (
          <div className="bg-white rounded-[8px] border border-[#E5E7EB] p-12 text-center mt-4">
            <p className="text-slate-700 font-semibold mb-4">{error || "Not found"}</p>
            <Link
              href="/portfolio"
              className="inline-block px-5 py-2.5 rounded-lg bg-[#4B40F5] text-white text-sm font-semibold hover:bg-[#3a30d9]"
            >
              Back to Portfolio
            </Link>
          </div>
        ) : (
          <div>
            {/* Figma: Frame 14 (pb 25px, gap 5px) + Line 1 (1420px x 1px #DFE1E8) */}
            <div className="border-b border-[#DFE1E8] pb-[25px] flex flex-col gap-[5px]">
              {/* Figma: H1 - Inter 700, 42px, line-height 51.24px, letter-spacing -1.47px, #34383F */}
              <h2 className="text-[28px] sm:text-[36px] lg:text-[42px] font-bold leading-tight lg:leading-[51.24px] tracking-[-1.47px] text-[#34383F]">
                {portfolio.title}
              </h2>
              {/* Figma: lead - Inter 400, 18px, line-height 31.45px, #5E6572 */}
              {portfolio.location && (
                <p className="text-[16px] lg:text-[18px] font-normal leading-[31.45px] tracking-[0px] text-[#5E6572]">
                  {portfolio.location}
                </p>
              )}
            </div>

            {/* Figma: Group 2899 / lead - Top 19px, Inter 400, 17px, line-height 31.45px, #5E6572 */}
            <div
              className="mt-[19px] mb-[25px] max-w-none text-[15px] sm:text-[17px] font-normal leading-[31.45px] tracking-[0px] text-[#5E6572] [&_h1]:text-2xl [&_h1]:font-bold [&_h1]:text-[#34383F] [&_h1]:mb-3 [&_h2]:text-xl [&_h2]:font-semibold [&_h2]:text-[#34383F] [&_h2]:mb-2 [&_p]:mb-5 [&_p:last-child]:mb-0 [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5 [&_img]:rounded-[8px]"
              dangerouslySetInnerHTML={{ __html: portfolio.description }}
            />

            {/* Primary Portfolio Image (Figma: Rectangle 2 - 1420px x 584px, radius 9px) */}
            {portfolio.image && (
              <div className="w-full h-[260px] sm:h-[400px] lg:h-[584px] rounded-[9px] overflow-hidden bg-slate-100 shadow-xs mb-[24px]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={portfolio.image}
                  alt={portfolio.title}
                  className="w-full h-full object-cover"
                />
              </div>
            )}

            {/* Figma: note blocks - 1420px x 72px, bg #EBE9FC, border-left 3px #4B40F5, py 10px, pl 26px */}
            {(() => {
              const rawServices = portfolio.websiteServices?.trim() || "";
              const looksLikeDomain =
                !portfolio.website?.trim() &&
                /^(https?:\/\/)?[a-z0-9.-]+\.[a-z]{2,}(\/\S*)?$/i.test(rawServices);
              const displayWebsite = portfolio.website?.trim() || (looksLikeDomain ? rawServices : "");
              const displayServices = looksLikeDomain ? "" : rawServices;

              if (!displayWebsite && !displayServices) return null;

              return (
                <div className="flex flex-col gap-[16px] mb-[24px]">
                  {displayWebsite && (
                    <div className="w-full min-h-[72px] bg-[#EBE9FC] border-l-[3px] border-[#4B40F5] py-[10px] pl-[26px] pr-4 flex flex-col justify-center">
                      <strong className="text-[13px] font-bold leading-[24.7px] tracking-[0px] text-[#34383F] block">
                        Website
                      </strong>
                      <a
                        href={
                          displayWebsite.startsWith("http")
                            ? displayWebsite
                            : `https://${displayWebsite}`
                        }
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[13px] font-normal leading-[24.7px] tracking-[0px] text-[#626875] underline hover:text-[#4B40F5] w-fit"
                      >
                        {displayWebsite.replace(/^https?:\/\//, "")}
                      </a>
                    </div>
                  )}

                  {displayServices && (
                    <div className="w-full min-h-[72px] bg-[#EBE9FC] border-l-[3px] border-[#4B40F5] py-[10px] pl-[26px] pr-4 flex flex-col justify-center">
                      <strong className="text-[13px] font-bold leading-[24.7px] tracking-[0px] text-[#34383F] block">
                        Services
                      </strong>
                      <p className="text-[13px] font-normal leading-[24.7px] tracking-[0px] text-[#626875]">
                        {displayServices}
                      </p>
                    </div>
                  )}
                </div>
              );
            })()}

            {/* Related Images Gallery (Figma: Frame 17 - 1420px, gap-x 20px, gap-y 25px; Group 2898 - 460px x 379px) */}
            {Array.isArray(portfolio.relatedImages) && portfolio.relatedImages.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-[20px] gap-y-[25px]">
                  {portfolio.relatedImages.map((imgUrl, idx) => (
                    <button
                      key={`${imgUrl}-${idx}`}
                      type="button"
                      onClick={() => setLightboxImage(imgUrl)}
                      className="group bg-white rounded-[8px] border border-[#E5E7EB] p-[13px] h-[260px] lg:h-[379px] overflow-hidden shadow-xs hover:shadow-md transition-all cursor-pointer"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={imgUrl}
                        alt={`${portfolio.title} gallery ${idx + 1}`}
                        className="w-full h-full object-cover rounded-[7px] group-hover:scale-105 transition-transform duration-300"
                      />
                    </button>
                  ))}
                </div>
            )}
          </div>
        )}
      </main>

      {/* Lightbox Modal */}
      {lightboxImage && (
        <div
          className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4"
          onClick={() => setLightboxImage(null)}
        >
          <div className="relative max-w-5xl w-full" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              onClick={() => setLightboxImage(null)}
              className="absolute -top-10 right-0 text-white text-sm font-semibold hover:underline cursor-pointer"
            >
              Close ✕
            </button>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={lightboxImage}
              alt="Portfolio preview"
              className="w-full max-h-[82vh] object-contain rounded-[8px]"
            />
          </div>
        </div>
      )}

      {/* Support & Newsletter Section */}
      <SupportNewsletter gridClassName="mt-6 md:mt-8" />
    </div>
  );
}
