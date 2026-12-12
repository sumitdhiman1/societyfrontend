"use client";

import React, { useState, useEffect, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { blogService } from "@/lib/blogService";
import SupportNewsletter from "@/components/dashboard/SupportNewsletter";

interface BlogCategory {
  _id?: string;
  name: string;
  slug: string;
  type?: string;
}

interface Blog {
  _id: string;
  slug: string;
  title: string;
  excerpt?: string;
  content?: string;
  thumbnail?: string;
  coverImage?: string;
  featuredImage?: string;
  publishedAt?: string;
  createdAt?: string;
  author?: {
    fullName?: string;
    avatar?: string;
  };
  tags?: string[];
  type?: string;
  category?: string;
  categoryId?:
    | {
        _id?: string;
        name?: string;
        slug?: string;
      }
    | string;
}

function BlogContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const typeParam = searchParams.get("type");
  const tabParam = searchParams.get("tab") || searchParams.get("category");
  const initialType =
    typeParam === "user_guide" || tabParam === "user-guides" || tabParam === "user_guide"
      ? "user_guide"
      : "blog";

  const [activeType, setActiveType] = useState<"blog" | "user_guide">(initialType);
  const [selectedCategory, setSelectedCategory] = useState<string>("");
  const [categories, setCategories] = useState<BlogCategory[]>([]);
  const [blogs, setBlogs] = useState<Blog[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const limit = 4;

  // Sync state if URL query changes
  useEffect(() => {
    const queryType =
      typeParam === "user_guide" || tabParam === "user-guides" || tabParam === "user_guide"
        ? "user_guide"
        : "blog";
    if (queryType !== activeType) {
      setActiveType(queryType);
      setSelectedCategory("");
      setPage(1);
    }
  }, [typeParam, tabParam]);

  // Fetch categories when activeType changes
  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const extractCategories = (payload: any): BlogCategory[] => {
          if (Array.isArray(payload)) return payload;
          if (Array.isArray(payload?.data?.categories)) return payload.data.categories;
          if (Array.isArray(payload?.categories)) return payload.categories;
          if (Array.isArray(payload?.data)) return payload.data;
          if (Array.isArray(payload?.data?.data)) return payload.data.data;
          return [];
        };

        const res: any = await blogService.getCategories(activeType);
        let list = extractCategories(res);

        // Fallback to /blog-categories if /active returned empty
        if (list.length === 0) {
          const allRes: any = await blogService.getAllCategories(activeType);
          list = extractCategories(allRes).filter((c: any) => c.isActive !== false);
        }

        setCategories(list);
      } catch (err) {
        console.error("Error fetching categories:", err);
      }
    };
    fetchCategories();
  }, [activeType]);

  // Fetch blogs when page, activeType, or selectedCategory changes
  useEffect(() => {
    const fetchBlogs = async () => {
      try {
        setIsLoading(true);
        const response: any = await blogService.getBlogs(
          page,
          limit,
          selectedCategory || undefined,
          activeType
        );

        let list: Blog[] = [];
        if (Array.isArray(response)) {
          list = response;
        } else if (Array.isArray(response?.data)) {
          list = response.data;
        } else if (Array.isArray(response?.data?.data)) {
          list = response.data.data;
        } else if (Array.isArray(response?.data?.blogs)) {
          list = response.data.blogs;
        } else if (Array.isArray(response?.blogs)) {
          list = response.blogs;
        }

        // Fallback filter if API didn't partition by type
        if (list.length === 0 && !selectedCategory) {
          const fallbackRes: any = await blogService.getBlogs(page, limit);
          const raw = Array.isArray(fallbackRes)
            ? fallbackRes
            : Array.isArray(fallbackRes?.data)
            ? fallbackRes.data
            : fallbackRes?.data?.data || fallbackRes?.data?.blogs || fallbackRes?.blogs || [];

          if (Array.isArray(raw) && raw.length > 0) {
            if (activeType === "user_guide") {
              list = raw.filter(
                (b: any) =>
                  b.type === "user_guide" ||
                  b.category?.toLowerCase() === "user_guide" ||
                  b.category?.toLowerCase() === "guide" ||
                  b.category?.toLowerCase() === "user guides"
              );
            } else {
              list = raw.filter(
                (b: any) =>
                  b.type !== "user_guide" &&
                  b.category?.toLowerCase() !== "user_guide" &&
                  b.category?.toLowerCase() !== "guide" &&
                  b.category?.toLowerCase() !== "user guides"
              );
            }
          }
        }

        setBlogs(list);

        const totalP =
          response?.pagination?.totalPages ||
          response?.data?.totalPages ||
          response?.totalPages ||
          1;
        setTotalPages(totalP);
        setError(null);
      } catch (err) {
        console.error("Error fetching blogs:", err);
        setError("Failed to load blog posts. Please try again later.");
      } finally {
        setIsLoading(false);
      }
    };

    fetchBlogs();
  }, [page, activeType, selectedCategory]);

  const handleTypeChange = (type: "blog" | "user_guide") => {
    setActiveType(type);
    setSelectedCategory("");
    setPage(1);
    router.push(type === "user_guide" ? "/blog?type=user_guide" : "/blog");
  };

  const handleCategoryChange = (catSlugOrName: string) => {
    setSelectedCategory(catSlugOrName);
    setPage(1);
  };

  const formatDate = (dateStr?: string) => {
    if (!dateStr) return "26 Aug 2026";
    try {
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) return "26 Aug 2026";
      return d.toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      });
    } catch {
      return "26 Aug 2026";
    }
  };

  const calculateReadTime = (content?: string, excerpt?: string) => {
    const text = (content || excerpt || "").replace(/<[^>]*>/g, "");
    const words = text.trim().split(/\s+/).filter(Boolean).length;
    return Math.max(3, Math.ceil(words / 200));
  };

  const getCategoryName = (blog: Blog) => {
    if (typeof blog.categoryId === "object" && blog.categoryId?.name) {
      return blog.categoryId.name;
    }
    if (typeof blog.category === "string" && blog.category.trim()) {
      if (blog.category.toLowerCase() === "user_guide") return "User Guide";
      return blog.category;
    }
    return activeType === "user_guide" ? "User Guide" : "Articles";
  };

  // Use categories directly from DB blog-categories
  const displayCategories: { name: string; slug: string }[] = categories;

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

  const featuredBlog = blogs[0];
  const sideBlogs = blogs.slice(1, 4);
  const remainingBlogs = blogs.slice(4);

  return (
    <div className="bg-[#f3f4f6] min-h-screen flex flex-col font-sans w-full max-w-full overflow-x-hidden">
      {/* Hero Header / Top Row (Figma: Rectangle 1 - 1920x167px, #0D1939) */}
      <div className="bg-[#0D1939] text-white w-full h-[167px] flex items-center">
        <div className="w-full max-w-[1420px] mx-auto px-4 sm:px-6 2xl:px-0">
          <h1 className="text-[32px] sm:text-[40px] md:text-[48px] leading-[1.3] md:leading-[62.4px] font-bold text-white tracking-[-2.16px]">
            Our Blog
          </h1>
        </div>
      </div>

      {/* Main Content Area */}
      <main className="bg-[#f3f4f6] flex-grow w-full max-w-[1420px] mx-auto px-4 sm:px-6 2xl:px-0 py-0">
        {/* Navigation & Filter Tabs Bar (Figma: Total block 104px: 39px top spacing + 65px bar) */}
        <div className="w-full pt-[39px]">
          <div className="w-full min-h-[65px] border-b border-[#DFE1E8] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            {/* Left Tabs (User Guides vs Blog) */}
            <div className="flex items-center gap-[38px] h-[65px] shrink-0">
              <button
                onClick={() => handleTypeChange("user_guide")}
                className={`h-[65px] flex items-center gap-2 font-medium text-[15px] leading-[24px] tracking-[0px] transition-colors cursor-pointer relative ${
                  activeType === "user_guide"
                    ? "text-[#4B40F5]"
                    : "text-[#858896] hover:text-[#0D1939]"
                }`}
              >
                <svg className="w-[18px] h-[18px]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={1.8}
                    d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"
                  />
                </svg>
                <span>User Guides</span>
                {activeType === "user_guide" && (
                  <span className="absolute bottom-0 left-0 right-0 h-[3px] bg-[#4B40F5]" />
                )}
              </button>

              <button
                onClick={() => handleTypeChange("blog")}
                className={`h-[65px] flex items-center gap-2 font-medium text-[15px] leading-[24px] tracking-[0px] transition-colors cursor-pointer relative ${
                  activeType === "blog"
                    ? "text-[#4B40F5]"
                    : "text-[#858896] hover:text-[#0D1939]"
                }`}
              >
                <svg className="w-[18px] h-[18px]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={1.8}
                    d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z"
                  />
                </svg>
                <span>Blog</span>
                {activeType === "blog" && (
                  <span className="absolute bottom-0 left-0 right-0 h-[3px] bg-[#4B40F5]" />
                )}
              </button>
            </div>

            {/* Right Category Filter Pills (Figma: Filter articles by topic - Fill 1179.5px x 64px, pill h-[38.8px], gap 8px) */}
            <div className="flex items-center justify-end flex-wrap gap-[8px] pb-2 sm:pb-0 flex-1">
              <button
                onClick={() => handleCategoryChange("")}
                className={`h-[38.8px] px-[15px] flex items-center justify-center rounded-[5px] text-[13px] leading-[20.8px] tracking-[0px] transition-all cursor-pointer ${
                  !selectedCategory
                    ? "bg-[#FFFFFF] border border-[#DEDCFB] text-[#4B40F5] font-semibold shadow-xs"
                    : "border border-transparent text-[#858896] hover:text-[#0D1939] font-medium"
                }`}
              >
                All articles
              </button>
              {displayCategories.map((cat) => {
                const isCatActive =
                  selectedCategory.toLowerCase() === cat.slug.toLowerCase() ||
                  selectedCategory.toLowerCase() === cat.name.toLowerCase();
                return (
                  <button
                    key={cat.slug || cat.name}
                    onClick={() => handleCategoryChange(cat.slug || cat.name)}
                    className={`h-[38.8px] px-[15px] flex items-center justify-center rounded-[5px] text-[13px] leading-[20.8px] tracking-[0px] transition-all cursor-pointer ${
                      isCatActive
                        ? "bg-[#FFFFFF] border border-[#DEDCFB] text-[#4B40F5] font-semibold shadow-xs"
                        : "border border-transparent text-[#858896] hover:text-[#0D1939] font-medium"
                    }`}
                  >
                    {cat.name}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Separator spacing below navigation bar before cards (Figma: Layout / listing-top - 1420 Fill x 31 Fixed) */}
        <div className="w-full h-[31px] shrink-0" aria-hidden="true" />

        {/* Content Body */}
        {isLoading ? (
          <div className="flex justify-center items-center py-28">
            <div className="text-center">
              <div className="animate-spin rounded-full h-11 w-11 border-b-2 border-[#4B40F5] mx-auto mb-4"></div>
              <p className="text-slate-500 font-medium text-sm">
                Loading {activeType === "user_guide" ? "user guides" : "articles"}...
              </p>
            </div>
          </div>
        ) : error ? (
          <div className="flex justify-center items-center py-24 text-center">
            <div>
              <p className="text-red-500 mb-4 text-sm font-medium">{error}</p>
              <button
                onClick={() => setPage(1)}
                className="bg-[#4B40F5] hover:bg-[#3434c7] text-white px-6 py-2 rounded-lg font-semibold text-sm transition-colors cursor-pointer"
              >
                Retry
              </button>
            </div>
          </div>
        ) : blogs.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-24 text-center">
            <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mb-4">
              <svg className="w-8 h-8 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19 20H5a2 2 0 01-2-2V6a2 2 0 012-2h10a2 2 0 012 2v1m2 13a2 2 0 01-2-2V7m2 13a2 2 0 002-2V9a2 2 0 00-2-2h-2m-4-3H9M7 16h6M7 8h6v4H7V8z" />
              </svg>
            </div>
            <h2 className="text-xl font-bold text-[#0D1939] mb-2">
              {activeType === "user_guide" ? "No User Guides Yet" : "No Articles Found"}
            </h2>
            <p className="text-slate-500 text-sm max-w-sm">
              We couldn't find any articles in this section. Please check back soon or try another category.
            </p>
          </div>
        ) : (
          <>
            {/* Layout / div (Figma: 1420 Fill x 703 Fixed) */}
            <div className="grid grid-cols-1 xl:grid-cols-[734px_686px] lg:grid-cols-[minmax(0,734px)_minmax(0,686px)] w-full items-start">
              {/* Left Column (Figma: Layout / feature-card - 734px Fill x 732.29px Fixed, Padding Right 48px) */}
              {featuredBlog && (
                <div className="w-full xl:w-[734px] xl:pr-[48px] lg:pr-8">
                  <Link
                    href={`/blog/${featuredBlog.slug}`}
                    className="group block cursor-pointer"
                  >
                    {/* Featured Image (Figma: 686px x 364px, radius 8px) */}
                    <div className="relative w-full h-[240px] sm:h-[300px] lg:h-[364px] rounded-[8px] overflow-hidden bg-slate-100 shadow-sm">
                      {featuredBlog.coverImage || featuredBlog.featuredImage || featuredBlog.thumbnail ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={
                            featuredBlog.coverImage ||
                            featuredBlog.featuredImage ||
                            featuredBlog.thumbnail
                          }
                          alt={featuredBlog.title}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        />
                      ) : (
                        <div className="w-full h-full bg-gradient-to-br from-[#061234]/10 via-[#4B40F5]/10 to-slate-100 flex items-center justify-center">
                          <svg className="w-16 h-16 text-[#4B40F5]/30" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M19 20H5a2 2 0 01-2-2V6a2 2 0 012-2h10a2 2 0 012 2v1m2 13a2 2 0 01-2-2V7m2 13a2 2 0 002-2V9a2 2 0 00-2-2h-2m-4-3H9M7 16h6M7 8h6v4H7V8z" />
                          </svg>
                        </div>
                      )}
                    </div>

                    {/* Eyebrow Kicker (Figma: Layout / eyebrow - 686px x 27.6px, Inter 700, 11px, line-height 17.6px, letter-spacing 0.71px, #4B40F5) */}
                    <div className="h-[27.6px] flex items-center mt-4 sm:mt-5 mb-1.5">
                      <span className="text-[11px] font-bold leading-[17.6px] tracking-[0.71px] text-[#4B40F5] uppercase block">
                        {getCategoryName(featuredBlog)} · FEATURED ARTICLE
                      </span>
                    </div>

                    {/* Title (Figma: Layout / H2 - Fill 686px x Fixed 134.39px, Inter 700, 30px, line-height 40.8px, letter-spacing -0.9px, #34383F) */}
                    <h2 className="text-[24px] sm:text-[28px] lg:text-[30px] font-bold leading-tight lg:leading-[40.8px] tracking-[-0.9px] text-[#34383F] mb-3 group-hover:text-[#4B40F5] transition-colors">
                      {featuredBlog.title}
                    </h2>

                    {/* Excerpt (Figma: Layout / p - 610.52px x 51px, Inter 400, 14px, line-height 25.2px, #747984) */}
                    {featuredBlog.excerpt && (
                      <p className="max-w-[610.52px] text-[14px] leading-[25.2px] tracking-[0px] text-[#747984] font-normal line-clamp-2 mb-4">
                        {featuredBlog.excerpt}
                      </p>
                    )}

                    {/* Meta Info (Figma: Layout / meta - Inter 400, 12px, line-height 19.2px, #747984) */}
                    <div className="text-[12px] leading-[19.2px] tracking-[0px] text-[#747984] font-normal mb-4 flex items-center gap-1.5">
                      <span>{formatDate(featuredBlog.publishedAt || featuredBlog.createdAt)}</span>
                      <span>·</span>
                      <span>{calculateReadTime(featuredBlog.content, featuredBlog.excerpt)} min read</span>
                    </div>

                    {/* Read Article CTA (Figma: Text Read the article - 106.03px x 21px, Inter 600, 13px, line-height 20.8px, #4B40F5, Arrow 9.33x6.67px border 1.13px) */}
                    <div className="inline-flex items-center gap-[6px] text-[13px] leading-[20.8px] tracking-[0px] font-semibold text-[#4B40F5] group-hover:gap-[8px] transition-all">
                      <span>Read the article</span>
                      <svg
                        className="w-[9.33px] h-[6.67px] transition-transform group-hover:translate-x-0.5"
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
                    </div>
                  </Link>
                </div>
              )}

              {/* Right Column (Figma: side-posts - Fill 686px x Fixed 666px, vertical gap 20px) */}
              <div className="w-full xl:w-[686px] flex flex-col gap-[20px] lg:h-[666px]">
                {sideBlogs.map((blog) => {
                  const imageSrc = blog.coverImage || blog.featuredImage || blog.thumbnail;
                  return (
                    <Link
                      key={blog._id}
                      href={`/blog/${blog.slug}`}
                      className="group flex flex-col sm:flex-row items-start sm:items-center gap-4 sm:gap-[24px] h-auto lg:h-[209.43px] cursor-pointer"
                    >
                      {/* Thumbnail Left (Figma: speed.webp - 286px x 180px, radius 8px) */}
                      <div className="w-full sm:w-[240px] lg:w-[286px] h-[180px] shrink-0 rounded-[8px] overflow-hidden bg-slate-100 shadow-sm relative">
                        {imageSrc ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={imageSrc}
                            alt={blog.title}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          />
                        ) : (
                          <div className="w-full h-full bg-gradient-to-br from-[#061234]/10 via-[#4B40F5]/10 to-slate-100 flex items-center justify-center">
                            <svg className="w-8 h-8 text-[#4B40F5]/30" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19 20H5a2 2 0 01-2-2V6a2 2 0 012-2h10a2 2 0 012 2v1m2 13a2 2 0 01-2-2V7m2 13a2 2 0 002-2V9a2 2 0 00-2-2h-2m-4-3H9M7 16h6M7 8h6v4H7V8z" />
                            </svg>
                          </div>
                        )}
                      </div>

                      {/* Content Right (Figma: 376px width) */}
                      <div className="w-full lg:w-[376px] flex flex-col justify-center min-w-0 flex-1">
                        {/* Eyebrow (Figma: 376px x 16px, Inter 700, 10px, line-height 16px, letter-spacing 0.65px, #4B40F5) */}
                        <span className="text-[10px] font-bold leading-[16px] tracking-[0.65px] text-[#4B40F5] uppercase mb-1.5 truncate">
                          {getCategoryName(blog)}
                        </span>

                        {/* Title (Figma: 376px x 81px, Inter 600, 18px, line-height 27px, letter-spacing -0.36px, #34383F) */}
                        <h3 className="text-[16px] sm:text-[18px] font-semibold leading-[24px] sm:leading-[27px] tracking-[-0.36px] text-[#34383F] line-clamp-3 group-hover:text-[#4B40F5] transition-colors mb-2">
                          {blog.title}
                        </h3>

                        {/* Meta (Figma: Inter 400, 11px, line-height 17.6px, #747984, dot 3x3px #A2A5B0) */}
                        <div className="text-[11px] leading-[17.6px] tracking-[0px] text-[#747984] font-normal flex items-center gap-[6px]">
                          <span>{formatDate(blog.publishedAt || blog.createdAt)}</span>
                          <span className="w-[3px] h-[3px] rounded-full bg-[#A2A5B0] inline-block shrink-0" />
                          <span>{calculateReadTime(blog.content, blog.excerpt)} min read</span>
                        </div>
                      </div>
                    </Link>
                  );
                })}
              </div>
            </div>

            {/* Additional Articles Grid (Items 4+) */}
            {remainingBlogs.length > 0 && (
              <div className="mt-14 pt-12 border-t border-gray-100">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                  {remainingBlogs.map((blog) => {
                    const imageSrc = blog.coverImage || blog.featuredImage || blog.thumbnail;
                    return (
                      <Link
                        key={blog._id}
                        href={`/blog/${blog.slug}`}
                        className="group flex flex-col cursor-pointer"
                      >
                        <div className="aspect-[16/10] w-full rounded-[8px] overflow-hidden bg-slate-100 mb-4 shadow-sm">
                          {imageSrc ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={imageSrc}
                              alt={blog.title}
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                            />
                          ) : (
                            <div className="w-full h-full bg-gradient-to-br from-[#061234]/10 via-[#4B40F5]/10 to-slate-100 flex items-center justify-center">
                              <svg className="w-10 h-10 text-[#4B40F5]/30" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19 20H5a2 2 0 01-2-2V6a2 2 0 012-2h10a2 2 0 012 2v1m2 13a2 2 0 01-2-2V7m2 13a2 2 0 002-2V9a2 2 0 00-2-2h-2m-4-3H9M7 16h6M7 8h6v4H7V8z" />
                              </svg>
                            </div>
                          )}
                        </div>

                        <span className="text-[11px] font-bold text-[#4B40F5] uppercase tracking-wider mb-2 truncate">
                          {getCategoryName(blog)}
                        </span>

                        <h3 className="text-base sm:text-lg font-bold text-[#0D1939] leading-snug line-clamp-2 group-hover:text-[#4B40F5] transition-colors mb-2">
                          {blog.title}
                        </h3>

                        {blog.excerpt && (
                          <p className="text-slate-500 text-xs sm:text-sm line-clamp-2 mb-3">
                            {blog.excerpt}
                          </p>
                        )}

                        <div className="text-[11px] text-slate-400 mt-auto flex items-center justify-between pt-2">
                          <span>
                            {formatDate(blog.publishedAt || blog.createdAt)} ·{" "}
                            {calculateReadTime(blog.content, blog.excerpt)} min read
                          </span>
                          <span className="text-[#4B40F5] font-semibold text-xs inline-flex items-center gap-1 group-hover:gap-1.5 transition-all">
                            Read &rarr;
                          </span>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Pagination Controls (Figma: Pagination - Padding 10px, Gap 20px, Active 18px ExtraBold #4B40F5) */}
            {blogs.length > 0 && (
              <div className="flex items-center justify-center gap-[12px] sm:gap-[20px] py-[40px] px-[10px]">
                <button
                  type="button"
                  onClick={() => {
                    setPage((p) => Math.max(1, p - 1));
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  }}
                  disabled={page === 1}
                  className="w-8 h-8 flex items-center justify-center text-[#747984] hover:text-[#141A2E] disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer transition-colors"
                  aria-label="Previous page"
                >
                  <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M15 19l-7-7 7-7" />
                  </svg>
                </button>

                {getPaginationItems(page, totalPages).map((item, idx) =>
                  item === "..." ? (
                    <span key={`dots-${idx}`} className="text-[#747984] text-[16px] sm:text-[18px] leading-none px-1">
                      ...
                    </span>
                  ) : (
                    <button
                      type="button"
                      key={`page-${item}`}
                      onClick={() => {
                        setPage(Number(item));
                        window.scrollTo({ top: 0, behavior: "smooth" });
                      }}
                      className={`min-w-[36px] sm:min-w-[62px] h-[22px] leading-none flex items-center justify-center transition-colors cursor-pointer ${
                        page === item
                          ? "text-[18px] font-extrabold text-[#4B40F5]"
                          : "text-[16px] sm:text-[18px] font-medium text-[#747984] hover:text-[#4B40F5]"
                      }`}
                    >
                      {item}
                    </button>
                  )
                )}

                <button
                  type="button"
                  onClick={() => {
                    setPage((p) => Math.min(totalPages, p + 1));
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  }}
                  disabled={page >= totalPages}
                  className="w-8 h-8 flex items-center justify-center text-[#747984] hover:text-[#141A2E] disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer transition-colors"
                  aria-label="Next page"
                >
                  <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M9 5l7 7-7 7" />
                  </svg>
                </button>
              </div>
            )}

            {/* Topic Strip (Figma: Layout / topic-strip - 1420x111, pt 27px, 13px Inter) */}
            <div className="w-full border-t border-[#DFE1E8] pt-[27px] pb-[24px] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="text-[13px] font-normal leading-[20.8px] tracking-[0px]">
                <p className="text-[#0D1939]">Looking for a little direction?</p>
                <p className="text-[#747984]">
                  {activeType === "blog"
                    ? "Our user guides make your next step a simple one."
                    : "Explore our latest insights and stories on our blog."}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  handleTypeChange(activeType === "blog" ? "user_guide" : "blog");
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
                className="text-[13px] font-semibold leading-[20.8px] tracking-[0px] text-[#4B40F5] hover:opacity-80 inline-flex items-center gap-1.5 cursor-pointer shrink-0 transition-opacity"
              >
                <span>
                  {activeType === "blog" ? "Explore user guides" : "Explore blog articles"}
                </span>
                <span aria-hidden="true">&rarr;</span>
              </button>
            </div>
          </>
        )}
      </main>

      {/* Support & Newsletter Section (matched to HomeClient) */}
      <SupportNewsletter className="pt-[40px] pb-[80px]" gridClassName="mt-0" />
    </div>
  );
}

export default function BlogPage() {
  return (
    <Suspense
      fallback={
        <div className="bg-[#f3f4f6] min-h-screen flex items-center justify-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#4B40F5]"></div>
        </div>
      }
    >
      <BlogContent />
    </Suspense>
  );
}
