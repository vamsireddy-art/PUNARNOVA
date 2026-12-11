'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  Upload,
  Sparkles,
  CheckCircle2,
  ArrowRight,
  AlertCircle,
  X,
  Scan,
  Repeat,
  RefreshCw,
  Info,
  RotateCcw,
} from 'lucide-react';
import { useAppStore } from '@/lib/store';
import { MOCK_CATEGORIES } from '@/lib/mock-data';
import { ProductCondition, AIPricePredictionResult, AIImageScanResult, Product } from '@/types';
import { requestPricePrediction, requestImageAnalysis } from '@/lib/ml-client';
import { VerificationModal } from '@/components/verification-modal';
import { BookScannerModal } from '@/components/book-scanner-modal';
import { calculateDealScore } from '@/lib/deal-score';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

const EMPTY_FORM = {
  title: '',
  category: 'Engineering Books',
  brand: '',
  author: '',
  edition: '',
  isbn: '',
  subject: '',
  semester: '',
  modelNumber: '',
  originalPrice: '',
  usageMonths: '6',
  condition: 'Good' as ProductCondition,
  hasDamages: false,
  damageNotes: '',
  hasAccessories: true,
  hasPackaging: false,
  stock: '1',
  pickupSpotId: '',
  pickupNotes: '',
  deliveryAvailable: true,
  isExchangeAvailable: false,
  exchangeWantedNotes: '',
  description: '',
};

const DEMO_IMAGES = [
  'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=600&auto=format&fit=crop&q=80',
];

const DEMO_FORM = {
  title: 'Introduction to Algorithms (CLRS)',
  category: 'Engineering Books',
  brand: 'MIT Press',
  author: 'Thomas H. Cormen, Charles E. Leiserson',
  edition: '4th Edition',
  isbn: '978-0262046305',
  subject: 'Computer Science / Algorithms',
  semester: 'Semester 3-4',
  modelNumber: '',
  originalPrice: '2499',
  usageMonths: '10',
  condition: 'Excellent' as ProductCondition,
  hasDamages: false,
  damageNotes: 'Clean pages, no torn binding, minor pencil underline on chapter 2',
  hasAccessories: true,
  hasPackaging: false,
  stock: '1',
  pickupSpotId: '',
  pickupNotes: 'Central Library Foyer or Student Activity Center',
  deliveryAvailable: true,
  isExchangeAvailable: true,
  exchangeWantedNotes: 'Looking to swap for Operating Systems (Silberschatz) or GATE CS guide',
  description:
    'CLRS 4th International edition. Essential for algorithm design, graph theories, dynamic programming and campus placements.',
};

const STEPS = [
  { num: 1, label: 'Photos' },
  { num: 2, label: 'Product Details' },
  { num: 3, label: 'Condition Review' },
  { num: 4, label: 'Price' },
  { num: 5, label: 'Review & Publish' },
];

