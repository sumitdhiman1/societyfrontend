"use client";

import React, { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import UserWelcome from "@/components/dashboard/UserWelcome";
import PromoCarousel from "@/components/dashboard/PromoCarousel";
import OldServiceGrid from "@/components/dashboard/OldServiceGrid";
import ProjectTabs from "@/components/dashboard/ProjectTabs";
import FreeAnalysis from "@/components/dashboard/FreeAnalysis";
import HeroBanner from "@/components/dashboard/HeroBanner";
import HowWeWork from "@/components/dashboard/HowWeWork";
import ServiceGrid from "@/components/dashboard/ServiceGrid";
import ResultsDelivered from "@/components/dashboard/ResultsDelivered";
import ReviewsSection from "@/components/dashboard/ReviewsSection";
import ProjectWorkspace from "@/components/dashboard/ProjectWorkspace";
import SupportNewsletter from "@/components/dashboard/SupportNewsletter";
import RequestAnalysis from "@/components/dashboard/RequestAnalysis";

function DashboardContent() {
  const searchParams = useSearchParams();
  const hasQueryParam = Array.from(searchParams.keys()).length > 0;

  if (hasQueryParam) {
    return (
      <div className="w-full flex-grow">
        {/* Dynamic Hero Banner */}
        <HeroBanner />

        {/* Dynamic How We Work */}
        <HowWeWork />

        <div className="max-w-[1536px] w-full mx-auto px-4 md:px-8 lg:pl-[54px] lg:pr-[62px]">
          {/* Services Grid */}
          <div>
            <ServiceGrid />
          </div>

          {/* Results We've Delivered */}
          <div>
            <ResultsDelivered />
          </div>

          {/* Google Reviews / Testimonials */}
          <div>
            <ReviewsSection />
          </div>

          {/* Projects Section */}
          <div>
            <ProjectWorkspace />
          </div>
        </div>

        {/* Support & Newsletter Section */}
        <SupportNewsletter className="pt-[40px] pb-[80px]" gridClassName="mt-0" />

        {/* Request Analysis Popup */}
        <RequestAnalysis />
      </div>
    );
  }

  return (
    <div className="w-full flex-grow pb-8 md:pb-12">
      <div className="max-w-[1536px] w-full mx-auto px-4 md:px-8 lg:pl-[54px] lg:pr-[62px]">
        {/* Hero / Top Section */}
        <div className="flex flex-col lg:flex-row gap-6 md:gap-8 pt-6 md:pt-6 lg:pt-[32px]">
          <div className="w-full lg:w-[408px] shrink-0">
            <UserWelcome />
          </div>
          <div className="flex-1 min-w-0">
            <PromoCarousel />
          </div>
        </div>

        {/* Services Grid */}
        <div className="mt-8 md:mt-12">
          <OldServiceGrid />
        </div>

        {/* Projects Section */}
        <div className="mt-8 md:mt-12">
          <ProjectTabs />
        </div>
      </div>

      {/* Free Analysis Section */}
      <FreeAnalysis />

      {/* Support & Newsletter Section */}
      <SupportNewsletter gridClassName="mt-0 md:mt-12" />

      {/* Request Analysis Popup */}
      <RequestAnalysis />
    </div>
  );
}

export default function HomeClient() {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <DashboardContent />
    </Suspense>
  );
}
