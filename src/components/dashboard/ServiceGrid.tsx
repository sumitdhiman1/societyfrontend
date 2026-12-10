"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { packagesService } from "@/lib/packagesService";

export default function ServiceGrid() {
  const [categories, setCategories] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const res = await packagesService.listCategories({
          page: 1,
          limit: 100,
        });
        if (res?.data) {
          const data = Array.isArray(res.data)
            ? res.data
            : res.data.categories || [];
          setCategories(data.filter((c: any) => c.showOnHomepage));
        }
      } catch (error) {
        console.error("Failed to fetch services:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchCategories();
  }, []);

  return (
    <section
      className="w-full py-[40px] flex flex-col gap-[32px] font-sans"
      style={{ fontFamily: "var(--font-inter), sans-serif" }}
    >
      {/* Header Row (Figma: Section header - 44px, justify-between) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <h2 className="text-[24px] sm:text-[36px] font-bold leading-none text-[#141A2E] tracking-[0px]">
          Everything online, one team
        </h2>
        <Link
          href="/dashboard/new-project/packages"
          className="hidden sm:inline-block text-[16px] font-semibold leading-none text-[#3F3BD6] underline hover:opacity-80 shrink-0"
        >
          Browse all packages
        </Link>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-[20px]">
          {["s1", "s2", "s3", "s4", "s5", "s6"].map((key) => (
            <div
              key={key}
              className="bg-white rounded-[9px] p-[24px] min-h-[103px] shadow-xs animate-pulse space-y-2.5"
            >
              <div className="h-5 bg-gray-200 rounded w-1/2" />
              <div className="h-4 bg-gray-100 rounded w-3/4" />
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-[20px]">
          {categories.map((category) => (
            <Link
              key={category._id}
              href={`/dashboard/new-project/packages?categorycode=${(category.categorycode || category.slug).toUpperCase()}`}
              prefetch={false}
              className="bg-white rounded-[9px] p-[24px] min-h-[103px] shadow-xs hover:shadow-md transition-all group cursor-pointer flex flex-col justify-center gap-[8px]"
            >
              <h3 className="text-[20px] font-bold leading-none text-[#141A2E] group-hover:text-[#3F3BD6] transition-colors">
                {category.name}
              </h3>
              {category.description && (
                <p className="text-[16px] font-normal leading-[1.45] text-[#535B70]">
                  {category.description}
                </p>
              )}
            </Link>
          ))}
        </div>
      )}

      {/* Mobile Bottom Link (Figma mobile: 14px SemiBold Underline Center) */}
      <div className="sm:hidden text-center">
        <Link
          href="/dashboard/new-project/packages"
          className="text-[14px] font-semibold leading-none text-[#3F3BD6] underline hover:opacity-80"
        >
          Browse all packages
        </Link>
      </div>
    </section>
  );
}
