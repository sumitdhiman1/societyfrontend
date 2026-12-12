"use client";

import React, { useState, useEffect, use } from "react";
import Link from "next/link";
import { blogService } from "@/lib/blogService";
import SupportNewsletter from "@/components/dashboard/SupportNewsletter";

interface BlogPostTOCItem {
  _id?: string;
  title: string;
  description: string;
  order?: number;
}

interface RelatedBlogItem {
  _id: string;
  title: string;
  slug: string;
  type?: string;
}

interface BlogPost {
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
    name?: string;
    fullName?: string;
    avatar?: string;
  };
  tags?: string[];
  type?: string;
  category?: string;
  categoryId?: {
    _id?: string;
    name?: string;
    slug?: string;
  };
  toc?: BlogPostTOCItem[];
  blueRow?: BlogPostTOCItem[];
  relatedBlogs?: RelatedBlogItem[];
}

export default function BlogPostPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = use(params);
  const [post, setPost] = useState<BlogPost | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeSection, setActiveSection] = useState<number>(0);
  const [tocOpen, setTocOpen] = useState(true);
  const [relatedOpen, setRelatedOpen] = useState(true);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const fetchPost = async () => {
      try {
        setIsLoading(true);
        const response: any = await blogService.getBlogBySlug(slug);
        const data = response?.data || response;
        if (data && (data._id || data.title)) {
          setPost(data);
          setError(null);
        } else {
          setError("Article not found.");
        }
      } catch (err) {
        console.error("Error fetching blog post:", err);
        setError("Failed to load the article. Please try again.");
      } finally {
        setIsLoading(false);
      }
    };
    fetchPost();
  }, [slug]);

  const sanitizeContent = (html: string) =>
    html.replace(/&nbsp;/g, " ").replace(/\u00A0/g, " ");

  const formatDate = (dateStr?: string) => {
    if (!dateStr) return "26 Aug 2026";
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return "26 Aug 2026";
    return d.toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  const calculateReadTime = (content?: string, excerpt?: string, toc?: BlogPostTOCItem[]) => {
    const tocText = (toc || []).map((t) => `${t.title} ${t.description}`).join(" ");
    const text = `${content || ""} ${excerpt || ""} ${tocText}`.replace(/<[^>]*>/g, "");
    const words = text.trim().split(/\s+/).filter(Boolean).length;
    return Math.max(2, Math.ceil(words / 200));
  };

  if (isLoading) {
    return (
      <div className="bg-[#F3F4F6] min-h-screen flex flex-col font-sans">
        <div className="flex-grow flex items-center justify-center py-32">
          <div className="text-center">
            <div className="animate-spin rounded-full h-11 w-11 border-b-2 border-[#4B40F5] mx-auto mb-4" />
            <p className="text-[#747984] text-sm font-medium">Loading article...</p>
          </div>
        </div>
      </div>
    );
  }

  if (error || !post) {
    return (
      <div className="bg-[#F3F4F6] min-h-screen flex flex-col font-sans">
        <div className="flex-grow flex items-center justify-center py-32">
          <div className="text-center px-4">
            <p className="text-red-500 mb-4 text-sm font-medium">{error || "Post not found."}</p>
            <Link
              href="/blog"
              className="bg-[#4B40F5] hover:bg-[#3a30d9] text-white px-6 py-2.5 rounded-lg font-semibold text-sm transition-all inline-block"
            >
              Back to Blog
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const isUserGuide =
    post.type === "user_guide" ||
    post.category?.toLowerCase() === "user_guide" ||
    post.category?.toLowerCase() === "user guides";

  const eyebrowLabel = isUserGuide
    ? "USER GUIDE"
    : post.categoryId?.name || post.category || "ARTICLE";

  const authorName = post.author?.fullName || post.author?.name || "Society Web Solutions";
  const authorInitial = authorName.charAt(0).toUpperCase();
  const readMinutes = calculateReadTime(post.content, post.excerpt, post.toc);
  const backHref = isUserGuide ? "/blog?type=user_guide" : "/blog";
  const backLabel = isUserGuide ? "All guides" : "All articles";

  return (
    <div className="bg-[#F3F4F6] min-h-screen flex flex-col font-sans w-full max-w-full overflow-x-hidden">
      {/* Top Bar (Figma: Layout / article-topbar - 1920px x 64px, border-bottom #DFE1E8) */}
      <div className="w-full bg-white border-b border-[#DFE1E8]">
        <div className="w-full max-w-[1420px] mx-auto px-4 sm:px-6 2xl:px-0 h-[64px] flex items-center justify-between gap-4">
          {/* Left Resource Type Tabs */}
          <div className="flex items-center gap-[32px] h-full">
            <Link
              href="/blog?type=user_guide"
              className={`h-full flex items-center gap-2 font-medium text-[13px] leading-[20.8px] relative transition-colors ${
                isUserGuide ? "text-[#4B40F5]" : "text-[#858896] hover:text-[#0D1939]"
              }`}
            >
              <svg
                className="w-[15px] h-[15px]"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={1.6}
                  d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"
                />
              </svg>
              <span>User Guides</span>
              {isUserGuide && (
                <span className="absolute bottom-0 left-0 right-0 h-[3px] bg-[#4B40F5]" />
              )}
            </Link>

            <Link
              href="/blog"
              className={`h-full flex items-center gap-2 font-medium text-[13px] leading-[20.8px] relative transition-colors ${
                !isUserGuide ? "text-[#4B40F5]" : "text-[#858896] hover:text-[#0D1939]"
              }`}
            >
              <svg
                className="w-[15px] h-[15px]"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={1.6}
                  d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z"
                />
              </svg>
              <span>Blog</span>
              {!isUserGuide && (
                <span className="absolute bottom-0 left-0 right-0 h-[3px] bg-[#4B40F5]" />
              )}
            </Link>
          </div>

          {/* Right Link: <- All guides / All articles */}
          <Link
            href={backHref}
            className="inline-flex items-center gap-1.5 text-[13px] leading-[20.8px] font-semibold text-[#4B40F5] hover:underline shrink-0"
          >
            <span aria-hidden="true">&larr;</span>
            <span>{backLabel}</span>
          </Link>
        </div>
      </div>

      {/* Main Content Container */}
      <main className="flex-grow w-full max-w-[1420px] mx-auto px-4 sm:px-6 2xl:px-0">
        {/* Breadcrumb (Figma: Layout / breadcrumb - 1420 Fill x 44.2 Fixed) */}
        <nav className="w-full h-[44.2px] flex items-center text-[12px] leading-[19.2px] tracking-[0px] font-normal text-[#747984] overflow-x-auto whitespace-nowrap">
          <Link href="/" className="text-[#4B40F5] hover:underline">
            Home
          </Link>
          <span className="w-[12.33px] text-center text-[#B0B4BD] select-none shrink-0">/</span>
          <Link href={backHref} className="text-[#4B40F5] hover:underline">
            {isUserGuide ? "User Guides" : "Blog"}
          </Link>
          <span className="w-[12.33px] text-center text-[#B0B4BD] select-none shrink-0">/</span>
          <span className="text-[#747984] truncate max-w-[320px] sm:max-w-[500px]">
            {post.title}
          </span>
        </nav>

        {/* 3-Column Layout (Figma: Layout / article-layout - 1420px: 298px left + 804px body + 318px right) */}
        <div className="grid grid-cols-1 lg:grid-cols-[298px_minmax(0,804px)_318px] gap-8 lg:gap-0 items-start pt-2">
          {/* Left Sidebar: Table of Contents & Other User Guides (Figma: Layout / article-left - 298px with 48px right padding) */}
          <aside className="lg:w-[298px] lg:pr-[48px] space-y-4 lg:sticky lg:top-6 order-2 lg:order-1">
            {post.toc && post.toc.length > 0 && (
              <div className="bg-white rounded-[8px] border border-[#E5E7EB] overflow-hidden shadow-xs">
                <button
                  type="button"
                  onClick={() => setTocOpen((o) => !o)}
                  className="w-full px-4 py-3 bg-[#F7F8FA] flex items-center justify-between text-[11px] font-bold leading-[17.6px] tracking-[0.44px] uppercase text-[#34383F] border-b border-[#E5E7EB] cursor-pointer"
                >
                  <span>TABLE OF CONTENTS</span>
                  <span className="text-[#34383F] text-[17px] leading-[17.6px] font-normal">
                    {tocOpen ? "−" : "+"}
                  </span>
                </button>
                {tocOpen && (
                  <ul className="py-2">
                    {post.toc.map((item, idx) => (
                      <li key={idx}>
                        <a
                          href={`#section-${idx}`}
                          onClick={(e) => {
                            e.preventDefault();
                            setActiveSection(idx);
                            const el = document.getElementById(`section-${idx}`);
                            if (el) {
                              el.scrollIntoView({ behavior: "smooth", block: "start" });
                            }
                          }}
                          className={`block px-4 py-1.5 text-[15px] leading-[24px] tracking-[0px] font-normal transition-colors border-l-[2px] ${
                            activeSection === idx
                              ? "bg-[#EBE9FC] text-[#4B40F5] border-[#4B40F5]"
                              : "border-transparent text-[#5E6572] hover:text-[#4B40F5] hover:bg-slate-50"
                          }`}
                        >
                          • {item.title}
                        </a>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}

            {post.relatedBlogs && post.relatedBlogs.length > 0 && (
              <div className="bg-white rounded-[8px] border border-[#E5E7EB] overflow-hidden shadow-xs">
                <button
                  type="button"
                  onClick={() => setRelatedOpen((o) => !o)}
                  className="w-full px-4 py-3 bg-[#F7F8FA] flex items-center justify-between text-[11px] font-bold leading-[17.6px] tracking-[0.44px] uppercase text-[#34383F] border-b border-[#E5E7EB] cursor-pointer"
                >
                  <span>{isUserGuide ? "OTHER USER GUIDES" : "RELATED ARTICLES"}</span>
                  <span className="text-[#34383F] text-[17px] leading-[17.6px] font-normal">
                    {relatedOpen ? "−" : "+"}
                  </span>
                </button>
                {relatedOpen && (
                  <ul className="py-2 divide-y divide-[#F1F3F7]">
                    {post.relatedBlogs.map((rel) => (
                      <li key={rel._id || rel.slug}>
                        <Link
                          href={`/blog/${rel.slug}`}
                          className="flex items-start gap-2 px-4 py-2.5 text-[12px] leading-[19.2px] tracking-[0px] font-normal text-[#737985] hover:text-[#4B40F5] hover:bg-slate-50 transition-colors"
                        >
                          <svg
                            className="w-3.5 h-3.5 mt-0.5 text-[#4B40F5] shrink-0"
                            fill="none"
                            viewBox="0 0 24 24"
                            stroke="currentColor"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={1.8}
                              d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"
                            />
                          </svg>
                          <span className="line-clamp-2">{rel.title}</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </aside>

          {/* Center Main Article (Figma: Layout / article-body - 804px) */}
          <article className="min-w-0 order-1 lg:order-2">
            {/* Eyebrow (Figma: Inter 700, 11px, line-height 17.6px, letter-spacing 1.32px, #4B40F5) */}
            <span className="text-[11px] font-bold leading-[17.6px] tracking-[1.32px] text-[#4B40F5] uppercase block mb-2">
              {eyebrowLabel}
            </span>

            {/* Title (Figma: H1 - Inter 700, 42px, line-height 51.24px, letter-spacing -1.47px, #34383F) */}
            <h1 className="text-[28px] sm:text-[36px] lg:text-[42px] font-bold leading-tight lg:leading-[51.24px] tracking-[-1.47px] text-[#34383F] mb-2">
              {post.title}
            </h1>

            {/* Author & Meta (Figma: author-row - 804px x 62px, border-bottom 1px #DFE1E8) */}
            <div className="h-[62px] flex items-center gap-3 mb-6 border-b border-[#DFE1E8]">
              {post.author?.avatar ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={post.author.avatar}
                  alt={authorName}
                  className="w-[34px] h-[34px] rounded-full object-cover shrink-0"
                />
              ) : (
                <div className="w-[34px] h-[34px] rounded-full bg-[#0D1939] text-white text-[15px] leading-[24px] font-bold flex items-center justify-center shrink-0">
                  {authorInitial}
                </div>
              )}
              <div>
                <p className="text-[11px] leading-[17.6px] font-semibold text-[#34383F]">
                  {authorName}
                </p>
                <p className="text-[10px] leading-[16px] font-normal text-[#747984]">
                  Updated {formatDate(post.publishedAt || post.createdAt)} · {readMinutes} min read
                </p>
              </div>
            </div>

            {/* Excerpt (Figma: Layout / lead - Inter 400, 17px, line-height 31.45px, #5E6572) */}
            {post.excerpt && (
              <p className="text-[15px] sm:text-[17px] font-normal leading-[31.45px] tracking-[0px] text-[#5E6572] mb-6">
                {post.excerpt}
              </p>
            )}

            {/* Blue Row / Callout Notes (Figma: Layout / note - strong 13px/24.7px #34383F, p 13px/24.7px #626875) */}
            {post.blueRow && post.blueRow.length > 0 && (
              <div className="space-y-4 mb-8">
                {post.blueRow.map((item, idx) => (
                  <div
                    key={idx}
                    className="w-full bg-[#EBE9FC] border-l-[3px] border-[#4B40F5] py-[12px] px-[26px]"
                  >
                    <strong className="text-[13px] font-bold leading-[24.7px] tracking-[0px] text-[#34383F] block">
                      {item.title}
                    </strong>
                    <div
                      className="text-[13px] font-normal leading-[24.7px] tracking-[0px] text-[#626875] [&_p]:mb-1 [&_p:last-child]:mb-0 [&_a]:text-[#4B40F5] [&_a]:underline"
                      dangerouslySetInnerHTML={{ __html: sanitizeContent(item.description) }}
                    />
                  </div>
                ))}
              </div>
            )}

            {/* Main Rich-Text Content */}
            {post.content && (
              <div
                className="blog-content w-full max-w-none text-[15px] leading-[1.75] text-[#5E6572] break-normal mb-8
                  [&_h1]:text-2xl [&_h1]:font-bold [&_h1]:text-[#34383F] [&_h1]:mt-6 [&_h1]:mb-3
                  [&_h2]:text-[22px] [&_h2]:font-bold [&_h2]:text-[#34383F] [&_h2]:mt-7 [&_h2]:mb-3
                  [&_h3]:text-[18px] [&_h3]:font-semibold [&_h3]:text-[#34383F] [&_h3]:mt-5 [&_h3]:mb-2
                  [&_p]:mb-4 [&_a]:text-[#4B40F5] [&_a]:underline [&_strong]:text-[#34383F]
                  [&_ul]:list-disc [&_ul]:pl-6 [&_ul]:mb-4 [&_ol]:list-decimal [&_ol]:pl-6 [&_ol]:mb-4 [&_li]:mb-1.5
                  [&_img]:rounded-[8px] [&_img]:max-w-full [&_img]:my-5 [&_img]:border [&_img]:border-[#E5E7EB]
                  [&_pre]:bg-[#0D1939] [&_pre]:text-slate-100 [&_pre]:p-4 [&_pre]:rounded-[8px] [&_pre]:overflow-x-auto"
                dangerouslySetInnerHTML={{ __html: sanitizeContent(post.content) }}
              />
            )}

            {/* Structured TOC Sections */}
            {post.toc && post.toc.length > 0 && (
              <div className="space-y-8 border-t border-[#DFE1E8] pt-6">
                {post.toc.map((item, idx) => (
                  <section key={idx} id={`section-${idx}`} className="scroll-mt-24 space-y-3">
                    <h2 className="text-[24px] sm:text-[28px] font-bold leading-[36.4px] tracking-[-0.7px] text-[#34383F]">
                      {item.title}
                    </h2>
                    <div
                      className="text-[15px] leading-[28.5px] text-[#5E6572] max-w-none break-normal
                        [&_h3]:text-[17px] [&_h3]:font-semibold [&_h3]:text-[#34383F] [&_h3]:mt-4 [&_h3]:mb-2
                        [&_p]:mb-3 [&_a]:text-[#4B40F5] [&_a]:underline [&_strong]:text-[#34383F]
                        [&_ul]:list-disc [&_ul]:pl-6 [&_ul]:mb-3 [&_ol]:list-decimal [&_ol]:pl-6 [&_ol]:mb-3 [&_li]:mb-1.5
                        [&_img]:rounded-[8px] [&_img]:max-w-full [&_img]:my-4 [&_img]:border [&_img]:border-[#E5E7EB]"
                      dangerouslySetInnerHTML={{ __html: sanitizeContent(item.description) }}
                    />
                  </section>
                ))}
              </div>
            )}

            {!post.content && (!post.toc || post.toc.length === 0) && (!post.blueRow || post.blueRow.length === 0) && (
              <p className="text-[#747984] italic text-sm py-8">No content available for this article.</p>
            )}

            {/* Related Tags */}
            {post.tags && post.tags.length > 0 && (
              <div className="mt-8 pt-6 border-t border-[#DFE1E8] flex flex-wrap gap-2">
                {post.tags.map((tag) => (
                  <span
                    key={tag}
                    className="bg-white text-[#4B40F5] px-3 py-1 rounded-full text-xs font-medium border border-[#DEDCFB]"
                  >
                    #{tag}
                  </span>
                ))}
              </div>
            )}

            {/* Share Row (Figma: Layout / share-row - Found this helpful? Share it. | Copy article link) */}
            <div className="mt-8 pt-5 border-t border-[#DFE1E8] flex items-center justify-between gap-4">
              <span className="text-[11px] font-normal leading-[17.6px] tracking-[0px] text-[#747984]">
                Found this helpful? Share it.
              </span>
              <button
                type="button"
                onClick={() => {
                  if (typeof window !== "undefined") {
                    navigator.clipboard?.writeText(window.location.href);
                    setCopied(true);
                    setTimeout(() => setCopied(false), 2000);
                  }
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[6px] border border-[#DFE1E8] bg-white hover:border-[#4B40F5] text-[11px] font-medium leading-[17.6px] text-[#34383F] transition-colors cursor-pointer shrink-0"
              >
                <span>{copied ? "Copied!" : "Copy article link"}</span>
                <svg
                  className="w-3.5 h-3.5 text-[#747984]"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={1.8}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z"
                  />
                </svg>
              </button>
            </div>
          </article>

          {/* Right Sidebar: Get Expert Website Services CTA (Figma: Layout / article-right - 318px = 48px pl + 270px) */}
          <aside className="lg:w-[318px] lg:pl-[48px] lg:sticky lg:top-6 order-3">
            <div className="bg-gradient-to-b from-[#EBE9FC] to-[#E2E0FA] rounded-[10px] p-6 border border-[#DEDCFB]">
              <div className="w-9 h-9 rounded-[8px] bg-[#D8D4FA] text-[#4B40F5] flex items-center justify-center mb-4">
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={1.8}
                    d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z"
                  />
                </svg>
              </div>
              <h3 className="text-[18px] font-bold leading-[24px] text-[#0D1939] mb-2">
                Get Expert Website Services
              </h3>
              <p className="text-[13px] leading-[20px] text-[#5E6572] mb-5">
                Browse ready-made packages, use the quote calculator, or request a custom quote.
              </p>
              <Link
                href="/dashboard/new-project/packages"
                className="w-full py-2.5 px-4 rounded-[6px] bg-[#4B40F5] hover:bg-[#3a30d9] text-white text-[13px] font-semibold flex items-center justify-center gap-1.5 transition-colors"
              >
                <span>Start a New Project</span>
                <span aria-hidden="true">&rarr;</span>
              </Link>
            </div>
            <p className="text-[11px] text-[#858896] text-center mt-2.5">
              Your next idea starts here.
            </p>
          </aside>
        </div>
      </main>

      {/* Support & Newsletter Section (matched to HomeClient) */}
      <SupportNewsletter className="pt-[40px] pb-[80px]" gridClassName="mt-0" />
    </div>
  );
}
