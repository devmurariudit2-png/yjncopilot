'use client';

import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  Save,
  Send,
  CheckCircle2,
  Bot,
  Sparkles,
  ChevronDown,
  ChevronUp,
  User,
  FileText,
  Upload,
  Edit3,
  HelpCircle,
  Loader2,
  AlertCircle,
} from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { useAppStore } from '@/store/app-store';
import {
  GENDER_OPTIONS,
  CATEGORY_OPTIONS,
  EDUCATION_LEVELS,
  OCCUPATION_LIST,
  INDIAN_STATES,
  DOCUMENT_TYPES,
} from '@/lib/constants';
import type { Application } from '@/types';

const DEMO_USER_ID = 'demo-user-001';

// Step definitions
const STEPS = [
  { id: 1, title: 'Personal Information', icon: User },
  { id: 2, title: 'Income & Employment', icon: FileText },
  { id: 3, title: 'Document Upload', icon: Upload },
  { id: 4, title: 'Review & Submit', icon: CheckCircle2 },
];

interface FormDataType {
  // Step 1: Personal Information
  name: string;
  age: string;
  gender: string;
  category: string;
  state: string;
  district: string;
  address: string;
  phone: string;
  email: string;
  // Step 2: Income & Employment
  annualIncome: string;
  occupation: string;
  employer: string;
  employerAddress: string;
  isStudent: boolean;
  isFarmer: boolean;
  isEntrepreneur: boolean;
  disability: boolean;
  maritalStatus: string;
  educationLevel: string;
  // Step 3: Document Uploads (track which docs are "uploaded")
  uploadedDocs: string[];
  // Step 4: Notes
  notes: string;
}

const INITIAL_FORM_DATA: FormDataType = {
  name: '',
  age: '',
  gender: '',
  category: '',
  state: '',
  district: '',
  address: '',
  phone: '',
  email: '',
  annualIncome: '',
  occupation: '',
  employer: '',
  employerAddress: '',
  isStudent: false,
  isFarmer: false,
  isEntrepreneur: false,
  disability: false,
  maritalStatus: '',
  educationLevel: '',
  uploadedDocs: [],
  notes: '',
};

// AI tips per step
const STEP_TIPS: Record<number, string[]> = {
  1: [
    'Your name should match exactly as on your Aadhaar card.',
    'Make sure your age and category details are accurate — they determine scheme eligibility.',
    'If you have a disability certificate, ensure the disability checkbox is checked.',
  ],
  2: [
    'Annual income should include all sources: salary, business, farming, etc.',
    'If you are a student, check the "Student" box — many scholarships require this.',
    'Farmers should check the "Farmer" box for PM Kisan and related schemes.',
  ],
  3: [
    'Aadhaar card is required for almost all schemes.',
    'Income certificate should be recent (within the last year).',
    'Upload clear, legible scans — blurry documents may be rejected.',
  ],
  4: [
    'Double-check all information before submitting.',
    'You can save as draft and come back later.',
    'Once submitted, changes may require contacting the scheme office.',
  ],
};

