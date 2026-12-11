'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  User as UserIcon,
  Mail,
  Phone,
  Building2,
  GraduationCap,
  ShieldCheck,
  Edit3,
  CheckCircle2,
  Save,
  AlertCircle,
} from 'lucide-react';
import { useAppStore } from '@/lib/store';
import { InstitutionType } from '@/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { EmptyState } from '@/components/ui/empty-state';
import { Toast } from '@/components/ui/toast';

export default function ProfilePage() {
  const { currentUser, setCurrentUser, allInstitutions } = useAppStore();
  const [isEditing, setIsEditing] = useState(false);
  const [fullName, setFullName] = useState('');
  const [mobileNumber, setMobileNumber] = useState('');
  const [institutionName, setInstitutionName] = useState('');
  const [institutionType, setInstitutionType] = useState<InstitutionType>('University');
  const [bio, setBio] = useState('');
  const [toastMsg, setToastMsg] = useState('');

  useEffect(() => {
    if (currentUser) {
      setFullName(currentUser.fullName || '');
      setMobileNumber(currentUser.mobileNumber || '');
      setInstitutionName(currentUser.institutionName || '');
      setInstitutionType(currentUser.institutionType || 'University');
      setBio(currentUser.bio || '');
    }
  }, [currentUser]);

  if (!currentUser) {
    return (
      <div className="py-12">
        <EmptyState
          icon={<UserIcon className="w-7 h-7" />}
          title="Sign In to View Your Profile"
          description="Access your campus student profile, verification status, and account details."
          actionLabel="Sign In Now"
          actionHref="/auth/signin"
        />
      </div>
    );
  }

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    const matchedInst = allInstitutions.find((i) => i.name === institutionName);
    const res = await fetch('/api/auth/profile', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fullName: fullName.trim() || currentUser.fullName,
        mobileNumber: mobileNumber.trim(),
        institutionName: institutionName.trim() || currentUser.institutionName,
        institutionId: matchedInst?.id || currentUser.institutionId,
        institutionType,
        bio: bio.trim(),
      }),
    });
    const data = await res.json();
    if (res.ok && data.success && data.user) {
      setCurrentUser(data.user);
      setIsEditing(false);
      setToastMsg('Profile updated successfully.');
      setTimeout(() => setToastMsg(''), 3000);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {toastMsg && (
        <div className="fixed bottom-20 md:bottom-6 right-6 z-50">
          <Toast message={toastMsg} type="success" onClose={() => setToastMsg('')} />
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-[32px] font-bold font-heading text-heading tracking-tight">
            Student Profile
          </h1>
          <p className="text-sm text-muted mt-1">
            Manage your personal details and institutional affiliation. Private contact info is never shown publicly.
          </p>
        </div>
        {!isEditing && (
          <Button variant="outline" onClick={() => setIsEditing(true)}>
            <Edit3 className="w-4 h-4" />
            <span>Edit Profile</span>
          </Button>
        )}
      </div>

      {/* Profile Overview Card */}
      <div className="bg-surface border border-border rounded-2xl p-6 shadow-soft flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-2xl bg-primary-soft text-primary flex items-center justify-center text-2xl font-bold font-heading border border-primary/20 shrink-0">
            {currentUser.avatarUrl ? (
              <img
                src={currentUser.avatarUrl}
                alt={currentUser.fullName}
                className="w-full h-full object-cover rounded-2xl"
              />
            ) : (
              currentUser.fullName.charAt(0).toUpperCase()
            )}
          </div>
          <div className="space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-lg font-semibold text-heading font-heading">
                {currentUser.fullName}
              </h2>
              {currentUser.verificationStatus === 'verified' ? (
                <Badge variant="success">
                  <CheckCircle2 className="w-3 h-3" />
                  Verified Student
                </Badge>
              ) : (
                <Badge variant="warning">
                  <AlertCircle className="w-3 h-3" />
                  Verification {currentUser.verificationStatus.replace('_', ' ')}
                </Badge>
              )}
            </div>
            <p className="text-xs text-muted flex items-center gap-1.5">
              <GraduationCap className="w-3.5 h-3.5 text-primary" />
              <span>{currentUser.institutionName || 'Campus Partner'} • {currentUser.institutionType || 'University'}</span>
            </p>
          </div>
        </div>

        <Link
          href="/verification"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-surface hover:bg-background border border-border text-xs font-semibold text-heading transition-colors shadow-xs"
        >
          <ShieldCheck className="w-4 h-4 text-primary" />
          <span>Verification Center</span>
        </Link>
      </div>

      {/* Profile Details / Edit Form */}
      <div className="bg-surface border border-border rounded-2xl p-6 shadow-soft">
        {isEditing ? (
          <form onSubmit={handleSaveProfile} className="space-y-5">
            <h3 className="text-base font-semibold text-heading font-heading pb-3 border-b border-border">
              Edit Profile Information
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Full Name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
                leftIcon={<UserIcon className="w-4 h-4" />}
              />
              <Input
                label="Email Address"
                value={currentUser.email}
                disabled
                helperText="Verified email cannot be changed directly."
                leftIcon={<Mail className="w-4 h-4" />}
                className="disabled:bg-background/70"
              />
              <Input
                label="Phone Number"
                value={mobileNumber}
                onChange={(e) => setMobileNumber(e.target.value)}
                placeholder="+91 98765 43210"
                leftIcon={<Phone className="w-4 h-4" />}
              />
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-heading">Institution Type</label>
                <select
                  value={institutionType}
                  onChange={(e) => setInstitutionType(e.target.value as InstitutionType)}
                  className="w-full py-2.5 px-3.5 text-sm rounded-xl border border-border bg-surface text-heading focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary"
                >
                  <option value="School">School</option>
                  <option value="College">College</option>
                  <option value="University">University</option>
                </select>
              </div>
              <div className="sm:col-span-2 space-y-1.5">
                <label className="block text-xs font-semibold text-heading">Institution</label>
                <select
                  value={institutionName}
                  onChange={(e) => setInstitutionName(e.target.value)}
                  className="w-full py-2.5 px-3.5 text-sm rounded-xl border border-border bg-surface text-heading focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary"
                >
                  {allInstitutions.map((inst) => (
                    <option key={inst.id} value={inst.name}>
                      {inst.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-2 space-y-1.5">
                <label className="block text-xs font-semibold text-heading">Academic Bio (Optional)</label>
                <textarea
                  rows={3}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  placeholder="Department, semester, or subjects you're studying..."
                  className="w-full p-3 text-sm rounded-xl border border-border bg-surface text-heading focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2 border-t border-border">
              <Button type="button" variant="ghost" onClick={() => setIsEditing(false)}>
                Cancel
              </Button>
              <Button type="submit">
                <Save className="w-4 h-4" />
                <span>Save Changes</span>
              </Button>
            </div>
          </form>
        ) : (
          <div className="space-y-4">
            <h3 className="text-base font-semibold text-heading font-heading pb-3 border-b border-border">
              Account Details
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div className="p-4 rounded-xl bg-background/70 border border-border">
                <span className="text-xs text-muted block mb-1">Full Name</span>
                <span className="font-semibold text-heading">{currentUser.fullName}</span>
              </div>
              <div className="p-4 rounded-xl bg-background/70 border border-border">
                <span className="text-xs text-muted block mb-1">Email Address</span>
                <span className="font-semibold text-heading">{currentUser.email}</span>
              </div>
              <div className="p-4 rounded-xl bg-background/70 border border-border">
                <span className="text-xs text-muted block mb-1">Phone Number</span>
                <span className="font-semibold text-heading">
                  {currentUser.mobileNumber || 'Not provided'}
                </span>
              </div>
              <div className="p-4 rounded-xl bg-background/70 border border-border">
                <span className="text-xs text-muted block mb-1">Institution & Type</span>
                <span className="font-semibold text-heading flex items-center gap-1.5">
                  <Building2 className="w-3.5 h-3.5 text-muted shrink-0" />
                  <span className="truncate">
                    {currentUser.institutionName || 'Not specified'} ({currentUser.institutionType || 'University'})
                  </span>
                </span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
