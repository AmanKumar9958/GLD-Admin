import { useEffect, useState, useMemo } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useModal } from '../../context/ModalContext'
import {
  ArrowLeft,
  Save,
  Keyboard,
  ShieldCheck,
  Clock,
  Sparkles,
  FileText,
} from 'lucide-react'
import { Button } from '../../components/ui/button'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../../components/ui/card'
import { Input } from '../../components/ui/input'
import { Label } from '../../components/ui/label'
import { Spinner } from '../../components/ui/spinner'
import {
  createTypingTest,
  updateTypingTest,
  fetchTypingTestById,
  DEFAULT_TYPING_CATEGORIES,
} from '../../services/typingAdminService'

const QUICK_PRESETS = [
  {
    name: 'SSC CHSL (10m • 35 WPM • 10,500 KDPH)',
    category: 'SSC CHSL',
    duration_minutes: 10,
    exam_mode: 'exam_strict',
    allow_backspace: true,
    highlight_live_errors: true,
    strict_ssc_mistakes: true,
    target_wpm: 35,
    target_kdph: 10500,
    max_error_percentage: 5,
  },
  {
    name: 'SSC CGL DEST (15m • 27 WPM • 8,000 KDPH)',
    category: 'SSC CGL DEST',
    duration_minutes: 15,
    exam_mode: 'exam_strict',
    allow_backspace: true,
    highlight_live_errors: false,
    strict_ssc_mistakes: true,
    target_wpm: 27,
    target_kdph: 8000,
    max_error_percentage: 5,
  },
  {
    name: 'Court Strict (5m • No Backspace • <=3% Err)',
    category: 'Court Exam',
    duration_minutes: 5,
    exam_mode: 'exam_strict',
    allow_backspace: false,
    highlight_live_errors: false,
    strict_ssc_mistakes: true,
    target_wpm: 35,
    target_kdph: 10500,
    max_error_percentage: 3,
  },
]

