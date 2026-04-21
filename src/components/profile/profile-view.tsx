'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  User,
  Mail,
  MapPin,
  Briefcase,
  GraduationCap,
  Heart,
  IndianRupee,
  Shield,
  PenLine,
  Save,
  X,
  Loader2,
  Download,
  Trash2,
  Users,
  BookOpen,
  Wheat,
  Lightbulb,
  Accessibility,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Separator } from '@/components/ui/separator';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { useAppStore } from '@/store/app-store';
import {
  INDIAN_STATES,
  EDUCATION_LEVELS,
  OCCUPATION_LIST,
  CATEGORY_OPTIONS,
  GENDER_OPTIONS,
  MARITAL_STATUS_OPTIONS,
} from '@/lib/constants';
import type { UserProfile } from '@/types';

const DEMO_USER_ID = 'demo-user-001';

// ---------------------------------------------------------------------------
// Profile Detail Section
// ---------------------------------------------------------------------------

interface ProfileSectionProps {
  icon: React.ElementType;
  title: string;
  titleHindi: string;
  children: React.ReactNode;
}

function ProfileSection({ icon: Icon, title, titleHindi, children }: ProfileSectionProps) {
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-semibold flex items-center gap-2">
          <Icon className="w-4 h-4 text-emerald-500" />
          {title}
          <span className="text-xs font-normal text-muted-foreground">{titleHindi}</span>
        </CardTitle>
      </CardHeader>
      <CardContent className="pt-0">{children}</CardContent>
    </Card>
  );
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export function ProfileView() {
  const { profile, setProfile } = useAppStore();
  const [isEditing, setIsEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);

  // Edit form state
  const [form, setForm] = useState<Partial<UserProfile>>({});

  // Load profile from API on mount
  useEffect(() => {
    async function loadProfile() {
      try {
        const res = await fetch(`/api/profile?userId=${DEMO_USER_ID}`);
        const data = await res.json();
        if (data.success && data.data) {
          const p = data.data;
          setProfile({
            id: p.id,
            userId: p.userId,
            name: p.user?.name ?? 'Demo User',
            email: p.user?.email ?? 'demo@yojana.gov.in',
            phone: p.user?.phone ?? undefined,
            age: p.age,
            gender: p.gender,
            state: p.state,
            district: p.district ?? undefined,
            income: p.income ?? undefined,
            category: p.category,
            educationLevel: p.educationLevel ?? undefined,
            occupation: p.occupation ?? undefined,
            disability: p.disability ?? false,
            maritalStatus: p.maritalStatus ?? undefined,
            isStudent: p.isStudent ?? false,
            isFarmer: p.isFarmer ?? false,
            isEntrepreneur: p.isEntrepreneur ?? false,
          });
        }
      } catch {
        // silently fail
      }
    }
    loadProfile();
  }, [setProfile]);

  // Initialize form from profile
  useEffect(() => {
    if (profile) {
      setForm({ ...profile });
    }
  }, [profile]);

  // ---- Form helpers ----
  function updateForm(key: keyof UserProfile, value: string | number | boolean) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  async function handleSave() {
    if (!form) return;
    setSaving(true);
    try {
      const res = await fetch('/api/profile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: DEMO_USER_ID,
          age: Number(form.age),
          gender: form.gender,
          state: form.state,
          district: form.district || null,
          income: form.income ? Number(form.income) : null,
          category: form.category,
          educationLevel: form.educationLevel || null,
          occupation: form.occupation || null,
          disability: form.disability ?? false,
          maritalStatus: form.maritalStatus || null,
          isStudent: form.isStudent ?? false,
          isFarmer: form.isFarmer ?? false,
          isEntrepreneur: form.isEntrepreneur ?? false,
        }),
      });
      const data = await res.json();
      if (data.success && data.data) {
        const p = data.data;
        setProfile({
          ...profile!,
          age: p.age,
          gender: p.gender,
          state: p.state,
          district: p.district ?? undefined,
          income: p.income ?? undefined,
          category: p.category,
          educationLevel: p.educationLevel ?? undefined,
          occupation: p.occupation ?? undefined,
          disability: p.disability ?? false,
          maritalStatus: p.maritalStatus ?? undefined,
          isStudent: p.isStudent ?? false,
          isFarmer: p.isFarmer ?? false,
          isEntrepreneur: p.isEntrepreneur ?? false,
        });
        setIsEditing(false);
      }
    } catch (err) {
      console.error('Save profile failed:', err);
    } finally {
      setSaving(false);
    }
  }

  function handleCancel() {
    if (profile) {
      setForm({ ...profile });
    }
    setIsEditing(false);
  }

  // ---- Reset handler ----
  async function handleReset() {
    try {
      // Simple reset - just reload the page data
      setProfile(null);
      window.location.reload();
    } catch {
      // ignore
    }
    setResetOpen(false);
  }

  // ---- Export handler ----
  function handleExport() {
    if (!profile) return;
    const exportData = {
      profile,
      exportedAt: new Date().toISOString(),
      app: 'Yojana Copilot',
    };
    const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `yojana-profile-${DEMO_USER_ID}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  // ---- Initials ----
  function getInitials(name: string): string {
    return name
      .split(' ')
      .map((w) => w[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  }

  // =========================================================================
  // Render
  // =========================================================================

  if (!profile) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="w-8 h-8 text-emerald-500 animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6 p-4 md:p-6 max-w-3xl mx-auto">
      {/* ---- Profile Card ---- */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
      >
        <Card>
          <CardContent className="p-6">
            <div className="flex flex-col sm:flex-row items-center gap-4">
              <Avatar className="w-20 h-20">
                <AvatarFallback className="bg-emerald-600 text-white text-2xl font-bold">
                  {getInitials(profile.name)}
                </AvatarFallback>
              </Avatar>
              <div className="text-center sm:text-left flex-1">
                <h1 className="text-xl font-bold text-foreground">{profile.name}</h1>
                <div className="flex items-center justify-center sm:justify-start gap-1.5 text-sm text-muted-foreground mt-0.5">
                  <Mail className="w-3.5 h-3.5" />
                  {profile.email}
                </div>
                {profile.phone && (
                  <div className="flex items-center justify-center sm:justify-start gap-1.5 text-sm text-muted-foreground mt-0.5">
                    <Shield className="w-3.5 h-3.5" />
                    {profile.phone}
                  </div>
                )}
              </div>
              {!isEditing && (
                <Button
                  variant="outline"
                  className="gap-2 border-emerald-200 text-emerald-700 hover:bg-emerald-50 dark:border-emerald-800 dark:text-emerald-300 dark:hover:bg-emerald-950/20"
                  onClick={() => setIsEditing(true)}
                >
                  <PenLine className="w-4 h-4" />
                  Edit Profile
                </Button>
              )}
            </div>

            {/* Quick tags */}
            <div className="flex flex-wrap gap-2 mt-4">
              {profile.isStudent && (
                <Badge className="bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300">
                  <GraduationCap className="w-3 h-3 mr-1" /> Student
                </Badge>
              )}
              {profile.isFarmer && (
                <Badge className="bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300">
                  <Wheat className="w-3 h-3 mr-1" /> Farmer
                </Badge>
              )}
              {profile.isEntrepreneur && (
                <Badge className="bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-300">
                  <Lightbulb className="w-3 h-3 mr-1" /> Entrepreneur
                </Badge>
              )}
              {profile.disability && (
                <Badge className="bg-teal-100 text-teal-700 dark:bg-teal-900/40 dark:text-teal-300">
                  <Accessibility className="w-3 h-3 mr-1" /> PwD
                </Badge>
              )}
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* ---- Display Mode ---- */}
      {!isEditing && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.1 }}
          className="space-y-4"
        >
          {/* Personal */}
          <ProfileSection icon={User} title="Personal" titleHindi="व्यक्तिगत">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              <DetailItem label="Age / आयु" value={`${profile.age} years`} />
              <DetailItem label="Gender / लिंग" value={profile.gender} />
              <DetailItem
                label="Marital Status / वैवाहिक स्थिति"
                value={profile.maritalStatus ?? 'Not specified'}
              />
            </div>
          </ProfileSection>

          {/* Location */}
          <ProfileSection icon={MapPin} title="Location" titleHindi="स्थान">
            <div className="grid grid-cols-2 gap-3">
              <DetailItem label="State / राज्य" value={profile.state} />
              <DetailItem label="District / जिला" value={profile.district ?? 'Not specified'} />
            </div>
          </ProfileSection>

          {/* Social */}
          <ProfileSection icon={Users} title="Social Category" titleHindi="सामाजिक वर्ग">
            <DetailItem label="Category / श्रेणी" value={profile.category} />
          </ProfileSection>

          {/* Financial */}
          <ProfileSection icon={IndianRupee} title="Financial" titleHindi="वित्तीय">
            <DetailItem
              label="Annual Income / वार्षिक आय"
              value={profile.income ? `₹${profile.income.toLocaleString('en-IN')}` : 'Not specified'}
            />
          </ProfileSection>

          {/* Education */}
          <ProfileSection icon={BookOpen} title="Education & Occupation" titleHindi="शिक्षा और व्यवसाय">
            <div className="grid grid-cols-2 gap-3">
              <DetailItem
                label="Education / शिक्षा"
                value={profile.educationLevel ?? 'Not specified'}
              />
              <DetailItem
                label="Occupation / व्यवसाय"
                value={profile.occupation ?? 'Not specified'}
              />
            </div>
          </ProfileSection>

          {/* Flags */}
          <ProfileSection icon={Shield} title="Special Categories" titleHindi="विशेष श्रेणियाँ">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <FlagItem label="Student / छात्र" value={profile.isStudent} />
              <FlagItem label="Farmer / किसान" value={profile.isFarmer} />
              <FlagItem label="Entrepreneur / उद्यमी" value={profile.isEntrepreneur} />
              <FlagItem label="Disability / विकलांगता" value={profile.disability} />
            </div>
          </ProfileSection>
        </motion.div>
      )}

      {/* ---- Edit Mode ---- */}
      <AnimatePresence>
        {isEditing && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.3 }}
            className="space-y-4"
          >
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Edit Profile / प्रोफ़ाइल संपादित करें</CardTitle>
              </CardHeader>
              <CardContent className="space-y-5 max-h-[60vh] overflow-y-auto pr-1">
                {/* Age */}
                <div className="space-y-2">
                  <Label>Age / आयु *</Label>
                  <Input
                    type="number"
                    min={1}
                    max={120}
                    value={form.age ?? ''}
                    onChange={(e) => updateForm('age', parseInt(e.target.value) || 0)}
                  />
                </div>

                {/* Gender */}
                <div className="space-y-2">
                  <Label>Gender / लिंग *</Label>
                  <Select
                    value={form.gender ?? ''}
                    onValueChange={(v) => updateForm('gender', v)}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select gender" />
                    </SelectTrigger>
                    <SelectContent>
                      {GENDER_OPTIONS.map((g) => (
                        <SelectItem key={g.value} value={g.value}>
                          {g.label} ({g.labelHindi})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {/* Marital Status */}
                <div className="space-y-2">
                  <Label>Marital Status / वैवाहिक स्थिति</Label>
                  <Select
                    value={form.maritalStatus ?? ''}
                    onValueChange={(v) => updateForm('maritalStatus', v)}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select status" />
                    </SelectTrigger>
                    <SelectContent>
                      {MARITAL_STATUS_OPTIONS.map((m) => (
                        <SelectItem key={m.value} value={m.value}>
                          {m.label} ({m.labelHindi})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <Separator />

                {/* State */}
                <div className="space-y-2">
                  <Label>State / राज्य *</Label>
                  <Select
                    value={form.state ?? ''}
                    onValueChange={(v) => updateForm('state', v)}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select state" />
                    </SelectTrigger>
                    <SelectContent>
                      {INDIAN_STATES.map((s) => (
                        <SelectItem key={s} value={s}>
                          {s}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {/* District */}
                <div className="space-y-2">
                  <Label>District / जिला</Label>
                  <Input
                    value={form.district ?? ''}
                    onChange={(e) => updateForm('district', e.target.value)}
                    placeholder="Enter district"
                  />
                </div>

                <Separator />

                {/* Category */}
                <div className="space-y-2">
                  <Label>Social Category / श्रेणी *</Label>
                  <Select
                    value={form.category ?? ''}
                    onValueChange={(v) => updateForm('category', v)}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select category" />
                    </SelectTrigger>
                    <SelectContent>
                      {CATEGORY_OPTIONS.map((c) => (
                        <SelectItem key={c.value} value={c.value}>
                          {c.label} ({c.labelHindi})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {/* Income */}
                <div className="space-y-2">
                  <Label>Annual Income (₹) / वार्षिक आय</Label>
                  <Input
                    type="number"
                    min={0}
                    value={form.income ?? ''}
                    onChange={(e) => updateForm('income', parseInt(e.target.value) || 0)}
                    placeholder="e.g. 250000"
                  />
                </div>

                <Separator />

                {/* Education */}
                <div className="space-y-2">
                  <Label>Education Level / शिक्षा स्तर</Label>
                  <Select
                    value={form.educationLevel ?? ''}
                    onValueChange={(v) => updateForm('educationLevel', v)}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select education" />
                    </SelectTrigger>
                    <SelectContent>
                      {EDUCATION_LEVELS.map((e) => (
                        <SelectItem key={e} value={e}>
                          {e}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {/* Occupation */}
                <div className="space-y-2">
                  <Label>Occupation / व्यवसाय</Label>
                  <Select
                    value={form.occupation ?? ''}
                    onValueChange={(v) => updateForm('occupation', v)}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select occupation" />
                    </SelectTrigger>
                    <SelectContent>
                      {OCCUPATION_LIST.map((o) => (
                        <SelectItem key={o} value={o}>
                          {o}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <Separator />

                {/* Flags */}
                <div className="space-y-3">
                  <Label className="text-sm font-semibold">Special Categories / विशेष श्रेणियाँ</Label>
                  <div className="space-y-3">
                    <FlagToggle
                      label="Student / छात्र"
                      checked={form.isStudent ?? false}
                      onChange={(v) => updateForm('isStudent', v)}
                    />
                    <FlagToggle
                      label="Farmer / किसान"
                      checked={form.isFarmer ?? false}
                      onChange={(v) => updateForm('isFarmer', v)}
                    />
                    <FlagToggle
                      label="Entrepreneur / उद्यमी"
                      checked={form.isEntrepreneur ?? false}
                      onChange={(v) => updateForm('isEntrepreneur', v)}
                    />
                    <FlagToggle
                      label="Person with Disability / विकलांग"
                      checked={form.disability ?? false}
                      onChange={(v) => updateForm('disability', v)}
                    />
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Save / Cancel */}
            <div className="flex items-center gap-3">
              <Button
                onClick={handleSave}
                disabled={saving}
                className="bg-emerald-600 hover:bg-emerald-700 text-white gap-2"
              >
                {saving ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Save className="w-4 h-4" />
                )}
                Save Changes
              </Button>
              <Button variant="outline" onClick={handleCancel} disabled={saving} className="gap-2">
                <X className="w-4 h-4" />
                Cancel
              </Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ---- Account Actions ---- */}
      {!isEditing && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.2 }}
        >
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Account / खाता</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <Button
                variant="outline"
                className="w-full sm:w-auto gap-2"
                onClick={handleExport}
              >
                <Download className="w-4 h-4" />
                Export My Data
              </Button>
              <div>
                <Button
                  variant="outline"
                  className="w-full sm:w-auto gap-2 text-red-600 border-red-200 hover:bg-red-50 dark:border-red-800 dark:hover:bg-red-950/20"
                  onClick={() => setResetOpen(true)}
                >
                  <Trash2 className="w-4 h-4" />
                  Reset All Data
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Reset Confirmation */}
          <AlertDialog open={resetOpen} onOpenChange={setResetOpen}>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Reset All Data</AlertDialogTitle>
                <AlertDialogDescription>
                  This will reset all your profile data and preferences. This action cannot be
                  undone. Are you sure?
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction
                  onClick={handleReset}
                  className="bg-red-600 hover:bg-red-700 text-white"
                >
                  Reset
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </motion.div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Sub-components
// ---------------------------------------------------------------------------

function DetailItem({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="text-sm font-medium text-foreground">{value}</p>
    </div>
  );
}

function FlagItem({ label, value }: { label: string; value: boolean }) {
  return (
    <div className="flex items-center gap-2">
      {value ? (
        <div className="w-5 h-5 rounded-full bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center">
          <span className="text-emerald-600 dark:text-emerald-400 text-xs">✓</span>
        </div>
      ) : (
        <div className="w-5 h-5 rounded-full bg-muted flex items-center justify-center">
          <span className="text-muted-foreground text-xs">—</span>
        </div>
      )}
      <span className="text-sm text-foreground">{label}</span>
    </div>
  );
}

function FlagToggle({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between">
      <Label className="text-sm cursor-pointer">{label}</Label>
      <Switch checked={checked} onCheckedChange={onChange} />
    </div>
  );
}
