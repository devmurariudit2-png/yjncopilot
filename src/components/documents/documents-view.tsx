'use client';

import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Upload,
  Shield,
  CreditCard,
  GraduationCap,
  FileText,
  Home,
  User,
  Heart,
  Car,
  Plane,
  Vote,
  Banknote,
  Camera,
  Accessibility,
  Skull,
  HeartHandshake,
  MapPin,
  FileQuestion,
  Download,
  Eye,
  Trash2,
  ChevronDown,
  ChevronUp,
  FilePlus2,
  CheckCircle2,
  XCircle,
  Plus,
  X,
  Loader2,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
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
import { DOCUMENT_TYPES } from '@/lib/constants';
import { EmptyState } from '@/components/common/empty-state';
import type { Document } from '@/types';

// ---------------------------------------------------------------------------
// Icon mapping for document types
// ---------------------------------------------------------------------------

const DOC_TYPE_ICONS: Record<string, React.ElementType> = {
  aadhaar: Shield,
  pan: CreditCard,
  voter_id: Vote,
  driving_license: Car,
  passport: Plane,
  ration_card: Home,
  income_certificate: Banknote,
  caste_certificate: FileText,
  domicile_certificate: MapPin,
  birth_certificate: Heart,
  marksheets: GraduationCap,
  degree: GraduationCap,
  bank_passbook: Banknote,
  photo: Camera,
  disability_certificate: Accessibility,
  death_certificate: Skull,
  marriage_certificate: HeartHandshake,
  land_record: MapPin,
  other: FileQuestion,
};

// ---------------------------------------------------------------------------
// Document checklist categories
// ---------------------------------------------------------------------------

interface ChecklistCategory {
  label: string;
  labelHindi: string;
  docTypes: string[];
}

