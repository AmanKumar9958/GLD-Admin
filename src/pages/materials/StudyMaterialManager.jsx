import { useEffect, useState, useMemo, useRef } from 'react'
import { useModal } from '../../context/ModalContext'
import {
  FolderOpen,
  Upload,
  Search,
  CheckCircle2,
  XCircle,
  Pencil,
  Trash2,
  Download,
  ExternalLink,
  FileText,
  HardDrive,
  FileCheck2,
  Plus,
} from 'lucide-react'
import { Button } from '../../components/ui/button'
import { Card, CardContent, CardHeader } from '../../components/ui/card'
import { Spinner } from '../../components/ui/spinner'
import { Input } from '../../components/ui/input'
import { Label } from '../../components/ui/label'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '../../components/ui/dialog'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../../components/ui/table'
import {
  fetchAdminDocuments,
  createStudentDocument,
  updateStudentDocument,
  toggleDocumentPublish,
  deleteStudentDocument,
  getAdminDocumentUrl,
  DOCUMENT_CATEGORIES,
} from '../../services/studyMaterialAdminService'

function formatBytes(bytes) {
  const num = Number(bytes) || 0
  if (num < 1024) return `${num} B`
  if (num < 1024 * 1024) return `${(num / 1024).toFixed(1)} KB`
  return `${(num / (1024 * 1024)).toFixed(2)} MB`
}

function getFileExtensionLabel(fileName, mimeType) {
  const ext = String(fileName || '').split('.').pop()?.toUpperCase()
  if (ext && ext.length <= 5) return ext
  if (mimeType?.includes('pdf')) return 'PDF'
  if (mimeType?.includes('image')) return 'IMG'
  return 'FILE'
}

