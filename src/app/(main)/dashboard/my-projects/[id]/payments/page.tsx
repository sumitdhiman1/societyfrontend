"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { useProject } from "@/context/ProjectContext";
import { paymentService } from "@/lib/paymentService";
import { authService } from "@/lib/authService";
import { quoteService } from "@/lib/quoteService";
import { downloadProjectDetailsPDF, printProjectDetails } from "@/lib/generateProjectDetailsPDF";
import { downloadCalculatorProjectPDF, printCalculatorProjectPDF } from "@/lib/generateCalculatorProjectPDF";
import { downloadReceiptPDF } from "@/lib/generateReceiptPDF";
import { useCurrency } from "@/context/CurrencyContext";
import { formatPriceWithCurrency, formatActiveCurrency, convertCurrencyAmount } from "@/lib/currencyUtils";
import { useTimezone } from "@/context/TimezoneContext";
import UnifiedPaymentForm from "@/components/dashboard/UnifiedPaymentForm";
import CalculatorProjectPayments, { ReceiptModal } from "./CalculatorProjectPayments";
import { downloadBundlePDF, printBundlePDF } from "@/lib/generateBundlePDF";

function formatDurationStr(duration: any, unit?: string, fallback = "30 Days"): string {
  if (!duration && duration !== 0) return fallback;
  const str = String(duration).trim();
  if (!str || str === "-") return fallback;
  // If the stored value already contains a unit word, just normalise capitalisation
  const hasUnit = /\b(day|days|week|weeks|month|months|year|years)\b/i.test(str);
  if (hasUnit) {
    // Clean up any accidental double-unit like "2 weeks Days"
    return str.replace(/(\b\d+\s*(?:weeks?|months?|years?))\s*days?/gi, '$1').trim();
  }
  // unit prop provided?
  if (unit) return `${str} ${unit}`.trim();
  // Plain number → treat as days
  return `${str} Days`;
}

function isCalculatorProject(project: any, quote?: any): boolean {
  if (!project) return false;
  if (project.isCalculator) return true;
  if (project.calculatorSpecs && Object.keys(project.calculatorSpecs).length > 0) return true;

  const q = quote || (typeof project.quoteId === "object" ? project.quoteId : null) || project.quote;
  if (q) {
    if (q.isCalculator === true) return true;
    if (q.source === "calculator") return true;
    if (
      q.requirements?.categoryKey ||
      q.requirements?.calculatedPrice ||
      (Array.isArray(q.requirements?.selections) && q.requirements.selections.length > 0)
    ) {
      return true;
    }
  }

  if (
    project.requirements?.categoryKey ||
    (Array.isArray(project.requirements?.selections) && project.requirements.selections.length > 0)
  ) {
    return true;
  }

  return false;
}

