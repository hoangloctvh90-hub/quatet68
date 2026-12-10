import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUpRight,
  Check,
  ChevronDown,
  Copy,
  Gift,
  MessageCircle,
  Minus,
  Plus,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import {
  BUDGET_TIERS,
  DISCOUNT_RULES,
  DRINK_OPTIONS,
  FREE_SERVICE_RULES,
  INGREDIENT_JARS,
  PACKAGING_OPTIONS,
  formatVnd,
  getDiscountTier,
  getJarPrice,
  type BudgetTierId,
  type DrinkOptionId,
} from '../data/builderData';
import type { AdvisorPageContext } from '../data/consultantPrompt';
import { ZALO_CONTACTS } from '../data/slides';
import { MediaFrame } from './MediaFrame';

interface GiftBoxBuilderProps {
  onBackToCatalogue: () => void;
  onContextChange?: (ctx: Partial<AdvisorPageContext>) => void;
}

export function GiftBoxBuilder({
  onBackToCatalogue,
  onContextChange,
}: GiftBoxBuilderProps) {
  const [selectedBudgetId, setSelectedBudgetId] = useState<BudgetTierId>('350_550');
  const [selectedPkgId, setSelectedPkgId] = useState<string>(PACKAGING_OPTIONS[0].id);
  const [selectedLayoutId, setSelectedLayoutId] = useState<string>(
    PACKAGING_OPTIONS[0].layouts[0].id
  );
  const [pkgExpanded, setPkgExpanded] = useState<boolean>(true);
  const [step2Expanded, setStep2Expanded] = useState<boolean>(true);
  const [detailsOpen, setDetailsOpen] = useState<boolean>(false);
  const [jarCounts, setJarCounts] = useState<Record<string, number>>({});
  const [selectedDrink, setSelectedDrink] = useState<DrinkOptionId | null>(
    PACKAGING_OPTIONS[0].layouts[0].allowedDrinks[0] ?? null
  );
  const [boxQuantity, setBoxQuantity] = useState<number>(1);
  const [wantHandwriting, setWantHandwriting] = useState<boolean>(true);
  const [wantLogo, setWantLogo] = useState<boolean>(true);
  const [wantCustomCard, setWantCustomCard] = useState<boolean>(true);
  const [confirmed, setConfirmed] = useState<boolean>(false);
  const [copied, setCopied] = useState<boolean>(false);
  const [validationMsg, setValidationMsg] = useState<string>('');
  const step2Ref = useRef<HTMLDivElement>(null);
  const step3Ref = useRef<HTMLDivElement>(null);

  const activeBudget = useMemo(
    () => BUDGET_TIERS.find((b) => b.id === selectedBudgetId) ?? BUDGET_TIERS[0],
    [selectedBudgetId]
  );

  const filteredPackages = useMemo(
    () => PACKAGING_OPTIONS.filter((p) => p.budgetTierId === selectedBudgetId),
    [selectedBudgetId]
  );

  const activePkg = useMemo(
    () =>
      filteredPackages.find((p) => p.id === selectedPkgId) ??
      filteredPackages[0] ??
      PACKAGING_OPTIONS[0],
    [filteredPackages, selectedPkgId]
  );

  const activeLayout = useMemo(
    () => activePkg.layouts.find((l) => l.id === selectedLayoutId) ?? activePkg.layouts[0],
    [activePkg, selectedLayoutId]
  );

  const totalJarsSelected = useMemo(
    () => Object.values(jarCounts).reduce((sum, n) => sum + n, 0),
    [jarCounts]
  );

  const jarSizeLabel = activeLayout.jarSize === 'nho' ? 'Hũ nhỏ' : 'Hũ lớn';

  const activeDrinkObj =
    selectedDrink && activeLayout.allowedDrinks.includes(selectedDrink)
      ? DRINK_OPTIONS[selectedDrink]
      : null;

  const selectedJarLines = useMemo(() => {
    return INGREDIENT_JARS.filter((j) => (jarCounts[j.id] ?? 0) > 0).map((jar) => {
      const count = 1;
      const unitPrice = getJarPrice(jar, activeLayout.jarSize);
      return {
        jar,
        count,
        unitPrice,
        lineTotal: unitPrice,
      };
    });
  }, [activeLayout.jarSize, jarCounts]);

  const currentJarsTotal = selectedJarLines.reduce((sum, item) => sum + item.lineTotal, 0);
  const ingredientsPerBox = currentJarsTotal + (activeDrinkObj ? activeDrinkObj.price : 0);
  const unitBoxPrice = activePkg.price + ingredientsPerBox;

  useEffect(() => {
    if (!onContextChange) return;
    onContextChange({
      budgetLabel: activeBudget.label,
      packageName: activePkg.name,
      layoutLabel: activeLayout.label,
      drinkLabel: activeDrinkObj
        ? `${activeDrinkObj.name} (${activeDrinkObj.sizeLabel})`
        : 'Không kèm rượu/trà',
      selectedJars: selectedJarLines.map((item) => item.jar.name),
      boxQuantity,
    });
  }, [
    activeBudget.label,
    activeDrinkObj,
    activeLayout.label,
    activePkg.name,
    boxQuantity,
    onContextChange,
    selectedJarLines,
  ]);

  const getEffectiveMaxBudget = (
    baseCostWithDrink: number,
    jarCount: number,
    jarSize: 'nho' | 'lon',
    tierMaxBudget: number
  ) => {
    const cheapestDistinctSum = INGREDIENT_JARS.map((j) => getJarPrice(j, jarSize))
      .sort((a, b) => a - b)
      .slice(0, jarCount)
      .reduce((sum, p) => sum + p, 0);
    return Math.max(tierMaxBudget, baseCostWithDrink + cheapestDistinctSum);
  };

  const effectiveMaxBudget = useMemo(
    () =>
      getEffectiveMaxBudget(
        activePkg.price + (activeDrinkObj ? activeDrinkObj.price : 0),
        activeLayout.jarCount,
        activeLayout.jarSize,
        activeBudget.maxBudget
      ),
    [
      activeBudget.maxBudget,
      activeDrinkObj,
      activeLayout.jarCount,
      activeLayout.jarSize,
      activePkg.price,
    ]
  );

  // Silent budget cap check for picking 1 distinct unselected jar
  const canPickCandidateJar = (candidateJarId: string): boolean => {
    if ((jarCounts[candidateJarId] ?? 0) > 0) return true;
    if (totalJarsSelected >= activeLayout.jarCount) return false;
    const candidate = INGREDIENT_JARS.find((j) => j.id === candidateJarId);
    if (!candidate) return false;

    const candidatePrice = getJarPrice(candidate, activeLayout.jarSize);
    const futureSlots = activeLayout.jarCount - totalJarsSelected - 1;
    const minFutureDistinctCost = INGREDIENT_JARS.filter(
      (j) => (jarCounts[j.id] ?? 0) === 0 && j.id !== candidateJarId
    )
      .map((j) => getJarPrice(j, activeLayout.jarSize))
      .sort((a, b) => a - b)
      .slice(0, futureSlots)
      .reduce((sum, p) => sum + p, 0);

    return unitBoxPrice + candidatePrice + minFutureDistinctCost <= effectiveMaxBudget;
  };

  const trimJarsToConstraints = (
    counts: Record<string, number>,
    maxCount: number,
    jarSize: 'nho' | 'lon',
    baseCostWithDrink: number,
    maxBudget: number
  ) => {
    const effMax = getEffectiveMaxBudget(baseCostWithDrink, maxCount, jarSize, maxBudget);
    const next: Record<string, number> = {};
    let taken = 0;
    let runningCost = baseCostWithDrink;

    // Max 1 of each ingredient; keep items only if remaining slots can be filled distinctly within effMax
    for (const jar of INGREDIENT_JARS) {
      if ((counts[jar.id] ?? 0) <= 0) continue;
      if (taken >= maxCount) break;
      const p = getJarPrice(jar, jarSize);
      const futureSlots = maxCount - taken - 1;
      const minFuture = INGREDIENT_JARS.filter(
        (other) => !next[other.id] && other.id !== jar.id
      )
        .map((other) => getJarPrice(other, jarSize))
        .sort((a, b) => a - b)
        .slice(0, futureSlots)
        .reduce((sum, v) => sum + v, 0);

      if (runningCost + p + minFuture <= effMax) {
        next[jar.id] = 1;
        taken += 1;
        runningCost += p;
      }
    }
    return next;
  };

  const scrollToStep2 = () => {
    window.setTimeout(() => {
      step2Ref.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
  };

  const scrollToStep3 = () => {
    window.setTimeout(() => {
      step3Ref.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
  };

  const handleSelectBudget = (budgetId: BudgetTierId) => {
    const tier = BUDGET_TIERS.find((b) => b.id === budgetId);
    if (!tier) return;
    const firstPkg = PACKAGING_OPTIONS.find((p) => p.budgetTierId === budgetId);
    setSelectedBudgetId(budgetId);
    if (firstPkg) {
      const defaultLayout = firstPkg.layouts[0];
      setSelectedPkgId(firstPkg.id);
      setSelectedLayoutId(defaultLayout.id);
      setSelectedDrink(defaultLayout.allowedDrinks[0] ?? null);
    }
    setJarCounts({});
    setPkgExpanded(true);
    setStep2Expanded(true);
    setConfirmed(false);
    setValidationMsg('');
  };

  const handleSelectPackage = (pkgId: string) => {
    const pkg = filteredPackages.find((p) => p.id === pkgId);
    if (!pkg) return;
    const defaultLayout = pkg.layouts[0];
    const nextDrink =
      defaultLayout.allowedDrinks.length === 0
        ? null
        : selectedDrink && defaultLayout.allowedDrinks.includes(selectedDrink)
          ? selectedDrink
          : defaultLayout.allowedDrinks[0];
    const baseCost = pkg.price + (nextDrink ? DRINK_OPTIONS[nextDrink].price : 0);
    const trimmed = trimJarsToConstraints(
      jarCounts,
      defaultLayout.jarCount,
      defaultLayout.jarSize,
      baseCost,
      activeBudget.maxBudget
    );

    setSelectedPkgId(pkg.id);
    setSelectedLayoutId(defaultLayout.id);
    setSelectedDrink(nextDrink);
    setJarCounts(trimmed);
    setConfirmed(false);
    setValidationMsg('');
    setPkgExpanded(false);
    setStep2Expanded(true);
    scrollToStep2();
  };

  const handleSelectLayout = (layoutId: string) => {
    const layout = activePkg.layouts.find((l) => l.id === layoutId);
    if (!layout) return;
    const nextDrink =
      layout.allowedDrinks.length === 0
        ? null
        : selectedDrink && layout.allowedDrinks.includes(selectedDrink)
          ? selectedDrink
          : layout.allowedDrinks[0];
    const baseCost = activePkg.price + (nextDrink ? DRINK_OPTIONS[nextDrink].price : 0);
    const trimmed = trimJarsToConstraints(
      jarCounts,
      layout.jarCount,
      layout.jarSize,
      baseCost,
      activeBudget.maxBudget
    );
    const trimmedTotal = Object.values(trimmed).reduce((sum, n) => sum + n, 0);

    setSelectedLayoutId(layout.id);
    setSelectedDrink(nextDrink);
    setJarCounts(trimmed);
    setConfirmed(false);
    setValidationMsg('');
    if (trimmedTotal < layout.jarCount || (layout.drinkRequired && !nextDrink)) {
      setStep2Expanded(true);
    }
  };

  const handleSelectDrink = (drinkId: DrinkOptionId) => {
    const drinkCost = DRINK_OPTIONS[drinkId].price;
    const trimmed = trimJarsToConstraints(
      jarCounts,
      activeLayout.jarCount,
      activeLayout.jarSize,
      activePkg.price + drinkCost,
      activeBudget.maxBudget
    );
    const trimmedTotal = Object.values(trimmed).reduce((sum, n) => sum + n, 0);

    setSelectedDrink(drinkId);
    setJarCounts(trimmed);
    setConfirmed(false);
    setValidationMsg('');
    if (trimmedTotal === activeLayout.jarCount) {
      setStep2Expanded(false);
      scrollToStep3();
    } else {
      setStep2Expanded(true);
    }
  };

  const handleToggleJar = (jarId: string) => {
    setConfirmed(false);
    setValidationMsg('');

    const isChosen = (jarCounts[jarId] ?? 0) > 0;
    const nextCounts = { ...jarCounts };

    if (isChosen) {
      delete nextCounts[jarId];
      setJarCounts(nextCounts);
      return;
    }

    if (!canPickCandidateJar(jarId)) return;

    nextCounts[jarId] = 1;
    const nextTotal = totalJarsSelected + 1;
    const hasRequiredDrink =
      !activeLayout.drinkRequired ||
      (selectedDrink !== null && activeLayout.allowedDrinks.includes(selectedDrink));

    setJarCounts(nextCounts);

    if (nextTotal === activeLayout.jarCount && hasRequiredDrink) {
      setStep2Expanded(false);
      scrollToStep3();
    }
  };

  const handleAutoFill = () => {
    setConfirmed(false);
    setValidationMsg('');
    const drinkId =
      activeLayout.drinkRequired && !selectedDrink && activeLayout.allowedDrinks.length > 0
        ? activeLayout.allowedDrinks[0]
        : selectedDrink;
    const drinkPrice =
      drinkId && activeLayout.allowedDrinks.includes(drinkId)
        ? DRINK_OPTIONS[drinkId].price
        : 0;

    if (drinkId && drinkId !== selectedDrink) {
      setSelectedDrink(drinkId);
    }

    const effMax = getEffectiveMaxBudget(
      activePkg.price + drinkPrice,
      activeLayout.jarCount,
      activeLayout.jarSize,
      activeBudget.maxBudget
    );

    const next: Record<string, number> = { ...jarCounts };
    let runningCost = activePkg.price + drinkPrice + currentJarsTotal;
    let remaining = activeLayout.jarCount - totalJarsSelected;

    while (remaining > 0) {
      const futureSlots = remaining - 1;
      const unselected = INGREDIENT_JARS.filter((j) => !next[j.id]);
      const eligible = unselected.filter((candidate) => {
        const cPrice = getJarPrice(candidate, activeLayout.jarSize);
        const minFuture = unselected
          .filter((other) => other.id !== candidate.id)
          .map((other) => getJarPrice(other, activeLayout.jarSize))
          .sort((a, b) => a - b)
          .slice(0, futureSlots)
          .reduce((sum, p) => sum + p, 0);
        return runningCost + cPrice + minFuture <= effMax;
      });

      const chosenJar =
        eligible.length > 0
          ? eligible[remaining % eligible.length]
          : unselected.reduce((cheapest, j) =>
              getJarPrice(j, activeLayout.jarSize) <
              getJarPrice(cheapest, activeLayout.jarSize)
                ? j
                : cheapest
            );

      next[chosenJar.id] = 1;
      runningCost += getJarPrice(chosenJar, activeLayout.jarSize);
      remaining -= 1;
    }

    setJarCounts(next);
    setStep2Expanded(false);
    scrollToStep3();
  };

  const handleResetJars = () => {
    setJarCounts({});
    setConfirmed(false);
    setValidationMsg('');
    setStep2Expanded(true);
  };

  const handleQuantityChange = (rawVal: number) => {
    const clamped = Number.isNaN(rawVal)
      ? 1
      : Math.max(1, Math.min(10000, Math.floor(rawVal)));
    setBoxQuantity(clamped);
    setConfirmed(false);
  };

  const discountInfo = getDiscountTier(boxQuantity);
  const subtotalAllBoxes = unitBoxPrice * boxQuantity;
  const discountAmount = Math.round((subtotalAllBoxes * discountInfo.discountPercent) / 100);
  const grandTotal = subtotalAllBoxes - discountAmount;
  const unitPriceAfterDiscount = Math.round(grandTotal / Math.max(1, boxQuantity));

  const missingJars = Math.max(0, activeLayout.jarCount - totalJarsSelected);
  const missingDrink = activeLayout.drinkRequired && !activeDrinkObj;
  const isBoxComplete = missingJars === 0 && !missingDrink;

  const unlockedServicesList = useMemo(() => {
    const list: string[] = [];
    if (discountInfo.freeHandwriting && wantHandwriting) list.push('Dịch vụ viết tay');
    if (discountInfo.freeShipping) list.push('Freeship');
    if (discountInfo.freeLogo && wantLogo) list.push('Free logo doanh nghiệp');
    if (discountInfo.freeCustomCard && wantCustomCard) list.push('Free in thiệp thiết kế');
    return list;
  }, [
    discountInfo.freeCustomCard,
    discountInfo.freeHandwriting,
    discountInfo.freeLogo,
    discountInfo.freeShipping,
    wantCustomCard,
    wantHandwriting,
    wantLogo,
  ]);

  // Dynamic upsell calculations in exact VND
  const nextDiscountUpsell = useMemo(() => {
    const nextRule = discountInfo.nextHigherRule;
    if (!nextRule) return null;
    const needQty = Math.max(0, nextRule.minQty - boxQuantity);
    const totalAtNext = unitBoxPrice * nextRule.minQty;
    const saveAtNext = Math.round((totalAtNext * nextRule.percent) / 100);
    const extraSave = Math.max(0, saveAtNext - discountAmount);
    return {
      nextRule,
      needQty,
      saveAtNext,
      extraSave,
    };
  }, [boxQuantity, discountAmount, discountInfo.nextHigherRule, unitBoxPrice]);

  const orderSummaryText = useMemo(() => {
    const lines = [
      `[TƯ VẤN SET QUÀ TẾT TRÂN GIAO 2027]`,
      `- Mức ngân sách: ${activeBudget.label}`,
      `- Bao bì: ${activePkg.name} (${activeLayout.label})`,
      `- Thành phần bên trong (${jarSizeLabel}):`,
      ...selectedJarLines.map((l) => `  • ${l.jar.name} ×${l.count}`),
    ];
    if (activeDrinkObj) {
      lines.push(`- Thức uống kèm: ${activeDrinkObj.name} (${activeDrinkObj.sizeLabel})`);
    }
    lines.push(`- Đơn giá 1 set hoàn chỉnh: ${formatVnd(unitBoxPrice)}`);
    lines.push(`- Số lượng đặt: ${boxQuantity} set`);
    if (discountInfo.discountPercent > 0) {
      lines.push(
        `- Chiết khấu áp dụng (${discountInfo.tierLabel}): -${formatVnd(discountAmount)}`
      );
    }
    if (unlockedServicesList.length > 0) {
      lines.push(`- Dịch vụ miễn phí: ${unlockedServicesList.join(', ')}`);
    }
    lines.push(
      `=> TỔNG TẠM TÍNH: ${formatVnd(grandTotal)} (~${formatVnd(unitPriceAfterDiscount)}/set)`
    );
    return lines.join('\n');
  }, [
    activeBudget.label,
    activeDrinkObj,
    activeLayout.label,
    activePkg.name,
    boxQuantity,
    discountAmount,
    discountInfo.discountPercent,
    discountInfo.tierLabel,
    grandTotal,
    jarSizeLabel,
    selectedJarLines,
    unitBoxPrice,
    unitPriceAfterDiscount,
    unlockedServicesList,
  ]);

  const handleConfirmAndPrepareZalo = async () => {
    if (!isBoxComplete) {
      const parts: string[] = [];
      if (missingJars > 0)
        parts.push(`cần chọn đủ thêm ${missingJars} ${jarSizeLabel.toLowerCase()}`);
      if (missingDrink) parts.push('cần chọn 1 chai rượu/trà đi kèm');
      setValidationMsg(`Set quà chưa đủ thành phần: ${parts.join(' và ')}.`);
      return;
    }

    setValidationMsg('');
    setConfirmed(true);
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(orderSummaryText);
        setCopied(true);
        window.setTimeout(() => setCopied(false), 3000);
      }
    } catch {
      setCopied(false);
    }
  };

  const handleCopyOnly = async () => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(orderSummaryText);
        setCopied(true);
        window.setTimeout(() => setCopied(false), 3000);
      }
    } catch {
      setCopied(false);
    }
  };

  return (
    <section
      aria-label="Tự thiết kế hộp quà Tết theo ngân sách"
      className="min-h-screen bg-[#FAF5EC] text-[#2A0A0B] py-8 md:py-12"
    >
      <div className="max-w-[1220px] mx-auto px-4 sm:px-6">
        {/* Top Intro */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-[#E5D8C3]">
          <div>
            <p className="text-xs font-medium text-[#6E494A] mb-1.5">
              Trân Giao · Tự chọn thành phần chuẩn ngân sách
            </p>
            <h1 className="font-editorial text-2xl sm:text-3xl md:text-4xl font-semibold text-[#781214]">
              Tự thiết kế set quà theo ngân sách
            </h1>
            <p className="mt-2 text-sm sm:text-base text-[#5A3A3B] max-w-2xl">
              Chọn mức ngân sách trước—hệ thống sẽ gợi ý mẫu hộp phù hợp và tự cân đối nguyên liệu
              bên trong để luôn vừa vặn trong tầm giá bạn mong muốn.
            </p>
          </div>
          <button
            type="button"
            onClick={onBackToCatalogue}
            className="px-4 py-2 text-xs font-semibold text-[#781214] border border-[#781214] hover:bg-[#781214] hover:text-white rounded-lg transition-colors whitespace-nowrap shrink-0 self-start cursor-pointer"
          >
            Xem lại Catalogue 18 trang
          </button>
        </div>

        <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* LEFT / MOBILE FULL FLOW */}
          <div className="lg:col-span-8 space-y-8">
            {/* BƯỚC 1: CHỌN NGÂN SÁCH & MẪU BAO BÌ */}
            <div>
              {!pkgExpanded ? (
                <div className="p-4 rounded-xl border border-[#DFCFAF] bg-[#FFFDF9]">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div className="w-20 h-15 rounded-lg bg-[#F6EFE2] border border-[#EFE5D4] p-1 shrink-0 flex items-center justify-center overflow-hidden">
                        <MediaFrame
                          src={activePkg.imageSrc}
                          alt={`Bao bì ${activePkg.name}`}
                          title={activePkg.name}
                          className="w-full h-full object-contain"
                        />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-[#6E494A]">
                          01. Ngân sách {activeBudget.label} · Mẫu hộp đã chọn
                        </p>
                        <h2 className="font-editorial text-lg font-semibold text-[#781214] mt-0.5">
                          {activePkg.name}
                        </h2>
                        <p className="text-xs text-[#5A3A3B] truncate">{activeLayout.label}</p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setPkgExpanded(true)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#781214] border border-[#781214] hover:bg-[#781214] hover:text-white rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <span>Đổi ngân sách / mẫu hộp</span>
                      <ChevronDown className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-6">
                  {/* 1A: Budget Tier Buttons */}
                  <div>
                    <h2 className="font-editorial text-xl sm:text-2xl font-semibold text-[#2A0A0B] mb-3">
                      01. Chọn ngân sách bạn mong muốn
                    </h2>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      {BUDGET_TIERS.map((tier) => {
                        const active = tier.id === selectedBudgetId;
                        return (
                          <button
                            key={tier.id}
                            type="button"
                            onClick={() => handleSelectBudget(tier.id)}
                            className={`text-left p-4 rounded-xl border transition-all cursor-pointer ${
                              active
                                ? 'bg-[#781214] text-white border-[#781214] shadow-sm'
                                : 'bg-[#FFFDF9] text-[#2A0A0B] border-[#E5D8C3] hover:border-[#781214]'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-mono tabular-nums text-base sm:text-lg font-bold">
                                {tier.label}
                              </span>
                              {active && <Check className="w-4 h-4 shrink-0" />}
                            </div>
                            <p
                              className={`text-xs mt-1 leading-relaxed ${
                                active ? 'text-[#FAF5EC]/90' : 'text-[#6E494A]'
                              }`}
                            >
                              {tier.tagline}
                            </p>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* 1B: Filtered Packaging Cards (NO prices shown) */}
                  <div>
                    <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3.5">
                      <h3 className="font-editorial text-lg sm:text-xl font-semibold text-[#2A0A0B]">
                        Chọn mẫu hộp phù hợp ngân sách {activeBudget.label}
                      </h3>
                      <span className="text-xs text-[#6E494A]">
                        Bấm vào mẫu để chọn & chuyển bước 2
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3.5">
                      {filteredPackages.map((pkg) => {
                        const isSelected = pkg.id === activePkg.id;
                        return (
                          <button
                            key={pkg.id}
                            type="button"
                            onClick={() => handleSelectPackage(pkg.id)}
                            className={`group text-left rounded-xl border p-3.5 transition-all duration-150 cursor-pointer flex flex-col justify-between ${
                              isSelected
                                ? 'bg-[#FFFDF9] border-[#781214] ring-2 ring-[#781214]/20 shadow-sm'
                                : 'bg-[#FFFDF9] border-[#E5D8C3] hover:border-[#8B1A1A]'
                            }`}
                          >
                            <div>
                              <div className="overflow-hidden rounded-lg border border-[#EFE5D4] bg-[#F6EFE2] aspect-[4/3] p-1.5 flex items-center justify-center">
                                <MediaFrame
                                  src={pkg.imageSrc}
                                  alt={`Bao bì ${pkg.name}`}
                                  title={pkg.name}
                                  className="w-full h-full object-contain"
                                />
                              </div>
                              <h4 className="mt-3 text-base font-semibold text-[#2A0A0B]">
                                {pkg.name}
                              </h4>
                              <p className="mt-1 text-xs font-medium text-[#781214]">
                                {activeBudget.packageOptNote}
                              </p>
                              <p className="mt-1 text-xs text-[#6E494A] leading-relaxed">
                                {pkg.capacitySummary}
                              </p>
                            </div>

                            <div className="mt-3 pt-2.5 border-t border-[#EFE5D4] flex items-center justify-between text-[11px] font-semibold">
                              <span className={isSelected ? 'text-[#781214]' : 'text-[#8C6869]'}>
                                {isSelected ? 'Đang chọn · Bấm để xác nhận' : 'Bấm để chọn mẫu này'}
                              </span>
                              {isSelected && <Check className="w-3.5 h-3.5 text-[#781214]" />}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* BƯỚC 2: CHỌN NGUYÊN LIỆU BÊN TRONG (ẨN GIÁ TỪNG MÓN, CHẠY NGẦM TRẦN NGÂN SÁCH) */}
            <div id="builder-step-2" ref={step2Ref} className="scroll-mt-20">
              {!step2Expanded && isBoxComplete ? (
                <div className="p-4 rounded-xl border border-[#DFCFAF] bg-[#FFFDF9] space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-[#6E494A]">
                        02. Nguyên liệu bên trong đã chọn
                      </p>
                      <h2 className="font-editorial text-lg font-semibold text-[#781214] mt-0.5">
                        {totalJarsSelected}/{activeLayout.jarCount} {jarSizeLabel}
                        {activeDrinkObj ? ` + ${activeDrinkObj.name}` : ''}
                      </h2>
                    </div>

                    <button
                      type="button"
                      onClick={() => setStep2Expanded(true)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#781214] border border-[#781214] hover:bg-[#781214] hover:text-white rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Chọn lại nguyên liệu</span>
                    </button>
                  </div>

                  <div className="pt-2.5 border-t border-[#EFE5D4] flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-[#4A2526]">
                    {selectedJarLines.map((line) => (
                      <span key={line.jar.id} className="inline-flex items-center gap-1">
                        <Check className="w-3 h-3 text-[#781214] shrink-0" />
                        <span className="font-medium">{line.jar.name}</span>
                        <span className="font-mono tabular-nums text-[#6E494A]">
                          ×{line.count}
                        </span>
                      </span>
                    ))}
                    {activeDrinkObj && (
                      <span className="inline-flex items-center gap-1">
                        <Check className="w-3 h-3 text-[#781214] shrink-0" />
                        <span className="font-medium">
                          {activeDrinkObj.name} ({activeDrinkObj.sizeLabel})
                        </span>
                      </span>
                    )}
                  </div>
                </div>
              ) : (
                <>
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
                    <div>
                      <h2 className="font-editorial text-xl sm:text-2xl font-semibold text-[#2A0A0B]">
                        02. Chọn nguyên liệu bên trong
                      </h2>
                      <p className="text-xs sm:text-sm text-[#5A3A3B] mt-1">
                        {activePkg.name} dùng{' '}
                        <span className="font-semibold text-[#781214]">{jarSizeLabel}</span> · Đã
                        chọn:{' '}
                        <span className="font-mono tabular-nums font-semibold text-[#781214]">
                          {totalJarsSelected} / {activeLayout.jarCount} hũ
                        </span>{' '}
                        · Mỗi món tối đa 1 hũ
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={handleAutoFill}
                        disabled={totalJarsSelected >= activeLayout.jarCount}
                        className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg bg-[#FFFDF9] border border-[#DFCFAF] text-[#781214] hover:border-[#781214] disabled:opacity-40 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>Điền nhanh gợi ý</span>
                      </button>
                      <button
                        type="button"
                        onClick={handleResetJars}
                        disabled={totalJarsSelected === 0}
                        className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg bg-[#FFFDF9] border border-[#E5D8C3] text-[#6E494A] hover:text-[#2A0A0B] disabled:opacity-40 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>Chọn lại</span>
                      </button>
                    </div>
                  </div>

                  {/* Layout Selector placed directly inside Step 2 for multi-option boxes */}
                  {activePkg.layouts.length > 1 && (
                    <div className="mb-4 p-4 rounded-xl border border-[#DFCFAF] bg-[#FFFDF9]">
                      <p className="text-xs font-semibold text-[#781214] mb-2.5">
                        Chọn cấu hình hộp {activePkg.name}:
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {activePkg.layouts.map((layout) => {
                          const active = layout.id === activeLayout.id;
                          return (
                            <button
                              key={layout.id}
                              type="button"
                              onClick={() => handleSelectLayout(layout.id)}
                              className={`flex items-center justify-between gap-2 px-3.5 py-2.5 text-xs sm:text-sm font-semibold rounded-lg border text-left transition-colors cursor-pointer ${
                                active
                                  ? 'bg-[#781214] text-white border-[#781214]'
                                  : 'bg-[#FAF5EC] text-[#4A2526] border-[#DFCFAF] hover:border-[#781214]'
                              }`}
                            >
                              <span>{layout.label}</span>
                              {active && <Check className="w-4 h-4 shrink-0" />}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Drink / Tea Slot placed first when packaging includes a drink/tea (NO prices shown) */}
                  {activeLayout.allowedDrinks.length > 0 && (
                    <div className="mb-4 p-4 rounded-xl border border-[#DFCFAF] bg-[#FFFDF9]">
                      <p className="text-xs font-semibold text-[#781214] mb-3">
                        Chọn 01 thức uống đi kèm trong set {activePkg.name}:
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {activeLayout.allowedDrinks.map((drinkId) => {
                          const drink = DRINK_OPTIONS[drinkId];
                          const isChosen = selectedDrink === drink.id;
                          return (
                            <button
                              key={drink.id}
                              type="button"
                              onClick={() => handleSelectDrink(drink.id)}
                              className={`flex items-center justify-between gap-3 p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                                isChosen
                                  ? 'bg-[#FAF5EC] border-[#781214] ring-1 ring-[#781214]'
                                  : 'bg-white border-[#E5D8C3] hover:border-[#781214]'
                              }`}
                            >
                              <div className="flex items-center gap-3 min-w-0">
                                <MediaFrame
                                  src={drink.imageSrc}
                                  alt={drink.name}
                                  title={drink.name}
                                  className="w-14 h-16 rounded-lg object-cover border border-[#EFE5D4] shrink-0"
                                />
                                <div className="min-w-0">
                                  <p className="text-sm font-semibold text-[#2A0A0B]">
                                    {drink.name}
                                  </p>
                                  <p className="text-xs text-[#6E494A] mt-0.5">{drink.sizeLabel}</p>
                                </div>
                              </div>
                              <div
                                className={`w-5 h-5 rounded-full border flex items-center justify-center shrink-0 ${
                                  isChosen
                                    ? 'bg-[#781214] border-[#781214] text-white'
                                    : 'border-[#C9B79C]'
                                }`}
                              >
                                {isChosen && <Check className="w-3 h-3" />}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* 9 Ingredient Jars Grid — 1 tap toggle (max 1 per ingredient), NO individual prices */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    {INGREDIENT_JARS.map((jar) => {
                      const isChosen = (jarCounts[jar.id] ?? 0) > 0;
                      const fitsBudget = canPickCandidateJar(jar.id);
                      const slotsFull = totalJarsSelected >= activeLayout.jarCount && !isChosen;
                      const blockedByBudget = !isChosen && !slotsFull && !fitsBudget;
                      const disabled = slotsFull || blockedByBudget;

                      return (
                        <button
                          key={jar.id}
                          type="button"
                          onClick={() => handleToggleJar(jar.id)}
                          disabled={disabled}
                          aria-pressed={isChosen}
                          className={`flex items-center justify-between gap-3 p-3 rounded-xl border text-left transition-all ${
                            isChosen
                              ? 'bg-[#FAF5EC] border-[#781214] ring-1 ring-[#781214] cursor-pointer'
                              : disabled
                                ? 'bg-[#FAF5EC]/60 border-[#E5D8C3] opacity-60 cursor-not-allowed'
                                : 'bg-[#FFFDF9] border-[#E5D8C3] hover:border-[#781214] cursor-pointer'
                          }`}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <MediaFrame
                              src={jar.imageSrc}
                              alt={jar.name}
                              title={jar.name}
                              className="w-16 h-16 rounded-lg object-cover border border-[#EFE5D4] shrink-0"
                            />
                            <div className="min-w-0">
                              <h3 className="text-sm font-semibold text-[#2A0A0B] truncate">
                                {jar.name}
                              </h3>
                              <p className="text-xs text-[#6E494A] mt-0.5">{jarSizeLabel}</p>
                              {blockedByBudget ? (
                                <p className="text-[11px] font-medium text-[#9A3412] mt-0.5">
                                  Vượt trần ngân sách {activeBudget.shortLabel}
                                </p>
                              ) : isChosen ? (
                                <p className="text-[11px] font-semibold text-[#781214] mt-0.5">
                                  Đã chọn · Bấm để bỏ
                                </p>
                              ) : null}
                            </div>
                          </div>

                          <div
                            className={`w-6 h-6 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                              isChosen
                                ? 'bg-[#781214] border-[#781214] text-white'
                                : 'border-[#C9B79C] bg-white'
                            }`}
                          >
                            {isChosen && <Check className="w-3.5 h-3.5" />}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </>
              )}
            </div>

            {/* BƯỚC 3: SỐ LƯỢNG, TIỀN TẠM TÍNH (ĐÓNG/MỞ), CHIẾT KHẤU & DỊCH VỤ MIỄN PHÍ */}
            <div id="builder-step-3" ref={step3Ref} className="scroll-mt-20 space-y-5">
              {/* 3A: Nhập số lượng & Tiền tạm tính */}
              <div className="p-5 sm:p-6 rounded-xl border border-[#E5D8C3] bg-[#FFFDF9]">
                <h2 className="font-editorial text-xl sm:text-2xl font-semibold text-[#2A0A0B]">
                  03. Nhập số lượng & Tiền tạm tính
                </h2>

                <div className="mt-4 flex flex-wrap items-center gap-4">
                  <div>
                    <label
                      htmlFor="box-quantity-input"
                      className="block text-xs font-medium text-[#5A3A3B] mb-1.5"
                    >
                      Số lượng set cần đặt
                    </label>
                    <div className="inline-flex items-center border border-[#DFCFAF] rounded-lg bg-[#FAF5EC] overflow-hidden">
                      <button
                        type="button"
                        onClick={() => handleQuantityChange(boxQuantity - 1)}
                        aria-label="Giảm số lượng set"
                        className="w-10 h-10 flex items-center justify-center hover:bg-[#EFE5D4] cursor-pointer"
                      >
                        <Minus className="w-4 h-4" />
                      </button>
                      <input
                        id="box-quantity-input"
                        type="number"
                        min={1}
                        max={10000}
                        value={boxQuantity}
                        onChange={(e) => handleQuantityChange(Number(e.target.value))}
                        className="w-20 h-10 text-center font-mono tabular-nums text-sm font-semibold bg-transparent focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => handleQuantityChange(boxQuantity + 1)}
                        aria-label="Tăng số lượng set"
                        className="w-10 h-10 flex items-center justify-center hover:bg-[#EFE5D4] cursor-pointer"
                      >
                        <Plus className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <div>
                    <p className="text-xs font-medium text-[#5A3A3B] mb-1.5">
                      Chọn nhanh mốc ưu đãi
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {[1, 10, 20, 30, 40, 50, 80, 100].map((preset) => (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => handleQuantityChange(preset)}
                          className={`px-3 py-2 text-xs font-mono tabular-nums font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                            boxQuantity === preset
                              ? 'bg-[#781214] text-white border-[#781214]'
                              : 'bg-[#FAF5EC] text-[#4A2526] border-[#DFCFAF] hover:border-[#781214]'
                          }`}
                        >
                          {preset} set
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Inline Estimated Cost Box (collapsed by default, NO itemized prices inside) */}
                <div className="mt-5 rounded-xl border border-[#DFCFAF] bg-[#FAF5EC] p-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="text-xs font-medium text-[#6E494A]">
                        Tiền tạm tính ({boxQuantity} set · Ngân sách {activeBudget.label})
                      </p>
                      {isBoxComplete ? (
                        <>
                          <div className="flex flex-wrap items-baseline gap-2.5 mt-0.5">
                            <span className="font-mono tabular-nums text-2xl font-bold text-[#781214]">
                              {formatVnd(grandTotal)}
                            </span>
                            <span className="font-mono tabular-nums text-xs text-[#5A3A3B]">
                              (~{formatVnd(unitPriceAfterDiscount)} / set)
                            </span>
                          </div>
                          {discountInfo.discountPercent > 0 && (
                            <p className="text-xs font-semibold text-[#781214] mt-1">
                              Đang áp dụng chiết khấu {discountInfo.discountPercent}% — tiết kiệm{' '}
                              {formatVnd(discountAmount)}
                            </p>
                          )}
                        </>
                      ) : (
                        <p className="text-sm font-medium text-[#5A3A3B] mt-1">
                          Hoàn tất chọn đủ nguyên liệu ở Bước 02 ({totalJarsSelected}/
                          {activeLayout.jarCount} hũ) để tính giá set chính xác trong mức{' '}
                          {activeBudget.label}.
                        </p>
                      )}
                      {unlockedServicesList.length > 0 && (
                        <p className="text-xs font-medium text-[#166534] mt-1">
                          Dịch vụ miễn phí: Bạn được{' '}
                          <span className="font-semibold">
                            {unlockedServicesList.join(', ')}
                          </span>{' '}
                          cho đơn hàng này
                        </p>
                      )}
                    </div>

                    <button
                      type="button"
                      aria-expanded={detailsOpen}
                      onClick={() => setDetailsOpen((v) => !v)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#781214] bg-[#FFFDF9] border border-[#DFCFAF] hover:border-[#781214] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <span>{detailsOpen ? 'Ẩn chi tiết' : 'Chi tiết tính'}</span>
                      <ChevronDown
                        className={`w-3.5 h-3.5 transition-transform duration-150 ${
                          detailsOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                  </div>

                  {detailsOpen && (
                    <div className="mt-3.5 pt-3.5 border-t border-[#DFCFAF] space-y-2.5 text-xs sm:text-sm">
                      <div>
                        <p className="text-xs font-semibold text-[#6E494A] mb-1">
                          Thành phần 1 set bạn thiết kế:
                        </p>
                        <p className="text-[#2A0A0B]">
                          <span className="font-medium">{activePkg.name}</span> ({activeLayout.label})
                        </p>
                        {selectedJarLines.length === 0 ? (
                          <p className="text-xs text-[#8C6869] italic mt-0.5">
                            Chưa chọn đủ nguyên liệu bên trong ({totalJarsSelected}/
                            {activeLayout.jarCount})
                          </p>
                        ) : (
                          <p className="text-xs text-[#4A2526] mt-0.5">
                            Nguyên liệu:{' '}
                            {selectedJarLines
                              .map((l) => `${l.jar.name} ×${l.count}`)
                              .join(', ')}
                            {activeDrinkObj
                              ? `, ${activeDrinkObj.name} (${activeDrinkObj.sizeLabel})`
                              : ''}
                          </p>
                        )}
                      </div>

                      {isBoxComplete && (
                        <div className="pt-2 border-t border-[#EFE5D4] space-y-1.5">
                          <div className="flex items-baseline justify-between gap-3">
                            <span className="text-[#5A3A3B]">Đơn giá 1 set hoàn chỉnh</span>
                            <span className="font-mono tabular-nums font-semibold">
                              {formatVnd(unitBoxPrice)}
                            </span>
                          </div>
                          <div className="flex items-baseline justify-between gap-3">
                            <span className="text-[#5A3A3B]">Tạm tính × {boxQuantity} set</span>
                            <span className="font-mono tabular-nums font-medium">
                              {formatVnd(subtotalAllBoxes)}
                            </span>
                          </div>
                          {discountInfo.discountPercent > 0 && (
                            <div className="flex items-baseline justify-between gap-3 text-[#781214]">
                              <span className="font-medium">
                                Chiết khấu ({discountInfo.discountPercent}%)
                              </span>
                              <span className="font-mono tabular-nums font-semibold">
                                -{formatVnd(discountAmount)}
                              </span>
                            </div>
                          )}
                          {unlockedServicesList.length > 0 && (
                            <div className="flex items-baseline justify-between gap-3 text-xs text-[#4A2526]">
                              <span>Dịch vụ miễn phí</span>
                              <span className="text-right font-medium">
                                {unlockedServicesList.join(', ')}
                              </span>
                            </div>
                          )}
                          <div className="pt-1.5 border-t border-[#EFE5D4] flex items-baseline justify-between gap-3 font-semibold text-[#781214]">
                            <span>Tổng thanh toán dự kiến</span>
                            <span className="font-mono tabular-nums text-base">
                              {formatVnd(grandTotal)}
                            </span>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* 3B: CHIẾT KHẤU THEO SỐ LƯỢNG (KHÔNG CỘNG DỒN) + CÂU CHÀO MỜI CỤ THỂ */}
              <div className="p-5 sm:p-6 rounded-xl border border-[#E5D8C3] bg-[#FFFDF9] space-y-4">
                <div>
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h3 className="font-editorial text-lg sm:text-xl font-semibold text-[#2A0A0B]">
                      Chiết khấu theo số lượng
                    </h3>
                    <span className="text-xs font-medium text-[#6E494A]">
                      Không cộng dồn các mức
                    </span>
                  </div>

                  {/* Dynamic Upsell Prompt with exact VND savings */}
                  <div className="mt-3 p-3.5 rounded-lg bg-[#FAF5EC] border border-[#DFCFAF] text-xs sm:text-sm space-y-1">
                    {!isBoxComplete ? (
                      <p className="text-[#4A2526]">
                        Chọn đủ {activeLayout.jarCount} hũ nguyên liệu ở Bước 02 để hệ thống quy
                        đổi chính xác số tiền bạn tiết kiệm được theo từng mốc chiết khấu.
                      </p>
                    ) : (
                      <>
                        {discountInfo.discountPercent > 0 ? (
                          <p className="font-semibold text-[#781214]">
                            Với {boxQuantity} set, bạn đang được giảm {discountInfo.discountPercent}%
                            {' = '}tiết kiệm ngay {formatVnd(discountAmount)}!
                          </p>
                        ) : (
                          <p className="font-medium text-[#4A2526]">
                            Đơn {boxQuantity} set hiện chưa áp dụng chiết khấu số lượng.
                          </p>
                        )}

                        {nextDiscountUpsell ? (
                          <p className="text-[#5A3A3B] leading-relaxed">
                            Đặt thêm{' '}
                            <span className="font-mono tabular-nums font-bold text-[#781214]">
                              {nextDiscountUpsell.needQty} set
                            </span>{' '}
                            nữa (đủ {nextDiscountUpsell.nextRule.minQty} set) để nhận chiết khấu{' '}
                            <span className="font-semibold text-[#781214]">
                              {nextDiscountUpsell.nextRule.percent}%
                            </span>{' '}
                            — tổng tiền giảm lên tới{' '}
                            <span className="font-mono tabular-nums font-bold text-[#781214]">
                              {formatVnd(nextDiscountUpsell.saveAtNext)}
                            </span>
                            {discountAmount > 0
                              ? ` (giảm thêm ${formatVnd(nextDiscountUpsell.extraSave)} so với hiện tại)!`
                              : '!'}
                          </p>
                        ) : (
                          <p className="text-[#5A3A3B]">
                            Bạn đang hưởng mức chiết khấu cao nhất (10%) của Trân Giao!
                          </p>
                        )}
                      </>
                    )}
                  </div>
                </div>

                {/* Concise 5 Discount Tiers */}
                <div className="divide-y divide-[#EFE5D4] text-xs sm:text-sm">
                  {DISCOUNT_RULES.map((rule) => {
                    const isActive = discountInfo.activeRuleId === rule.id;
                    const projectedAtMin = Math.round(
                      (unitBoxPrice * rule.minQty * rule.percent) / 100
                    );
                    const disabledByDate = rule.earlyBirdOnly && !discountInfo.isBefore2027;

                    return (
                      <div
                        key={rule.id}
                        className={`py-2.5 flex items-center justify-between gap-3 ${
                          isActive
                            ? 'text-[#781214] font-semibold'
                            : disabledByDate
                              ? 'text-[#8C6869] opacity-55'
                              : 'text-[#4A2526]'
                        }`}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          {isActive ? (
                            <Check className="w-4 h-4 text-[#781214] shrink-0" />
                          ) : (
                            <span className="w-4 h-4 inline-flex items-center justify-center text-[#B89F80] shrink-0">
                              ·
                            </span>
                          )}
                          <span>
                            {rule.label} → <span className="font-semibold">{rule.shortDesc}</span>
                          </span>
                        </div>
                        {isBoxComplete && (
                          <span className="font-mono tabular-nums text-xs shrink-0">
                            {isActive
                              ? `Đang giảm -${formatVnd(discountAmount)}`
                              : `Từ ${formatVnd(projectedAtMin)}`}
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* 3C: CÁC DỊCH VỤ MIỄN PHÍ + CÂU CHÀO MỜI ĐẶT THÊM */}
              <div className="p-5 sm:p-6 rounded-xl border border-[#E5D8C3] bg-[#FFFDF9] space-y-4">
                <div>
                  <h3 className="font-editorial text-lg sm:text-xl font-semibold text-[#2A0A0B]">
                    Dịch vụ miễn phí đi kèm
                  </h3>

                  {/* Free-service upsell callout */}
                  <div className="mt-3 p-3.5 rounded-lg bg-[#FAF5EC] border border-[#DFCFAF] text-xs sm:text-sm flex items-start gap-2.5">
                    <Gift className="w-4 h-4 text-[#781214] shrink-0 mt-0.5" />
                    <div className="space-y-1">
                      {discountInfo.nextFreeService ? (
                        <p className="text-[#4A2526] leading-relaxed">
                          Đặt thêm{' '}
                          <span className="font-mono tabular-nums font-bold text-[#781214]">
                            {discountInfo.nextFreeService.minQty - boxQuantity} set
                          </span>{' '}
                          nữa (đủ {discountInfo.nextFreeService.minQty} set) để mở ngay{' '}
                          <span className="font-semibold text-[#781214]">
                            {discountInfo.nextFreeService.title}
                          </span>{' '}
                          miễn phí!
                          {boxQuantity < 20 && discountInfo.nextFreeService.minQty !== 20 && (
                            <span className="text-[#6E494A]">
                              {' '}
                              (Đủ 20 set được Freeship toàn đơn.)
                            </span>
                          )}
                        </p>
                      ) : (
                        <p className="font-semibold text-[#781214]">
                          Tuyệt vời! Đơn {boxQuantity} set đã mở khóa toàn bộ 4 dịch vụ miễn phí
                          (Viết thiệp tay, Freeship, Free logo doanh nghiệp & Free in thiệp thiết
                          kế).
                        </p>
                      )}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs sm:text-sm">
                  {FREE_SERVICE_RULES.map((srv) => {
                    const unlocked = boxQuantity >= srv.minQty;
                    const need = Math.max(0, srv.minQty - boxQuantity);

                    const isToggleable = srv.id !== 'freeship';
                    const checked =
                      srv.id === 'handwriting'
                        ? wantHandwriting
                        : srv.id === 'logo'
                          ? wantLogo
                          : srv.id === 'custom_card'
                            ? wantCustomCard
                            : true;

                    const onToggle = (val: boolean) => {
                      if (srv.id === 'handwriting') setWantHandwriting(val);
                      if (srv.id === 'logo') setWantLogo(val);
                      if (srv.id === 'custom_card') setWantCustomCard(val);
                      setConfirmed(false);
                    };

                    return (
                      <div
                        key={srv.id}
                        className={`p-3.5 rounded-lg border transition-colors ${
                          unlocked
                            ? 'bg-[#FAF5EC] border-[#781214]'
                            : 'bg-white border-[#E5D8C3] opacity-75'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="font-mono tabular-nums text-[11px] font-semibold text-[#781214]">
                              Từ {srv.minQty} set
                            </p>
                            <p className="font-semibold text-[#2A0A0B] mt-0.5">{srv.title}</p>
                            <p className="text-xs text-[#6E494A] mt-0.5">
                              {unlocked
                                ? 'Đã miễn phí cho đơn này'
                                : `Đặt thêm ${need} set để được miễn phí`}
                            </p>
                          </div>

                          {unlocked && isToggleable ? (
                            <input
                              type="checkbox"
                              aria-label={srv.title}
                              checked={checked}
                              onChange={(e) => onToggle(e.target.checked)}
                              className="mt-1 w-4 h-4 accent-[#781214] cursor-pointer"
                            />
                          ) : unlocked ? (
                            <Check className="w-4 h-4 text-[#781214] shrink-0 mt-1" />
                          ) : null}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* 3D: Final Action — Confirm & Open Zalo 1-1 */}
              <div className="p-5 sm:p-6 rounded-xl border border-[#DFCFAF] bg-[#FFFDF9] space-y-3">
                {validationMsg && (
                  <p
                    role="alert"
                    className="text-xs font-semibold text-[#B91C1C] bg-[#FEE2E2]/60 p-3 rounded-lg"
                  >
                    {validationMsg}
                  </p>
                )}

                {!confirmed ? (
                  <button
                    type="button"
                    onClick={handleConfirmAndPrepareZalo}
                    className="w-full py-3.5 px-4 bg-[#781214] hover:bg-[#5A0D0E] text-white text-sm font-semibold rounded-lg transition-colors flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span>
                      {isBoxComplete
                        ? `Xác nhận & Liên hệ Zalo (${formatVnd(grandTotal)})`
                        : 'Xác nhận & Liên hệ Zalo'}
                    </span>
                  </button>
                ) : (
                  <div className="p-4 rounded-xl border border-[#781214] bg-[#FAF5EC] space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-semibold text-[#781214]">
                        {copied
                          ? 'Đã sao chép thông tin set quà!'
                          : 'Thông tin set quà sẵn sàng gửi Zalo:'}
                      </p>
                      <button
                        type="button"
                        onClick={handleCopyOnly}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#781214] hover:underline cursor-pointer"
                      >
                        <Copy className="w-3.5 h-3.5" />
                        <span>{copied ? 'Đã chép' : 'Sao chép'}</span>
                      </button>
                    </div>

                    <pre className="text-[11px] leading-relaxed whitespace-pre-wrap font-sans bg-white p-3 rounded-lg border border-[#E5D8C3] text-[#2A0A0B] max-h-48 overflow-y-auto">
                      {orderSummaryText}
                    </pre>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <a
                        href={ZALO_CONTACTS.primaryUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-full py-2.5 px-4 bg-[#781214] hover:bg-[#5A0D0E] text-white text-xs font-semibold rounded-lg transition-colors flex items-center justify-center gap-1.5"
                      >
                        <MessageCircle className="w-4 h-4" />
                        <span>Mở Zalo {ZALO_CONTACTS.primaryLabel}</span>
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </a>
                      <a
                        href={ZALO_CONTACTS.secondaryUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-full py-2.5 px-4 border border-[#781214] text-[#781214] hover:bg-[#781214] hover:text-white text-xs font-semibold rounded-lg transition-colors flex items-center justify-center gap-1.5"
                      >
                        <span>Hoặc Zalo {ZALO_CONTACTS.secondaryLabel}</span>
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </a>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* RIGHT (Desktop only): Sticky Set Summary (NO itemized box/jar prices) */}
          <aside className="hidden lg:block lg:col-span-4 lg:sticky lg:top-20 p-6 rounded-xl border border-[#DFCFAF] bg-[#FFFDF9] shadow-sm space-y-5">
            <div>
              <p className="text-xs font-medium text-[#6E494A]">
                Ngân sách {activeBudget.label}
              </p>
              <h2 className="font-editorial text-2xl font-semibold text-[#781214] mt-0.5">
                {activePkg.name}
              </h2>
              <p className="text-xs text-[#5A3A3B] mt-1">{activeLayout.label}</p>
            </div>

            <div className="space-y-2 text-xs sm:text-sm border-y border-[#EFE5D4] py-4">
              <p className="text-xs font-semibold text-[#6E494A]">Thành phần trong 1 set:</p>
              {selectedJarLines.length === 0 ? (
                <p className="text-xs text-[#8C6869] italic">
                  Đang chọn nguyên liệu ({totalJarsSelected}/{activeLayout.jarCount})
                </p>
              ) : (
                selectedJarLines.map((line) => (
                  <div
                    key={line.jar.id}
                    className="flex items-baseline justify-between gap-3 text-[#4A2526]"
                  >
                    <span>{line.jar.name}</span>
                    <span className="font-mono tabular-nums font-medium">
                      {jarSizeLabel} ×{line.count}
                    </span>
                  </div>
                ))
              )}

              {activeDrinkObj && (
                <div className="flex items-baseline justify-between gap-3 text-[#4A2526]">
                  <span>{activeDrinkObj.name}</span>
                  <span className="font-medium">{activeDrinkObj.sizeLabel}</span>
                </div>
              )}
            </div>

            <div className="space-y-2 text-sm">
              {isBoxComplete ? (
                <>
                  <div className="flex items-baseline justify-between gap-3">
                    <span className="text-[#5A3A3B]">Đơn giá 1 set hoàn chỉnh</span>
                    <span className="font-mono tabular-nums font-semibold">
                      {formatVnd(unitBoxPrice)}
                    </span>
                  </div>
                  <div className="flex items-baseline justify-between gap-3">
                    <span className="text-[#5A3A3B]">Số lượng</span>
                    <span className="font-mono tabular-nums font-semibold">× {boxQuantity} set</span>
                  </div>
                  {discountInfo.discountPercent > 0 && (
                    <div className="flex items-baseline justify-between gap-3 text-[#781214]">
                      <span className="font-medium">
                        Chiết khấu ({discountInfo.discountPercent}%)
                      </span>
                      <span className="font-mono tabular-nums font-semibold">
                        -{formatVnd(discountAmount)}
                      </span>
                    </div>
                  )}
                </>
              ) : (
                <div className="flex items-baseline justify-between gap-3">
                  <span className="text-[#5A3A3B]">Số lượng dự kiến</span>
                  <span className="font-mono tabular-nums font-semibold">{boxQuantity} set</span>
                </div>
              )}
              {unlockedServicesList.length > 0 && (
                <div className="pt-1 text-xs text-[#5A3A3B]">
                  <span className="block text-[#6E494A]">Dịch vụ miễn phí:</span>
                  <span className="font-medium text-[#2A0A0B]">
                    {unlockedServicesList.join(' · ')}
                  </span>
                </div>
              )}
            </div>

            <div className="pt-4 border-t border-[#E5D8C3]">
              <div className="flex items-baseline justify-between gap-3">
                <span className="text-sm font-semibold text-[#2A0A0B]">Tổng tạm tính</span>
                <span className="font-mono tabular-nums text-2xl font-bold text-[#781214]">
                  {isBoxComplete ? formatVnd(grandTotal) : activeBudget.label}
                </span>
              </div>
              <p className="text-right font-mono tabular-nums text-xs text-[#6E494A] mt-1">
                {isBoxComplete
                  ? `~${formatVnd(unitPriceAfterDiscount)} / set sau chiết khấu`
                  : `Đang chọn ${totalJarsSelected}/${activeLayout.jarCount} hũ`}
              </p>
            </div>

            {validationMsg && (
              <p
                role="alert"
                className="text-xs font-semibold text-[#B91C1C] bg-[#FEE2E2]/60 p-3 rounded-lg"
              >
                {validationMsg}
              </p>
            )}

            {!confirmed ? (
              <button
                type="button"
                onClick={handleConfirmAndPrepareZalo}
                className="w-full py-3 px-4 bg-[#781214] hover:bg-[#5A0D0E] text-white text-sm font-semibold rounded-lg transition-colors flex items-center justify-center gap-2 cursor-pointer"
              >
                <MessageCircle className="w-4 h-4" />
                <span>Xác nhận & Liên hệ Zalo</span>
              </button>
            ) : (
              <div className="p-4 rounded-xl border border-[#781214] bg-[#FAF5EC] space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-[#781214]">
                    {copied ? 'Đã sao chép!' : 'Sẵn sàng gửi Zalo:'}
                  </p>
                  <button
                    type="button"
                    onClick={handleCopyOnly}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#781214] hover:underline cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    <span>{copied ? 'Đã chép' : 'Sao chép'}</span>
                  </button>
                </div>

                <pre className="text-[11px] leading-relaxed whitespace-pre-wrap font-sans bg-white p-3 rounded-lg border border-[#E5D8C3] text-[#2A0A0B] max-h-44 overflow-y-auto">
                  {orderSummaryText}
                </pre>

                <div className="space-y-2">
                  <a
                    href={ZALO_CONTACTS.primaryUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full py-2.5 px-4 bg-[#781214] hover:bg-[#5A0D0E] text-white text-xs font-semibold rounded-lg transition-colors flex items-center justify-center gap-1.5"
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span>Mở Zalo {ZALO_CONTACTS.primaryLabel}</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </a>
                  <a
                    href={ZALO_CONTACTS.secondaryUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full py-2 px-4 border border-[#781214] text-[#781214] hover:bg-[#781214] hover:text-white text-xs font-semibold rounded-lg transition-colors flex items-center justify-center gap-1.5"
                  >
                    <span>Hoặc Zalo {ZALO_CONTACTS.secondaryLabel}</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>
            )}
          </aside>
        </div>
      </div>
    </section>
  );
}