const DOC_CHECKLIST: ChecklistCategory[] = [
  {
    label: 'Identity',
    labelHindi: 'पहचान',
    docTypes: ['aadhaar', 'pan', 'voter_id', 'driving_license', 'passport'],
  },
  {
    label: 'Income',
    labelHindi: 'आय',
    docTypes: ['income_certificate', 'bank_passbook', 'ration_card'],
  },
  {
    label: 'Education',
    labelHindi: 'शिक्षा',
    docTypes: ['marksheets', 'degree'],
  },
  {
    label: 'Caste',
    labelHindi: 'जाति',
    docTypes: ['caste_certificate', 'domicile_certificate'],
  },
  {
    label: 'Property',
    labelHindi: 'संपत्ति',
    docTypes: ['land_record', 'birth_certificate', 'marriage_certificate'],
  },
  {
    label: 'Other',
    labelHindi: 'अन्य',
    docTypes: ['photo', 'disability_certificate', 'death_certificate', 'other'],
  },
];

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function formatFileSize(bytes: number | null | undefined): string {
  if (!bytes) return 'Unknown size';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

const DEMO_USER_ID = 'demo-user-001';

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export function DocumentsView() {
  const { documents, setDocuments, addDocument, removeDocument } = useAppStore();

  // Upload dialog state
  const [uploadOpen, setUploadOpen] = useState(false);
  const [uploadType, setUploadType] = useState('');
  const [uploadName, setUploadName] = useState('');
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Expanded cards
  const [expandedDoc, setExpandedDoc] = useState<string | null>(null);

  // Delete confirmation
  const [deleteTarget, setDeleteTarget] = useState<Document | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Checklist: open upload for a specific type
  const [checklistUploadType, setChecklistUploadType] = useState<string | null>(null);

  // Load documents on mount
  useEffect(() => {
    async function loadDocuments() {
      try {
        const res = await fetch(`/api/documents?userId=${DEMO_USER_ID}`);
        const data = await res.json();
        if (data.success && data.data) {
          setDocuments(data.data);
        }
      } catch {
        // silently fail
      }
    }
    loadDocuments();
  }, [setDocuments]);

  // ---- Upload handler ----
  async function handleUpload() {
    if (!uploadType || !uploadName) return;

    setUploading(true);
    try {
      let fileData: string | undefined;
      let mimeType: string | undefined;
      let size: number | undefined;

      if (uploadFile) {
        mimeType = uploadFile.type;
        size = uploadFile.size;
        fileData = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result as string);
          reader.onerror = reject;
          reader.readAsDataURL(uploadFile!);
        });
      }

      const res = await fetch('/api/documents', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: DEMO_USER_ID,
          name: uploadName,
          type: uploadType,
          fileData,
          mimeType,
          size,
        }),
      });

      const data = await res.json();
      if (data.success && data.data) {
        addDocument(data.data);
        resetUploadForm();
        setUploadOpen(false);
      }
    } catch (err) {
      console.error('Upload failed:', err);
    } finally {
      setUploading(false);
    }
  }

  function resetUploadForm() {
    setUploadType('');
    setUploadName('');
    setUploadFile(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  }

  // ---- Delete handler ----
  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await fetch(`/api/documents/${deleteTarget.id}`, { method: 'DELETE' });
      removeDocument(deleteTarget.id);
      setDeleteTarget(null);
    } catch (err) {
      console.error('Delete failed:', err);
    } finally {
      setDeleting(false);
    }
  }

  // ---- Checklist helpers ----
  const uploadedTypes = new Set(documents.map((d) => d.type));

  // ---- Handle checklist upload ----
  function openChecklistUpload(type: string) {
    setUploadType(type);
    const docTypeLabel = DOCUMENT_TYPES.find((d) => d.value === type)?.label ?? '';
    setUploadName(docTypeLabel);
    setChecklistUploadType(type);
    setUploadOpen(true);
  }

  // ---- When upload dialog closes ----
  function handleUploadOpenChange(open: boolean) {
    setUploadOpen(open);
    if (!open) {
      resetUploadForm();
      setChecklistUploadType(null);
    }
  }

  // ---- Compute document type label ----
  function getDocTypeLabel(type: string): string {
    return DOCUMENT_TYPES.find((d) => d.value === type)?.label ?? type;
  }

  function getDocTypeLabelHindi(type: string): string {
    return DOCUMENT_TYPES.find((d) => d.value === type)?.labelHindi ?? '';
  }

  // =========================================================================
  // Render
  // =========================================================================

  return (
    <div className="space-y-6 p-4 md:p-6 max-w-5xl mx-auto">
      {/* ---- Header ---- */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-foreground">
            My Documents{' '}
            <span className="text-base font-normal text-muted-foreground">/ मेरे दस्तावेज़</span>
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            {documents.length} document{documents.length !== 1 ? 's' : ''} uploaded
          </p>
        </div>

        <Dialog open={uploadOpen} onOpenChange={handleUploadOpenChange}>
          <DialogTrigger asChild>
            <Button className="bg-emerald-600 hover:bg-emerald-700 text-white gap-2">
              <Upload className="w-4 h-4" />
              Upload Document
            </Button>
          </DialogTrigger>

          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Upload Document / दस्तावेज़ अपलोड करें</DialogTitle>
            </DialogHeader>

            <div className="space-y-4 pt-2">
              {/* Document Type */}
              <div className="space-y-2">
                <Label>Document Type *</Label>
                <Select value={uploadType} onValueChange={setUploadType}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select document type" />
                  </SelectTrigger>
                  <SelectContent>
                    {DOCUMENT_TYPES.map((dt) => (
                      <SelectItem key={dt.value} value={dt.value}>
                        {dt.label} ({dt.labelHindi})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Document Name */}
              <div className="space-y-2">
                <Label>Document Name *</Label>
                <Input
                  value={uploadName}
                  onChange={(e) => setUploadName(e.target.value)}
                  placeholder="e.g. Aadhaar Card - Front"
                />
              </div>

              {/* File Upload Area */}
              <div className="space-y-2">
                <Label>File</Label>
                <div
                  onClick={() => fileInputRef.current?.click()}
                  className="border-2 border-dashed border-muted-foreground/25 rounded-lg p-6 text-center cursor-pointer hover:border-emerald-400 hover:bg-emerald-50/50 dark:hover:bg-emerald-950/20 transition-colors"
                >
                  {uploadFile ? (
                    <div className="space-y-1">
                      <FileText className="w-8 h-8 mx-auto text-emerald-500" />
                      <p className="text-sm font-medium text-foreground">{uploadFile.name}</p>
                      <p className="text-xs text-muted-foreground">{formatFileSize(uploadFile.size)}</p>
                    </div>
                  ) : (
                    <div className="space-y-1">
                      <Upload className="w-8 h-8 mx-auto text-muted-foreground" />
                      <p className="text-sm text-muted-foreground">
                        Click to select a file
                      </p>
                      <p className="text-xs text-muted-foreground">
                        PDF, Image, or any document
                      </p>
                    </div>
                  )}
                </div>
                <input
                  ref={fileInputRef}
                  type="file"
                  className="hidden"
                  accept="image/*,.pdf,.doc,.docx"
                  onChange={(e) => {
                    if (e.target.files?.[0]) setUploadFile(e.target.files[0]);
                  }}
                />
              </div>

              {/* Upload Button */}
              <Button
                onClick={handleUpload}
                disabled={!uploadType || !uploadName || uploading}
                className="w-full bg-emerald-600 hover:bg-emerald-700 text-white gap-2"
              >
                {uploading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Uploading...
                  </>
                ) : (
                  <>
                    <Upload className="w-4 h-4" />
                    Upload
                  </>
                )}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* ---- Empty State ---- */}
      {documents.length === 0 && (
        <EmptyState
          icon={FilePlus2}
          title="No documents uploaded yet"
          description="Upload your documents to auto-fill forms faster"
          actionLabel="Upload Document"
          onAction={() => setUploadOpen(true)}
        />
      )}

      {/* ---- Document Grid ---- */}
      {documents.length > 0 && (
        <div>
          <h2 className="text-lg font-semibold text-foreground mb-3">Uploaded Documents</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <AnimatePresence>
              {documents.map((doc, idx) => {
                const TypeIcon = DOC_TYPE_ICONS[doc.type] || FileQuestion;
                const isExpanded = expandedDoc === doc.id;

                return (
                  <motion.div
                    key={doc.id}
                    initial={{ opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -16 }}
                    transition={{ delay: idx * 0.05, duration: 0.3 }}
                  >
                    <Card className="hover:shadow-md transition-shadow">
                      <CardContent className="p-4">
                        <div className="flex items-start gap-3">
                          <div className="w-10 h-10 rounded-lg bg-emerald-50 dark:bg-emerald-950/30 flex items-center justify-center shrink-0">
                            <TypeIcon className="w-5 h-5 text-emerald-600" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="font-medium text-foreground truncate">{doc.name}</p>
                            <div className="flex items-center gap-2 mt-0.5">
                              <Badge variant="secondary" className="text-xs">
                                {getDocTypeLabel(doc.type)}
                              </Badge>
                            </div>
                            <p className="text-xs text-muted-foreground mt-1">
                              {formatDate(doc.createdAt)} · {formatFileSize(doc.size ?? null)}
                            </p>
                          </div>
                        </div>

                        {/* Actions */}
                        <div className="flex items-center gap-1 mt-3 pt-3 border-t border-border">
                          <Button variant="ghost" size="sm" className="h-8 gap-1 text-xs">
                            <Eye className="w-3.5 h-3.5" />
                            View
                          </Button>
                          <Button variant="ghost" size="sm" className="h-8 gap-1 text-xs">
                            <Download className="w-3.5 h-3.5" />
                            Download
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-8 gap-1 text-xs text-red-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/20"
                            onClick={() => setDeleteTarget(doc)}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            Delete
                          </Button>
                        </div>

                        {/* Extracted Data */}
                        {doc.extractedData && Object.keys(doc.extractedData).length > 0 && (
                          <div className="mt-3 pt-3 border-t border-border">
                            <button
                              onClick={() => setExpandedDoc(isExpanded ? null : doc.id)}
                              className="flex items-center gap-1 text-xs font-medium text-emerald-600 hover:text-emerald-700"
                            >
                              Extracted Data
                              {isExpanded ? (
                                <ChevronUp className="w-3.5 h-3.5" />
                              ) : (
                                <ChevronDown className="w-3.5 h-3.5" />
                              )}
                            </button>
                            <AnimatePresence>
                              {isExpanded && (
                                <motion.div
                                  initial={{ height: 0, opacity: 0 }}
                                  animate={{ height: 'auto', opacity: 1 }}
                                  exit={{ height: 0, opacity: 0 }}
                                  transition={{ duration: 0.2 }}
                                  className="overflow-hidden"
                                >
                                  <div className="mt-2 bg-muted/50 rounded-md p-3 text-xs space-y-1">
                                    {Object.entries(doc.extractedData).map(([key, value]) => (
                                      <div key={key} className="flex justify-between">
                                        <span className="text-muted-foreground capitalize">
                                          {key.replace(/([A-Z])/g, ' $1')}
                                        </span>
                                        <span className="font-medium text-foreground">
                                          {String(value)}
                                        </span>
                                      </div>
                                    ))}
                                  </div>
                                </motion.div>
                              )}
                            </AnimatePresence>
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        </div>
      )}

      {/* ---- Document Checklist ---- */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">
            Document Checklist / दस्तावेज़ चेकलिस्ट
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-5">
          {DOC_CHECKLIST.map((category) => {
            const uploaded = category.docTypes.filter((t) => uploadedTypes.has(t));
            const missing = category.docTypes.filter((t) => !uploadedTypes.has(t));
            const progress = category.docTypes.length > 0
              ? Math.round((uploaded.length / category.docTypes.length) * 100)
              : 0;

            return (
              <div key={category.label}>
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <h4 className="text-sm font-semibold text-foreground">
                      {category.label}
                    </h4>
                    <span className="text-xs text-muted-foreground">
                      {category.labelHindi}
                    </span>
                  </div>
                  <span className="text-xs text-muted-foreground">
                    {uploaded.length}/{category.docTypes.length}
                  </span>
                </div>

                {/* Progress bar */}
                <div className="h-1.5 bg-muted rounded-full mb-3 overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${progress}%` }}
                    transition={{ duration: 0.5 }}
                    className="h-full bg-emerald-500 rounded-full"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {category.docTypes.map((type) => {
                    const isUploaded = uploadedTypes.has(type);
                    return (
                      <div
                        key={type}
                        className={`flex items-center justify-between rounded-lg px-3 py-2 text-sm ${
                          isUploaded
                            ? 'bg-emerald-50 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-800'
                            : 'bg-muted/50 border border-border'
                        }`}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          {isUploaded ? (
                            <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                          ) : (
                            <XCircle className="w-4 h-4 text-red-400 shrink-0" />
                          )}
                          <span className="truncate text-foreground">
                            {getDocTypeLabel(type)}
                          </span>
                        </div>
                        {!isUploaded && (
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-7 gap-1 text-xs text-emerald-600 hover:text-emerald-700 shrink-0"
                            onClick={() => openChecklistUpload(type)}
                          >
                            <Plus className="w-3 h-3" />
                            Upload
                          </Button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </CardContent>
      </Card>

      {/* ---- Delete Confirmation ---- */}
      <AlertDialog open={!!deleteTarget} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Document</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete &quot;{deleteTarget?.name}&quot;? This action cannot
              be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              disabled={deleting}
              className="bg-red-600 hover:bg-red-700 text-white"
            >
              {deleting ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                'Delete'
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
