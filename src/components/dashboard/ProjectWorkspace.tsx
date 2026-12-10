"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { authService } from "@/lib/authService";
import { projectService } from "@/lib/projectService";

interface WorkspaceCounts {
  active: number;
  paused: number;
  completed: number;
  canceled: number;
}

export default function ProjectWorkspace() {
  const [counts, setCounts] = useState<WorkspaceCounts>({
    active: 0,
    paused: 0,
    completed: 0,
    canceled: 0,
  });

  useEffect(() => {
    const fetchStats = async () => {
      if (!authService.isAuthenticated()) return;
      try {
        const res = await projectService.getDashboardStats();
        if (res?.data?.counts) {
          setCounts({
            active: res.data.counts.active ?? 0,
            paused: res.data.counts.paused ?? 0,
            completed: res.data.counts.completed ?? 0,
            canceled: res.data.counts.canceled ?? 0,
          });
        }
      } catch (error) {
        // Keep 0 fallback if unauthenticated or request fails
      }
    };

    fetchStats();
  }, []);

  const statItems = [
    { label: "Active", value: counts.active, href: "/dashboard/my-projects?tab=active" },
    { label: "Paused", value: counts.paused, href: "/dashboard/my-projects?tab=paused" },
    { label: "Completed", value: counts.completed, href: "/dashboard/my-projects?tab=completed" },
    { label: "Canceled", value: counts.canceled, href: "/dashboard/my-projects?tab=canceled" },
  ];

  return (
    <section
      className="w-full py-[40px] flex flex-col gap-[32px] font-sans"
      style={{ fontFamily: "var(--font-inter), sans-serif" }}
    >
      <div className="w-full bg-white rounded-[9px] p-[24px] sm:p-[36px] flex flex-col gap-[24px]">
        {/* Workspace Header */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-[24px]">
          <div className="max-w-[692px] flex flex-col gap-2">
            <h2 className="text-[24px] sm:text-[30px] font-bold leading-none tracking-[0px] text-[#141A2E]">
              Your project workspace
            </h2>
            <p className="text-[16px] font-normal leading-[1.5] tracking-[0px] text-[#535B70]">
              Follow every project, talk to your project manager, see monthly reports and pay invoices in one place. 24/7 support included.
            </p>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-[12px] shrink-0">
            <Link
              href="/dashboard/new-project"
              className="w-full sm:w-auto h-[48px] px-[24px] rounded-[8px] bg-[#4B47E6] hover:bg-[#3D39D5] text-white text-[16px] font-bold leading-none inline-flex items-center justify-center transition-colors whitespace-nowrap"
            >
              Start a new project
            </Link>
            <Link
              href="/calculator"
              className="w-full sm:w-auto h-[48px] px-[20px] rounded-[8px] border border-[#4B47E6] bg-white hover:bg-[#F5F5FF] text-[#3F3BD6] text-[16px] font-semibold leading-none inline-flex items-center justify-center transition-colors whitespace-nowrap"
            >
              Build your own quote
            </Link>
          </div>
        </div>

        {/* Stat Boxes Row */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-[12px]">
          {statItems.map((stat) => (
            <Link
              key={stat.label}
              href={stat.href}
              className="rounded-[10px] border border-[#E3E6EE] p-[18px] min-h-[91px] flex flex-col justify-center gap-[6px] hover:border-[#4B47E6]/40 transition-colors"
            >
              <span className="text-[14px] font-normal leading-none tracking-[0px] text-[#535B70]">
                {stat.label}
              </span>
              <span className="text-[28px] font-extrabold leading-none tracking-[0px] text-[#141A2E]">
                {stat.value}
              </span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