export default function SellWizardPage() {
  const router = useRouter();
  const { currentUser, selectedCampus, addProduct, allInstitutions, products } = useAppStore();

  const [currentStep, setCurrentStep] = useState<number>(1);
  const [isDemoMode, setIsDemoMode] = useState(false);
  const [showVerificationModal, setShowVerificationModal] = useState(false);
  const [showScannerModal, setShowScannerModal] = useState(false);

  const [images, setImages] = useState<string[]>([]);
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [stepError, setStepError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  // Draft recovery state
  const [hasSavedDraft, setHasSavedDraft] = useState(false);
  const draftKey = currentUser ? `punarnova_sell_draft_${currentUser.id}` : null;

  // Step 3: Condition / Image Review
  const [isScanning, setIsScanning] = useState(false);
  const [scanError, setScanError] = useState('');
  const [visionScan, setVisionScan] = useState<AIImageScanResult | null>(null);
  const [isAnalysisStale, setIsAnalysisStale] = useState(false);

  // Step 4: Price Valuation
  const [isPredicting, setIsPredicting] = useState(false);
  const [predictionError, setPredictionError] = useState('');
  const [prediction, setPrediction] = useState<AIPricePredictionResult | null>(null);
  const [finalPrice, setFinalPrice] = useState<string>('');
  const [publishedProduct, setPublishedProduct] = useState<Product | null>(null);

  // Check if user has a saved draft on mount
  useEffect(() => {
    if (!draftKey || typeof window === 'undefined') return;
    try {
      const raw = localStorage.getItem(draftKey);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && (parsed.formData?.title || parsed.images?.length > 0)) {
          setHasSavedDraft(true);
        }
      }
    } catch {
      // ignore
    }
  }, [draftKey]);

  // Auto-save real user draft (never save demo mode as real draft)
  useEffect(() => {
    if (!draftKey || isDemoMode || typeof window === 'undefined') return;
    if (!formData.title && images.length === 0 && !formData.description) return;
    try {
      localStorage.setItem(
        draftKey,
        JSON.stringify({
          userId: currentUser?.id,
          images,
          formData,
          finalPrice,
          updatedAt: new Date().toISOString(),
        })
      );
    } catch {
      // ignore quota errors
    }
  }, [draftKey, isDemoMode, currentUser?.id, images, formData, finalPrice]);

  // Invalidate prior AI analysis whenever material inputs change
  const markStaleIfAnalyzed = () => {
    if (visionScan || prediction) {
      setIsAnalysisStale(true);
    }
  };

  const handleRestoreDraft = () => {
    if (!draftKey || typeof window === 'undefined') return;
    try {
      const raw = localStorage.getItem(draftKey);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (parsed.userId === currentUser?.id) {
        setIsDemoMode(false);
        setImages(parsed.images || []);
        setFormData({ ...EMPTY_FORM, ...parsed.formData });
        if (parsed.finalPrice) setFinalPrice(parsed.finalPrice);
        setHasSavedDraft(false);
      }
    } catch {
      // ignore
    }
  };

  const handleDiscardDraft = () => {
    if (draftKey && typeof window !== 'undefined') {
      localStorage.removeItem(draftKey);
    }
    setHasSavedDraft(false);
  };

  const handleStartDemo = () => {
    setIsDemoMode(true);
    setImages(DEMO_IMAGES);
    setFormData(DEMO_FORM);
    setStepError('');
    setFieldErrors({});
    setVisionScan(null);
    setPrediction(null);
    setIsAnalysisStale(false);
    setFinalPrice('');
    setCurrentStep(1);
  };

  const handleExitDemo = () => {
    setIsDemoMode(false);
    setImages([]);
    setFormData(EMPTY_FORM);
    setStepError('');
    setFieldErrors({});
    setVisionScan(null);
    setPrediction(null);
    setIsAnalysisStale(false);
    setFinalPrice('');
    setCurrentStep(1);
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;
    setStepError('');

    const remaining = 5 - images.length;
    const selected = Array.from(files).slice(0, remaining);
    for (const file of selected) {
      if (!file.type.startsWith('image/')) {
        setStepError('Only JPG, PNG, or WebP image files are supported.');
        continue;
      }
      if (file.size > 5 * 1024 * 1024) {
        setStepError('Each image must be smaller than 5 MB.');
        continue;
      }
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          setImages((prev) => [...prev, reader.result as string].slice(0, 5));
          markStaleIfAnalyzed();
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleApplyScannerData = (scanned: {
    title: string;
    author?: string;
    edition?: string;
    isbn?: string;
  }) => {
    setFormData((prev) => ({
      ...prev,
      title: scanned.title || prev.title,
      author: scanned.author || prev.author,
      edition: scanned.edition || prev.edition,
      isbn: scanned.isbn || prev.isbn,
    }));
    markStaleIfAnalyzed();
  };

  const validateStep1 = () => {
    if (images.length === 0) {
      setStepError('Please upload at least 1 real product photograph before continuing (or click "Try a Demo").');
      return false;
    }
    setStepError('');
    return true;
  };

  const validateStep2 = () => {
    const errors: Record<string, string> = {};
    if (!formData.title.trim()) errors.title = 'Product title is required.';
    const orig = Number(formData.originalPrice);
    if (!orig || orig <= 0) errors.originalPrice = 'Enter a valid original retail price (> ₹0).';
    if (!formData.description.trim() || formData.description.trim().length < 15) {
      errors.description = 'Please enter a brief description (at least 15 characters).';
    }
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const runConditionReview = async () => {
    setIsScanning(true);
    setScanError('');
    try {
      const result = await requestImageAnalysis(
        images.length,
        formData.category,
        formData.condition
      );
      setVisionScan({
        ...result,
        provenance: isDemoMode ? 'demo' : result.provenance,
      });
      setIsAnalysisStale(false);
    } catch (err: any) {
      setScanError(err?.message || 'Unable to run condition analysis. Please confirm condition manually.');
    } finally {
      setIsScanning(false);
    }
  };

  const handleProceedToStep3 = async () => {
    if (!validateStep2()) return;
    setCurrentStep(3);
    await runConditionReview();
  };

  const runPricePrediction = async () => {
    setIsPredicting(true);
    setPredictionError('');
    try {
      const orig = Number(formData.originalPrice) || 0;
      const result = await requestPricePrediction({
        category: formData.category,
        originalPrice: orig,
        ageMonths: Number(formData.usageMonths) || 6,
        condition: formData.condition,
        brand: formData.brand,
        hasAccessories: formData.hasAccessories,
        hasPackaging: formData.hasPackaging,
        damageScore: formData.hasDamages ? 0.25 : 0.05,
      });
      setPrediction({
        ...result,
        provenance: isDemoMode ? 'demo' : result.provenance,
      });
      if (!finalPrice) {
        setFinalPrice(String(result.suggestedPrice));
      }
      setIsAnalysisStale(false);
    } catch (err: any) {
      setPredictionError(err?.message || 'Price estimation failed. Please enter your selling price manually.');
    } finally {
      setIsPredicting(false);
    }
  };

  const handleProceedToStep4 = async () => {
    setCurrentStep(4);
    await runPricePrediction();
  };

  const numericFinalPrice = Number(finalPrice) || 0;
  const numericOriginalPrice = Number(formData.originalPrice) || 0;

  const previewDealScore = calculateDealScore(
    numericFinalPrice,
    numericOriginalPrice,
    formData.category,
    formData.condition,
    products
  );

  const currentInstitution =
    allInstitutions.find(
      (i) => i.id === currentUser?.institutionId || i.id === selectedCampus?.id
    ) || allInstitutions[0];

  const handlePublish = async () => {
    if (isDemoMode) {
      setStepError(
        'Demo Mode is active. Demo listings cannot be published — click "Exit Demo & Start Fresh" to list your own item.'
      );
      return;
    }
    if (!currentUser) {
      router.push('/auth/signin');
      return;
    }
    if (currentUser.verificationStatus !== 'verified' && currentUser.role !== 'admin') {
      setShowVerificationModal(true);
      return;
    }
    if (!validateStep1() || !validateStep2() || numericFinalPrice <= 0) {
      setStepError('Please verify all required fields and set a valid selling price.');
      return;
    }

    const matchedCategory = MOCK_CATEGORIES.find(
      (c) => c.name.toLowerCase() === formData.category.toLowerCase()
    );

    const newProduct: Product = {
      id: `prod-${Date.now()}`,
      sellerId: currentUser.id,
      sellerName: currentUser.fullName,
      sellerAvatar: currentUser.avatarUrl,
      sellerVerificationStatus: currentUser.verificationStatus,
      institutionId: currentUser.institutionId || selectedCampus?.id || 'inst-aditya',
      institutionName:
        currentUser.institutionName || selectedCampus?.name || 'Aditya University (Surampalem)',
      categoryId: matchedCategory?.id || 'cat-12',
      categoryName: formData.category,
      title: formData.title.trim(),
      description: formData.description.trim(),
      brand: formData.brand.trim(),
      author: formData.author.trim(),
      edition: formData.edition.trim(),
      isbn: formData.isbn.trim(),
      subject: formData.subject.trim(),
      semester: formData.semester.trim(),
      modelNumber: formData.modelNumber.trim(),
      condition: formData.condition,
      originalPrice: numericOriginalPrice,
      sellingPrice: numericFinalPrice,
      aiEstimatedPrice: prediction?.suggestedPrice,
      suggestedMinPrice: prediction?.minPrice,
      suggestedMaxPrice: prediction?.maxPrice,
      aiConfidenceScore: prediction?.confidencePercentage,
      dealScore: previewDealScore,
      images,
      isNegotiable: true,
      isExchangeAvailable: formData.isExchangeAvailable,
      exchangeWantedNotes: formData.exchangeWantedNotes,
      pickupSpotId: formData.pickupSpotId || currentInstitution?.safeHandoverSpots[0]?.id,
      pickupLocationNotes: formData.pickupNotes,
      deliveryAvailable: formData.deliveryAvailable,
      status: 'available',
      stock: Math.max(1, Number(formData.stock) || 1),
      viewCount: 0,
      wishlistCount: 0,
      createdAt: new Date().toISOString(),
      distanceKm: 0.5,
    };

    try {
      const created = await addProduct(newProduct);
      if (draftKey && typeof window !== 'undefined') {
        localStorage.removeItem(draftKey);
      }
      setPublishedProduct(created || newProduct);
    } catch (err: any) {
      setStepError(err?.message || 'Failed to publish listing to database.');
    }
  };

  if (publishedProduct) {
    return (
      <div className="max-w-lg mx-auto py-12">
        <div className="bg-surface border border-border rounded-3xl p-8 shadow-elevated text-center space-y-5">
          <div className="w-16 h-16 rounded-full bg-primary-soft text-primary mx-auto flex items-center justify-center">
            <CheckCircle2 className="w-9 h-9" />
          </div>
          <div className="space-y-1.5">
            <Badge variant="success">Listing Published</Badge>
            <h1 className="text-2xl font-bold font-heading text-heading">
              Your Product is Live!
            </h1>
            <p className="text-xs sm:text-sm text-body leading-relaxed">
              <strong className="text-heading">{publishedProduct.title}</strong> is now listed for{' '}
              <strong className="text-primary">₹{publishedProduct.sellingPrice.toLocaleString('en-IN')}</strong> in{' '}
              {publishedProduct.institutionName}.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 pt-2">
            <Link href="/listings" className="flex-1">
              <Button className="w-full">View My Listings</Button>
            </Link>
            <Button
              variant="outline"
              className="flex-1"
              onClick={() => {
                setPublishedProduct(null);
                setImages([]);
                setFormData(EMPTY_FORM);
                setVisionScan(null);
                setPrediction(null);
                setFinalPrice('');
                setCurrentStep(1);
              }}
            >
              List Another Product
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Auth / Verification Notice */}
      {!currentUser ? (
        <div className="p-4 bg-primary-soft border border-primary/25 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs shadow-soft">
          <div className="flex items-center gap-2.5">
            <AlertCircle className="w-5 h-5 text-primary shrink-0" />
            <div>
              <p className="font-semibold text-heading">Sign In Required to Publish</p>
              <p className="text-body">
                You can prepare your listing or try a demo now. Signing in is required before publishing.
              </p>
            </div>
          </div>
          <Link href="/auth/signin">
            <Button size="sm">Sign In Now</Button>
          </Link>
        </div>
      ) : currentUser.verificationStatus !== 'verified' ? (
        <div className="p-4 bg-amber-500/10 border border-warning/30 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs shadow-soft">
          <div className="flex items-center gap-2.5">
            <AlertCircle className="w-5 h-5 text-warning shrink-0" />
            <div>
              <p className="font-semibold text-heading">Student Verification Required to Publish</p>
              <p className="text-body">
                Prepare your listing anytime; publishing requires an approved student verification.
              </p>
            </div>
          </div>
          <Button size="sm" variant="outline" onClick={() => setShowVerificationModal(true)}>
            Verify Student ID
          </Button>
        </div>
      ) : null}

      {/* Saved Draft Banner */}
      {hasSavedDraft && !isDemoMode && (
        <div className="p-4 bg-surface border border-primary/30 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs shadow-soft">
          <div className="flex items-center gap-2">
            <RotateCcw className="w-4 h-4 text-primary shrink-0" />
            <span className="text-heading font-medium">
              You have an unpublished listing draft saved for your account.
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Button size="sm" onClick={handleRestoreDraft}>
              Restore Draft
            </Button>
            <Button size="sm" variant="ghost" onClick={handleDiscardDraft}>
              Discard
            </Button>
          </div>
        </div>
      )}

      {/* Demo Mode Banner */}
      {isDemoMode && (
        <div className="p-4 bg-amber-500/10 border border-warning/40 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs shadow-soft">
          <div className="flex items-center gap-2">
            <Info className="w-4 h-4 text-warning shrink-0" />
            <div>
              <span className="font-semibold text-heading">Demo Mode Active: </span>
              <span className="text-body">
                Showing sample CLRS textbook data for preview. Demo listings cannot be published.
              </span>
            </div>
          </div>
          <Button size="sm" variant="outline" onClick={handleExitDemo}>
            Exit Demo &amp; Start Fresh
          </Button>
        </div>
      )}

      {/* Header & 5-Step Progress Indicator */}
      <div className="text-center space-y-3">
        <div className="flex items-center justify-center gap-2 flex-wrap">
          <Badge variant="primary">Sell Educational Product</Badge>
          {!isDemoMode && (
            <button
              type="button"
              onClick={handleStartDemo}
              className="text-xs font-semibold text-primary hover:underline px-2 py-0.5 rounded-lg border border-primary/25 bg-primary-soft/50"
            >
              Try a Demo
            </button>
          )}
        </div>
        <h1 className="text-2xl sm:text-[32px] font-bold font-heading text-heading tracking-tight">
          Create Campus Listing
        </h1>

        {/* 5-Step Progress Bar */}
        <div className="pt-2 max-w-2xl mx-auto">
          <div className="grid grid-cols-5 gap-2 text-[11px] font-medium">
            {STEPS.map((step) => {
              const isCompleted = currentStep > step.num;
              const isCurrent = currentStep === step.num;
              return (
                <div key={step.num} className="flex flex-col items-center gap-1">
                  <div
                    className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-semibold transition-colors ${
                      isCurrent
                        ? 'bg-primary text-primary-foreground ring-2 ring-primary/25'
                        : isCompleted
                        ? 'bg-success text-primary-foreground'
                        : 'bg-surface-secondary text-muted border border-border'
                    }`}
                  >
                    {isCompleted ? <CheckCircle2 className="w-4 h-4" /> : step.num}
                  </div>
                  <span
                    className={`text-center leading-tight ${
                      isCurrent ? 'text-heading font-semibold' : 'text-muted'
                    }`}
                  >
                    {step.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Stale Analysis Warning */}
      {isAnalysisStale && currentStep >= 3 && (
        <div className="p-3.5 bg-amber-500/10 border border-warning/30 rounded-xl flex items-center justify-between gap-3 text-xs">
          <span className="text-heading font-medium">
            Images or product details changed — prior condition/price analysis may be outdated.
          </span>
          <Button
            size="sm"
            variant="outline"
            onClick={() => (currentStep === 3 ? runConditionReview() : runPricePrediction())}
          >
            Re-run Analysis
          </Button>
        </div>
      )}

      {stepError && (
        <div className="p-3.5 bg-red-500/10 border border-error/30 rounded-xl text-error text-xs font-medium flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{stepError}</span>
        </div>
      )}

      {/* STEP 1: PHOTOS */}
      {currentStep === 1 && (
        <div className="bg-surface p-6 rounded-2xl border border-border shadow-soft space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold font-heading text-heading">
                1. Photos
              </h2>
              <p className="text-xs text-muted mt-0.5">
                Upload 1 to 5 clear photographs of your item (front, spine, or accessories).
              </p>
            </div>

            <Button variant="outline" size="sm" onClick={() => setShowScannerModal(true)}>
              <Scan className="w-4 h-4 text-primary" />
              <span>Smart Book Scanner (ISBN/OCR)</span>
            </Button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
            {images.map((img, idx) => (
              <div
                key={idx}
                className="relative aspect-square rounded-xl overflow-hidden border border-border group bg-surface-secondary"
              >
                <img
                  src={img}
                  alt={`Uploaded item photo ${idx + 1}`}
                  className="w-full h-full object-cover"
                />
                <button
                  type="button"
                  onClick={() => {
                    setImages(images.filter((_, i) => i !== idx));
                    markStaleIfAnalyzed();
                  }}
                  aria-label={`Remove photo ${idx + 1}`}
                  className="absolute top-1.5 right-1.5 p-1 bg-black/70 hover:bg-error text-white rounded-full transition"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}

            {images.length < 5 && (
              <label className="aspect-square rounded-xl border-2 border-dashed border-border hover:border-primary bg-surface-secondary/50 hover:bg-primary-soft/30 flex flex-col items-center justify-center cursor-pointer transition text-center p-3">
                <Upload className="w-6 h-6 text-primary mb-1.5" />
                <span className="text-xs font-semibold text-heading">Upload Photo</span>
                <span className="text-[10px] text-muted mt-0.5">JPG, PNG, WebP (Max 5MB)</span>
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={handleImageUpload}
                  className="hidden"
                />
              </label>
            )}
          </div>

          <div className="flex justify-end pt-3 border-t border-border">
            <Button
              onClick={() => {
                if (validateStep1()) setCurrentStep(2);
              }}
            >
              <span>Next: Product Details</span>
              <ArrowRight className="w-4 h-4" />
            </Button>
          </div>
        </div>
      )}

      {/* STEP 2: PRODUCT DETAILS */}
      {currentStep === 2 && (
        <div className="bg-surface p-6 rounded-2xl border border-border shadow-soft space-y-5 text-xs">
          <div>
            <h2 className="text-lg font-semibold font-heading text-heading">
              2. Product Details
            </h2>
            <p className="text-xs text-muted mt-0.5">
              Enter accurate item specifications. You can edit any AI-scanned fields.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2 space-y-1">
              <label className="block font-semibold text-heading">Product Title *</label>
              <input
                type="text"
                value={formData.title}
                onChange={(e) => {
                  setFormData({ ...formData, title: e.target.value });
                  markStaleIfAnalyzed();
                }}
                placeholder="e.g. Engineering Mathematics by B.S. Grewal"
                className="w-full p-2.5 rounded-xl border border-border bg-background text-heading focus:outline-none focus:border-primary"
              />
              {fieldErrors.title && <p className="text-error text-[11px]">{fieldErrors.title}</p>}
            </div>

            <div className="space-y-1">
              <label className="block font-semibold text-heading">Category *</label>
              <select
                value={formData.category}
                onChange={(e) => {
                  setFormData({ ...formData, category: e.target.value });
                  markStaleIfAnalyzed();
                }}
                className="w-full p-2.5 rounded-xl border border-border bg-background text-heading"
              >
                {MOCK_CATEGORIES.map((c) => (
                  <option key={c.id} value={c.name}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label className="block font-semibold text-heading">Original Retail Price (₹) *</label>
              <input
                type="number"
                min={1}
                value={formData.originalPrice}
                onChange={(e) => {
                  setFormData({ ...formData, originalPrice: e.target.value });
                  markStaleIfAnalyzed();
                }}
                placeholder="e.g. 950"
                className="w-full p-2.5 rounded-xl border border-border bg-background text-heading focus:outline-none focus:border-primary"
              />
              {fieldErrors.originalPrice && (
                <p className="text-error text-[11px]">{fieldErrors.originalPrice}</p>
              )}
            </div>

            <div className="space-y-1">
              <label className="block font-semibold text-heading">Author / Brand</label>
              <input
                type="text"
                value={formData.author || formData.brand}
                onChange={(e) => setFormData({ ...formData, author: e.target.value, brand: e.target.value })}
                placeholder="e.g. Casio / Cormen"
                className="w-full p-2.5 rounded-xl border border-border bg-background text-heading"
              />
            </div>

            <div className="space-y-1">
              <label className="block font-semibold text-heading">Edition / Model</label>
              <input
                type="text"
                value={formData.edition}
                onChange={(e) => setFormData({ ...formData, edition: e.target.value })}
                placeholder="e.g. 4th Edition / fx-991EX"
                className="w-full p-2.5 rounded-xl border border-border bg-background text-heading"
              />
            </div>

            <div className="space-y-1">
              <label className="block font-semibold text-heading">ISBN (Optional)</label>
              <input
                type="text"
                value={formData.isbn}
                onChange={(e) => setFormData({ ...formData, isbn: e.target.value })}
                placeholder="e.g. 978-0262046305"
                className="w-full p-2.5 rounded-xl border border-border bg-background text-heading font-mono"
              />
            </div>

            <div className="space-y-1">
              <label className="block font-semibold text-heading">Available Quantity</label>
              <input
                type="number"
                min={1}
                max={20}
                value={formData.stock}
                onChange={(e) => setFormData({ ...formData, stock: e.target.value })}
                className="w-full p-2.5 rounded-xl border border-border bg-background text-heading"
              />
            </div>

            <div className="sm:col-span-2 space-y-1">
              <label className="block font-semibold text-heading">Description *</label>
              <textarea
                rows={3}
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Describe condition, highlights, included accessories, and why it's helpful..."
                className="w-full p-2.5 rounded-xl border border-border bg-background text-heading focus:outline-none focus:border-primary"
              />
              {fieldErrors.description && (
                <p className="text-error text-[11px]">{fieldErrors.description}</p>
              )}
            </div>

            <div className="sm:col-span-2 p-3.5 rounded-xl bg-surface-secondary border border-border space-y-2">
              <label className="flex items-center gap-2 cursor-pointer font-semibold text-heading">
                <input
                  type="checkbox"
                  checked={formData.isExchangeAvailable}
                  onChange={(e) =>
                    setFormData({ ...formData, isExchangeAvailable: e.target.checked })
                  }
                  className="accent-primary w-4 h-4"
                />
                <Repeat className="w-4 h-4 text-primary" />
                <span>Also open to Smart Swap (barter with peers)</span>
              </label>
              {formData.isExchangeAvailable && (
                <input
                  type="text"
                  value={formData.exchangeWantedNotes}
                  onChange={(e) =>
                    setFormData({ ...formData, exchangeWantedNotes: e.target.value })
                  }
                  placeholder="What book or tool would you accept in exchange?"
                  className="w-full p-2 rounded-lg border border-border bg-surface text-heading"
                />
              )}
            </div>
          </div>

          <div className="flex justify-between pt-3 border-t border-border">
            <Button variant="outline" onClick={() => setCurrentStep(1)}>
              Back
            </Button>
            <Button onClick={handleProceedToStep3}>
              <span>Next: Condition Review</span>
              <ArrowRight className="w-4 h-4" />
            </Button>
          </div>
        </div>
      )}

      {/* STEP 3: CONDITION REVIEW */}
      {currentStep === 3 && (
        <div className="bg-surface p-6 rounded-2xl border border-border shadow-soft space-y-5 text-xs">
          <div>
            <h2 className="text-lg font-semibold font-heading text-heading">
              3. Condition Review
            </h2>
            <p className="text-xs text-muted mt-0.5">
              Confirm your item&apos;s physical condition. AI analysis is assistive only.
            </p>
          </div>

          {/* Seller-Confirmed Condition */}
          <div className="space-y-2">
            <label className="block font-semibold text-heading">Select Item Condition</label>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              {(['Like New', 'Excellent', 'Good', 'Fair', 'Needs Repair'] as ProductCondition[]).map(
                (cond) => (
                  <button
                    key={cond}
                    type="button"
                    onClick={() => {
                      setFormData({ ...formData, condition: cond });
                      markStaleIfAnalyzed();
                    }}
                    className={`p-2.5 rounded-xl border text-center font-medium transition ${
                      formData.condition === cond
                        ? 'border-primary bg-primary-soft text-primary font-semibold'
                        : 'border-border bg-surface-secondary/40 text-body hover:border-primary/40'
                    }`}
                  >
                    {cond}
                  </button>
                )
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="block font-semibold text-heading">Months Used</label>
              <input
                type="number"
                min={0}
                max={120}
                value={formData.usageMonths}
                onChange={(e) => {
                  setFormData({ ...formData, usageMonths: e.target.value });
                  markStaleIfAnalyzed();
                }}
                className="w-full p-2.5 rounded-xl border border-border bg-background text-heading"
              />
            </div>

            <div className="flex items-center gap-4 pt-5">
              <label className="flex items-center gap-2 cursor-pointer text-heading">
                <input
                  type="checkbox"
                  checked={formData.hasAccessories}
                  onChange={(e) => {
                    setFormData({ ...formData, hasAccessories: e.target.checked });
                    markStaleIfAnalyzed();
                  }}
                  className="accent-primary w-4 h-4"
                />
                <span>Includes accessories</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer text-heading">
                <input
                  type="checkbox"
                  checked={formData.hasDamages}
                  onChange={(e) => {
                    setFormData({ ...formData, hasDamages: e.target.checked });
                    markStaleIfAnalyzed();
                  }}
                  className="accent-primary w-4 h-4"
                />
                <span>Visible wear/markings</span>
              </label>
            </div>
          </div>

          {/* Assistive Condition Analysis Box */}
          {isScanning ? (
            <div className="p-6 bg-surface-secondary rounded-xl border border-border text-center space-y-2">
              <RefreshCw className="w-6 h-6 text-primary animate-spin mx-auto" />
              <p className="font-semibold text-heading">Checking condition baseline...</p>
            </div>
          ) : scanError ? (
            <div className="p-4 bg-red-500/10 border border-error/30 rounded-xl space-y-2">
              <p className="text-error font-semibold">{scanError}</p>
              <Button size="sm" variant="outline" onClick={runConditionReview}>
                Retry Analysis
              </Button>
            </div>
          ) : visionScan ? (
            <div className="p-4 bg-surface-secondary rounded-xl border border-border space-y-2.5">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <span className="font-semibold text-heading">
                  Condition Check ({visionScan.visualCondition})
                </span>
                <Badge
                  variant={
                    visionScan.provenance === 'ml_service'
                      ? 'success'
                      : visionScan.provenance === 'demo'
                      ? 'warning'
                      : 'neutral'
                  }
                >
                  {visionScan.provenance === 'ml_service'
                    ? `Live CV Service (${visionScan.confidence}% confidence)`
                    : visionScan.provenance === 'demo'
                    ? 'Demo Sample'
                    : 'Assistive Estimate (CV Offline)'}
                </Badge>
              </div>
              <ul className="list-disc pl-5 space-y-1 text-body">
                {visionScan.notes.map((n, i) => (
                  <li key={i}>{n}</li>
                ))}
              </ul>
            </div>
          ) : null}

          <div className="flex justify-between pt-3 border-t border-border">
            <Button variant="outline" onClick={() => setCurrentStep(2)}>
              Back
            </Button>
            <Button onClick={handleProceedToStep4}>
              <span>Next: Price</span>
              <ArrowRight className="w-4 h-4" />
            </Button>
          </div>
        </div>
      )}

      {/* STEP 4: PRICE */}
      {currentStep === 4 && (
        <div className="bg-surface p-6 rounded-2xl border border-border shadow-soft space-y-5 text-xs">
          <div>
            <h2 className="text-lg font-semibold font-heading text-heading">4. Price</h2>
            <p className="text-xs text-muted mt-0.5">
              Review the suggested valuation range and set your final selling price.
            </p>
          </div>

          {isPredicting ? (
            <div className="p-6 bg-surface-secondary rounded-xl border border-border text-center space-y-2">
              <RefreshCw className="w-6 h-6 text-primary animate-spin mx-auto" />
              <p className="font-semibold text-heading">Calculating fair resale valuation...</p>
            </div>
          ) : predictionError ? (
            <div className="p-4 bg-red-500/10 border border-error/30 rounded-xl space-y-2">
              <p className="text-error font-semibold">{predictionError}</p>
              <Button size="sm" variant="outline" onClick={runPricePrediction}>
                Retry Valuation
              </Button>
            </div>
          ) : prediction ? (
            <div className="p-4 bg-primary-soft/50 border border-primary/25 rounded-xl space-y-3">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-1.5 font-semibold text-heading">
                  <Sparkles className="w-4 h-4 text-primary" />
                  <span>Suggested Price: ₹{prediction.suggestedPrice}</span>
                </div>
                <Badge variant={prediction.provenance === 'ml_service' ? 'success' : 'neutral'}>
                  {prediction.provenance === 'ml_service'
                    ? 'Live ML Valuation'
                    : prediction.provenance === 'demo'
                    ? 'Demo Estimate'
                    : 'Local Depreciation Estimate'}
                </Badge>
              </div>
              <p className="text-body">
                Recommended Range: <strong>₹{prediction.minPrice}</strong> –{' '}
                <strong>₹{prediction.maxPrice}</strong> ({prediction.confidencePercentage}% certainty)
              </p>
              <p className="text-muted leading-relaxed">{prediction.pricingExplanation}</p>
              {prediction.confidenceExplanation && (
                <p className="text-[11px] text-muted italic">{prediction.confidenceExplanation}</p>
              )}
            </div>
          ) : null}

          <div className="space-y-1.5">
            <label className="block font-semibold text-heading">Your Selling Price (₹) *</label>
            <input
              type="number"
              min={10}
              value={finalPrice}
              onChange={(e) => setFinalPrice(e.target.value)}
              placeholder="Enter selling price in ₹"
              className="w-full p-3 rounded-xl border border-border bg-background text-heading text-base font-bold focus:outline-none focus:border-primary"
            />
            {numericFinalPrice > 0 && numericOriginalPrice > 0 && (
              <p className="text-xs text-primary font-medium">
                {previewDealScore.assessmentNote}
              </p>
            )}
          </div>

          <div className="flex justify-between pt-3 border-t border-border">
            <Button variant="outline" onClick={() => setCurrentStep(3)}>
              Back
            </Button>
            <Button
              onClick={() => {
                if (!numericFinalPrice || numericFinalPrice <= 0) {
                  setStepError('Please enter a valid selling price greater than ₹0.');
                  return;
                }
                setStepError('');
                setCurrentStep(5);
              }}
            >
              <span>Next: Review &amp; Publish</span>
              <ArrowRight className="w-4 h-4" />
            </Button>
          </div>
        </div>
      )}

      {/* STEP 5: REVIEW & PUBLISH */}
      {currentStep === 5 && (
        <div className="bg-surface p-6 rounded-2xl border border-border shadow-soft space-y-5 text-xs">
          <div>
            <h2 className="text-lg font-semibold font-heading text-heading">
              5. Review &amp; Publish
            </h2>
            <p className="text-xs text-muted mt-0.5">
              Confirm all details before publishing to {currentInstitution.name}.
            </p>
          </div>

          <div className="p-4 bg-surface-secondary rounded-xl border border-border space-y-2.5">
            <div className="flex justify-between pb-2 border-b border-border">
              <span className="text-muted">Title</span>
              <span className="font-semibold text-heading">{formData.title}</span>
            </div>
            <div className="flex justify-between pb-2 border-b border-border">
              <span className="text-muted">Category &amp; Condition</span>
              <span className="font-semibold text-heading">
                {formData.category} • {formData.condition}
              </span>
            </div>
            <div className="flex justify-between pb-2 border-b border-border">
              <span className="text-muted">Stock</span>
              <span className="font-semibold text-heading">{formData.stock || 1} unit(s)</span>
            </div>
            <div className="flex justify-between pb-2 border-b border-border">
              <span className="text-muted">Selling Price</span>
              <span className="font-bold text-primary text-sm">₹{numericFinalPrice}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted">Smart Swap</span>
              <span className="font-semibold text-heading">
                {formData.isExchangeAvailable ? 'Open for Swap' : 'Sale Only'}
              </span>
            </div>
          </div>

          <div className="flex justify-between pt-3 border-t border-border">
            <Button variant="outline" onClick={() => setCurrentStep(4)}>
              Back
            </Button>
            <Button onClick={handlePublish} disabled={isDemoMode}>
              <CheckCircle2 className="w-4 h-4" />
              <span>{isDemoMode ? 'Exit Demo to Publish' : 'Publish Listing'}</span>
            </Button>
          </div>
        </div>
      )}

      <VerificationModal
        isOpen={showVerificationModal}
        onClose={() => setShowVerificationModal(false)}
      />

      <BookScannerModal
        isOpen={showScannerModal}
        onClose={() => setShowScannerModal(false)}
        onApply={handleApplyScannerData}
      />
    </div>
  );
}
