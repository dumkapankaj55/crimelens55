"use client";

import { useState, useCallback, useEffect, useRef } from "react";
import { LocationInput } from "./LocationInput";
import { useSession } from "next-auth/react";
import { useSearchParams } from "next/navigation";

const REPORT_TYPES = [
  "report crime",
  "Fire Outbreak",
  "Medical Emergency",
  "Natural Disaster",
  "Violence",
  "locality issue",
    "Other",
] as const;

type ReportType = "EMERGENCY" | "NON_EMERGENCY";
type SpecificType = (typeof REPORT_TYPES)[number] | "";

interface ReportFormProps {
  onComplete: (data: any) => void;
}

export function ReportForm({ onComplete }: ReportFormProps) {
  const { data: session, status } = useSession();
  const searchParams = useSearchParams();
  const [formData, setFormData] = useState({
    incidentType: "" as ReportType,
    specificType: "" as SpecificType,
    location: "",
    description: "",
    title: "",
    department: "",
  });
  const [image, setImage] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisMessage, setAnalysisMessage] = useState<string | null>(null);
  const [isManualEntryMode, setIsManualEntryMode] = useState(false);
  const [coordinates, setCoordinates] = useState<{
    latitude: number | null;
    longitude: number | null;
  }>({
    latitude: null,
    longitude: null,
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isAnonymous, setIsAnonymous] = useState<boolean>(true);
  const [reporterName, setReporterName] = useState<string>("");
  const [reporterPhone, setReporterPhone] = useState<string>("");
  const [explicitAnonFromQuery, setExplicitAnonFromQuery] = useState<boolean>(false);
  const titleInputRef = useRef<HTMLInputElement | null>(null);

  const hasMeaningfulGeneratedText = (value: unknown, ignoredValues: string[] = []) => {
    if (typeof value !== "string") return false;

    const trimmedValue = value.trim();
    return Boolean(
      trimmedValue &&
      !ignoredValues.some(
        (ignoredValue) => trimmedValue.toLowerCase() === ignoredValue.toLowerCase()
      )
    );
  };

  // 1) Read anonymous preference from URL parameter on initial load
  useEffect(() => {
    const anonFromQuery = searchParams.get('anonymous');
    if (anonFromQuery !== null) {
      // Set initial state based on URL parameter
      const isAnon = anonFromQuery === '1' || anonFromQuery === 'true';
      setIsAnonymous(isAnon);
    } else if (status === 'authenticated') {
      // Default for logged-in users with no explicit parameter
      setIsAnonymous(false);
      if (!reporterName) setReporterName(session?.user?.name || "");
    } else {
      // Default for non-logged-in users
      setIsAnonymous(true);
    }
  }, [searchParams, status, session]);

  // Update reporter info when auth status changes
  useEffect(() => {
    if (status === 'authenticated' && !isAnonymous) {
      setReporterName(session?.user?.name || "");
    } else if (status !== 'authenticated') {
      setReporterName("");
      setReporterPhone("");
    }
  }, [status, isAnonymous, session]);

  // Compress/resize image to avoid exceeding Next.js 4.5MB body limit
  const compressImage = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const img = new Image();
      const objectUrl = URL.createObjectURL(file);
      img.onload = () => {
        URL.revokeObjectURL(objectUrl);
        const MAX_DIMENSION = 1024;
        let { width, height } = img;
        if (width > MAX_DIMENSION || height > MAX_DIMENSION) {
          if (width > height) {
            height = Math.round((height * MAX_DIMENSION) / width);
            width = MAX_DIMENSION;
          } else {
            width = Math.round((width * MAX_DIMENSION) / height);
            height = MAX_DIMENSION;
          }
        }
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) { reject(new Error("Canvas not supported")); return; }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL("image/jpeg", 0.8));
      };
      img.onerror = () => { URL.revokeObjectURL(objectUrl); reject(new Error("Failed to load image")); };
      img.src = objectUrl;
    });
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsAnalyzing(true);
    setAnalysisMessage(null);

    try {
      // Compress image before sending to avoid body size limit errors
      const base64 = await compressImage(file);

      setImage(base64);

      const response = await fetch("/api/analyze-image", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ image: base64 }),
      });

      if (!response.ok && response.status !== 200) {
        throw new Error(`API error: ${response.status} ${response.statusText}`);
      }
      const data = await response.json();
      const nextTitle = typeof data.title === "string" ? data.title.trim() : "";
      const nextDescription =
        typeof data.description === "string" ? data.description.trim() : "";
      const nextReportType =
        typeof data.reportType === "string" ? (data.reportType as SpecificType) : "";
      const nextDepartment = typeof data.department === "string" ? data.department.trim() : "";

      const canUseTitle = data.hasGeneratedTitle ?? hasMeaningfulGeneratedText(nextTitle);
      const canUseDescription =
        data.hasGeneratedDescription ??
        hasMeaningfulGeneratedText(nextDescription, [
          "unable to analyze image at this time. please enter the details manually.",
        ]);
      const canUseReportType =
        data.hasGeneratedReportType ?? Boolean(nextReportType && nextReportType !== "Other" && nextReportType !== "");
      const canUseDepartment =
        data.hasGeneratedDepartment ??
        hasMeaningfulGeneratedText(nextDepartment, ["other"]);
      
      const hasAnyGeneratedValue =
        canUseTitle || canUseDescription || canUseReportType || canUseDepartment;

      setFormData((prev) => ({
        ...prev,
        title: canUseTitle ? nextTitle : prev.title,
        description: canUseDescription ? nextDescription : prev.description,
        specificType: canUseReportType ? nextReportType : prev.specificType,
        department: canUseDepartment ? nextDepartment : prev.department,
      }));

      // If we used a fallback (either server said so, or we got a warning, or nothing was generated)
      const isFallback = Boolean(data.manualFallback || data.warning || !hasAnyGeneratedValue);
      setIsManualEntryMode(isFallback);

      if (data.warning) {
        setAnalysisMessage(data.warning);
      } else if (!hasAnyGeneratedValue) {
        setAnalysisMessage("AI was unable to clearly identify the issue. Please fill the details manually.");
      } else if (data.debug?.model?.includes('1.5')) {
        // Subtle hint that we used a fallback model but it worked
        console.log("Using fallback model: 1.5-flash");
        setAnalysisMessage(null);
      } else {
        setAnalysisMessage(null);
      }

      if (isFallback) {
        window.requestAnimationFrame(() => {
          titleInputRef.current?.focus();
        });
      }
    } catch (error) {
      console.error("Error analyzing image:", error);
      setIsManualEntryMode(true);
      setAnalysisMessage("Image analysis is temporarily unavailable. Please enter the details manually.");
      window.requestAnimationFrame(() => {
        titleInputRef.current?.focus();
      });
    } finally {
      setIsAnalyzing(false);
      e.target.value = "";
    }
  };

  const generateReportId = useCallback(() => {
    if (typeof window === 'undefined' || typeof window.crypto === 'undefined') {
      return '';
    }
    const bytes = new Uint8Array(8);
    window.crypto.getRandomValues(bytes);
    return Array.from(bytes)
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Validate that incident type is selected
    if (!formData.incidentType) {
      alert("Please select an incident type (Emergency or Non-Emergency)");
      return;
    }

    setIsSubmitting(true);

    try {
      const reportData = {
        reportId: generateReportId(),
        type: formData.incidentType,
        specificType: formData.specificType,
        title: formData.title,
        description: formData.description,
        location: formData.location,
        latitude: coordinates.latitude,
        longitude: coordinates.longitude,
        image: image,
        status: "PENDING",
        isAnonymous: isAnonymous,
        department: formData.department,
        // Always include reporterId when authenticated
        reporterId: status === 'authenticated' ? (session?.user as any)?.id : undefined,
        // When identified and authenticated, include reporter details
        ...(isAnonymous
          ? {}
          : status === 'authenticated'
            ? {
                reporterEmail: session?.user?.email ?? undefined,
                reporterName: (reporterName || session?.user?.name) ?? undefined,
                reporterPhone: reporterPhone || undefined,
              }
            : {}),
      };

      const response = await fetch("/api/reports/create", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(reportData),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Failed to submit report");
      }

      onComplete(result);
    } catch (error) {
      console.error("Error submitting report:", error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const isAnonymousForced = searchParams.get('anonymous') === '1';

  return (
    <form onSubmit={handleSubmit} className="space-y-8">
      {/* Anonymity Selection - Show for all users but with different behaviors */}
      <div className="flex items-center justify-between rounded-2xl border border-border bg-card/90 backdrop-blur p-4">
        <div>
          <p className="text-sm text-foreground font-medium">
            {isAnonymous ? 'Private Report' : 'Public Report'}
          </p>
          <p className="text-xs text-muted-foreground">
            {isAnonymous 
              ? 'Your identity will remain private' 
              : 'Your name will be visible to administrators'}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs font-medium">
            {isAnonymous ? 'Private' : 'Public'}
          </span>
          <label className="relative inline-flex items-center cursor-pointer">
            <input 
              type="checkbox" 
              className="sr-only peer"
              checked={isAnonymous}
              onChange={(e) => setIsAnonymous(e.target.checked)}
            />
            <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-primary/20 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary"></div>
          </label>
        </div>
      </div>
      
      

      {/* Reporter details (shown only if not anonymous) */}
      {!isAnonymous && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-foreground mb-2">
              Your Name
            </label>
            <input
              type="text"
              value={reporterName}
              onChange={(e) => setReporterName(e.target.value)}
              className="w-full rounded-xl bg-background border border-border px-4 py-3.5 text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30"
              placeholder="Enter your name"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-foreground mb-2">
              Phone Number
            </label>
            <input
              type="tel"
              value={reporterPhone}
              onChange={(e) => setReporterPhone(e.target.value)}
              className="w-full rounded-xl bg-background border border-border px-4 py-3.5 text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30"
              placeholder="Enter your phone number"
              required
            />
          </div>
        </div>
      )}
      {/* Emergency Type Selection */}
      <div className="grid grid-cols-2 gap-4">
        <button
          type="button"
          onClick={() =>
            setFormData((prev) => ({ ...prev, incidentType: "EMERGENCY" }))
          }
          className={`p-6 rounded-2xl border-2 transition-all duration-200 ${formData.incidentType === "EMERGENCY"
            ? "bg-red-500/10 border-red-500 shadow-lg shadow-red-500/20"
            : "bg-card/90 border-red-500/30 hover:bg-red-500/5 hover:border-red-500/60"
            }`}
        >
          <div className="flex flex-col items-center space-y-2">
            <svg
              className="w-8 h-8 text-red-400"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
              />
            </svg>
            <span className="font-medium text-red-400">Emergency</span>
            <span className="text-xs text-muted-foreground">
              Immediate Response Required
            </span>
          </div>
        </button>

        <button
          type="button"
          onClick={() =>
            setFormData((prev) => ({ ...prev, incidentType: "NON_EMERGENCY" }))
          }
          className={`p-6 rounded-2xl border-2 transition-all duration-200 ${formData.incidentType === "NON_EMERGENCY"
            ? "bg-orange-500/10 border-orange-500 shadow-lg shadow-orange-500/20"
            : "bg-card/90 border-orange-500/30 hover:bg-orange-500/5 hover:border-orange-500/60"
            }`}
        >
          <div className="flex flex-col items-center space-y-2">
            <svg
              className="w-8 h-8 text-orange-400"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>
            <span className="font-medium text-orange-400">Non-Emergency</span>
            <span className="text-xs text-muted-foreground">General Report</span>
          </div>
        </button>
      </div>

      {/* Image Upload */}
      <div className="relative group">
        <input
          type="file"
          accept="image/*"
          onChange={handleImageUpload}
          className="hidden"
          id="image-upload"
        />
        <label
          htmlFor="image-upload"
          className="block w-full p-8 border-2 border-dashed border-border rounded-2xl 
                   hover:border-primary/50 hover:bg-primary/5 transition-all duration-200
                   cursor-pointer text-center"
        >
          {image ? (
            <div className="space-y-3">
              <div className="w-full h-48 relative rounded-lg overflow-hidden">
                <img
                  src={image}
                  alt="Preview"
                  className="w-full h-full object-contain"
                />
              </div>
              <div className="flex items-center justify-between">
                <p className="text-sm text-muted-foreground">Click to change image</p>
                <button
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setImage(null);
                    setAnalysisMessage(null);
                    setIsManualEntryMode(false);
                    setFormData((prev) => ({
                      ...prev,
                      title: "",
                      description: "",
                      specificType: "",
                      department: "",
                    }));
                  }}
                  className="text-xs text-red-400 hover:text-red-500 font-medium px-2 py-1 rounded border border-red-400/30 hover:border-red-400/60 transition-colors"
                >
                  ✕ Remove
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <svg
                className="mx-auto h-12 w-12 text-muted-foreground"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                />
              </svg>
              <p className="text-sm text-muted-foreground">
                Drop an image here or click to upload
              </p>
              <p className="text-xs text-muted-foreground/60">
                AI will try to suggest the title, type, and description. If it is unavailable, you can still complete the form manually.
              </p>
            </div>
          )}
        </label>
        {isAnalyzing && (
          <div className="absolute inset-0 bg-foreground/20 rounded-2xl flex items-center justify-center backdrop-blur-sm">
            <div className="flex items-center space-x-3">
              <svg
                className="animate-spin h-5 w-5 text-primary"
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
              >
                <circle
                  className="opacity-25"
                  cx="12"
                  cy="12"
                  r="10"
                  stroke="currentColor"
                  strokeWidth="4"
                ></circle>
                <path
                  className="opacity-75"
                  fill="currentColor"
                  d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                ></path>
              </svg>
              <span className="text-primary font-medium">
                Analyzing image...
              </span>
            </div>
          </div>
        )}
      </div>
      {analysisMessage && (
        <div className="flex items-start gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3" aria-live="polite">
          <svg className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
          </svg>
          <p className="text-sm text-amber-400">{analysisMessage}</p>
        </div>
      )}

      {/* Specific Report Type */}
      <div>
        <label className="block text-sm font-medium text-foreground mb-2">
          Incident Type
        </label>
        <select
          value={formData.specificType}
          onChange={(e) =>
            setFormData((prev) => ({ ...prev, specificType: e.target.value as SpecificType }))
          }
          className="w-full rounded-xl bg-background border border-border px-4 py-3.5
                   text-foreground transition-colors duration-200
                   focus:outline-none focus:ring-2 focus:ring-primary/30"
          required
        >
          <option value="">Select type</option>
          {REPORT_TYPES.map((type) => (
            <option key={type} value={type}>
              {type}
            </option>
          ))}
        </select>
      </div>

      {/* Location */}
      <LocationInput
        value={formData.location}
        onChange={(value) =>
          setFormData((prev) => ({ ...prev, location: value }))
        }
        onCoordinatesChange={(lat, lng) =>
          setCoordinates({
            latitude: lat,
            longitude: lng,
          })
        }
      />

      {/* Title */}
      <div>
        <label className="block text-sm font-medium text-foreground mb-2">
          Report Title
        </label>
        <input
          ref={titleInputRef}
          type="text"
          value={formData.title}
          onChange={(e) =>
            setFormData((prev) => ({ ...prev, title: e.target.value }))
          }
          className="w-full rounded-xl bg-background border border-border px-4 py-3.5
                   text-foreground transition-colors duration-200
                   focus:outline-none focus:ring-2 focus:ring-primary/30"
          placeholder={
            isManualEntryMode
              ? "Example: Pothole causing traffic hazard"
              : "Enter a short report title"
          }
          required
        />
      </div>

      {/* Description */}
      <div>
        <label className="block text-sm font-medium text-foreground mb-2">
          Description
        </label>
        <textarea
          value={formData.description}
          onChange={(e) =>
            setFormData((prev) => ({ ...prev, description: e.target.value }))
          }
          rows={4}
          className="w-full rounded-xl bg-background border border-border px-4 py-3.5
                   text-foreground transition-colors duration-200
                   focus:outline-none focus:ring-2 focus:ring-primary/30"
          placeholder={
            isManualEntryMode
              ? "Describe what happened, where it happened, and any immediate risk."
              : "Enter a clear description of the incident"
          }
          required
        />
      </div>

      {/* Submit Button */}
      <button
        type="submit"
        disabled={isSubmitting || !formData.incidentType}
        className="w-full relative group overflow-hidden rounded-xl bg-gradient-to-br from-primary to-sky-500 
                 px-4 py-3.5 text-sm font-medium text-primary-foreground shadow-lg
                 transition-all duration-200 hover:from-primary/90 hover:to-sky-500/90
                 disabled:opacity-50 disabled:cursor-not-allowed"
      >
        <div className="relative flex items-center justify-center gap-2">
          {isSubmitting ? (
            <>
              <svg
                className="animate-spin h-4 w-4"
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
              >
                <circle
                  className="opacity-25"
                  cx="12"
                  cy="12"
                  r="10"
                  stroke="currentColor"
                  strokeWidth="4"
                ></circle>
                <path
                  className="opacity-75"
                  fill="currentColor"
                  d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                ></path>
              </svg>
              <span>Submitting...</span>
            </>
          ) : !formData.incidentType ? (
            <span>Select Incident Type First</span>
          ) : (
            <>
              <span>{isAnonymous ? 'Submit Anonymously' : 'Submit Report'}</span>
              <svg
                className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M14 5l7 7m0 0l-7 7m7-7H3"
                />
              </svg>
            </>
          )}
        </div>
      </button>
    </form>
  );
}
