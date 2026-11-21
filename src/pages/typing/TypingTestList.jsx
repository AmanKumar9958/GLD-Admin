import { useEffect, useState, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { useModal } from '../../context/ModalContext'
import {
  Keyboard,
  Plus,
  Search,
  Clock,
  Users,
  CheckCircle2,
  XCircle,
  Pencil,
  Trash2,
  Sparkles,
  TrendingUp,
  Lock,
  ShieldCheck,
  Gauge,
} from 'lucide-react'
import { Button } from '../../components/ui/button'
import { Card, CardContent, CardHeader } from '../../components/ui/card'
import { Spinner } from '../../components/ui/spinner'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../../components/ui/table'
import {
  fetchAdminTypingTests,
  deleteTypingTest,
  toggleTypingTestPublish,
  createTypingTest,
  DEFAULT_TYPING_CATEGORIES,
} from '../../services/typingAdminService'

const TYPING_PRESETS = [
  {
    title: 'SSC CHSL Tier-II English Skill Test',
    category: 'SSC CHSL',
    language: 'english',
    duration_minutes: 10,
    exam_mode: 'exam_strict',
    allow_backspace: true,
    highlight_live_errors: false,
    strict_ssc_mistakes: true,
    target_wpm: 35,
    target_kdph: 10500,
    max_error_percentage: 5,
    is_free: true,
    is_published: false,
    description: '10-minute strict SSC CHSL skill test targeting 35 WPM (10,500 KDPH) with full/half mistake rules.',
    passage_text:
      'Effective administrative governance depends on transparent record keeping, clear communication, and timely citizen service delivery across every district. Digital workflows enable public offices to process requests accurately while maintaining verifiable audit trails for future reference. Staff members entrusted with official correspondence must maintain consistent spelling, punctuation, and numerical precision under strict time constraints.',
  },
  {
    title: 'SSC CGL DEST 15-Min Simulation',
    category: 'SSC CGL DEST',
    language: 'english',
    duration_minutes: 15,
    exam_mode: 'exam_strict',
    allow_backspace: true,
    highlight_live_errors: false,
    strict_ssc_mistakes: true,
    target_wpm: 27,
    target_kdph: 8000,
    max_error_percentage: 5,
    is_free: true,
    is_published: false,
    description: 'Official 15-minute Data Entry Speed Test targeting 8,000 KDPH (~27 WPM) with strict SSC evaluation.',
    passage_text:
      'Sustained economic development depends upon modern logistics infrastructure, skilled human capital, and predictable regulatory institutions. Over recent years, targeted investments in renewable energy networks and digital payment platforms have strengthened small enterprises across semi-urban regions. Carefully audited public budgets enable ministries to prioritize preventive healthcare, technical education, and water conservation.',
  },
  {
    title: 'High Court Strict Drill (No Backspace)',
    category: 'Court Exam',
    language: 'english',
    duration_minutes: 5,
    exam_mode: 'exam_strict',
    allow_backspace: false,
    highlight_live_errors: false,
    strict_ssc_mistakes: true,
    target_wpm: 35,
    target_kdph: 10500,
    max_error_percentage: 3,
    is_free: true,
    is_published: false,
    description: '5-minute strict Court Clerk test with Backspace locked and <= 3% allowed error.',
    passage_text:
      'Judicial accuracy requires faithful transcription of witness statements, statutory citations, dates, and procedural orders without omissions. Court clerks and stenographers carry an essential responsibility to verify every punctuation mark before closing an official record under tight courtroom schedules.',
  },
]

export const TypingTestList = () => {
  const navigate = useNavigate()
  const modal = useModal()

  const [tests, setTests] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedCategory, setSelectedCategory] = useState('All')
  const [showPresetMenu, setShowPresetMenu] = useState(false)

  useEffect(() => {
    async function load() {
      try {
        setLoading(true)
        const data = await fetchAdminTypingTests()
        setTests(data)
      } catch (err) {
        setError(err.message || 'Failed to load typing tests')
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [])

  const categories = useMemo(() => {
    const set = new Set(['All', ...DEFAULT_TYPING_CATEGORIES])
    tests.forEach((t) => {
      if (t.category) set.add(t.category)
    })
    return Array.from(set)
  }, [tests])

  const filteredTests = useMemo(() => {
    return tests.filter((t) => {
      const matchCat = selectedCategory === 'All' || t.category === selectedCategory
      const q = searchQuery.trim().toLowerCase()
      const matchSearch =
        !q ||
        t.title.toLowerCase().includes(q) ||
        (t.description && t.description.toLowerCase().includes(q)) ||
        t.passage_text.toLowerCase().includes(q)
      return matchCat && matchSearch
    })
  }, [tests, selectedCategory, searchQuery])

  const stats = useMemo(() => {
    const total = tests.length
    const published = tests.filter((t) => t.is_published).length
    const strictCount = tests.filter((t) => t.exam_mode === 'exam_strict').length
    const totalAttempts = tests.reduce((sum, t) => sum + (t.attempts_count || 0), 0)
    return { total, published, strictCount, totalAttempts }
  }, [tests])

  const handleTogglePublish = async (test) => {
    try {
      const updated = await toggleTypingTestPublish(test.id, !test.is_published)
      setTests((prev) =>
        prev.map((t) => (t.id === test.id ? { ...t, is_published: updated.is_published } : t))
      )
    } catch (err) {
      modal.alert({ title: 'Update Failed', message: err.message || 'Failed to update status', variant: 'danger' })
    }
  }

  const handleDelete = async (test) => {
    const ok = await modal.confirm({
      title: 'Delete Typing Test?',
      message: `Delete "${test.title}"? All student typing attempts for this test will be permanently removed.`,
      confirmText: 'Delete',
      variant: 'danger',
    })
    if (!ok) return

    try {
      await deleteTypingTest(test.id)
      setTests((prev) => prev.filter((t) => t.id !== test.id))
    } catch (err) {
      modal.alert({ title: 'Delete Failed', message: err.message || 'Failed to delete typing test', variant: 'danger' })
    }
  }

  const handleCreateFromPreset = async (preset) => {
    try {
      setShowPresetMenu(false)
      const created = await createTypingTest(preset)
      navigate(`/typing-tests/${created.id}/edit`)
    } catch (err) {
      modal.alert({ title: 'Preset Error', message: err.message || 'Failed to create from preset', variant: 'danger' })
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-gray-900">Typing Tests &amp; Skill Lab</h1>
          <p className="text-sm text-gray-500">
            Manage SSC, Court &amp; Speed Typing passages, strictness rules, and inspect student WPM/KDPH rankings.
          </p>
        </div>

        <div className="relative flex items-center gap-2">
          <div className="relative">
            <Button
              variant="outline"
              className="flex items-center gap-2 border-amber-300 text-amber-800 hover:bg-amber-50"
              onClick={() => setShowPresetMenu((prev) => !prev)}
            >
              <Sparkles className="h-4 w-4 text-amber-600" />
              <span>Exam Presets</span>
            </Button>

            {showPresetMenu && (
              <div className="absolute right-0 top-12 z-50 w-80 rounded-lg border border-gray-200 bg-white p-2 shadow-xl">
                <div className="px-2 py-1 text-xs font-semibold text-gray-400 uppercase tracking-wider">
                  Create Draft from Preset:
                </div>
                {TYPING_PRESETS.map((preset, idx) => (
                  <button
                    key={idx}
                    className="flex w-full flex-col items-start rounded-md p-2.5 text-left hover:bg-amber-50 transition-colors"
                    onClick={() => handleCreateFromPreset(preset)}
                  >
                    <div className="text-sm font-semibold text-gray-900">{preset.title}</div>
                    <div className="text-xs text-gray-500">
                      {preset.duration_minutes}m • {preset.target_wpm} WPM • {preset.allow_backspace ? 'Backspace ON' : 'Backspace Locked'}
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

          <Button
            className="flex items-center gap-2 bg-gray-900 hover:bg-gray-800 text-white"
            onClick={() => navigate('/typing-tests/new')}
          >
            <Plus className="h-4 w-4" />
            <span>Add Typing Passage</span>
          </Button>
        </div>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="border-gray-200">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-gray-500 uppercase tracking-wider">Total Passages</p>
              <p className="text-2xl font-bold text-gray-900 mt-1">{stats.total}</p>
            </div>
            <div className="rounded-lg bg-blue-50 p-2 text-blue-600">
              <Keyboard className="h-6 w-6" />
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
              <CheckCircle2 className="h-6 w-6" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-gray-200">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-gray-500 uppercase tracking-wider">Strict Exam Tests</p>
              <p className="text-2xl font-bold text-amber-600 mt-1">{stats.strictCount}</p>
            </div>
            <div className="rounded-lg bg-amber-50 p-2 text-amber-600">
              <ShieldCheck className="h-6 w-6" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-gray-200">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-gray-500 uppercase tracking-wider">Total Attempts</p>
              <p className="text-2xl font-bold text-indigo-600 mt-1">{stats.totalAttempts}</p>
            </div>
            <div className="rounded-lg bg-indigo-50 p-2 text-indigo-600">
              <Users className="h-6 w-6" />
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
              placeholder="Search passages..."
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
          ) : filteredTests.length === 0 ? (
            <div className="flex flex-col items-center justify-center p-12 text-center">
              <Keyboard className="h-12 w-12 text-gray-300 mb-3" />
              <p className="text-base font-semibold text-gray-700">No typing passages found</p>
              <p className="text-xs text-gray-500 mt-1 mb-4">
                Create your first SSC/Court typing passage or use a ready Exam Preset above.
              </p>
              <Button
                onClick={() => navigate('/typing-tests/new')}
                className="bg-gray-900 text-white hover:bg-gray-800"
              >
                <Plus className="h-4 w-4 mr-2" />
                Add Typing Passage
              </Button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-gray-50">
                    <TableHead className="font-semibold text-gray-700">Passage Title</TableHead>
                    <TableHead className="font-semibold text-gray-700">Category &amp; Mode</TableHead>
                    <TableHead className="font-semibold text-gray-700">Rules &amp; Cutoffs</TableHead>
                    <TableHead className="font-semibold text-gray-700">Length</TableHead>
                    <TableHead className="font-semibold text-gray-700">Status</TableHead>
                    <TableHead className="font-semibold text-gray-700">Submissions</TableHead>
                    <TableHead className="text-right font-semibold text-gray-700">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredTests.map((test) => {
                    const wordsCount = test.passage_text.trim().split(/\s+/).length
                    return (
                      <TableRow key={test.id} className="hover:bg-gray-50/80">
                        <TableCell className="max-w-xs">
                          <div className="font-medium text-gray-900">{test.title}</div>
                          <div className="text-xs text-gray-500 line-clamp-1 mt-0.5">
                            {test.description || test.passage_text}
                          </div>
                        </TableCell>

                        <TableCell>
                          <div className="flex flex-col items-start gap-1">
                            <span className="inline-flex items-center rounded-md bg-blue-50 px-2 py-0.5 text-xs font-medium text-blue-700">
                              {test.category}
                            </span>
                            <div className="flex items-center gap-1 text-[11px]">
                              <span
                                className={`font-semibold ${
                                  test.exam_mode === 'exam_strict' ? 'text-amber-700' : 'text-emerald-700'
                                }`}
                              >
                                {test.exam_mode === 'exam_strict' ? 'Strict Exam' : 'Practice'}
                              </span>
                              {!test.allow_backspace && (
                                <span className="inline-flex items-center gap-0.5 px-1.5 py-0.2 rounded bg-rose-50 text-rose-700 border border-rose-200 text-[10px] font-bold">
                                  <Lock className="w-2.5 h-2.5" /> No Backspace
                                </span>
                              )}
                            </div>
                          </div>
                        </TableCell>

                        <TableCell className="text-xs">
                          <div className="flex items-center gap-1 text-gray-800 font-semibold">
                            <Clock className="h-3.5 w-3.5 text-gray-400" />
                            <span>{test.duration_minutes}m</span>
                            <span className="text-gray-300">•</span>
                            <Gauge className="h-3.5 w-3.5 text-amber-500" />
                            <span>{test.target_wpm} WPM</span>
                          </div>
                          <div className="text-[11px] text-gray-500 mt-0.5">
                            Max Error: {test.max_error_percentage}% • {test.target_kdph || 0} KDPH
                          </div>
                        </TableCell>

                        <TableCell className="text-xs text-gray-600 font-mono">
                          <div>{wordsCount} words</div>
                          <div className="text-[11px] text-gray-400">{test.passage_text.length} chars</div>
                        </TableCell>

                        <TableCell>
                          <button
                            onClick={() => handleTogglePublish(test)}
                            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium transition-colors ${
                              test.is_published
                                ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                            }`}
                          >
                            {test.is_published ? (
                              <>
                                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                                <span>Live</span>
                              </>
                            ) : (
                              <>
                                <XCircle className="h-3.5 w-3.5 text-gray-400" />
                                <span>Draft</span>
                              </>
                            )}
                          </button>
                        </TableCell>

                        <TableCell>
                          <button
                            onClick={() => navigate(`/typing-tests/${test.id}/attempts`)}
                            className="flex flex-col items-start gap-0.5 text-left group"
                          >
                            <span className="flex items-center gap-1 text-xs font-semibold text-gray-700 group-hover:text-blue-600">
                              <Users className="h-3.5 w-3.5 text-gray-400 group-hover:text-blue-600" />
                              {test.attempts_count} taken
                            </span>
                            {test.top_wpm !== null && (
                              <span className="text-[11px] text-amber-700 font-mono font-semibold">
                                Top: {test.top_wpm} WPM
                              </span>
                            )}
                          </button>
                        </TableCell>

                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-1">
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-8 px-2 text-gray-600 hover:bg-gray-100"
                              title="Edit Passage & Rules"
                              onClick={() => navigate(`/typing-tests/${test.id}/edit`)}
                            >
                              <Pencil className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-8 px-2 text-amber-600 hover:bg-amber-50"
                              title="Leaderboard & Attempts"
                              onClick={() => navigate(`/typing-tests/${test.id}/attempts`)}
                            >
                              <TrendingUp className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-8 px-2 text-red-600 hover:bg-red-50"
                              title="Delete"
                              onClick={() => handleDelete(test)}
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
    </div>
  )
}