export const TypingTestForm = () => {
  const navigate = useNavigate()
  const modal = useModal()
  const { id } = useParams()
  const isEditing = Boolean(id)

  const [isLoading, setIsLoading] = useState(isEditing)
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState('')

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    category: 'SSC CHSL',
    language: 'english',
    passage_text: '',
    duration_minutes: 10,
    exam_mode: 'exam_strict',
    allow_backspace: true,
    highlight_live_errors: true,
    strict_ssc_mistakes: true,
    target_wpm: 35,
    target_kdph: 10500,
    max_error_percentage: 5,
    is_free: true,
    is_published: true,
  })

  useEffect(() => {
    if (!id) return
    async function load() {
      try {
        setIsLoading(true)
        const data = await fetchTypingTestById(id)
        setFormData({
          title: data.title || '',
          description: data.description || '',
          category: data.category || 'SSC CHSL',
          language: data.language || 'english',
          passage_text: data.passage_text || '',
          duration_minutes: data.duration_minutes || 10,
          exam_mode: data.exam_mode || 'practice',
          allow_backspace: data.allow_backspace !== false,
          highlight_live_errors: Boolean(data.highlight_live_errors),
          strict_ssc_mistakes: data.strict_ssc_mistakes !== false,
          target_wpm: data.target_wpm ?? 35,
          target_kdph: data.target_kdph ?? 8000,
          max_error_percentage: data.max_error_percentage ?? 5,
          is_free: data.is_free !== false,
          is_published: Boolean(data.is_published),
        })
      } catch (err) {
        setError(err.message || 'Failed to load typing test')
      } finally {
        setIsLoading(false)
      }
    }
    load()
  }, [id])

  const passageMetrics = useMemo(() => {
    const clean = formData.passage_text.replace(/\s+/g, ' ').trim()
    const words = clean ? clean.split(' ').length : 0
    const chars = clean.length
    const estWordsPerMinNeeded =
      formData.duration_minutes > 0 ? Math.round(words / Number(formData.duration_minutes)) : 0
    return { words, chars, estWordsPerMinNeeded }
  }, [formData.passage_text, formData.duration_minutes])

  const handleApplyPreset = (preset) => {
    setFormData((prev) => ({
      ...prev,
      category: preset.category,
      duration_minutes: preset.duration_minutes,
      exam_mode: preset.exam_mode,
      allow_backspace: preset.allow_backspace,
      highlight_live_errors: preset.highlight_live_errors,
      strict_ssc_mistakes: preset.strict_ssc_mistakes,
      target_wpm: preset.target_wpm,
      target_kdph: preset.target_kdph,
      max_error_percentage: preset.max_error_percentage,
    }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!formData.title.trim()) {
      await modal.alert({ title: 'Missing Title', message: 'Please enter a title for this typing test.', variant: 'warning' })
      return
    }
    const normalizedPassage = formData.passage_text.replace(/\s+/g, ' ').trim()
    if (normalizedPassage.split(' ').length < 15) {
      await modal.alert({
        title: 'Passage Too Short',
        message: 'Please enter a typing passage of at least 15 words so students can get an accurate speed measurement.',
        variant: 'warning',
      })
      return
    }

    try {
      setIsSaving(true)
      setError('')
      if (isEditing) {
        await updateTypingTest(id, formData)
      } else {
        await createTypingTest(formData)
      }
      navigate('/typing-tests')
    } catch (err) {
      setError(err.message || 'Failed to save typing test')
    } finally {
      setIsSaving(false)
    }
  }

  if (isLoading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Spinner className="h-8 w-8 text-gray-700" />
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit} className="max-w-4xl mx-auto space-y-6 pb-12">
      {/* Header */}
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => navigate('/typing-tests')}
            className="h-9 w-9 p-0 rounded-full"
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-gray-900">
              {isEditing ? 'Edit Typing Test & Passage' : 'Create Typing Test'}
            </h1>
            <p className="text-xs text-gray-500">
              Configure passage text, SSC/Court strictness, Backspace locks, and target speed cutoffs.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button type="button" variant="outline" onClick={() => navigate('/typing-tests')} disabled={isSaving}>
            Cancel
          </Button>
          <Button type="submit" disabled={isSaving} className="bg-gray-900 text-white hover:bg-gray-800">
            {isSaving ? <Spinner className="h-4 w-4 mr-1.5 text-white" /> : <Save className="h-4 w-4 mr-1.5" />}
            <span>{isEditing ? 'Update Typing Test' : 'Save Typing Test'}</span>
          </Button>
        </div>
      </div>

      {error && (
        <div className="rounded-md bg-red-50 p-4 text-sm text-red-700 border border-red-200">{error}</div>
      )}

      {/* Quick Presets */}
      {!isEditing && (
        <Card className="border-amber-200/80 bg-gradient-to-r from-amber-50/70 via-orange-50/30 to-white">
          <CardHeader className="p-4 pb-2">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-amber-600" />
              <CardTitle className="text-sm font-semibold text-amber-950">Quick Exam Rule Presets</CardTitle>
            </div>
            <CardDescription className="text-xs text-amber-800">
              Click a preset to populate official duration, target WPM/KDPH, and strictness flags.
            </CardDescription>
          </CardHeader>
          <CardContent className="p-4 pt-2 grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {QUICK_PRESETS.map((p, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => handleApplyPreset(p)}
                className="text-left p-3 rounded-lg border border-amber-200 bg-white hover:border-amber-500 hover:shadow-sm transition-all text-xs font-bold text-gray-800"
              >
                {p.name}
              </button>
            ))}
          </CardContent>
        </Card>
      )}

      {/* 1. Metadata */}
      <Card className="border-gray-200 shadow-sm">
        <CardHeader className="p-5 pb-3 border-b border-gray-100">
          <CardTitle className="text-base font-semibold text-gray-900 flex items-center gap-2">
            <FileText className="h-4 w-4 text-blue-600" />
            <span>1. Test Identity</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="p-5 space-y-4">
          <div>
            <Label htmlFor="typing-title" className="text-xs font-semibold text-gray-700">
              Test Title <span className="text-red-500">*</span>
            </Label>
            <Input
              id="typing-title"
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              placeholder="e.g. SSC CHSL Tier-II English Typing Set #04"
              className="mt-1"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="typing-cat" className="text-xs font-semibold text-gray-700">
                Category
              </Label>
              <select
                id="typing-cat"
                value={formData.category}
                onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                className="mt-1 w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus:border-gray-900 focus:outline-none"
              >
                {DEFAULT_TYPING_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <Label htmlFor="typing-desc" className="text-xs font-semibold text-gray-700">
                Short Instructions / Subtitle
              </Label>
              <Input
                id="typing-desc"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="e.g. 35 WPM target • Up to 5% allowed error"
                className="mt-1"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* 2. Passage Text */}
      <Card className="border-gray-200 shadow-sm">
        <CardHeader className="p-5 pb-3 border-b border-gray-100 flex flex-row items-center justify-between">
          <CardTitle className="text-base font-semibold text-gray-900 flex items-center gap-2">
            <Keyboard className="h-4 w-4 text-amber-600" />
            <span>2. Reference Passage Text</span>
          </CardTitle>
          <div className="flex items-center gap-3 text-xs font-mono text-gray-500">
            <span className="px-2 py-0.5 rounded bg-gray-100 font-semibold text-gray-800">
              {passageMetrics.words} words
            </span>
            <span className="px-2 py-0.5 rounded bg-gray-100 font-semibold text-gray-800">
              {passageMetrics.chars} keystrokes
            </span>
          </div>
        </CardHeader>
        <CardContent className="p-5 space-y-2">
          <textarea
            rows={8}
            value={formData.passage_text}
            onChange={(e) => setFormData({ ...formData, passage_text: e.target.value })}
            placeholder="Paste or type the exact passage candidates must type... Extra spaces/newlines are automatically normalized."
            className="w-full rounded-lg border border-gray-300 p-3.5 font-mono text-sm leading-relaxed focus:border-gray-900 focus:outline-none"
          />
          <p className="text-xs font-medium text-red-600">
            Tip: For a {formData.duration_minutes}-minute test targeting {formData.target_wpm} WPM, include at least{' '}
            <strong>{Math.round(Number(formData.duration_minutes || 1) * Number(formData.target_wpm || 35) * 1.25)}</strong>{' '}
            words (~{Math.round(Number(formData.duration_minutes || 1) * Number(formData.target_wpm || 35) * 5 * 1.25)} characters)
            so fast typists do not finish early. Currently {passageMetrics.words} words (~{passageMetrics.estWordsPerMinNeeded} WPM max ceiling over {formData.duration_minutes}m).
          </p>
        </CardContent>
      </Card>

      {/* 3. Cutoffs & Exam Rules */}
      <Card className="border-gray-200 shadow-sm">
        <CardHeader className="p-5 pb-3 border-b border-gray-100">
          <CardTitle className="text-base font-semibold text-gray-900 flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-emerald-600" />
            <span>3. Timing, Cutoffs &amp; Exam Strictness</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="p-5 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <div>
              <Label className="text-xs font-semibold text-gray-700">Duration (Minutes)</Label>
              <Input
                type="number"
                min="1"
                max="60"
                value={formData.duration_minutes}
                onChange={(e) => setFormData({ ...formData, duration_minutes: e.target.value })}
                className="mt-1"
              />
            </div>

            <div>
              <Label className="text-xs font-semibold text-gray-700">Target Net WPM</Label>
              <Input
                type="number"
                min="5"
                max="150"
                value={formData.target_wpm}
                onChange={(e) => setFormData({ ...formData, target_wpm: e.target.value })}
                className="mt-1"
              />
            </div>

            <div>
              <Label className="text-xs font-semibold text-gray-700">Target KDPH (0 if N/A)</Label>
              <Input
                type="number"
                min="0"
                step="100"
                value={formData.target_kdph}
                onChange={(e) => setFormData({ ...formData, target_kdph: e.target.value })}
                className="mt-1"
              />
            </div>

            <div>
              <Label className="text-xs font-semibold text-gray-700">Max Allowed Error (%)</Label>
              <Input
                type="number"
                min="0"
                max="50"
                step="0.5"
                value={formData.max_error_percentage}
                onChange={(e) => setFormData({ ...formData, max_error_percentage: e.target.value })}
                className="mt-1"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
            <div className="p-3.5 rounded-lg border border-gray-200 bg-gray-50/50">
              <Label className="text-xs font-semibold text-gray-700 block mb-1.5">Exam Arena Mode</Label>
              <select
                value={formData.exam_mode}
                onChange={(e) => {
                  const nextMode = e.target.value
                  setFormData((prev) => ({
                    ...prev,
                    exam_mode: nextMode,
                    ...(nextMode === 'practice'
                      ? { highlight_live_errors: true }
                      : {}),
                  }))
                }}
                className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm"
              >
                <option value="exam_strict">Strict Exam Mode (SSC / Court simulation)</option>
                <option value="practice">Practice Mode (MonkeyType flow)</option>
              </select>
            </div>

            <div className="flex items-center justify-between p-3.5 rounded-lg border border-gray-200 bg-gray-50/50">
              <div>
                <div className="text-sm font-semibold text-gray-900">Allow Backspace</div>
                <div className="text-xs text-gray-500">Disable to lock Backspace &amp; arrow editing</div>
              </div>
              <input
                type="checkbox"
                checked={formData.allow_backspace}
                onChange={(e) => setFormData({ ...formData, allow_backspace: e.target.checked })}
                className="h-4 w-4 accent-gray-900 cursor-pointer"
              />
            </div>

            <div className="flex items-center justify-between p-3.5 rounded-lg border border-gray-200 bg-gray-50/50">
              <div>
                <div className="text-sm font-semibold text-gray-900">Highlight Live Errors (MonkeyType Style)</div>
                <div className="text-xs text-gray-500">Show red characters &amp; underlines while typing; uncheck only for blind exams</div>
              </div>
              <input
                type="checkbox"
                checked={formData.highlight_live_errors}
                onChange={(e) => setFormData({ ...formData, highlight_live_errors: e.target.checked })}
                className="h-4 w-4 accent-gray-900 cursor-pointer"
              />
            </div>

            <div className="flex items-center justify-between p-3.5 rounded-lg border border-gray-200 bg-gray-50/50">
              <div>
                <div className="text-sm font-semibold text-gray-900">SSC Half/Full Mistake Rules</div>
                <div className="text-xs text-gray-500">Count capitalization/punctuation/spacing as 0.5x</div>
              </div>
              <input
                type="checkbox"
                checked={formData.strict_ssc_mistakes}
                onChange={(e) => setFormData({ ...formData, strict_ssc_mistakes: e.target.checked })}
                className="h-4 w-4 accent-gray-900 cursor-pointer"
              />
            </div>
          </div>

          <div className="flex items-center justify-between p-3.5 rounded-lg border border-emerald-200 bg-emerald-50/40">
            <div>
              <div className="text-sm font-semibold text-gray-900">Publish Live on Website</div>
              <div className="text-xs text-gray-500">Students will immediately see this test inside Typing Skill Lab.</div>
            </div>
            <input
              type="checkbox"
              checked={formData.is_published}
              onChange={(e) => setFormData({ ...formData, is_published: e.target.checked })}
              className="h-4 w-4 accent-emerald-600 cursor-pointer"
            />
          </div>
        </CardContent>
      </Card>
    </form>
  )
}
