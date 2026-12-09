"use client";

import React, { useState, useEffect } from "react";
import HttpClient from "@/lib/HttpClient";

interface HowWeWorkStep {
  label: string;
  title: string;
  description: string;
}

interface HowWeWorkData {
  heading: string;
  steps: HowWeWorkStep[];
}

const DEFAULT_HOW_WE_WORK: HowWeWorkData = {
  heading: "How we work",
  steps: [
    {
      label: "STEP 1",
      title: "Free analysis",
      description:
        "We review your website, rankings and AI visibility and show you exactly what's holding it back.",
    },
    {
      label: "STEP 2",
      title: "Fix or build",
      description:
        "We fix what matters most, or build a new website that's set up for marketing from day one.",
    },
    {
      label: "STEP 3",
      title: "Grow every month",
      description:
        "SEO, AI visibility, ads and outreach that bring in leads, with monthly reports in your client portal.",
    },
  ],
};

const httpClient = new HttpClient();

export default function HowWeWork() {
  const [data, setData] = useState<HowWeWorkData>(DEFAULT_HOW_WE_WORK);

  useEffect(() => {
    const fetchHowWeWork = async () => {
      try {
        const res: any = await httpClient.get("/pages/home");
        const hw = res?.data?.howWeWork || res?.howWeWork;
        if (hw) {
          setData((prev) => ({
            heading: hw.heading || prev.heading,
            steps: Array.isArray(hw.steps) && hw.steps.length > 0 ? hw.steps : prev.steps,
          }));
        }
      } catch (err) {
        console.error("Failed to fetch How We Work section:", err);
      }
    };
    fetchHowWeWork();
  }, []);

  return (
    <section className="max-w-[1536px] w-full mx-auto px-4 md:px-8 lg:pl-[54px] lg:pr-[62px] py-[40px] flex flex-col gap-[32px]">
      <h2 className="text-[28px] sm:text-[36px] font-bold leading-none text-[#141A2E] tracking-[0px]">
        {data.heading}
      </h2>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-[20px]">
        {data.steps.map((step, idx) => (
          <div
            key={idx}
            className="bg-white rounded-[9px] p-[28px] shadow-xs flex flex-col gap-[10px]"
          >
            <span className="text-[14px] font-bold leading-none uppercase text-[#3F3BD6]">
              {step.label}
            </span>
            <h3 className="text-[20px] font-bold leading-none text-[#141A2E]">
              {step.title}
            </h3>
            <p className="text-[16px] font-normal leading-[1.5] text-[#535B70]">
              {step.description}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}