export function FormCopilot() {
  const [currentStep, setCurrentStep] = useState(1);
  const [formData, setFormData] = useState<FormDataType>(INITIAL_FORM_DATA);
  const [saving, setSaving] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [stepErrors, setStepErrors] = useState<Record<string, string>>({});
  const [aiPanelOpen, setAiPanelOpen] = useState(false);
  const [aiQuestion, setAiQuestion] = useState('');
  const [aiResponse, setAiResponse] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [application, setApplication] = useState<Application | null>(null);

  const {
    profile,
    selectedScheme,
    applications,
    addApplication,
    updateApplication,
    setCurrentView,
  } = useAppStore();

  // Pre-fill form from profile
  useEffect(() => {
    if (profile) {
      setFormData((prev) => ({
        ...prev,
        name: profile.name || prev.name,
        age: profile.age?.toString() || prev.age,
        gender: profile.gender || prev.gender,
        category: profile.category || prev.category,
        state: profile.state || prev.state,
        district: profile.district || prev.district,
        phone: profile.phone || prev.phone,
        email: profile.email || prev.email,
        annualIncome: profile.income?.toString() || prev.annualIncome,
        occupation: profile.occupation || prev.occupation,
        isStudent: profile.isStudent ?? prev.isStudent,
        isFarmer: profile.isFarmer ?? prev.isFarmer,
        isEntrepreneur: profile.isEntrepreneur ?? prev.isEntrepreneur,
        disability: profile.disability ?? prev.disability,
        maritalStatus: profile.maritalStatus || prev.maritalStatus,
        educationLevel: profile.educationLevel || prev.educationLevel,
      }));
    }
  }, [profile]);

  // Load existing application data if editing
  useEffect(() => {
    // Find the most recent in-progress application for the selected scheme
    if (selectedScheme) {
      const existingApp = applications.find(
        (a) =>
          a.schemeId === selectedScheme.id && a.status === 'in_progress'
      );
      if (existingApp) {
        setApplication(existingApp);
        if (existingApp.formData) {
          const saved = existingApp.formData as Record<string, unknown>;
          setFormData((prev) => ({
            ...prev,
            ...Object.fromEntries(
              Object.entries(saved).map(([k, v]) => [k, String(v ?? '')])
            ),
            isStudent: saved.isStudent === true || saved.isStudent === 'true',
            isFarmer: saved.isFarmer === true || saved.isFarmer === 'true',
            isEntrepreneur:
              saved.isEntrepreneur === true ||
              saved.isEntrepreneur === 'true',
            disability:
              saved.disability === true || saved.disability === 'true',
            uploadedDocs: Array.isArray(saved.uploadedDocs)
              ? (saved.uploadedDocs as string[])
              : prev.uploadedDocs,
          }));
        }
        setCurrentStep(Math.max(1, Math.floor(existingApp.progress / 25) + 1));
      }
    }
  }, [selectedScheme, applications]);

  // Update form field
  const updateField = (field: keyof FormDataType, value: unknown) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    // Clear error for this field
    setStepErrors((prev) => {
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  // Validate current step
  const validateStep = (step: number): boolean => {
    const errors: Record<string, string> = {};

    if (step === 1) {
      if (!formData.name.trim()) errors.name = 'Name is required';
      if (!formData.age.trim()) errors.age = 'Age is required';
      else if (Number(formData.age) < 0 || Number(formData.age) > 150)
        errors.age = 'Enter a valid age';
      if (!formData.gender) errors.gender = 'Gender is required';
      if (!formData.category) errors.category = 'Category is required';
      if (!formData.state) errors.state = 'State is required';
    }

    if (step === 2) {
      if (!formData.annualIncome.trim())
        errors.annualIncome = 'Annual income is required';
      else if (Number(formData.annualIncome) < 0)
        errors.annualIncome = 'Enter a valid income';
    }

    setStepErrors(errors);
    return Object.keys(errors).length === 0;
  };

  // Save progress
  const saveProgress = async (status: string = 'in_progress') => {
    setSaving(true);
    try {
      const progress = Math.min(currentStep * 25, 100);

      if (application) {
        // Update existing application
        await fetch(`/api/applications/${application.id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            status,
            progress,
            formData: formData as unknown as Record<string, unknown>,
            notes: formData.notes,
          }),
        });
        updateApplication(application.id, {
          status: status as Application['status'],
          progress,
          formData: formData as unknown as Record<string, unknown>,
        });
      } else if (selectedScheme) {
        // Create new application
        const res = await fetch('/api/applications', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            userId: DEMO_USER_ID,
            schemeId: selectedScheme.id,
            status,
            progress,
            formData: formData as unknown as Record<string, unknown>,
            notes: formData.notes,
          }),
        });
        const data = await res.json();
        if (data.success) {
          setApplication(data.data);
          addApplication(data.data);
        }
      }
    } catch (err) {
      console.error('Failed to save progress:', err);
    } finally {
      setSaving(false);
    }
  };

  // Submit application
  const submitApplication = async () => {
    setSubmitting(true);
    try {
      if (application) {
        await fetch(`/api/applications/${application.id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            status: 'submitted',
            progress: 100,
            formData: formData as unknown as Record<string, unknown>,
            notes: formData.notes,
          }),
        });
        updateApplication(application.id, {
          status: 'submitted',
          progress: 100,
          submittedAt: new Date().toISOString(),
        });
      }
      setCurrentView('applications');
    } catch (err) {
      console.error('Failed to submit application:', err);
    } finally {
      setSubmitting(false);
    }
  };

  // Navigate steps
  const goNext = () => {
    if (validateStep(currentStep) && currentStep < 4) {
      setCurrentStep(currentStep + 1);
      saveProgress();
    }
  };

  const goPrev = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    }
  };

  // Ask AI a question about current step
  const askAi = async () => {
    if (!aiQuestion.trim()) return;
    setAiLoading(true);
    try {
      const stepContext = `The user is on Step ${currentStep} (${STEPS[currentStep - 1].title}) of filling an application for ${selectedScheme?.name || 'a government scheme'}.`;
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: `${stepContext}\n\nUser question: ${aiQuestion}`,
          userId: DEMO_USER_ID,
          schemeId: selectedScheme?.id,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setAiResponse(data.data.response);
      }
    } catch {
      setAiResponse(
        'Sorry, I could not process your question. Please try again.'
      );
    } finally {
      setAiLoading(false);
    }
  };

  // Get required documents for the scheme
  const getRequiredDocs = (): string[] => {
    if (!selectedScheme?.documentsRequired) return [];
    return selectedScheme.documentsRequired
      .split(',')
      .map((d) => d.trim())
      .filter(Boolean);
  };

  const schemeName = selectedScheme?.name || 'Government Scheme';
  const schemeShortName = selectedScheme?.shortName;
  const requiredDocs = getRequiredDocs();

  return (
    <div className="flex h-full flex-col bg-background">
      {/* Header */}
      <div className="border-b px-4 py-3 sm:px-6">
        <div className="mx-auto max-w-5xl">
          <div className="flex items-center justify-between">
            <div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setCurrentView('applications')}
                className="mb-1 -ml-2 text-muted-foreground"
              >
                <ArrowLeft className="mr-1 size-4" />
                Back to Applications
              </Button>
              <h1 className="flex items-center gap-2 text-xl font-bold">
                <FileText className="size-5 text-emerald-600 dark:text-emerald-400" />
                Form Assistant
              </h1>
              <p className="mt-0.5 text-sm text-muted-foreground">
                {schemeName}
                {schemeShortName && (
                  <span className="ml-1 text-xs">({schemeShortName})</span>
                )}
              </p>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setAiPanelOpen(!aiPanelOpen)}
              className="border-emerald-200 text-emerald-700 hover:bg-emerald-50 dark:border-emerald-800 dark:text-emerald-400 dark:hover:bg-emerald-950/20 lg:hidden min-h-11 min-w-11"
            >
              <Bot className="mr-1.5 size-4" />
              <span className="sm:inline">AI Help</span>
            </Button>
          </div>

          {/* Step Indicator - scrollable on mobile */}
          <ScrollArea className="mt-4 w-full whitespace-nowrap">
            <div className="flex items-center gap-1 pb-1">
              {STEPS.map((step, idx) => {
                const StepIcon = step.icon;
                const isActive = currentStep === step.id;
                const isCompleted = currentStep > step.id;
                return (
                  <div key={step.id} className="flex items-center">
                    <button
                      onClick={() => {
                        if (isCompleted) setCurrentStep(step.id);
                      }}
                      className={`flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium transition-colors min-h-9 ${
                        isActive
                          ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400'
                          : isCompleted
                            ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/20 dark:text-emerald-500'
                            : 'text-muted-foreground'
                      }`}
                    >
                      {isCompleted ? (
                        <CheckCircle2 className="size-3.5" />
                      ) : (
                        <StepIcon className="size-3.5" />
                      )}
                      <span className="hidden sm:inline">{step.title}</span>
                      <span className="sm:hidden">{step.id}</span>
                    </button>
                    {idx < STEPS.length - 1 && (
                      <div
                        className={`mx-1 h-px w-4 sm:w-8 ${isCompleted ? 'bg-emerald-300 dark:bg-emerald-700' : 'bg-border'}`}
                      />
                    )}
                  </div>
                );
              })}
            </div>
            <ScrollBar orientation="horizontal" />
          </ScrollArea>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex flex-1 overflow-hidden">
        {/* Form Area */}
        <div className="flex-1 overflow-hidden">
          <ScrollArea className="h-full">
            <div className="mx-auto max-w-2xl p-4 sm:p-6">
              <AnimatePresence mode="wait">
                {currentStep === 1 && (
                  <StepOne
                    key="step1"
                    formData={formData}
                    updateField={updateField}
                    errors={stepErrors}
                  />
                )}
                {currentStep === 2 && (
                  <StepTwo
                    key="step2"
                    formData={formData}
                    updateField={updateField}
                    errors={stepErrors}
                  />
                )}
                {currentStep === 3 && (
                  <StepThree
                    key="step3"
                    formData={formData}
                    updateField={updateField}
                    requiredDocs={requiredDocs}
                  />
                )}
                {currentStep === 4 && (
                  <StepFour
                    key="step4"
                    formData={formData}
                    updateField={updateField}
                    onEditStep={setCurrentStep}
                    schemeName={schemeName}
                  />
                )}
              </AnimatePresence>

              {/* Navigation Buttons */}
              <div className="mt-6 flex items-center justify-between">
                <Button
                  variant="outline"
                  onClick={goPrev}
                  disabled={currentStep === 1}
                  className="min-h-11"
                >
                  <ArrowLeft className="mr-1.5 size-4" />
                  Previous
                </Button>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    onClick={() => saveProgress()}
                    disabled={saving}
                    className="min-h-11"
                  >
                    {saving ? (
                      <Loader2 className="mr-1.5 size-4 animate-spin" />
                    ) : (
                      <Save className="mr-1.5 size-4" />
                    )}
                    <span className="hidden sm:inline">Save Draft</span>
                    <span className="sm:hidden">Save</span>
                  </Button>
                  {currentStep < 4 ? (
                    <Button
                      onClick={goNext}
                      className="bg-emerald-600 hover:bg-emerald-700 dark:bg-emerald-700 dark:hover:bg-emerald-600 min-h-11"
                    >
                      Next
                      <ArrowRight className="ml-1.5 size-4" />
                    </Button>
                  ) : (
                    <Button
                      onClick={submitApplication}
                      disabled={submitting}
                      className="bg-emerald-600 hover:bg-emerald-700 dark:bg-emerald-700 dark:hover:bg-emerald-600 min-h-11"
                    >
                      {submitting ? (
                        <Loader2 className="mr-1.5 size-4 animate-spin" />
                      ) : (
                        <Send className="mr-1.5 size-4" />
                      )}
                      Submit Application
                    </Button>
                  )}
                </div>
              </div>
            </div>
          </ScrollArea>
        </div>

        {/* AI Assistance Panel - always visible on desktop */}
        <div className="hidden w-80 shrink-0 border-l lg:block">
          <AIPanel
            currentStep={currentStep}
            aiQuestion={aiQuestion}
            setAiQuestion={setAiQuestion}
            aiResponse={aiResponse}
            aiLoading={aiLoading}
            askAi={askAi}
            schemeName={schemeName}
          />
        </div>
      </div>

      {/* Mobile AI Panel - bottom sheet */}
      <AnimatePresence>
        {aiPanelOpen && (
          <>
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-40 bg-black/40 lg:hidden"
              onClick={() => setAiPanelOpen(false)}
            />
            {/* Bottom sheet */}
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 300 }}
              className="fixed inset-x-0 bottom-0 z-50 max-h-[70vh] rounded-t-2xl border-t bg-background shadow-xl lg:hidden"
            >
              {/* Drag handle */}
              <div className="flex justify-center pt-3 pb-1">
                <div className="h-1.5 w-12 rounded-full bg-muted-foreground/20" />
              </div>
              <div className="flex items-center justify-between px-4 pb-2">
                <h3 className="text-sm font-semibold">AI Assistance</h3>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setAiPanelOpen(false)}
                  className="h-8 w-8 p-0"
                >
                  <ChevronDown className="h-5 w-5" />
                </Button>
              </div>
              <div className="overflow-auto max-h-[calc(70vh-4rem)]">
                <AIPanel
                  currentStep={currentStep}
                  aiQuestion={aiQuestion}
                  setAiQuestion={setAiQuestion}
                  aiResponse={aiResponse}
                  aiLoading={aiLoading}
                  askAi={askAi}
                  schemeName={schemeName}
                />
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}

