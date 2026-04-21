'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  ChevronLeft,
  ChevronRight,
  User,
  MapPin,
  GraduationCap,
  CheckCircle2,
  Sparkles,
  Pencil,
  Loader2,
} from 'lucide-react';

import { useAppStore } from '@/store/app-store';
import {
  CATEGORY_OPTIONS,
  GENDER_OPTIONS,
  INDIAN_STATES,
  EDUCATION_LEVELS,
  OCCUPATION_LIST,
  MARITAL_STATUS_OPTIONS,
  APP_NAME,
  APP_NAME_HINDI,
} from '@/lib/constants';
import { IndiaLogo, IndiaMapWatermark } from '@/components/ui/india-logo';
import type { UserProfile } from '@/types';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Separator } from '@/components/ui/separator';

// =============================================================================
// Zod Schemas
// =============================================================================

const step1Schema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters'),
  email: z.string().email('Please enter a valid email'),
  phone: z.string().optional(),
  age: z.coerce.number().min(1, 'Age is required').max(120, 'Please enter a valid age'),
  gender: z.string().min(1, 'Please select your gender'),
  maritalStatus: z.string().optional(),
});

const step2Schema = z.object({
  state: z.string().min(1, 'Please select your state'),
  district: z.string().optional(),
  category: z.string().min(1, 'Please select your category'),
  income: z.coerce.number().optional(),
});

const step3Schema = z.object({
  educationLevel: z.string().min(1, 'Please select your education level'),
  occupation: z.string().min(1, 'Please select your occupation'),
  isStudent: z.boolean().optional(),
  isFarmer: z.boolean().optional(),
  isEntrepreneur: z.boolean().optional(),
  disability: z.boolean().optional(),
});

const fullSchema = step1Schema.merge(step2Schema).merge(step3Schema);

type FormData = z.infer<typeof fullSchema>;

// =============================================================================
// Step configurations
// =============================================================================

const STEPS = [
  { id: 1, title: 'Personal Details', subtitle: 'Basic information about you', icon: User },
  { id: 2, title: 'Social & Location', subtitle: 'Where you live and your background', icon: MapPin },
  { id: 3, title: 'Education & Work', subtitle: 'Your qualifications and occupation', icon: GraduationCap },
  { id: 4, title: 'Review & Submit', subtitle: 'Verify your information', icon: CheckCircle2 },
];

// =============================================================================
// Animation variants
// =============================================================================

const slideVariants = {
  enter: (direction: number) => ({
    x: direction > 0 ? 300 : -300,
    opacity: 0,
  }),
  center: {
    x: 0,
    opacity: 1,
  },
  exit: (direction: number) => ({
    x: direction > 0 ? -300 : 300,
    opacity: 0,
  }),
};

// =============================================================================
// Onboarding Flow Component
// =============================================================================

