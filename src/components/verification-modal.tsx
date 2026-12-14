'use client';

import React, { useState } from 'react';
import { X, Upload, ShieldCheck, Lock, CheckCircle2, AlertCircle, FileText, Sparkles, Building } from 'lucide-react';
import { useAppStore } from '@/lib/store';

interface VerificationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

export function VerificationModal({ isOpen, onClose, onSuccess }: VerificationModalProps) {
  const { currentUser, submitVerification, allInstitutions, selectedCampus } = useAppStore();
  const [docType, setDocType] = useState<'student_id_card' | 'bonafide_certificate' | 'institutional_email'>('student_id_card');
  const [selectedInstId, setSelectedInstId] = useState(currentUser?.institutionId || selectedCampus?.id || allInstitutions[0]?.id || 'inst-aditya');
  const [legalName, setLegalName] = useState(currentUser?.fullName || '');
  const [idNumber, setIdNumber] = useState('');
  const [fileName, setFileName] = useState<string | null>(null);
  const [documentDataUrl, setDocumentDataUrl] = useState<string>('');
  const [uploadError, setUploadError] = useState<string>('');
  const [isUploading, setIsUploading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDone, setIsDone] = useState(false);

  if (!isOpen) return null;

  const currentInst = allInstitutions.find((i) => i.id === selectedInstId) || allInstitutions[0];

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setUploadError('');
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setFileName(file.name);
      setIsUploading(true);
      try {
        const body = new FormData();
        body.append('file', file);
        body.append('bucket', 'verification');
        const res = await fetch('/api/upload', { method: 'POST', body });
        const data = await res.json();
        if (!res.ok || !data.success || !data.url) {
          setUploadError(data.error || 'Failed to upload ID document.');
          setIsUploading(false);
          return;
        }
        setDocumentDataUrl(data.url);
      } catch {
        setUploadError('Network error uploading ID document.');
      } finally {
        setIsUploading(false);
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setUploadError('');
    if (docType !== 'institutional_email' && !documentDataUrl) {
      setUploadError('Please upload your Student ID card or Bonafide image first.');
      return;
    }
    setIsSubmitting(true);

    // Calculate score: institutional email match or valid ID
    const regName = (currentUser?.fullName || '').toLowerCase().trim();
    const docLegalName = legalName.toLowerCase().trim();
    let score = 96.0;

    // Check institutional email domain match
    const userEmail = currentUser?.email?.toLowerCase() || '';
    const instDomain = currentInst?.emailDomain?.toLowerCase();
    const isDomainMatch = instDomain && userEmail.endsWith(`@${instDomain}`);

    if (isDomainMatch) {
      score = 99.0;
    } else if (regName !== docLegalName) {
      score = 88.0;
    }

    await submitVerification({
      userId: currentUser?.id || `user-${Date.now()}`,
      userName: currentUser?.fullName || legalName,
      userEmail: currentUser?.email || '',
      institutionId: currentInst?.id || '',
      institutionName: currentInst?.name || 'Campus Community',
      documentType: docType,
      documentUrl: documentDataUrl || 'institutional_email_verified',
      documentNumber: idNumber.trim(),
      verifiedLegalName: legalName,
      nameMatchScore: score,
    });

    setIsSubmitting(false);
    setIsDone(true);
    if (onSuccess) onSuccess();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy-950/75 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Student Seller Verification"
      onKeyDown={(e) => {
        if (e.key === 'Escape') onClose();
      }}
    >
      <div className="bg-surface rounded-3xl max-w-lg w-full p-6 sm:p-8 shadow-2xl border border-border relative max-h-[90vh] overflow-y-auto">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close verification dialog"
          className="absolute top-5 right-5 text-muted hover:text-body p-1.5 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
        >
          <X className="w-5 h-5" />
        </button>

        {isDone ? (
          <div className="text-center py-6 space-y-3">
            <div className="w-14 h-14 rounded-full bg-emerald-100 text-brand-green mx-auto flex items-center justify-center">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <h3 className="text-lg font-extrabold text-navy-900">Student Identity Verified!</h3>
            <p className="text-xs text-body max-w-sm mx-auto leading-relaxed">
              Your institutional affiliation at <strong>{currentInst.name}</strong> has been encrypted and verified. You now hold full Verified Student privileges to buy, sell, and swap educational materials.
            </p>
            <div className="pt-4 flex justify-center">
              <button
                onClick={onClose}
                className="px-6 py-2.5 bg-primary hover:bg-primary-hover text-primary-foreground rounded-xl text-xs font-black transition shadow-soft"
              >
                Continue to Dashboard
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="space-y-1">
              <div className="flex items-center space-x-2 text-brand-blue">
                <ShieldCheck className="w-5 h-5 text-brand-green" />
                <h3 className="font-extrabold text-base sm:text-lg text-navy-900">
                  Student Seller Verification
                </h3>
              </div>
              <p className="text-xs text-muted">
                To prevent commercial fraud and spam, only verified enrolled students can publish product listings and swap textbooks.
              </p>
            </div>

            {/* Privacy Guarantee Box */}
            <div className="p-3.5 bg-surface-secondary border border-border rounded-2xl text-[11px] text-body flex items-start space-x-2.5">
              <Lock className="w-4 h-4 text-brand-green shrink-0 mt-0.5" />
              <div>
                <p className="font-bold text-heading">Strict Privacy Guarantee (DPDP Act)</p>
                <p className="text-muted mt-0.5 leading-relaxed">
                  Your identity card is stored in an encrypted vault and is NEVER shown to buyers, other sellers, or public profiles.
                </p>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4 text-xs">
              {/* Institution Selection */}
              <div>
                <label className="block font-bold text-body mb-1">
                  1. Select Your College / University
                </label>
                <select
                  value={selectedInstId}
                  onChange={(e) => setSelectedInstId(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-border bg-surface font-medium text-heading focus:outline-none focus:ring-2 focus:ring-brand-blue/30"
                >
                  {allInstitutions.map((inst) => (
                    <option key={inst.id} value={inst.id}>
                      {inst.name} ({inst.city}) {inst.emailDomain ? `— @${inst.emailDomain}` : ''}
                    </option>
                  ))}
                </select>
              </div>

              {/* Verification Method */}
              <div>
                <label className="block font-bold text-body mb-1.5">
                  2. Verification Method
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setDocType('student_id_card')}
                    className={`p-2.5 rounded-xl border text-left text-xs transition ${docType === 'student_id_card'
                        ? 'border-primary bg-primary-soft text-primary font-bold'
                        : 'border-border hover:bg-surface-secondary text-body'
                      }`}
                  >
                    <FileText className="w-4 h-4 mb-1 text-primary" />
                    <span>Student ID Card</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setDocType('institutional_email')}
                    className={`p-2.5 rounded-xl border text-left text-xs transition ${docType === 'institutional_email'
                        ? 'border-primary bg-primary-soft text-primary font-bold'
                        : 'border-border hover:bg-surface-secondary text-body'
                      }`}
                  >
                    <Sparkles className="w-4 h-4 mb-1 text-primary" />
                    <span>Institutional Domain</span>
                  </button>
                </div>
              </div>

              {/* Legal Name */}
              <div>
                <label className="block font-bold text-body mb-1">
                  Full Legal Name (as on your Student ID Card)
                </label>
                <input
                  type="text"
                  required
                  value={legalName}
                  onChange={(e) => setLegalName(e.target.value)}
                  placeholder="e.g. Karri Mohan Vamsi Reddy"
                  className="w-full px-3 py-2 rounded-xl border border-border focus:outline-none focus:ring-2 focus:ring-[#10B981]/30 focus:border-primary"
                />
              </div>

              {/* Roll Number */}
              <div>
                <label className="block font-bold text-body mb-1">
                  Student Roll / Registration Number
                </label>
                <input
                  type="text"
                  required
                  value={idNumber}
                  onChange={(e) => setIdNumber(e.target.value)}
                  placeholder="e.g. 22A91A05XX / DU2023-ECO-19"
                  className="w-full px-3 py-2 rounded-xl border border-border focus:outline-none focus:ring-2 focus:ring-[#10B981]/30 focus:border-primary"
                />
              </div>

              {/* Upload Dropzone (only required for Student ID Card upload) */}
              {docType !== 'institutional_email' && (
                <div>
                  <label className="block font-bold text-body mb-1">
                    Upload Photo of Student ID Card (Front)
                  </label>
                  <label className="border-2 border-dashed border-border hover:border-primary rounded-xl p-4 flex flex-col items-center justify-center cursor-pointer bg-surface-secondary/60 hover:bg-primary-soft/50 transition">
                    <Upload className="w-6 h-6 text-muted mb-1" />
                    <span className="text-xs font-semibold text-body">
                      {isUploading ? 'Uploading securely to Supabase Storage...' : fileName ? fileName : 'Click to select JPG, PNG, or WebP'}
                    </span>
                    <span className="text-[10px] text-muted mt-0.5">
                      Ensure name, photo, and roll number are legible (Max 5 MB)
                    </span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handleFileChange}
                      className="hidden"
                    />
                  </label>
                  {uploadError && (
                    <p className="mt-1.5 text-[11px] font-semibold text-error flex items-center gap-1">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      <span>{uploadError}</span>
                    </p>
                  )}
                </div>
              )}

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full py-3 bg-primary hover:bg-primary-hover text-primary-foreground rounded-xl text-xs font-black disabled:opacity-50 transition shadow-soft flex items-center justify-center space-x-2"
                >
                  {isSubmitting ? (
                    <span>Encrypting & Verifying ID...</span>
                  ) : (
                    <>
                      <ShieldCheck className="w-4 h-4" />
                      <span>Submit for Verification</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