export default function ProjectPaymentsPage() {
  const params = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();
  const projectId = (params?.id as string) || "";
  const { project, isLoading: projectLoading, refreshProject } = useProject();
  const { currency: contextCurrency, conversionRate } = useCurrency();
  const { formatDateTime: formatDateTimeTz } = useTimezone();
  const [payments, setPayments] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [fetchedQuote, setFetchedQuote] = useState<any>(null);
  const [isDownloadingPdf, setIsDownloadingPdf] = useState(false);
  const [isDownloadingInvoice, setIsDownloadingInvoice] = useState(false);
  const [downloadingReceiptId, setDownloadingReceiptId] = useState<string | null>(null);
  const [showReceipt, setShowReceipt] = useState(false);
  const [selectedPayment, setSelectedPayment] = useState<any>(null);
  const hasRefreshedRef = useRef(false);

  const fetchPayments = useCallback(async (silent = false) => {
    if (!silent) setIsLoading(true);
    try {
      const res = await paymentService.getTransactionsByProject(projectId);
      const rows = Array.isArray(res?.data)
        ? res.data
        : (Array.isArray(res?.data?.data)
          ? res.data.data
          : (Array.isArray(res) ? res : []));
      setPayments(rows);
    } catch (error) {
      console.error("Failed to fetch project payments:", error);
    } finally {
      if (!silent) setIsLoading(false);
    }
  }, [projectId]);

  useEffect(() => {
    if (projectId) {
      fetchPayments(false);
    }
  }, [projectId, fetchPayments]);

  useEffect(() => {
    const isSuccess =
      searchParams?.get("success") === "true" ||
      searchParams?.get("redirect_status") === "succeeded" ||
      Boolean(searchParams?.get("payment_intent") && searchParams?.get("payment_intent_client_secret"));

    if (isSuccess && !hasRefreshedRef.current) {
      hasRefreshedRef.current = true;
      refreshProject(true);
      fetchPayments(true);

      // Staged background polls to capture transaction & updated financials without requiring manual page refresh
      const pollDelays = [400, 1000, 2200, 4000, 6500];
      const timers = pollDelays.map((delay) =>
        setTimeout(() => {
          refreshProject(true);
          fetchPayments(true);
        }, delay)
      );

      const cleanupTimer = setTimeout(() => {
        try {
          window.history.replaceState(null, "", `/dashboard/my-projects/${projectId}/payments`);
        } catch {}
      }, 5000);

      return () => {
        timers.forEach((t) => clearTimeout(t));
        clearTimeout(cleanupTimer);
      };
    }
  }, [searchParams, projectId, refreshProject, fetchPayments]);

  useEffect(() => {
    if (projectId && project) {
      fetchPayments(true);
    }
  }, [
    projectId,
    project?.amountPaid,
    project?.paymentStatus,
    project?.paymentLedger?.length,
    project?.status,
    fetchPayments,
  ]);

  useEffect(() => {
    const onFocus = () => {
      refreshProject(true);
      fetchPayments(true);
    };
    const onVisibility = () => {
      if (document.visibilityState === "visible") {
        refreshProject(true);
        fetchPayments(true);
      }
    };
    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [refreshProject, fetchPayments]);

  const activeProject = project || {};

  useEffect(() => {
    const rawQuoteId = typeof activeProject?.quoteId === "string" ? activeProject.quoteId : activeProject?.quoteId?._id;
    if (rawQuoteId && !fetchedQuote && (!activeProject?.quoteId || typeof activeProject?.quoteId === "string" || !activeProject?.quoteId?.requirements)) {
      quoteService
        .getQuoteById(rawQuoteId)
        .then((res) => {
          if (res?.data) {
            setFetchedQuote(res.data);
          }
        })
        .catch((err) => {
          console.warn("Could not fetch quote for calculator verification:", err);
        });
    }
  }, [activeProject?.quoteId, activeProject?.calculatorSpecs, activeProject?.isCalculator, fetchedQuote]);

  if (projectLoading && !project) {
    return (
      <div className="flex justify-center items-center py-24">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-[#4343F0]"></div>
      </div>
    );
  }

  const isCalc = isCalculatorProject(activeProject, fetchedQuote);

  const ledgerPayments = (activeProject.paymentLedger || []).map((entry: any, index: number) => ({
    _id: entry.transactionId || `ledger-${index}`,
    id: entry.transactionId || `ledger-${index}`,
    transactionNumber: entry.transactionNumber || (entry.transactionId ? entry.transactionId.slice(-8).toUpperCase() : `LEDGER-${index + 1}`),
    amount: entry.chargedAmount || entry.amount,
    currency: entry.chargedCurrency || entry.currency,
    description: entry.type === "deposit" ? "Initial Deposit Payment" : (entry.type === "final" ? "Final Payment" : "Project Payment"),
    status: entry.status || "succeeded",
    createdAt: entry.date,
  }));

  const combinedPayments = [...(payments || [])];
  const seenTxnIds = new Set(
    combinedPayments.map((p: any) => String(p._id || p.id || p.transactionId || "")).filter(Boolean)
  );
  for (const lp of ledgerPayments) {
    const id = String(lp._id || lp.id || "");
    if (!seenTxnIds.has(id)) {
      combinedPayments.push(lp);
      seenTxnIds.add(id);
    }
  }

  const linkedQuote =
    fetchedQuote ||
    (typeof activeProject.quoteId === "object" ? activeProject.quoteId : activeProject.quote) ||
    {};

  const isProjectFromQuote = Boolean(
    activeProject?.quoteId ||
    activeProject?.quote ||
    activeProject?.quoteNumber ||
    (typeof activeProject?.quoteId === "object" && activeProject?.quoteId?._id) ||
    fetchedQuote?._id ||
    activeProject?.type === "quote" ||
    activeProject?.source === "quote"
  );

  const isMonthlyQuoteProject = Boolean(
    isProjectFromQuote &&
    (
      activeProject?.billingType === "monthly" ||
      activeProject?.isMonthly === true ||
      linkedQuote?.billingType === "monthly" ||
      linkedQuote?.isMonthly === true ||
      String(activeProject?.paymentType || "").toLowerCase().includes("month") ||
      String(linkedQuote?.paymentType || "").toLowerCase().includes("month") ||
      String(linkedQuote?.totalDuration || activeProject?.totalDuration || "").toLowerCase().includes("monthly")
    ) &&
    activeProject?.billingType !== "onetime" &&
    linkedQuote?.billingType !== "onetime"
  );

  const isBundle =
    String(activeProject.type || "").toLowerCase() === "bundle" ||
    Boolean(activeProject.isBundle) ||
    String(linkedQuote?.type || "").toLowerCase() === "bundle";

  if (isCalc) {
    return (
      <CalculatorProjectPayments
        project={activeProject}
        quote={linkedQuote}
        payments={combinedPayments}
        isLoadingPayments={isLoading}
        refreshPayments={fetchPayments}
      />
    );
  }

  const currentUser = authService.getUser();
  const rawNumber =
    activeProject.projectNumber ||
    (activeProject.quoteNumber && !String(activeProject.quoteNumber).startsWith("INV-")
      ? activeProject.quoteNumber
      : activeProject._id
      ? `SOC-2026-${activeProject._id.slice(-4).toUpperCase()}`
      : "SOC-2026-001");
  const cleanNumber = String(rawNumber).replace(/^Project\s*#?/i, "").replace(/^#/, "");
  const formattedProjectNumber = `Project #${cleanNumber}`;

  const paymentDateFormatted = payments[0]?.createdAt
    ? formatDateTimeTz(payments[0].createdAt, { month: "short", day: "numeric", year: "numeric" })
    : activeProject.startDate
    ? formatDateTimeTz(activeProject.startDate, { month: "short", day: "numeric", year: "numeric" })
    : activeProject.createdAt
    ? formatDateTimeTz(activeProject.createdAt, { month: "short", day: "numeric", year: "numeric" })
    : "Sep 7, 2026";

  const isEstoniaClient = (c?: string) => {
    if (!c) return false;
    const upper = c.trim().toUpperCase();
    return upper === "EE" || upper === "EST" || upper === "ESTONIA";
  };
  const countryStr = String(
    activeProject.clientCountry ||
    activeProject.country ||
    activeProject.client?.country ||
    activeProject.client?.clientCountry ||
    activeProject.client?.billingCountry ||
    activeProject.billingCountry ||
    linkedQuote.clientCountry ||
    linkedQuote.country ||
    (typeof linkedQuote.client === "object" ? (linkedQuote.client?.country || linkedQuote.client?.clientCountry || linkedQuote.client?.billingCountry) : "") ||
    currentUser?.country ||
    currentUser?.clientCountry ||
    ""
  );

  const explicitVatRate = Number(
    activeProject.vatRate ??
    activeProject.vatPercentage ??
    linkedQuote.vatRate ??
    linkedQuote.vatPercentage ??
    (activeProject.taxPercentage != null ? activeProject.taxPercentage : 0)
  ) || 0;
  const vatRate = explicitVatRate > 0 ? explicitVatRate : (isEstoniaClient(countryStr) ? 24 : 0);

  const rawBaseCost = Number(activeProject.price ?? activeProject.totalPrice ?? activeProject.totalCost ?? 0);

  // 1. Deduplicate addons from activeProject.addons
  const seenAddonKeys = new Set<string>();
  const uniqueProjectAddons = (activeProject.addons || []).filter((addon: any) => {
    const key = String(addon.proposalMessageId || addon._id || (Array.isArray(addon.deliverableItems) ? addon.deliverableItems.map((i: any) => `${i.description}-${i.amount}-${i.duration}`).join('|') : '')).trim();
    if (!key) return true;
    if (seenAddonKeys.has(key)) return false;
    seenAddonKeys.add(key);
    return true;
  });

  const addonItemsFromAddons = uniqueProjectAddons.flatMap((addon: any) =>
    (addon.deliverableItems || []).map((item: any) => ({
      description: item.description || item.title || item.name || "Add-On Deliverable",
      details: item.details || "",
      duration: formatDurationStr(item.duration, item.unit, "1 Days"),
      amount: Number(item.amount ?? 0),
      isAddOn: true,
    }))
  );

  // 2. Addon items from activeProject.messages (fallback if activeProject.addons is empty)
  const seenMsgIds = new Set<string>();
  const initialProposalId = String(activeProject?.acceptedProposalMessageId || linkedQuote?.acceptedProposalMessageId || "").trim();
  const addonItemsFromMessages = (activeProject.messages || [])
    .filter((m: any) => {
      const isQuote = m.type === "quote_proposal" || m.content?.type === "quote_proposal";
      const isAccepted =
        m.content?.proposalStatus === "accepted" ||
        m.proposalStatus === "accepted" ||
        m.content?.status === "accepted" ||
        m.status === "accepted";
      if (!isQuote || !isAccepted) return false;
      const mId = String(m.id || m._id || m.content?.id || "").trim();
      if (initialProposalId && mId === initialProposalId) return false;
      if (mId && seenMsgIds.has(mId)) return false;
      if (mId) seenMsgIds.add(mId);
      return true;
    })
    .flatMap((m: any) => {
      const items = m.deliverableItems || m.content?.deliverableItems || m.content?.items || [];
      return items.map((item: any) => ({
        description: item.description || item.title || item.name || "Add-On Deliverable",
        details: item.details || "",
        duration: formatDurationStr(item.duration, item.unit, "1 Days"),
        amount: Number(item.amount ?? 0),
        isAddOn: true,
      }));
    });

  const rawAddonItems = addonItemsFromAddons.length > 0 ? addonItemsFromAddons : addonItemsFromMessages;
  const seenItemKeys = new Set<string>();
  const allAddonItems = rawAddonItems.filter((item: any) => {
    const key = `${String(item.description || "").trim().toLowerCase()}-${Number(item.amount || 0)}-${String(item.duration || "").trim().toLowerCase()}`;
    if (seenItemKeys.has(key)) return false;
    seenItemKeys.add(key);
    return true;
  });

  // 3. Regular items (filter out items marked as add-on or that match an add-on item)
  const nonAddonDeliverableItems = (activeProject.deliverableItems && activeProject.deliverableItems.length > 0)
    ? activeProject.deliverableItems.filter((item: any) => {
        if (item.isAddOn) return false;
        if (allAddonItems.length > 0) {
          const key = `${String(item.description || item.title || item.name || "").trim().toLowerCase()}-${Number(item.amount ?? item.cost ?? 0)}-${String(item.duration || "").trim().toLowerCase()}`;
          if (seenItemKeys.has(key)) return false;
        }
        return true;
      })
    : [];

  const rawQuoteSubtotal = Number(
    activeProject.subtotal ??
    linkedQuote.subtotal ??
    (vatRate > 0 && rawBaseCost > 0
      ? Math.round((rawBaseCost / (1 + vatRate / 100)) * 100) / 100
      : rawBaseCost)
  );

  const regularItems = nonAddonDeliverableItems.length > 0
    ? nonAddonDeliverableItems.map((item: any) => {
        let itemAmount = Number(item.amount ?? 0);
        if (nonAddonDeliverableItems.length === 1) {
          if (itemAmount === 0 && rawQuoteSubtotal > 0) {
            itemAmount = rawQuoteSubtotal;
          } else if (
            vatRate > 0 &&
            rawQuoteSubtotal > 0 &&
            (Math.abs(itemAmount - rawBaseCost) <= 0.05 || (itemAmount > rawQuoteSubtotal && Math.abs(itemAmount - Math.round(rawQuoteSubtotal * (1 + vatRate / 100) * 100) / 100) <= 0.05))
          ) {
            itemAmount = rawQuoteSubtotal;
          }
        }
        return {
          description: item.description || item.title || item.name || "Deliverable",
          details: item.details || "",
          duration: isMonthlyQuoteProject ? "Monthly Service" : formatDurationStr(item.duration, item.unit, "30 Days"),
          amount: itemAmount,
          isAddOn: false,
        };
      })
    : activeProject.title
      ? [{
        description: activeProject.title,
        duration: isMonthlyQuoteProject ? "Monthly Service" : (activeProject.timelineInDays ? `${activeProject.timelineInDays} Days` : "30 Days"),
        amount: rawQuoteSubtotal,
        isAddOn: false,
      }]
      : [];

  const regularItemsSum = regularItems.reduce((sum: number, it: any) => sum + (Number(it.amount) || 0), 0);
  const addonsTotal = allAddonItems.reduce((sum: number, item: any) => sum + (Number(item.amount) || 0), 0);

  const baseSubtotal = regularItemsSum > 0
    ? regularItemsSum
    : Number(
        activeProject.subtotal ??
        linkedQuote.subtotal ??
        (vatRate > 0 && rawBaseCost > 0
          ? Math.round((rawBaseCost / (1 + vatRate / 100)) * 100) / 100
          : rawBaseCost)
      );

  // Combine deliverable items
  const deliverableItems = allAddonItems.length > 0 ? [...regularItems, ...allAddonItems] : regularItems;

  const totalSubtotal = baseSubtotal + addonsTotal;
  const effectiveVatAmount = vatRate > 0 && totalSubtotal > 0
    ? Math.round((totalSubtotal * (vatRate / 100)) * 100) / 100
    : Number(activeProject.vatAmount ?? linkedQuote.vatAmount ?? 0);
  const totalProjectCost = totalSubtotal + effectiveVatAmount;

  const projectNativeCurrency = (
    activeProject.currency ||
    linkedQuote.currency ||
    payments[0]?.currency ||
    "USD"
  ).toLowerCase();

  const isMonthlyProject = Boolean(
    isMonthlyQuoteProject ||
    activeProject?.billingType === "monthly" ||
    activeProject?.isMonthly === true ||
    activeProject?.billingCycle === "month" ||
    activeProject?.autoRenewal ||
    Boolean(activeProject?.nextRenewalDate) ||
    linkedQuote?.billingType === "monthly" ||
    linkedQuote?.isMonthly === true
  );

  const succeededPayments = (combinedPayments || [])
    .filter((p: any) => ["succeeded", "paid", "completed"].includes(p.status?.toLowerCase()))
    .sort((a: any, b: any) => {
      const dateA = new Date(a?.createdAt || a?.date || 0).getTime();
      const dateB = new Date(b?.createdAt || b?.date || 0).getTime();
      return dateB - dateA; // Most recent first
    });

  const hasAutoRenewalOrRenewal = Boolean(
    activeProject?.autoRenewal ||
    activeProject?.metadata?.autoRenewal ||
    activeProject?.metadata?.isRenewal ||
    Boolean(activeProject?.nextRenewalDate) ||
    (Number(activeProject?.amountPaid || 0) > Number(baseSubtotal || 0) && Number(baseSubtotal || 0) > 0) ||
    succeededPayments.some(
      (p: any) =>
        p?.metadata?.autoRenewal === true ||
        p?.metadata?.autoRenewal === "true" ||
        p?.metadata?.isRenewal === true ||
        p?.metadata?.isRenewal === "true" ||
        p?.autoRenewal === true ||
        p?.isRenewal === true
    )
  );

  // For monthly projects, always show only the latest transaction amount (or current cycle monthly cost) in paid to date
  const shouldShowLatestOnly = isMonthlyProject;

  const latestPayment = succeededPayments[0];
  const latestPaymentAmount = latestPayment
    ? (() => {
        const pCurr = (latestPayment?.currency || projectNativeCurrency || "USD").toLowerCase();
        const pAmt = Number(latestPayment?.amountPaid || latestPayment?.amount || 0);
        const pRate = Number(
          latestPayment?.exchangeRate ||
          latestPayment?.metadata?.exchangeRate ||
          latestPayment?.metadata?.conversionRate ||
          conversionRate ||
          1.14776
        );
        return convertCurrencyAmount(pAmt, projectNativeCurrency, pCurr, pRate);
      })()
    : 0;

  const allTransactionsSum = succeededPayments.reduce((sum: number, p: any) => {
    const pCurr = (p?.currency || projectNativeCurrency || "USD").toLowerCase();
    const pAmt = Number(p?.amountPaid || p?.amount || 0);
    const pRate = Number(
      p?.exchangeRate ||
      p?.metadata?.exchangeRate ||
      p?.metadata?.conversionRate ||
      conversionRate ||
      1.14776
    );
    return sum + convertCurrencyAmount(pAmt, projectNativeCurrency, pCurr, pRate);
  }, 0);

  const fallbackMonthlyPaid = totalProjectCost > 0
    ? Math.min(Number(activeProject.amountPaid || totalProjectCost), totalProjectCost)
    : Number(activeProject.price || 0);

  const totalPaidFromTransactions = shouldShowLatestOnly
    ? (latestPaymentAmount > 0
        ? latestPaymentAmount
        : (isMonthlyProject && (activeProject.paymentStatus === "paid" || Number(activeProject.amountPaid || 0) >= totalProjectCost - 0.05)
            ? totalProjectCost
            : (allTransactionsSum > 0 ? (totalProjectCost > 0 ? Math.min(allTransactionsSum, totalProjectCost) : allTransactionsSum) : fallbackMonthlyPaid)))
    : allTransactionsSum;

  const amountPaid = isMonthlyProject
    ? (totalPaidFromTransactions > 0
        ? (totalProjectCost > 0 && totalPaidFromTransactions > totalProjectCost && (hasAutoRenewalOrRenewal || Number(activeProject.amountPaid || 0) > totalProjectCost)
            ? totalProjectCost
            : totalPaidFromTransactions)
        : ((activeProject.paymentStatus === "paid" || Number(activeProject.amountPaid || 0) >= totalProjectCost - 0.05)
            ? totalProjectCost
            : Math.min(Number(activeProject.amountPaid || 0), totalProjectCost)))
    : (shouldShowLatestOnly
        ? totalPaidFromTransactions
        : Math.max(
            totalPaidFromTransactions,
            Number(activeProject.amountPaid || 0)
          ));

  const calculatedPending = Math.max(0, totalProjectCost - amountPaid);
  const isActuallyPaidInFull = totalProjectCost > 0 && amountPaid >= totalProjectCost - 0.009;

  const pendingBalance = isActuallyPaidInFull
    ? 0
    : amountPaid === 0
    ? totalProjectCost
    : calculatedPending;

  const isPartiallyPaid = !isActuallyPaidInFull && amountPaid > 0.009 && pendingBalance > 0.009;
  const isFullyPaid = isActuallyPaidInFull || (pendingBalance <= 0.009 && amountPaid > 0);

  const resolvedPaymentStatus = isFullyPaid
    ? "paid"
    : isPartiallyPaid
    ? "partially_paid"
    : (activeProject.paymentStatus || "pending").toLowerCase();

  const paymentStatus = resolvedPaymentStatus;

  const formatCurrency = (amt: number, customSourceCurrency?: string) => {
    const src = (customSourceCurrency || activeProject.currency || payments[0]?.currency || "USD").toUpperCase();
    const target = (currentUser?.currency || currentUser?.preferredCurrency || contextCurrency || "USD").toUpperCase();
    return formatPriceWithCurrency(amt, target, src, conversionRate);
  };

  const formatPaymentAmount = (payment: any) => {
    const pCurr = (
      payment.currency ||
      payment.chargedCurrency ||
      payment.metadata?.paymentCurrency ||
      activeProject.currency ||
      "USD"
    ).toUpperCase();
    const rawAmt = Number(payment.amount ?? payment.chargedAmount ?? payment.amountPaid ?? 0);
    return formatActiveCurrency(rawAmt, pCurr);
  };

  const getStatusColor = (status: string) => {
    switch (status?.toLowerCase()) {
      case "succeeded":
      case "paid":
      case "completed":
        return "bg-[#DCFCE7] text-[#15803D] border-[#BBF7D0]";
      case "partially_paid":
      case "partial":
      case "partially paid":
        return "bg-amber-100 text-amber-700 border-amber-200";
      case "pending":
      case "processing":
        return "bg-amber-100 text-amber-700 border-amber-200";
      case "failed":
      case "canceled":
        return "bg-red-100 text-red-700 border-red-200";
      default:
        return "bg-gray-100 text-gray-700 border-gray-200";
    }
  };

  const handleDownloadProject = async (e: React.MouseEvent) => {
    e.preventDefault();
    if (isDownloadingPdf || isDownloadingInvoice) return;
    setIsDownloadingPdf(true);
    try {
      if (isBundle) {
        await downloadBundlePDF({
          ...activeProject,
          quote: fetchedQuote || (typeof activeProject?.quoteId === "object" ? activeProject?.quoteId : null),
          targetCurrency: (currentUser?.currency || currentUser?.preferredCurrency || contextCurrency || "USD").toUpperCase(),
          sourceCurrency: (activeProject?.currency || fetchedQuote?.currency || payments[0]?.currency || "USD").toUpperCase(),
          conversionRate,
          isProject: true,
        });
      } else if (isCalc) {
        await downloadCalculatorProjectPDF({
          ...activeProject,
          calculatorSpecs: activeProject?.calculatorSpecs || fetchedQuote?.requirements || fetchedQuote?.calculatorSpecs,
          quote: fetchedQuote || (typeof activeProject?.quoteId === "object" ? activeProject?.quoteId : null),
          currency: (currentUser?.currency || currentUser?.preferredCurrency || contextCurrency || activeProject?.currency || "USD").toUpperCase(),
          targetCurrency: (currentUser?.currency || currentUser?.preferredCurrency || contextCurrency || activeProject?.currency || "USD").toUpperCase(),
          sourceCurrency: (activeProject?.currency || fetchedQuote?.currency || payments[0]?.currency || "USD").toUpperCase(),
          nativeCurrency: (activeProject?.currency || fetchedQuote?.currency || payments[0]?.currency || "USD").toUpperCase(),
          conversionRate,
        });
      } else {
        await downloadProjectDetailsPDF(activeProject);
      }
    } catch (err) {
      console.error("Failed to download project PDF:", err);
    } finally {
      setIsDownloadingPdf(false);
    }
  };

  const handleViewInvoice = async (e?: React.MouseEvent) => {
    if (e) e.preventDefault();
    if (isDownloadingInvoice || isDownloadingPdf) return;
    setIsDownloadingInvoice(true);
    try {
      const searchInvoiceId = searchParams?.get("invoiceId") || undefined;
      const invId = searchInvoiceId || activeProject?.invoiceId || activeProject?.invoiceNumber;
      if (isBundle) {
        await downloadBundlePDF({
          ...activeProject,
          quote: fetchedQuote || (typeof activeProject?.quoteId === "object" ? activeProject?.quoteId : null),
          targetCurrency: (currentUser?.currency || currentUser?.preferredCurrency || contextCurrency || "USD").toUpperCase(),
          sourceCurrency: (activeProject?.currency || fetchedQuote?.currency || payments[0]?.currency || "USD").toUpperCase(),
          conversionRate,
          isProject: true,
          isInvoice: true,
          invoiceId: invId,
          user: currentUser,
        });
      } else if (isCalc) {
        await downloadCalculatorProjectPDF({
          ...activeProject,
          calculatorSpecs: activeProject?.calculatorSpecs || fetchedQuote?.requirements || fetchedQuote?.calculatorSpecs,
          quote: fetchedQuote || (typeof activeProject?.quoteId === "object" ? activeProject?.quoteId : null),
          currency: (currentUser?.currency || currentUser?.preferredCurrency || contextCurrency || activeProject?.currency || "USD").toUpperCase(),
          targetCurrency: (currentUser?.currency || currentUser?.preferredCurrency || contextCurrency || activeProject?.currency || "USD").toUpperCase(),
          sourceCurrency: (activeProject?.currency || fetchedQuote?.currency || payments[0]?.currency || "USD").toUpperCase(),
          nativeCurrency: (activeProject?.currency || fetchedQuote?.currency || payments[0]?.currency || "USD").toUpperCase(),
          conversionRate,
          isInvoice: true,
          invoiceId: invId,
          user: currentUser,
        });
      } else {
        await downloadProjectDetailsPDF({
          ...activeProject,
          isInvoice: true,
          invoiceId: invId,
          user: currentUser,
        });
      }
    } catch (err) {
      console.error("Failed to download project PDF for invoice view:", err);
    } finally {
      setIsDownloadingInvoice(false);
    }
  };

  const handlePrintDetails = (e?: React.MouseEvent) => {
    if (e) e.preventDefault();
    if (isBundle) {
      printBundlePDF({
        ...activeProject,
        quote: fetchedQuote || (typeof activeProject?.quoteId === "object" ? activeProject?.quoteId : null),
        isProject: true,
      });
    } else if (isCalc) {
      printCalculatorProjectPDF({
        ...activeProject,
        calculatorSpecs: activeProject?.calculatorSpecs || fetchedQuote?.requirements || fetchedQuote?.calculatorSpecs,
        quote: fetchedQuote || (typeof activeProject?.quoteId === "object" ? activeProject?.quoteId : null),
      });
    } else {
      printProjectDetails(activeProject);
    }
  };

  const handleDownloadReceipt = async (payment: any) => {
    const pId = payment._id || payment.id;
    setDownloadingReceiptId(pId);
    try {
      await downloadReceiptPDF(activeProject, payment);
    } catch (err) {
      console.error("Failed to download receipt PDF:", err);
    } finally {
      setDownloadingReceiptId(null);
    }
  };

  const explicitAmountDue =
    activeProject.amountDue !== undefined && activeProject.amountDue !== null
      ? Number(activeProject.amountDue)
      : null;

  const hasInvoiceOrAmountQuery = Boolean(searchParams?.get("amount")) || Boolean(searchParams?.get("invoiceId"));

  // Check if payment was done in parts or has a pending balance:
  // ONLY render the Unified Payment form if the project is NOT fully paid (or has an explicit invoice/amount query)
  const isPartPayment =
    !isFullyPaid &&
    (
      pendingBalance > 0.009 ||
      isPartiallyPaid ||
      (explicitAmountDue !== null && explicitAmountDue > 0.009) ||
      (amountPaid < totalProjectCost - 0.009) ||
      activeProject.paymentStatus === "partially_paid" ||
      activeProject.paymentStatus === "partial" ||
      activeProject.paymentStatus === "pending" ||
      activeProject.paymentStatus === "unpaid" ||
      activeProject.billingType === "milestone" ||
      activeProject.billingType === "installment" ||
      activeProject.paymentOption === "half" ||
      activeProject.paymentOption === "deposit" ||
      activeProject.paymentOption === "part" ||
      activeProject.paymentOption === "custom" ||
      activeProject.paymentOption === "other" ||
      Number(activeProject.depositAmount) > 0 ||
      Number(activeProject.depositPercentage) > 0
    ) ||
    hasInvoiceOrAmountQuery;

  const depositAmount = amountPaid > 0
    ? 0
    : Number(
        activeProject.depositAmount ||
        (totalSubtotal > 0 ? totalSubtotal / 2 : (totalProjectCost > 0 ? totalProjectCost / 2 : 0))
      );

  // -------------------------------------------------------------------------
  // CASE 1: Payment Pending or Part-Payment -> UnifiedPaymentForm UI
  // -------------------------------------------------------------------------
  if (isPartPayment) {
    const searchInvoiceId = searchParams?.get("invoiceId") || undefined;
    const searchInvoiceNumber = searchParams?.get("invoiceNumber") || undefined;
    const searchMessageId = searchParams?.get("messageId") || undefined;
    const searchDescription = searchParams?.get("description") || undefined;
    const targetCost = amountPaid === 0
      ? totalSubtotal
      : (vatRate > 0 ? Math.round((pendingBalance / (1 + vatRate / 100)) * 100) / 100 : pendingBalance);

    return (
      <div className="w-full font-sans space-y-8">
        <ReceiptModal
          isOpen={showReceipt}
          onClose={() => setShowReceipt(false)}
          project={activeProject}
          payment={selectedPayment}
        />

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
          {/* Left Column: Unified Payment Form (col-span-2) */}
          <div className="lg:col-span-2">
            <UnifiedPaymentForm
              type="project"
              entityId={projectId}
              entityNumber={cleanNumber}
              title={activeProject.title || "Project Development"}
              description={
                searchDescription
                  ? `Payment for ${searchDescription}`
                  : (allAddonItems.length > 0
                    ? "Payment for accepted add-on project deliverables"
                    : (activeProject.description && !activeProject.description.includes("Selected Options:") && activeProject.description.length < 250
                      ? activeProject.description
                      : "Payment for accepted project deliverables"))
              }
              date={activeProject.createdAt}
              startDate={activeProject.startDate}
              deadline={activeProject.deadline}
              totalCost={targetCost}
              depositAmount={depositAmount}
              deliverableItems={deliverableItems}
              clientEmail={currentUser?.email || activeProject.clientEmail || ""}
              successRedirectUrl={`/dashboard/my-projects/${projectId}/payments?success=true`}
              amountPaid={amountPaid}
              isFullyPaid={isFullyPaid}
              nativeCurrency={(activeProject.currency || payments[0]?.currency || "USD").toUpperCase()}
              vatRate={vatRate}
              invoiceId={searchInvoiceId}
              onDownloadInvoice={handleViewInvoice}
              isDownloadingInvoice={isDownloadingInvoice}
              onPaymentSuccess={() => {
                refreshProject(true);
                fetchPayments(true);
                setTimeout(() => {
                  refreshProject(true);
                  fetchPayments(true);
                }, 1000);
              }}
              metadata={{
                invoiceId: searchInvoiceId,
                invoiceNumber: searchInvoiceNumber,
                messageId: searchMessageId,
                description: searchDescription,
              }}
            />
          </div>

          {/* Right Column: Need To Contact Customer Support? (col-span-1) */}
          <div className="lg:col-span-1 bg-white border border-gray-200 rounded-2xl p-8 sm:p-10 shadow-xs flex flex-col items-center justify-center text-center self-start">
            <h4 className="font-bold text-gray-900 text-lg sm:text-xl mb-1.5">
              Need To Contact Customer Support?
            </h4>
            <p className="text-xs sm:text-sm text-gray-500 mb-6 font-normal leading-relaxed">
              Contact us for further assistance.
            </p>
            <button
              type="button"
              onClick={() => router.push("/help-support")}
              className="w-full sm:w-auto bg-[#4343F0] hover:bg-[#3232b7] text-white text-xs sm:text-sm font-semibold py-3 px-8 rounded-lg shadow-sm transition-all active:scale-95 cursor-pointer text-center"
            >
              Visit Help & Support
            </button>
          </div>
        </div>

        {/* Transaction Records Breakdown (if available) */}
        {!isLoading && payments.length > 0 && (
          <div className="bg-white rounded-2xl border border-gray-200 shadow-xs overflow-hidden">
            <div className="p-6 border-b border-gray-100 bg-gray-50/50 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <h3 className="text-base font-bold text-gray-800">All Transaction Records</h3>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  disabled={isDownloadingPdf || isDownloadingInvoice}
                  onClick={handleDownloadProject}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#4343F0] hover:bg-[#3232b7] text-white text-xs font-bold rounded-lg transition-colors cursor-pointer shadow-2xs disabled:opacity-75 disabled:cursor-not-allowed"
                >
                  {isDownloadingPdf ? (
                    <>
                      <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      <span>Downloading...</span>
                    </>
                  ) : (
                    <>
                      <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                      </svg>
                      <span>Download Project (.PDF)</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={handlePrintDetails}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#4343F0] hover:bg-[#3232b7] text-white text-xs font-bold rounded-lg transition-colors cursor-pointer shadow-2xs"
                >
                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
                  </svg>
                  Print Details
                </button>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <th className="px-6 py-3 font-bold text-gray-500 uppercase">Reference</th>
                    <th className="px-6 py-3 font-bold text-gray-500 uppercase">Description</th>
                    <th className="px-6 py-3 font-bold text-gray-500 uppercase">Amount</th>
                    <th className="px-6 py-3 font-bold text-gray-500 uppercase">Date</th>
                    <th className="px-6 py-3 font-bold text-gray-500 uppercase">Status</th>
                    <th className="px-6 py-3 text-right font-bold text-gray-500 uppercase">Download Receipt</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {payments.map((payment) => (
                    <tr key={payment._id || payment.id} className="hover:bg-gray-50/60 transition-colors">
                      <td className="px-6 py-4 font-bold text-gray-700">
                        #{payment.transactionNumber || payment.paymentIntentId?.slice(-8).toUpperCase() || (payment._id || payment.id)?.slice(-8).toUpperCase()}
                      </td>
                      <td className="px-6 py-4 text-gray-600">
                        {payment.description || "Project Payment"}
                      </td>
                      <td className="px-6 py-4 font-bold text-gray-900">
                        {formatPaymentAmount(payment)}
                      </td>
                      <td className="px-6 py-4 text-gray-500">
                        {payment.createdAt ? formatDateTimeTz(payment.createdAt, { month: "short", day: "numeric", year: "numeric" }) : "—"}
                      </td>
                      <td className="px-6 py-4">
                        <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border uppercase ${getStatusColor(payment.status)}`}>
                          {payment.status}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <button
                          type="button"
                          onClick={() => handleDownloadReceipt(payment)}
                          disabled={downloadingReceiptId === (payment._id || payment.id)}
                          className="inline-flex items-center gap-1.5 text-[#4343F0] hover:text-[#2025AB] font-semibold hover:underline cursor-pointer disabled:opacity-50"
                          title="Download PDF Receipt"
                        >
                          {downloadingReceiptId === (payment._id || payment.id) ? (
                            <>
                              <div className="w-3 h-3 border-2 border-[#4343F0] border-t-transparent rounded-full animate-spin" />
                              <span>Downloading...</span>
                            </>
                          ) : (
                            <>
                              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                              </svg>
                              <span>Receipt</span>
                            </>
                          )}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    );
  }

  // -------------------------------------------------------------------------
  // CASE 2: Single Full Payment (Fully Paid) -> Project Payment Summary Card
  // -------------------------------------------------------------------------
  const totalPaidAmount = isMonthlyProject
    ? (amountPaid > 0 ? amountPaid : (totalPaidFromTransactions > 0 ? totalPaidFromTransactions : totalProjectCost))
    : (totalPaidFromTransactions > 0
        ? totalPaidFromTransactions
        : Number(
            activeProject.amountPaid ??
            totalProjectCost ??
            activeProject.totalCost ??
            activeProject.price ??
            0
          ));

  return (
    <div className="w-full font-sans space-y-8">
      <ReceiptModal
        isOpen={showReceipt}
        onClose={() => setShowReceipt(false)}
        project={activeProject}
        payment={selectedPayment}
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* Left Column: Project Payment Summary Card (col-span-2) */}
        <div className="lg:col-span-2">
          <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
            <div className="px-6 pt-6 pb-4 border-b border-gray-100 flex flex-col sm:flex-row justify-between items-start gap-4">
              <div>
                <div className="flex items-center gap-3 flex-wrap mb-3">
                  <h3 className="text-lg font-bold text-[#0d1939]">
                    {(activeProject.title || "Project Development")
                      .replace(/<br\s*\/?>/gi, " ")
                      .replace(/\s+/g, " ")
                      .trim()}
                  </h3>
                  <span className={`text-[10px] font-black uppercase tracking-widest px-2.5 py-1 rounded-full border ${getStatusColor(paymentStatus)}`}>
                    {paymentStatus.replace(/_/g, " ")}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-[10px] sm:text-xs text-gray-500">
                  <span className="whitespace-nowrap">
                    Project No: <span className="text-gray-700 font-medium">#{cleanNumber}</span>
                  </span>
                  <span className="hidden sm:inline text-gray-300">|</span>
                  <button
                    type="button"
                    disabled={isDownloadingInvoice || isDownloadingPdf}
                    onClick={handleViewInvoice}
                    className="text-xs sm:text-sm font-semibold text-[#4343F0] hover:text-[#3232b7] underline decoration-[#4343F0]/40 hover:decoration-[#4343F0] underline-offset-2 whitespace-nowrap cursor-pointer transition-colors disabled:opacity-50 inline-flex items-center gap-1.5"
                  >
                    {isDownloadingInvoice ? (
                      <>
                        <div className="w-3 h-3 border-2 border-[#4343F0] border-t-transparent rounded-full animate-spin" />
                        <span>Downloading Invoice...</span>
                      </>
                    ) : (
                      "View invoice"
                    )}
                  </button>
                </div>
              </div>

              {/* Right Side: Total Cost / Paid to Date / Pending Balance */}
              <div className="w-full sm:w-60 shrink-0 space-y-1.5 text-xs sm:text-sm self-start">
                <div className="flex justify-between items-center font-semibold">
                  <span className="text-gray-900">Total Cost</span>
                  <span className="text-gray-900 font-bold">
                    <span>{formatCurrency(totalProjectCost)}</span>
                    {isMonthlyQuoteProject && <span className="text-xs font-normal text-gray-500 ml-1">/ month</span>}
                  </span>
                </div>
                <div className="flex justify-between items-center text-green-600">
                  <span className="font-medium">Paid to Date</span>
                  <span className="font-semibold">
                    <span>{formatCurrency(amountPaid)}</span>
                    {isMonthlyQuoteProject && <span className="text-xs font-normal text-gray-500 ml-1">/ month</span>}
                  </span>
                </div>
                <div className={`flex justify-between items-center pt-1 border-t border-gray-100 font-semibold ${pendingBalance > 0.009 ? "text-red-600" : "text-gray-600"}`}>
                  <span>Pending Balance</span>
                  <span className="font-bold">
                    <span>{formatCurrency(pendingBalance)}</span>
                    {isMonthlyQuoteProject && pendingBalance > 0.009 && <span className="text-xs font-normal text-gray-500 ml-1">/ month</span>}
                  </span>
                </div>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[480px]">
                <thead>
                  <tr className="border-b border-gray-200 bg-gray-50/60">
                    <th className="text-left py-3 px-6 text-xs font-bold text-gray-500 uppercase tracking-wider">
                      Item
                    </th>
                    <th className="text-center py-3 px-6 text-xs font-bold text-gray-500 uppercase tracking-wider">
                      Duration
                    </th>
                    <th className="text-right py-3 px-6 text-xs font-bold text-gray-500 uppercase tracking-wider">
                      Amount
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {regularItems.map((item: any, idx: number) => (
                    <tr key={`reg-${idx}`}>
                      <td className="py-4 px-6 text-sm">
                        <div className="font-semibold text-[#0d1939]">{item.description}</div>
                        {item.details && <div className="text-xs text-gray-400 mt-0.5">{item.details}</div>}
                      </td>
                      <td className="py-4 px-6 text-sm text-gray-900 font-bold text-center whitespace-nowrap">
                        {isMonthlyQuoteProject ? "Monthly Service" : item.duration}
                      </td>
                      <td className="py-4 px-6 text-sm font-bold text-gray-800 text-right whitespace-nowrap">
                        <span>{formatCurrency(item.amount)}</span>
                        {isMonthlyQuoteProject && <span className="text-xs font-normal text-gray-500 ml-1">/ month</span>}
                      </td>
                    </tr>
                  ))}
                  {allAddonItems.map((addon: any, idx: number) => (
                    <tr key={`addon-${idx}`}>
                      <td className="py-4 px-6 text-sm">
                        <div className="font-semibold text-[#0d1939]">{addon.description}</div>
                        {addon.details && <div className="text-xs text-gray-400 mt-0.5">{addon.details}</div>}
                      </td>
                      <td className="py-4 px-6 text-sm text-gray-500 text-center whitespace-nowrap">
                        {addon.duration}
                      </td>
                      <td className="py-4 px-6 text-sm font-bold text-gray-800 text-right whitespace-nowrap">
                        {formatCurrency(addon.amount)}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  {vatRate > 0 && effectiveVatAmount > 0 ? (
                    <>
                      <tr className="border-t border-gray-200 bg-gray-50/20">
                        <td className="py-2.5 px-6 text-right text-xs font-semibold text-gray-500" colSpan={2}>
                          Subtotal:
                        </td>
                        <td className="py-2.5 px-6 text-right text-xs font-bold text-gray-800">
                          {formatCurrency(totalSubtotal)}
                        </td>
                      </tr>
                      <tr className="bg-gray-50/20">
                        <td className="py-2.5 px-6 text-right text-xs font-semibold text-gray-500" colSpan={2}>
                          VAT ({vatRate}%):
                        </td>
                        <td className="py-2.5 px-6 text-right text-xs font-bold text-gray-800">
                          {formatCurrency(effectiveVatAmount)}
                        </td>
                      </tr>
                      <tr className="border-t border-gray-200 bg-gray-50/40">
                        <td className="py-3 px-6 text-right text-xs font-bold text-gray-500 uppercase tracking-wider" colSpan={2}>
                          Total Paid
                        </td>
                        <td className="py-3 px-6 text-right">
                          <div className="text-sm font-black text-gray-900">
                            <span>{formatCurrency(totalPaidAmount)}</span>
                            {isMonthlyQuoteProject && <span className="text-xs font-normal text-gray-500 ml-1">/ month</span>}
                          </div>
                        </td>
                      </tr>
                    </>
                  ) : (
                    <tr className="border-t border-gray-200 bg-gray-50/30">
                      <td className="py-3 px-6" colSpan={2}></td>
                      <td className="py-3 px-6 text-right">
                        <div className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">
                          Total Paid
                        </div>
                        <div className="text-sm font-bold text-gray-800 mt-0.5">
                          <span>{formatCurrency(totalPaidAmount)}</span>
                          {isMonthlyQuoteProject && <span className="text-xs font-normal text-gray-500 ml-1">/ month</span>}
                        </div>
                      </td>
                    </tr>
                  )}
                </tfoot>
              </table>
            </div>

            <div className="px-6 py-4 flex flex-wrap justify-end gap-3 border-t border-gray-100">
              <button
                type="button"
                disabled={isDownloadingPdf || isDownloadingInvoice}
                onClick={handleDownloadProject}
                className="flex items-center gap-2 px-5 py-2 bg-[#3535b8] hover:bg-[#2a2a9a] text-white text-sm font-bold rounded transition-all shadow-sm disabled:opacity-60 cursor-pointer"
              >
                {isDownloadingPdf ? (
                  <>
                    <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    <span>Downloading...</span>
                  </>
                ) : (
                  <>
                    <svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
                      <polyline points="7 10 12 15 17 10"></polyline>
                      <line x1="12" x2="12" y1="15" y2="3"></line>
                    </svg>
                    Download Project (.PDF)
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={handlePrintDetails}
                className="flex items-center gap-2 px-5 py-2 bg-[#3535b8] hover:bg-[#2a2a9a] text-white text-sm font-bold rounded transition-all shadow-sm cursor-pointer"
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="6 9 6 2 18 2 18 9"></polyline>
                  <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"></path>
                  <rect width="12" height="8" x="6" y="14"></rect>
                </svg>
                Print Details
              </button>
            </div>
          </div>
        </div>

        {/* Right Column: Need To Contact Customer Support? (col-span-1) */}
        <div className="lg:col-span-1 bg-white border border-gray-200 rounded-2xl p-8 sm:p-10 shadow-xs flex flex-col items-center justify-center text-center self-start">
          <h4 className="font-bold text-gray-900 text-lg sm:text-xl mb-1.5">
            Need To Contact Customer Support?
          </h4>
          <p className="text-xs sm:text-sm text-gray-500 mb-6 font-normal leading-relaxed">
            Contact us for further assistance.
          </p>
          <button
            type="button"
            onClick={() => router.push("/help-support")}
            className="w-full sm:w-auto bg-[#4343F0] hover:bg-[#3232b7] text-white text-xs sm:text-sm font-semibold py-3 px-8 rounded-lg shadow-sm transition-all active:scale-95 cursor-pointer text-center"
          >
            Visit Help & Support
          </button>
        </div>
      </div>

      {/* Transaction Records Breakdown (if available) */}
      {!isLoading && payments.length > 0 && (
        <div className="bg-white rounded-2xl border border-gray-200 shadow-xs overflow-hidden">
          <div className="p-6 border-b border-gray-100 bg-gray-50/50 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <h3 className="text-base font-bold text-gray-800">All Transaction Records</h3>
            <div className="flex items-center gap-3">
              <button
                type="button"
                disabled={isDownloadingPdf || isDownloadingInvoice}
                onClick={handleDownloadProject}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#4343F0] hover:bg-[#3232b7] text-white text-xs font-bold rounded-lg transition-colors cursor-pointer shadow-2xs disabled:opacity-75 disabled:cursor-not-allowed"
              >
                {isDownloadingPdf ? (
                  <>
                    <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    <span>Downloading...</span>
                  </>
                ) : (
                  <>
                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                    </svg>
                    <span>Download Project (.PDF)</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={handlePrintDetails}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#4343F0] hover:bg-[#3232b7] text-white text-xs font-bold rounded-lg transition-colors cursor-pointer shadow-2xs"
              >
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
                </svg>
                Print Details
              </button>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-6 py-3 font-bold text-gray-500 uppercase">Reference</th>
                  <th className="px-6 py-3 font-bold text-gray-500 uppercase">Description</th>
                  <th className="px-6 py-3 font-bold text-gray-500 uppercase">Amount</th>
                  <th className="px-6 py-3 font-bold text-gray-500 uppercase">Date</th>
                  <th className="px-6 py-3 font-bold text-gray-500 uppercase">Status</th>
                  <th className="px-6 py-3 text-right font-bold text-gray-500 uppercase">Download Receipt</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {payments.map((payment) => (
                  <tr key={payment._id || payment.id} className="hover:bg-gray-50/60 transition-colors">
                    <td className="px-6 py-4 font-bold text-gray-700">
                      #{payment.transactionNumber || payment.paymentIntentId?.slice(-8).toUpperCase() || (payment._id || payment.id)?.slice(-8).toUpperCase()}
                    </td>
                    <td className="px-6 py-4 text-gray-600">
                      {payment.description || "Project Payment"}
                    </td>
                    <td className="px-6 py-4 font-bold text-gray-900">
                      {formatPaymentAmount(payment)}
                    </td>
                    <td className="px-6 py-4 text-gray-500">
                      {payment.createdAt ? formatDateTimeTz(payment.createdAt, { month: "short", day: "numeric", year: "numeric" }) : "—"}
                    </td>
                    <td className="px-6 py-4">
                      <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border uppercase ${getStatusColor(payment.status)}`}>
                        {payment.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <button
                        type="button"
                        onClick={() => handleDownloadReceipt(payment)}
                        disabled={downloadingReceiptId === (payment._id || payment.id)}
                        className="inline-flex items-center gap-1.5 text-[#4343F0] hover:text-[#2025AB] font-semibold hover:underline cursor-pointer disabled:opacity-50"
                        title="Download PDF Receipt"
                      >
                        {downloadingReceiptId === (payment._id || payment.id) ? (
                          <>
                            <div className="w-3 h-3 border-2 border-[#4343F0] border-t-transparent rounded-full animate-spin" />
                            <span>Downloading...</span>
                          </>
                        ) : (
                          <>
                            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                            </svg>
                            <span>Receipt</span>
                          </>
                        )}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