export function OnboardingFlow() {
  const [step, setStep] = useState(1);
  const [direction, setDirection] = useState(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { setProfile, setOnboarded, setCurrentView, userId } = useAppStore();

  const form = useForm<FormData>({
    resolver: zodResolver(fullSchema) as any,
    defaultValues: {
      name: '',
      email: '',
      phone: '',
      age: undefined as unknown as number,
      gender: '',
      maritalStatus: '',
      state: '',
      district: '',
      category: '',
      income: undefined as unknown as number,
      educationLevel: '',
      occupation: '',
      isStudent: false,
      isFarmer: false,
      isEntrepreneur: false,
      disability: false,
    },
    mode: 'onChange',
  });

  const goToStep = (newStep: number) => {
    setDirection(newStep > step ? 1 : -1);
    setStep(newStep);
  };

  const handleNext = async () => {
    let valid = false;
    if (step === 1) {
      valid = await form.trigger(['name', 'email', 'age', 'gender']);
    } else if (step === 2) {
      valid = await form.trigger(['state', 'category']);
    } else if (step === 3) {
      valid = await form.trigger(['educationLevel', 'occupation']);
    }

    if (valid && step < 4) {
      goToStep(step + 1);
    }
  };

  const handleBack = () => {
    if (step > 1) {
      goToStep(step - 1);
    }
  };

  const handleSubmit = async () => {
    setIsSubmitting(true);
    try {
      const values = form.getValues();

      // POST to /api/profile
      const res = await fetch('/api/profile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId,
          ...values,
        }),
      });

      if (res.ok) {
        const data = await res.json();
        setProfile({
          ...values,
          id: data.data?.id,
          userId,
        } as UserProfile);
      } else {
        // If profile creation fails, set profile locally anyway
        setProfile({
          ...values,
          userId,
        } as UserProfile);
      }

      setOnboarded(true);
      setCurrentView('dashboard');
    } catch (error) {
      console.error('Error submitting profile:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const progressValue = (step / 4) * 100;
  const values = form.getValues();

  return (
    <div className="flex min-h-screen flex-col bg-gradient-to-br from-emerald-50 via-white to-teal-50 dark:from-gray-950 dark:via-gray-900 dark:to-emerald-950/30 relative overflow-hidden">
      {/* India map watermark background */}
      <IndiaMapWatermark />
      {/* Saffron-White-Green top accent */}
      <div className="flex h-1 w-full">
        <div className="h-full flex-1 bg-[#FF9933]" />
        <div className="h-full flex-1 bg-white dark:bg-gray-300" />
        <div className="h-full flex-1 bg-[#138808]" />
      </div>
      {/* Top progress bar */}
      <div className="sticky top-0 z-10 bg-background/60 backdrop-blur-lg">
        <div className="mx-auto max-w-2xl px-4 py-4 sm:px-6">
          {/* Logo */}
          <div className="mb-4 flex items-center gap-2">
            <IndiaLogo size={32} />
            <span className="text-sm font-bold bg-gradient-to-r from-[#FF9933] via-[#000080] to-[#138808] bg-clip-text text-transparent">
              {APP_NAME}
            </span>
            <span className="text-xs">🇮🇳</span>
          </div>

          {/* Progress */}
          <div className="flex items-center gap-3">
            <span className="text-xs font-medium text-muted-foreground">
              Step {step} of 4
            </span>
            <Progress value={progressValue} className="h-2 flex-1 [&>div]:bg-gradient-to-r [&>div]:from-emerald-500 [&>div]:to-teal-500" />
          </div>

          {/* Step indicators */}
          <div className="mt-3 flex items-center justify-between">
            {STEPS.map((s) => {
              const Icon = s.icon;
              const isActive = step === s.id;
              const isCompleted = step > s.id;
              return (
                <button
                  key={s.id}
                  onClick={() => {
                    if (isCompleted) goToStep(s.id);
                  }}
                  className={`flex items-center gap-1.5 rounded-full px-2 py-1 text-xs font-medium transition-all ${
                    isActive
                      ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-400'
                      : isCompleted
                      ? 'text-emerald-600 hover:bg-emerald-50 dark:text-emerald-500 dark:hover:bg-emerald-900/20'
                      : 'text-muted-foreground'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">{s.title}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Main content */}
      <div className="flex flex-1 flex-col items-center justify-start px-4 py-6 sm:px-6">
        {/* Welcome text */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-6 text-center"
        >
          <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            🙏 Namaste! Welcome to {APP_NAME}
          </h1>
          <p className="mt-1 text-sm text-emerald-600 dark:text-emerald-400">
            {APP_NAME_HINDI} में आपका स्वागत है 🪷
          </p>
          <p className="mt-3 text-sm text-muted-foreground">
            Tell us about yourself so we can find the best government schemes for you 🎯
          </p>
        </motion.div>

        {/* Step content with animation */}
        <Card className="w-full max-w-2xl border-emerald-100 shadow-xl shadow-emerald-100/20 dark:border-emerald-900/30 dark:shadow-emerald-900/10">
          <CardContent className="p-6 sm:p-8">
            <Form {...form}>
              <AnimatePresence mode="wait" custom={direction}>
                {step === 1 && (
                  <StepContent key="step1" direction={direction}>
                    <Step1Form form={form} />
                  </StepContent>
                )}
                {step === 2 && (
                  <StepContent key="step2" direction={direction}>
                    <Step2Form form={form} />
                  </StepContent>
                )}
                {step === 3 && (
                  <StepContent key="step3" direction={direction}>
                    <Step3Form form={form} />
                  </StepContent>
                )}
                {step === 4 && (
                  <StepContent key="step4" direction={direction}>
                    <Step4Review values={values} onEdit={goToStep} />
                  </StepContent>
                )}
              </AnimatePresence>
            </Form>

            {/* Navigation buttons */}
            <div className="mt-8 flex items-center justify-between">
              <Button
                variant="ghost"
                onClick={handleBack}
                disabled={step === 1}
                className="gap-1"
              >
                <ChevronLeft className="h-4 w-4" />
                Back
              </Button>

              {step < 4 ? (
                <Button
                  onClick={handleNext}
                  className="gap-1 bg-gradient-to-r from-emerald-500 to-teal-600 text-white shadow-lg shadow-emerald-200 hover:from-emerald-600 hover:to-teal-700 dark:shadow-emerald-900/30"
                >
                  Next
                  <ChevronRight className="h-4 w-4" />
                </Button>
              ) : (
                <Button
                  onClick={handleSubmit}
                  disabled={isSubmitting}
                  className="gap-2 bg-gradient-to-r from-emerald-500 to-teal-600 text-white shadow-lg shadow-emerald-200 hover:from-emerald-600 hover:to-teal-700 dark:shadow-emerald-900/30"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Submitting...
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="h-4 w-4" />
                      Submit & Get Started
                    </>
                  )}
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Footer */}
      <footer className="py-4 text-center text-xs text-muted-foreground">
        Made with ❤️ for the people of Bharat 🇮🇳
      </footer>
    </div>
  );
}

// =============================================================================
// Animation wrapper for step content
// =============================================================================

function StepContent({
  children,
  direction,
}: {
  children: React.ReactNode;
  direction: number;
}) {
  return (
    <motion.div
      custom={direction}
      variants={slideVariants}
      initial="enter"
      animate="center"
      exit="exit"
      transition={{ duration: 0.3, ease: 'easeInOut' }}
    >
      {children}
    </motion.div>
  );
}

// =============================================================================
// Step 1: Personal Details
// =============================================================================

function Step1Form({ form }: { form: any }) {
  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-lg font-semibold text-foreground">Personal Details</h2>
        <p className="text-sm text-muted-foreground">Tell us about yourself</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField
          control={form.control}
          name="name"
          render={({ field }) => (
            <FormItem className="sm:col-span-2">
              <FormLabel>Full Name *</FormLabel>
              <FormControl>
                <Input placeholder="Enter your full name" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="email"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Email *</FormLabel>
              <FormControl>
                <Input type="email" placeholder="your@email.com" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="phone"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Phone Number</FormLabel>
              <FormControl>
                <Input type="tel" placeholder="+91 9876543210" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="age"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Age *</FormLabel>
              <FormControl>
                <Input
                  type="number"
                  placeholder="Enter your age"
                  min={1}
                  max={120}
                  {...field}
                  value={field.value ?? ''}
                  onChange={(e) => {
                    const val = e.target.value;
                    field.onChange(val === '' ? undefined : Number(val));
                  }}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="maritalStatus"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Marital Status</FormLabel>
              <Select onValueChange={field.onChange} defaultValue={field.value}>
                <FormControl>
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Select status" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  {MARITAL_STATUS_OPTIONS.map((opt) => (
                    <SelectItem key={opt.value} value={opt.value}>
                      {opt.label} ({opt.labelHindi})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />
      </div>

      {/* Gender - radio buttons */}
      <FormField
        control={form.control}
        name="gender"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Gender *</FormLabel>
            <FormControl>
              <RadioGroup
                onValueChange={field.onChange}
                defaultValue={field.value}
                className="flex flex-wrap gap-3"
              >
                {GENDER_OPTIONS.map((opt) => (
                  <Label
                    key={opt.value}
                    htmlFor={`gender-${opt.value}`}
                    className={`flex cursor-pointer items-center gap-2 rounded-lg border px-4 py-2.5 text-sm transition-all ${
                      field.value === opt.value
                        ? 'border-emerald-500 bg-emerald-50 text-emerald-700 dark:border-emerald-500 dark:bg-emerald-950/50 dark:text-emerald-400'
                        : 'border-border hover:border-emerald-300 dark:hover:border-emerald-700'
                    }`}
                  >
                    <RadioGroupItem value={opt.value} id={`gender-${opt.value}`} />
                    <span>{opt.label}</span>
                    <span className="text-xs text-muted-foreground">({opt.labelHindi})</span>
                  </Label>
                ))}
              </RadioGroup>
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
    </div>
  );
}

// =============================================================================
// Step 2: Social & Location
// =============================================================================

function Step2Form({ form }: { form: any }) {
  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-lg font-semibold text-foreground">Social & Location</h2>
        <p className="text-sm text-muted-foreground">Where you live and your background</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField
          control={form.control}
          name="state"
          render={({ field }) => (
            <FormItem>
              <FormLabel>State *</FormLabel>
              <Select onValueChange={field.onChange} defaultValue={field.value}>
                <FormControl>
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Select your state" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent className="max-h-60">
                  {INDIAN_STATES.map((state) => (
                    <SelectItem key={state} value={state}>
                      {state}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="district"
          render={({ field }) => (
            <FormItem>
              <FormLabel>District</FormLabel>
              <FormControl>
                <Input placeholder="Enter your district" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="income"
          render={({ field }) => (
            <FormItem className="sm:col-span-2">
              <FormLabel>Annual Family Income (₹)</FormLabel>
              <FormControl>
                <Input
                  type="number"
                  placeholder="e.g., 300000"
                  min={0}
                  {...field}
                  value={field.value ?? ''}
                  onChange={(e) => {
                    const val = e.target.value;
                    field.onChange(val === '' ? undefined : Number(val));
                  }}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
      </div>

      {/* Category - radio buttons */}
      <FormField
        control={form.control}
        name="category"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Category *</FormLabel>
            <FormControl>
              <RadioGroup
                onValueChange={field.onChange}
                defaultValue={field.value}
                className="flex flex-wrap gap-3"
              >
                {CATEGORY_OPTIONS.map((opt) => (
                  <Label
                    key={opt.value}
                    htmlFor={`category-${opt.value}`}
                    className={`flex cursor-pointer items-center gap-2 rounded-lg border px-4 py-2.5 text-sm transition-all ${
                      field.value === opt.value
                        ? 'border-emerald-500 bg-emerald-50 text-emerald-700 dark:border-emerald-500 dark:bg-emerald-950/50 dark:text-emerald-400'
                        : 'border-border hover:border-emerald-300 dark:hover:border-emerald-700'
                    }`}
                  >
                    <RadioGroupItem value={opt.value} id={`category-${opt.value}`} />
                    <span>{opt.label}</span>
                    <span className="text-xs text-muted-foreground">({opt.labelHindi})</span>
                  </Label>
                ))}
              </RadioGroup>
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
    </div>
  );
}

// =============================================================================
// Step 3: Education & Occupation
// =============================================================================

function Step3Form({ form }: { form: any }) {
  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-lg font-semibold text-foreground">Education & Work</h2>
        <p className="text-sm text-muted-foreground">Your qualifications and occupation</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField
          control={form.control}
          name="educationLevel"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Education Level *</FormLabel>
              <Select onValueChange={field.onChange} defaultValue={field.value}>
                <FormControl>
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Select education" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent className="max-h-60">
                  {EDUCATION_LEVELS.map((level) => (
                    <SelectItem key={level} value={level}>
                      {level}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="occupation"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Occupation *</FormLabel>
              <Select onValueChange={field.onChange} defaultValue={field.value}>
                <FormControl>
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Select occupation" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent className="max-h-60">
                  {OCCUPATION_LIST.map((occ) => (
                    <SelectItem key={occ} value={occ}>
                      {occ}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />
      </div>

      {/* Checkboxes */}
      <div className="space-y-3">
        <Label className="text-sm font-medium">Additional Details</Label>
        <div className="grid gap-3 sm:grid-cols-2">
          <FormField
            control={form.control}
            name="isStudent"
            render={({ field }) => (
              <FormItem>
                <Label
                  htmlFor="isStudent"
                  className={`flex cursor-pointer items-center gap-3 rounded-lg border p-3 text-sm transition-all ${
                    field.value
                      ? 'border-emerald-500 bg-emerald-50 dark:border-emerald-500 dark:bg-emerald-950/50'
                      : 'border-border hover:border-emerald-300 dark:hover:border-emerald-700'
                  }`}
                >
                  <FormControl>
                    <Checkbox
                      id="isStudent"
                      checked={field.value}
                      onCheckedChange={field.onChange}
                    />
                  </FormControl>
                  <span>I am a student</span>
                </Label>
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="isFarmer"
            render={({ field }) => (
              <FormItem>
                <Label
                  htmlFor="isFarmer"
                  className={`flex cursor-pointer items-center gap-3 rounded-lg border p-3 text-sm transition-all ${
                    field.value
                      ? 'border-emerald-500 bg-emerald-50 dark:border-emerald-500 dark:bg-emerald-950/50'
                      : 'border-border hover:border-emerald-300 dark:hover:border-emerald-700'
                  }`}
                >
                  <FormControl>
                    <Checkbox
                      id="isFarmer"
                      checked={field.value}
                      onCheckedChange={field.onChange}
                    />
                  </FormControl>
                  <span>I am a farmer</span>
                </Label>
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="isEntrepreneur"
            render={({ field }) => (
              <FormItem>
                <Label
                  htmlFor="isEntrepreneur"
                  className={`flex cursor-pointer items-center gap-3 rounded-lg border p-3 text-sm transition-all ${
                    field.value
                      ? 'border-emerald-500 bg-emerald-50 dark:border-emerald-500 dark:bg-emerald-950/50'
                      : 'border-border hover:border-emerald-300 dark:hover:border-emerald-700'
                  }`}
                >
                  <FormControl>
                    <Checkbox
                      id="isEntrepreneur"
                      checked={field.value}
                      onCheckedChange={field.onChange}
                    />
                  </FormControl>
                  <span>I am an entrepreneur</span>
                </Label>
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="disability"
            render={({ field }) => (
              <FormItem>
                <Label
                  htmlFor="disability"
                  className={`flex cursor-pointer items-center gap-3 rounded-lg border p-3 text-sm transition-all ${
                    field.value
                      ? 'border-emerald-500 bg-emerald-50 dark:border-emerald-500 dark:bg-emerald-950/50'
                      : 'border-border hover:border-emerald-300 dark:hover:border-emerald-700'
                  }`}
                >
                  <FormControl>
                    <Checkbox
                      id="disability"
                      checked={field.value}
                      onCheckedChange={field.onChange}
                    />
                  </FormControl>
                  <span>I have a disability</span>
                </Label>
              </FormItem>
            )}
          />
        </div>
      </div>
    </div>
  );
}

// =============================================================================
// Step 4: Review & Submit
// =============================================================================

function Step4Review({
  values,
  onEdit,
}: {
  values: FormData;
  onEdit: (step: number) => void;
}) {
  const formatIncome = (income?: number) => {
    if (!income) return 'Not specified';
    if (income >= 100000) return `₹${(income / 100000).toFixed(1)} lakh`;
    return `₹${income.toLocaleString('en-IN')}`;
  };

  const sections = [
    {
      title: 'Personal Details',
      step: 1,
      items: [
        { label: 'Full Name', value: values.name },
        { label: 'Email', value: values.email },
        { label: 'Phone', value: values.phone || 'Not specified' },
        { label: 'Age', value: values.age ? `${values.age} years` : 'Not specified' },
        {
          label: 'Gender',
          value: GENDER_OPTIONS.find((g) => g.value === values.gender)?.label || values.gender,
        },
        {
          label: 'Marital Status',
          value:
            MARITAL_STATUS_OPTIONS.find((m) => m.value === values.maritalStatus)?.label ||
            values.maritalStatus ||
            'Not specified',
        },
      ],
    },
    {
      title: 'Social & Location',
      step: 2,
      items: [
        { label: 'State', value: values.state },
        { label: 'District', value: values.district || 'Not specified' },
        {
          label: 'Category',
          value: CATEGORY_OPTIONS.find((c) => c.value === values.category)?.label || values.category,
        },
        { label: 'Annual Income', value: formatIncome(values.income) },
      ],
    },
    {
      title: 'Education & Work',
      step: 3,
      items: [
        { label: 'Education Level', value: values.educationLevel || 'Not specified' },
        { label: 'Occupation', value: values.occupation || 'Not specified' },
        { label: 'Student', value: values.isStudent ? 'Yes' : 'No' },
        { label: 'Farmer', value: values.isFarmer ? 'Yes' : 'No' },
        { label: 'Entrepreneur', value: values.isEntrepreneur ? 'Yes' : 'No' },
        { label: 'Disability', value: values.disability ? 'Yes' : 'No' },
      ],
    },
  ];

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-lg font-semibold text-foreground">Review Your Details</h2>
        <p className="text-sm text-muted-foreground">
          Please verify all information before submitting
        </p>
      </div>

      <div className="space-y-4">
        {sections.map((section) => (
          <div
            key={section.step}
            className="rounded-xl border border-emerald-100 bg-emerald-50/30 p-4 dark:border-emerald-900/30 dark:bg-emerald-950/20"
          >
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-emerald-700 dark:text-emerald-400">
                {section.title}
              </h3>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => onEdit(section.step)}
                className="h-7 gap-1 text-xs text-emerald-600 hover:text-emerald-700 dark:text-emerald-400"
              >
                <Pencil className="h-3 w-3" />
                Edit
              </Button>
            </div>
            <div className="grid gap-2 sm:grid-cols-2">
              {section.items.map((item) => (
                <div key={item.label} className="flex flex-col">
                  <span className="text-xs text-muted-foreground">{item.label}</span>
                  <span className="text-sm font-medium text-foreground">{item.value}</span>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