export const StudyMaterialManager = () => {
  const modal = useModal()
  const fileInputRef = useRef(null)

  const [documents, setDocuments] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [selectedCategory, setSelectedCategory] = useState('All')
  const [searchQuery, setSearchQuery] = useState('')

  // Upload / Edit Dialog State
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingDoc, setEditingDoc] = useState(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [customCategoryMode, setCustomCategoryMode] = useState(false)
  const [customCategoryInput, setCustomCategoryInput] = useState('')
  const [formState, setFormState] = useState({
    title: '',
    description: '',
    category: 'Test Papers',
    is_published: true,
    file: null,
  })

  useEffect(() => {
    async function load() {
      try {
        setLoading(true)
        const list = await fetchAdminDocuments()
        setDocuments(list)
      } catch (err) {
        setError(err.message || 'Failed to load study material')
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [])

  const categories = useMemo(() => {
    const set = new Set(['All', ...DOCUMENT_CATEGORIES])
    documents.forEach((d) => {
      if (d.category) set.add(d.category)
    })
    return Array.from(set)
  }, [documents])

  const filteredDocs = useMemo(() => {
    return documents.filter((d) => {
      const matchCat = selectedCategory === 'All' || d.category === selectedCategory
      const q = searchQuery.trim().toLowerCase()
      const matchSearch =
        !q ||
        d.title.toLowerCase().includes(q) ||
        d.file_name.toLowerCase().includes(q) ||
        (d.description && d.description.toLowerCase().includes(q))
      return matchCat && matchSearch
    })
  }, [documents, selectedCategory, searchQuery])

  const stats = useMemo(() => {
    const total = documents.length
    const published = documents.filter((d) => d.is_published).length
    const totalDownloads = documents.reduce((s, d) => s + (Number(d.download_count) || 0), 0)
    const totalBytes = documents.reduce((s, d) => s + (Number(d.file_size) || 0), 0)
    return {
      total,
      published,
      totalDownloads,
      storageMb: (totalBytes / (1024 * 1024)).toFixed(2),
    }
  }, [documents])

  const selectableCategories = useMemo(() => {
    const set = new Set(DOCUMENT_CATEGORIES)
    documents.forEach((d) => {
      if (d.category && d.category.trim()) set.add(d.category.trim())
    })
    return Array.from(set)
  }, [documents])

  const openCreateModal = () => {
    setEditingDoc(null)
    setCustomCategoryMode(false)
    setCustomCategoryInput('')
    setFormState({
      title: '',
      description: '',
      category: 'Test Papers',
      is_published: true,
      file: null,
    })
    setDialogOpen(true)
  }

  const openEditModal = (doc) => {
    setEditingDoc(doc)
    setCustomCategoryMode(false)
    setCustomCategoryInput('')
    setFormState({
      title: doc.title || '',
      description: doc.description || '',
      category: doc.category || 'Test Papers',
      is_published: Boolean(doc.is_published),
      file: null,
    })
    setDialogOpen(true)
  }

  const handleFilePick = (e) => {
    const file = e.target.files?.[0]
    if (!file) return

    if (file.size > 50 * 1024 * 1024) {
      modal.alert({
        title: 'File Too Large',
        message: 'Maximum supported file size is 50 MB per document on Supabase Storage.',
        variant: 'warning',
      })
      e.target.value = ''
      return
    }

    const cleanDefaultTitle = file.name.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' ')
    setFormState((prev) => ({
      ...prev,
      file,
      title: prev.title.trim() ? prev.title : cleanDefaultTitle,
    }))
  }

  const handleSaveDocument = async (e) => {
    e.preventDefault()
    if (!formState.title.trim()) {
      await modal.alert({
        title: 'Missing Title',
        message: 'Please enter a title for the study material or test paper.',
        variant: 'warning',
      })
      return
    }

    if (!editingDoc && !formState.file) {
      await modal.alert({
        title: 'No File Selected',
        message: 'Please select a PDF, image, or document file to upload.',
        variant: 'warning',
      })
      return
    }

    const resolvedCategory = customCategoryMode
      ? customCategoryInput.trim()
      : formState.category

    if (!resolvedCategory) {
      await modal.alert({
        title: 'Missing Category',
        message: 'Please select a category or enter a custom category name.',
        variant: 'warning',
      })
      return
    }

    try {
      setIsSubmitting(true)
      if (editingDoc) {
        const updated = await updateStudentDocument(editingDoc, {
          title: formState.title,
          description: formState.description,
          category: resolvedCategory,
          newFile: formState.file,
          is_published: formState.is_published,
        })
        setDocuments((prev) => prev.map((d) => (d.id === updated.id ? updated : d)))
      } else {
        const created = await createStudentDocument({
          title: formState.title,
          description: formState.description,
          category: resolvedCategory,
          file: formState.file,
          is_published: formState.is_published,
        })
        setDocuments((prev) => [created, ...prev])
      }
      setDialogOpen(false)
    } catch (err) {
      await modal.alert({
        title: 'Upload Failed',
        message: err.message || 'Could not upload document to Supabase Storage.',
        variant: 'danger',
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleTogglePublish = async (doc) => {
    try {
      const updated = await toggleDocumentPublish(doc.id, !doc.is_published)
      setDocuments((prev) =>
        prev.map((d) => (d.id === doc.id ? { ...d, is_published: updated.is_published } : d))
      )
    } catch (err) {
      modal.alert({ title: 'Update Failed', message: err.message || 'Failed to update status', variant: 'danger' })
    }
  }

  const handleDelete = async (doc) => {
    const ok = await modal.confirm({
      title: 'Delete Study Material?',
      message: `Delete "${doc.title}"?\nThis removes both the entry and the file (${doc.file_name}) from Supabase Storage.`,
      confirmText: 'Delete File',
      variant: 'danger',
    })
    if (!ok) return

    try {
      await deleteStudentDocument(doc)
      setDocuments((prev) => prev.filter((d) => d.id !== doc.id))
    } catch (err) {
      modal.alert({ title: 'Delete Failed', message: err.message || 'Failed to delete document', variant: 'danger' })
    }
  }

  const handlePreviewFile = async (doc) => {
    try {
      const url = await getAdminDocumentUrl(doc.file_path)
      window.open(url, '_blank', 'noopener,noreferrer')
    } catch (err) {
      modal.alert({ title: 'Preview Failed', message: err.message || 'Could not generate signed URL', variant: 'danger' })
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-gray-900">Study Material &amp; Test Papers</h1>
          <p className="text-sm text-gray-500">
            Upload PDFs, question papers, notes, and revision sheets to Supabase Storage. Downloads require student login.
          </p>
        </div>

        <Button
          onClick={openCreateModal}
          className="flex items-center gap-2 bg-gray-900 hover:bg-gray-800 text-white"
        >
          <Plus className="h-4 w-4" />
          <span>Upload Document</span>
        </Button>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="border-gray-200">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-gray-500 uppercase tracking-wider">Total Files</p>
              <p className="text-2xl font-bold text-gray-900 mt-1">{stats.total}</p>
            </div>
            <div className="rounded-lg bg-blue-50 p-2 text-blue-600">
              <FileText className="h-6 w-6" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-gray-200">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-gray-500 uppercase tracking-wider">Published Live</p>
              <p className="text-2xl font-bold text-emerald-600 mt-1">{stats.published}</p>
            </div>
            <div className="rounded-lg bg-emerald-50 p-2 text-emerald-600">
              <FileCheck2 className="h-6 w-6" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-gray-200">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-gray-500 uppercase tracking-wider">Total Downloads</p>
              <p className="text-2xl font-bold text-amber-600 mt-1">{stats.totalDownloads}</p>
            </div>
            <div className="rounded-lg bg-amber-50 p-2 text-amber-600">
              <Download className="h-6 w-6" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-gray-200">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-gray-500 uppercase tracking-wider">Storage Used</p>
              <p className="text-2xl font-bold text-indigo-600 mt-1">{stats.storageMb} MB</p>
            </div>
            <div className="rounded-lg bg-indigo-50 p-2 text-indigo-600">
              <HardDrive className="h-6 w-6" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters + Table */}
      <Card className="border-gray-200">
        <CardHeader className="p-4 border-b border-gray-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2">
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${
                  selectedCategory === cat
                    ? 'bg-gray-900 text-white'
                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search documents..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full rounded-md border border-gray-300 pl-9 pr-3 py-1.5 text-sm focus:border-gray-900 focus:outline-none"
            />
          </div>
        </CardHeader>

        <CardContent className="p-0">
          {loading ? (
            <div className="flex items-center justify-center p-12">
              <Spinner className="h-8 w-8 text-gray-700" />
            </div>
          ) : error ? (
            <div className="p-8 text-center text-red-600 text-sm">{error}</div>
          ) : filteredDocs.length === 0 ? (
            <div className="flex flex-col items-center justify-center p-12 text-center">
              <FolderOpen className="h-12 w-12 text-gray-300 mb-3" />
              <p className="text-base font-semibold text-gray-700">No documents uploaded yet</p>
              <p className="text-xs text-gray-500 mt-1 mb-4">
                Upload PDF test papers, notes, or practice sheets so logged-in students can download them.
              </p>
              <Button onClick={openCreateModal} className="bg-gray-900 text-white hover:bg-gray-800">
                <Upload className="h-4 w-4 mr-2" />
                Upload First Document
              </Button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-gray-50">
                    <TableHead className="font-semibold text-gray-700">Document</TableHead>
                    <TableHead className="font-semibold text-gray-700">Category</TableHead>
                    <TableHead className="font-semibold text-gray-700">File Info</TableHead>
                    <TableHead className="font-semibold text-gray-700">Downloads</TableHead>
                    <TableHead className="font-semibold text-gray-700">Status</TableHead>
                    <TableHead className="font-semibold text-gray-700">Uploaded</TableHead>
                    <TableHead className="text-right font-semibold text-gray-700">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredDocs.map((doc) => {
                    const ext = getFileExtensionLabel(doc.file_name, doc.mime_type)
                    return (
                      <TableRow key={doc.id} className="hover:bg-gray-50/80">
                        <TableCell className="max-w-xs">
                          <div className="font-medium text-gray-900">{doc.title}</div>
                          {doc.description && (
                            <div className="text-xs text-gray-500 line-clamp-1 mt-0.5">
                              {doc.description}
                            </div>
                          )}
                        </TableCell>

                        <TableCell>
                          <span className="inline-flex items-center rounded-md bg-blue-50 px-2 py-0.5 text-xs font-medium text-blue-700">
                            {doc.category}
                          </span>
                        </TableCell>

                        <TableCell className="text-xs font-mono text-gray-600">
                          <div className="flex items-center gap-1.5">
                            <span className="px-1.5 py-0.5 rounded bg-gray-100 text-gray-800 font-bold text-[10px]">
                              {ext}
                            </span>
                            <span>{formatBytes(doc.file_size)}</span>
                          </div>
                          <div className="text-[11px] text-gray-400 truncate max-w-[180px] mt-0.5">
                            {doc.file_name}
                          </div>
                        </TableCell>

                        <TableCell className="font-mono text-xs font-semibold text-gray-800">
                          {doc.download_count || 0}
                        </TableCell>

                        <TableCell>
                          <button
                            onClick={() => handleTogglePublish(doc)}
                            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium transition-colors ${
                              doc.is_published
                                ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                            }`}
                          >
                            {doc.is_published ? (
                              <>
                                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                                <span>Live</span>
                              </>
                            ) : (
                              <>
                                <XCircle className="h-3.5 w-3.5 text-gray-400" />
                                <span>Hidden</span>
                              </>
                            )}
                          </button>
                        </TableCell>

                        <TableCell className="text-xs text-gray-500">
                          {new Date(doc.created_at).toLocaleDateString()}
                        </TableCell>

                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-1">
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-8 px-2 text-blue-600 hover:bg-blue-50"
                              title="Preview / Download"
                              onClick={() => handlePreviewFile(doc)}
                            >
                              <ExternalLink className="h-4 w-4" />
                            </Button>

                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-8 px-2 text-gray-600 hover:bg-gray-100"
                              title="Edit / Replace File"
                              onClick={() => openEditModal(doc)}
                            >
                              <Pencil className="h-4 w-4" />
                            </Button>

                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-8 px-2 text-red-600 hover:bg-red-50"
                              title="Delete Document"
                              onClick={() => handleDelete(doc)}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* UPLOAD / EDIT DIALOG */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-lg bg-white">
          <DialogHeader>
            <DialogTitle className="font-bold text-gray-900">
              {editingDoc ? 'Edit Study Material' : 'Upload Study Material'}
            </DialogTitle>
            <DialogDescription className="text-xs text-gray-500">
              Files are stored privately in Supabase Storage (`student-documents`) and only downloadable by signed-in students.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSaveDocument} className="space-y-4 py-1">
            <div>
              <Label htmlFor="doc-title" className="text-xs font-semibold text-gray-700">
                Document Title <span className="text-red-500">*</span>
              </Label>
              <Input
                id="doc-title"
                value={formState.title}
                onChange={(e) => setFormState((p) => ({ ...p, title: e.target.value }))}
                placeholder="e.g. SSC CGL 2025 Tier-1 Solved Question Paper"
                className="mt-1"
              />
            </div>

            <div>
              <Label htmlFor="doc-cat" className="text-xs font-semibold text-gray-700">
                Category
              </Label>
              <select
                id="doc-cat"
                value={customCategoryMode ? '__custom__' : formState.category}
                onChange={(e) => {
                  if (e.target.value === '__custom__') {
                    setCustomCategoryMode(true)
                  } else {
                    setCustomCategoryMode(false)
                    setFormState((p) => ({ ...p, category: e.target.value }))
                  }
                }}
                className="mt-1 w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus:border-gray-900 focus:outline-none"
              >
                {selectableCategories.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
                <option value="__custom__">+ Custom Category...</option>
              </select>
              {customCategoryMode && (
                <Input
                  value={customCategoryInput}
                  onChange={(e) => setCustomCategoryInput(e.target.value)}
                  placeholder="Enter custom category name (e.g. UP Police, CUET, Stenography)"
                  className="mt-2"
                />
              )}
            </div>

            <div>
              <Label htmlFor="doc-desc" className="text-xs font-semibold text-gray-700">
                Short Description (Optional)
              </Label>
              <textarea
                id="doc-desc"
                rows={2}
                value={formState.description}
                onChange={(e) => setFormState((p) => ({ ...p, description: e.target.value }))}
                placeholder="Topics included, exam date, or instructions..."
                className="mt-1 w-full rounded-md border border-gray-300 p-2.5 text-sm focus:border-gray-900 focus:outline-none"
              />
            </div>

            <div>
              <Label className="text-xs font-semibold text-gray-700">
                {editingDoc ? 'Replace File (Optional)' : 'Document File (PDF, DOC, Image, ZIP up to 50MB)'}{' '}
                {!editingDoc && <span className="text-red-500">*</span>}
              </Label>
              <div
                onClick={() => fileInputRef.current?.click()}
                className="mt-1 border-2 border-dashed border-gray-300 hover:border-gray-500 rounded-lg p-4 text-center cursor-pointer bg-gray-50/70 transition-colors"
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.txt,.zip,.png,.jpg,.jpeg,.webp"
                  onChange={handleFilePick}
                  className="hidden"
                />
                <Upload className="h-6 w-6 text-gray-400 mx-auto mb-1.5" />
                {formState.file ? (
                  <p className="text-xs font-semibold text-gray-900">
                    Selected: {formState.file.name} ({formatBytes(formState.file.size)})
                  </p>
                ) : editingDoc ? (
                  <p className="text-xs text-gray-500">
                    Current: <strong className="text-gray-800">{editingDoc.file_name}</strong> ({formatBytes(editingDoc.file_size)}) &bull; Click to replace
                  </p>
                ) : (
                  <p className="text-xs text-gray-500">Click to browse and select document</p>
                )}
              </div>
            </div>

            <div className="flex items-center justify-between p-3 rounded-lg border border-gray-200 bg-gray-50">
              <div>
                <div className="text-xs font-semibold text-gray-900">Publish Live</div>
                <div className="text-[11px] text-gray-500">Visible in Study Material on Website &amp; Mobile App</div>
              </div>
              <input
                type="checkbox"
                checked={formState.is_published}
                onChange={(e) => setFormState((p) => ({ ...p, is_published: e.target.checked }))}
                className="h-4 w-4 accent-gray-900 cursor-pointer"
              />
            </div>

            <DialogFooter className="pt-2">
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)} disabled={isSubmitting}>
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmitting} className="bg-gray-900 hover:bg-gray-800 text-white">
                {isSubmitting ? <Spinner className="h-4 w-4 mr-1.5 text-white" /> : <Upload className="h-4 w-4 mr-1.5" />}
                <span>{isSubmitting ? 'Uploading...' : editingDoc ? 'Save Changes' : 'Upload & Save'}</span>
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