// =============================================================================
// Step 1: Personal Information
// =============================================================================

function StepOne({
  formData,
  updateField,
  errors,
}: {
  formData: FormDataType;
  updateField: (field: keyof FormDataType, value: unknown) => void;
  errors: Record<string, string>;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -20 }}
      className="space-y-5"
    >
      <div>
        <h2 className="text-lg font-semibold">Personal Information</h2>
        <p className="text-sm text-muted-foreground">
          Pre-filled from your profile. Verify and update as needed.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="name">
            Full Name <span className="text-red-500">*</span>
          </Label>
          <Input
            id="name"
            value={formData.name}
            onChange={(e) => updateField('name', e.target.value)}
            placeholder="As per Aadhaar"
            className={`h-11 ${errors.name ? 'border-red-500' : ''}`}
          />
          {errors.name && (
            <p className="text-xs text-red-500">{errors.name}</p>
          )}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="age">
            Age <span className="text-red-500">*</span>
          </Label>
          <Input
            id="age"
            type="number"
            value={formData.age}
            onChange={(e) => updateField('age', e.target.value)}
            placeholder="Enter age"
            className={`h-11 ${errors.age ? 'border-red-500' : ''}`}
          />
          {errors.age && (
            <p className="text-xs text-red-500">{errors.age}</p>
          )}
        </div>

        <div className="space-y-1.5">
          <Label>
            Gender <span className="text-red-500">*</span>
          </Label>
          <Select
            value={formData.gender}
            onValueChange={(v) => updateField('gender', v)}
          >
            <SelectTrigger className={`w-full ${errors.gender ? 'border-red-500' : ''}`}>
              <SelectValue placeholder="Select gender" />
            </SelectTrigger>
            <SelectContent>
              {GENDER_OPTIONS.map((opt) => (
                <SelectItem key={opt.value} value={opt.value}>
                  {opt.label} ({opt.labelHindi})
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {errors.gender && (
            <p className="text-xs text-red-500">{errors.gender}</p>
          )}
        </div>

        <div className="space-y-1.5">
          <Label>
            Category <span className="text-red-500">*</span>
          </Label>
          <Select
            value={formData.category}
            onValueChange={(v) => updateField('category', v)}
          >
            <SelectTrigger className={`w-full ${errors.category ? 'border-red-500' : ''}`}>
              <SelectValue placeholder="Select category" />
            </SelectTrigger>
            <SelectContent>
              {CATEGORY_OPTIONS.map((opt) => (
                <SelectItem key={opt.value} value={opt.value}>
                  {opt.label} ({opt.labelHindi})
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {errors.category && (
            <p className="text-xs text-red-500">{errors.category}</p>
          )}
        </div>

        <div className="space-y-1.5">
          <Label>
            State <span className="text-red-500">*</span>
          </Label>
          <Select
            value={formData.state}
            onValueChange={(v) => updateField('state', v)}
          >
            <SelectTrigger className={`w-full ${errors.state ? 'border-red-500' : ''}`}>
              <SelectValue placeholder="Select state" />
            </SelectTrigger>
            <SelectContent>
              {INDIAN_STATES.map((state) => (
                <SelectItem key={state} value={state}>
                  {state}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {errors.state && (
            <p className="text-xs text-red-500">{errors.state}</p>
          )}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="district">District</Label>
          <Input
            id="district"
            value={formData.district}
            onChange={(e) => updateField('district', e.target.value)}
            placeholder="Enter district"
          />
        </div>

        <div className="space-y-1.5 sm:col-span-2">
          <Label htmlFor="address">Address</Label>
          <Textarea
            id="address"
            value={formData.address}
            onChange={(e) => updateField('address', e.target.value)}
            placeholder="Full address"
            className="min-h-[60px]"
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="phone">Phone Number</Label>
          <Input
            id="phone"
            type="tel"
            value={formData.phone}
            onChange={(e) => updateField('phone', e.target.value)}
            placeholder="Mobile number"
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="email">Email</Label>
          <Input
            id="email"
            type="email"
            value={formData.email}
            onChange={(e) => updateField('email', e.target.value)}
            placeholder="Email address"
          />
        </div>
      </div>

      {/* Boolean fields */}
      <div className="flex flex-wrap gap-3">
        {[
          { key: 'disability' as const, label: 'Person with Disability' },
          { key: 'isStudent' as const, label: 'Student' },
          { key: 'isFarmer' as const, label: 'Farmer' },
          { key: 'isEntrepreneur' as const, label: 'Entrepreneur' },
        ].map(({ key, label }) => (
          <label
            key={key}
            className="flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-sm transition-colors hover:bg-accent"
          >
            <input
              type="checkbox"
              checked={formData[key] as boolean}
              onChange={(e) => updateField(key, e.target.checked)}
              className="size-4 rounded border-gray-300 accent-emerald-600"
            />
            {label}
          </label>
        ))}
      </div>
    </motion.div>
  );
}

// =============================================================================
// Step 2: Income & Employment
// =============================================================================

function StepTwo({
  formData,
  updateField,
  errors,
}: {
  formData: FormDataType;
  updateField: (field: keyof FormDataType, value: unknown) => void;
  errors: Record<string, string>;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -20 }}
      className="space-y-5"
    >
      <div>
        <h2 className="text-lg font-semibold">Income & Employment Details</h2>
        <p className="text-sm text-muted-foreground">
          Income details determine eligibility for many schemes.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="annualIncome">
            Annual Income (₹) <span className="text-red-500">*</span>
          </Label>
          <Input
            id="annualIncome"
            type="number"
            value={formData.annualIncome}
            onChange={(e) => updateField('annualIncome', e.target.value)}
            placeholder="e.g., 300000"
            className={errors.annualIncome ? 'border-red-500' : ''}
          />
          {errors.annualIncome && (
            <p className="text-xs text-red-500">{errors.annualIncome}</p>
          )}
          <p className="text-xs text-muted-foreground">
            Total annual income from all sources
          </p>
        </div>

        <div className="space-y-1.5">
          <Label>Occupation</Label>
          <Select
            value={formData.occupation}
            onValueChange={(v) => updateField('occupation', v)}
          >
            <SelectTrigger className="w-full">
              <SelectValue placeholder="Select occupation" />
            </SelectTrigger>
            <SelectContent>
              {OCCUPATION_LIST.map((occ) => (
                <SelectItem key={occ} value={occ}>
                  {occ}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1.5">
          <Label>Education Level</Label>
          <Select
            value={formData.educationLevel}
            onValueChange={(v) => updateField('educationLevel', v)}
          >
            <SelectTrigger className="w-full">
              <SelectValue placeholder="Select education level" />
            </SelectTrigger>
            <SelectContent>
              {EDUCATION_LEVELS.map((level) => (
                <SelectItem key={level} value={level}>
                  {level}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1.5">
          <Label>Marital Status</Label>
          <Select
            value={formData.maritalStatus}
            onValueChange={(v) => updateField('maritalStatus', v)}
          >
            <SelectTrigger className="w-full">
              <SelectValue placeholder="Select status" />
            </SelectTrigger>
            <SelectContent>
              {[
                { value: 'Unmarried', label: 'Unmarried' },
                { value: 'Married', label: 'Married' },
                { value: 'Widowed', label: 'Widowed' },
                { value: 'Divorced', label: 'Divorced' },
                { value: 'Separated', label: 'Separated' },
              ].map((opt) => (
                <SelectItem key={opt.value} value={opt.value}>
                  {opt.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="employer">Employer Name</Label>
          <Input
            id="employer"
            value={formData.employer}
            onChange={(e) => updateField('employer', e.target.value)}
            placeholder="Current employer (if any)"
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="employerAddress">Employer Address</Label>
          <Input
            id="employerAddress"
            value={formData.employerAddress}
            onChange={(e) => updateField('employerAddress', e.target.value)}
            placeholder="Employer address"
          />
        </div>
      </div>

      <Separator />

      <div>
        <h3 className="mb-3 text-sm font-medium">
          Additional Categories <span className="text-muted-foreground">(optional)</span>
        </h3>
        <div className="flex flex-wrap gap-3">
          {[
            { key: 'isStudent' as const, label: 'Student' },
            { key: 'isFarmer' as const, label: 'Farmer' },
            { key: 'isEntrepreneur' as const, label: 'Entrepreneur' },
            { key: 'disability' as const, label: 'Person with Disability' },
          ].map(({ key, label }) => (
            <label
              key={key}
              className="flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-sm transition-colors hover:bg-accent"
            >
              <input
                type="checkbox"
                checked={formData[key] as boolean}
                onChange={(e) => updateField(key, e.target.checked)}
                className="size-4 rounded border-gray-300 accent-emerald-600"
              />
              {label}
            </label>
          ))}
        </div>
      </div>
    </motion.div>
  );
}

// =============================================================================
// Step 3: Document Upload
// =============================================================================

function StepThree({
  formData,
  updateField,
  requiredDocs,
}: {
  formData: FormDataType;
  updateField: (field: keyof FormDataType, value: unknown) => void;
  requiredDocs: string[];
}) {
  const toggleDoc = (docName: string) => {
    const current = formData.uploadedDocs;
    const updated = current.includes(docName)
      ? current.filter((d) => d !== docName)
      : [...current, docName];
    updateField('uploadedDocs', updated);
  };

  return (
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -20 }}
      className="space-y-5"
    >
      <div>
        <h2 className="text-lg font-semibold">Document Upload</h2>
        <p className="text-sm text-muted-foreground">
          Upload required documents. Check each document once uploaded.
        </p>
      </div>

      {/* Required documents from scheme */}
      {requiredDocs.length > 0 && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">
              Documents Required for This Scheme
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {requiredDocs.map((doc, idx) => {
              const isUploaded = formData.uploadedDocs.includes(doc);
              return (
                <div
                  key={idx}
                  className="flex items-center justify-between rounded-lg border p-3"
                >
                  <div className="flex items-center gap-3">
                    <div
                      className={`flex size-8 items-center justify-center rounded-lg ${
                        isUploaded
                          ? 'bg-emerald-100 dark:bg-emerald-900/30'
                          : 'bg-muted'
                      }`}
                    >
                      {isUploaded ? (
                        <CheckCircle2 className="size-4 text-emerald-600 dark:text-emerald-400" />
                      ) : (
                        <FileText className="size-4 text-muted-foreground" />
                      )}
                    </div>
                    <div>
                      <p className="text-sm font-medium">{doc}</p>
                      <p className="text-xs text-muted-foreground">
                        {isUploaded ? 'Uploaded' : 'Pending'}
                      </p>
                    </div>
                  </div>
                  <Button
                    variant={isUploaded ? 'outline' : 'default'}
                    size="sm"
                    onClick={() => toggleDoc(doc)}
                    className={
                      !isUploaded
                        ? 'bg-emerald-600 hover:bg-emerald-700 dark:bg-emerald-700 dark:hover:bg-emerald-600'
                        : ''
                    }
                  >
                    {isUploaded ? (
                      <>
                        <CheckCircle2 className="mr-1 size-3.5" />
                        Uploaded
                      </>
                    ) : (
                      <>
                        <Upload className="mr-1 size-3.5" />
                        Upload
                      </>
                    )}
                  </Button>
                </div>
              );
            })}
          </CardContent>
        </Card>
      )}

      {/* Common documents */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium">
            Common Documents
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {DOCUMENT_TYPES.slice(0, 10).map((doc) => {
            const isUploaded = formData.uploadedDocs.includes(doc.label);
            return (
              <div
                key={doc.value}
                className="flex items-center justify-between rounded-lg border p-3"
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`flex size-8 items-center justify-center rounded-lg ${
                      isUploaded
                        ? 'bg-emerald-100 dark:bg-emerald-900/30'
                        : 'bg-muted'
                    }`}
                  >
                    {isUploaded ? (
                      <CheckCircle2 className="size-4 text-emerald-600 dark:text-emerald-400" />
                    ) : (
                      <FileText className="size-4 text-muted-foreground" />
                    )}
                  </div>
                  <div>
                    <p className="text-sm font-medium">{doc.label}</p>
                    <p className="text-xs text-muted-foreground">
                      {doc.labelHindi} {isUploaded ? '· Uploaded' : ''}
                    </p>
                  </div>
                </div>
                <Button
                  variant={isUploaded ? 'outline' : 'ghost'}
                  size="sm"
                  onClick={() => toggleDoc(doc.label)}
                >
                  {isUploaded ? '✓ Uploaded' : 'Upload'}
                </Button>
              </div>
            );
          })}
        </CardContent>
      </Card>

      <p className="text-xs text-muted-foreground">
        <AlertCircle className="mr-1 inline size-3" />
        For this demo, clicking &quot;Upload&quot; marks the document as
        uploaded. In production, you would upload actual files.
      </p>
    </motion.div>
  );
}

// =============================================================================
// Step 4: Review & Submit
// =============================================================================

function StepFour({
  formData,
  updateField,
  onEditStep,
  schemeName,
}: {
  formData: FormDataType;
  updateField: (field: keyof FormDataType, value: unknown) => void;
  onEditStep: (step: number) => void;
  schemeName: string;
}) {
  const sections = [
    {
      step: 1,
      title: 'Personal Information',
      fields: [
        { label: 'Name', value: formData.name },
        { label: 'Age', value: formData.age },
        { label: 'Gender', value: formData.gender },
        { label: 'Category', value: formData.category },
        { label: 'State', value: formData.state },
        { label: 'District', value: formData.district || 'Not provided' },
        { label: 'Address', value: formData.address || 'Not provided' },
        { label: 'Phone', value: formData.phone || 'Not provided' },
        { label: 'Email', value: formData.email || 'Not provided' },
        { label: 'Disability', value: formData.disability ? 'Yes' : 'No' },
      ],
    },
    {
      step: 2,
      title: 'Income & Employment',
      fields: [
        {
          label: 'Annual Income',
          value: formData.annualIncome
            ? `₹${Number(formData.annualIncome).toLocaleString('en-IN')}`
            : 'Not provided',
        },
        { label: 'Occupation', value: formData.occupation || 'Not provided' },
        {
          label: 'Education Level',
          value: formData.educationLevel || 'Not provided',
        },
        {
          label: 'Marital Status',
          value: formData.maritalStatus || 'Not provided',
        },
        {
          label: 'Student',
          value: formData.isStudent ? 'Yes' : 'No',
        },
        { label: 'Farmer', value: formData.isFarmer ? 'Yes' : 'No' },
        {
          label: 'Entrepreneur',
          value: formData.isEntrepreneur ? 'Yes' : 'No',
        },
      ],
    },
    {
      step: 3,
      title: 'Documents',
      fields:
        formData.uploadedDocs.length > 0
          ? formData.uploadedDocs.map((d) => ({ label: d, value: '✓ Uploaded' }))
          : [{ label: 'No documents uploaded', value: '' }],
    },
  ];

  return (
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -20 }}
      className="space-y-5"
    >
      <div>
        <h2 className="text-lg font-semibold">Review & Submit</h2>
        <p className="text-sm text-muted-foreground">
          Review all information before submitting your application for{' '}
          <strong>{schemeName}</strong>.
        </p>
      </div>

      {sections.map((section) => (
        <Card key={section.step}>
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm font-medium">
                {section.title}
              </CardTitle>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => onEditStep(section.step)}
                className="text-emerald-600 hover:text-emerald-700 dark:text-emerald-400"
              >
                <Edit3 className="mr-1 size-3.5" />
                Edit
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid gap-2 sm:grid-cols-2">
              {section.fields.map((field, idx) => (
                <div key={idx} className="flex flex-col">
                  <span className="text-xs text-muted-foreground">
                    {field.label}
                  </span>
                  <span className="text-sm font-medium">
                    {field.value || '—'}
                  </span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      ))}

      {/* Additional Notes */}
      <div className="space-y-1.5">
        <Label htmlFor="notes">Additional Notes (optional)</Label>
        <Textarea
          id="notes"
          value={formData.notes}
          onChange={(e) => updateField('notes', e.target.value)}
          placeholder="Any additional information you'd like to include..."
          className="min-h-[80px]"
        />
      </div>
    </motion.div>
  );
}

// =============================================================================
// AI Assistance Panel
// =============================================================================

function AIPanel({
  currentStep,
  aiQuestion,
  setAiQuestion,
  aiResponse,
  aiLoading,
  askAi,
  schemeName,
}: {
  currentStep: number;
  aiQuestion: string;
  setAiQuestion: (q: string) => void;
  aiResponse: string;
  aiLoading: boolean;
  askAi: () => void;
  schemeName: string;
}) {
  const tips = STEP_TIPS[currentStep] || [];

  return (
    <ScrollArea className="h-full">
      <div className="p-4">
        {/* Header */}
        <div className="mb-4 flex items-center gap-2">
          <div className="flex size-8 items-center justify-center rounded-lg bg-emerald-100 dark:bg-emerald-900/30">
            <Sparkles className="size-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          <div>
            <h3 className="text-sm font-semibold">AI Assistant</h3>
            <p className="text-xs text-muted-foreground">
              Need help with this step?
            </p>
          </div>
        </div>

        <Separator className="mb-4" />

        {/* Quick Tips */}
        <div className="mb-4">
          <h4 className="mb-2 flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
            <HelpCircle className="size-3.5" />
            Tips for Step {currentStep}: {STEPS[currentStep - 1]?.title}
          </h4>
          <div className="space-y-2">
            {tips.map((tip, idx) => (
              <div
                key={idx}
                className="rounded-lg border bg-emerald-50/50 p-2.5 text-xs text-emerald-800 dark:bg-emerald-950/20 dark:text-emerald-300"
              >
                {tip}
              </div>
            ))}
          </div>
        </div>

        <Separator className="mb-4" />

        {/* Ask AI */}
        <div>
          <h4 className="mb-2 flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
            <Bot className="size-3.5" />
            Ask AI about this step
          </h4>
          <div className="space-y-2">
            <Textarea
              value={aiQuestion}
              onChange={(e) => setAiQuestion(e.target.value)}
              placeholder={`Ask about ${STEPS[currentStep - 1]?.title || 'this form'}...`}
              className="min-h-[60px] text-xs"
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  askAi();
                }
              }}
            />
            <Button
              size="sm"
              onClick={askAi}
              disabled={!aiQuestion.trim() || aiLoading}
              className="w-full bg-emerald-600 hover:bg-emerald-700 dark:bg-emerald-700 dark:hover:bg-emerald-600"
            >
              {aiLoading ? (
                <Loader2 className="mr-1.5 size-3.5 animate-spin" />
              ) : (
                <Bot className="mr-1.5 size-3.5" />
              )}
              Ask AI
            </Button>
          </div>

          {/* AI Response */}
          {aiResponse && (
            <motion.div
              initial={{ opacity: 0, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
              className="mt-3 rounded-lg border bg-muted p-3"
            >
              <div className="mb-2 flex items-center gap-1.5">
                <Avatar className="size-5">
                  <AvatarFallback className="bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400">
                    <Bot className="size-3" />
                  </AvatarFallback>
                </Avatar>
                <span className="text-xs font-medium">Yojana Copilot</span>
              </div>
              <div className="prose prose-xs max-w-none text-xs dark:prose-invert prose-p:my-1 prose-ul:my-1 prose-li:my-0.5">
                <ReactMarkdown>{aiResponse}</ReactMarkdown>
              </div>
            </motion.div>
          )}
        </div>
      </div>
    </ScrollArea>
  );
}
