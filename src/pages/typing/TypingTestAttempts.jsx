import { useEffect, useState, useMemo } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useModal } from '../../context/ModalContext'
import {
  ArrowLeft,
  Users,
  Trophy,
  Gauge,
  CheckCircle2,
  XCircle,
  Search,
  Eye,
  Keyboard,
} from 'lucide-react'
import { Button } from '../../components/ui/button'
import { Card, CardContent, CardHeader } from '../../components/ui/card'
import { Spinner } from '../../components/ui/spinner'
import {
  Dialog,
  DialogContent,
  DialogDescription,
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
  fetchTypingTestById,
  fetchTypingTestAttempts,
} from '../../services/typingAdminService'

export const TypingTestAttempts = () => {
  const navigate = useNavigate()
  const modal = useModal()
  const { id } = useParams()

  const [test, setTest] = useState(null)
  const [attempts, setAttempts] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('all') // 'all' | 'passed' | 'failed'
  const [selectedAttempt, setSelectedAttempt] = useState(null)

  useEffect(() => {
    async function load() {
      if (!id) return
      try {
        setIsLoading(true)
        const [tData, aData] = await Promise.all([
          fetchTypingTestById(id),
          fetchTypingTestAttempts(id),
        ])
        setTest(tData)
        setAttempts(aData)
      } catch (err) {
        modal.alert({ title: 'Load Error', message: err.message || 'Failed to load typing leaderboard', variant: 'danger' })
      } finally {
        setIsLoading(false)
      }
    }
    load()
  }, [id])

  const summary = useMemo(() => {
    if (!attempts.length) {
      return { total: 0, topWpm: 0, avgWpm: 0, passRate: 0 }
    }
    const total = attempts.length
    const topWpm = Math.max(...attempts.map((a) => Number(a.net_wpm) || 0))
    const avgWpm = (attempts.reduce((s, a) => s + (Number(a.net_wpm) || 0), 0) / total).toFixed(1)
    const passedCount = attempts.filter((a) => a.passed).length
    const passRate = Math.round((passedCount / total) * 100)
    return { total, topWpm, avgWpm, passRate }
  }, [attempts])

  const filteredAttempts = useMemo(() => {
    return attempts.filter((a) => {
      const q = searchQuery.trim().toLowerCase()
      const matchSearch =
        !q ||
        a.student_name?.toLowerCase().includes(q) ||
        a.student_email?.toLowerCase().includes(q)
      if (!matchSearch) return false
      if (statusFilter === 'passed') return a.passed
      if (statusFilter === 'failed') return !a.passed
      return true
    })
  }, [attempts, searchQuery, statusFilter])

  const formatTime = (secs) => {
    const m = Math.floor(secs / 60)
    const s = secs % 60
    return `${m}m ${s}s`
  }

  if (isLoading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Spinner className="h-8 w-8 text-gray-700" />
      </div>
    )
  }

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-gray-200 pb-4">
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate('/typing-tests')}
            className="h-9 w-9 p-0 rounded-full"
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-gray-900">
              {test?.title || 'Typing Leaderboard'}
            </h1>
            <p className="text-xs text-gray-500 mt-0.5">
              Ranked by Net WPM &amp; Error % &bull; Cutoff: {test?.target_wpm} WPM &amp; &le;{test?.max_error_percentage}% err
            </p>
          </div>
        </div>

        <Button variant="outline" size="sm" onClick={() => navigate(`/typing-tests/${id}/edit`)}>
          Edit Passage &amp; Cutoffs
        </Button>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="border-gray-200">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-gray-500 uppercase tracking-wider">Attempts</p>
              <p className="text-2xl font-bold text-gray-900 mt-1">{summary.total}</p>
            </div>
            <div className="rounded-lg bg-blue-50 p-2 text-blue-600">
              <Users className="h-6 w-6" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-gray-200">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-gray-500 uppercase tracking-wider">Top Net WPM</p>
              <p className="text-2xl font-bold text-amber-600 mt-1">{summary.topWpm}</p>
            </div>
            <div className="rounded-lg bg-amber-50 p-2 text-amber-600">
              <Trophy className="h-6 w-6" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-gray-200">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-gray-500 uppercase tracking-wider">Average Net WPM</p>
              <p className="text-2xl font-bold text-indigo-600 mt-1">{summary.avgWpm}</p>
            </div>
            <div className="rounded-lg bg-indigo-50 p-2 text-indigo-600">
              <Gauge className="h-6 w-6" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-gray-200">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-gray-500 uppercase tracking-wider">Cutoff Pass Rate</p>
              <p className="text-2xl font-bold text-emerald-600 mt-1">{summary.passRate}%</p>
            </div>
            <div className="rounded-lg bg-emerald-50 p-2 text-emerald-600">
              <CheckCircle2 className="h-6 w-6" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Table */}
      <Card className="border-gray-200">
        <CardHeader className="p-4 border-b border-gray-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="font-bold text-sm text-gray-800">
              Submissions ({filteredAttempts.length})
            </span>
            <div className="inline-flex rounded-lg bg-gray-100 p-1 text-xs font-medium">
              {[
                { key: 'all', label: 'All' },
                { key: 'passed', label: 'Qualified' },
                { key: 'failed', label: 'Below Cutoff' },
              ].map((tab) => (
                <button
                  key={tab.key}
                  onClick={() => setStatusFilter(tab.key)}
                  className={`rounded-md px-2.5 py-1 transition-all ${
                    statusFilter === tab.key
                      ? 'bg-white text-gray-900 shadow-sm font-bold'
                      : 'text-gray-500 hover:text-gray-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search student..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full rounded-md border border-gray-300 pl-9 pr-3 py-1.5 text-sm focus:border-gray-900 focus:outline-none"
            />
          </div>
        </CardHeader>

        <CardContent className="p-0">
          {filteredAttempts.length === 0 ? (
            <div className="p-12 text-center text-gray-500">
              <Keyboard className="h-10 w-10 text-gray-300 mx-auto mb-2" />
              <p className="font-semibold text-gray-700">No typing submissions yet</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-gray-50">
                    <TableHead>Rank</TableHead>
                    <TableHead>Student</TableHead>
                    <TableHead>Net WPM</TableHead>
                    <TableHead>Gross / KDPH</TableHead>
                    <TableHead>Accuracy / Err %</TableHead>
                    <TableHead>Mistakes (F / H)</TableHead>
                    <TableHead>Time</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Transcript</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredAttempts.map((att) => (
                    <TableRow key={att.id} className="hover:bg-gray-50/80">
                      <TableCell className="font-mono font-bold text-gray-700">#{att.rank}</TableCell>
                      <TableCell>
                        <div className="font-semibold text-sm text-gray-900">{att.student_name}</div>
                        <div className="text-xs text-gray-400">{att.student_email}</div>
                      </TableCell>
                      <TableCell className="font-mono font-black text-amber-700 text-sm">
                        {att.net_wpm} WPM
                      </TableCell>
                      <TableCell className="font-mono text-xs text-gray-600">
                        {att.gross_wpm} / {att.kdph}
                      </TableCell>
                      <TableCell className="text-xs">
                        <span className="font-bold text-emerald-700">{att.accuracy_percentage}%</span>
                        <span className="text-gray-400 ml-1">({att.error_percentage}% err)</span>
                      </TableCell>
                      <TableCell className="font-mono text-xs">
                        <span className="text-rose-600 font-bold">{att.full_mistakes}F</span> /{' '}
                        <span className="text-amber-600 font-bold">{att.half_mistakes}H</span>
                      </TableCell>
                      <TableCell className="text-xs text-gray-600">
                        {formatTime(att.time_taken_seconds)}
                      </TableCell>
                      <TableCell>
                        {att.passed ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-xs font-bold">
                            <CheckCircle2 className="h-3 w-3" /> Qualified
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 text-xs font-bold">
                            <XCircle className="h-3 w-3" /> Failed
                          </span>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setSelectedAttempt(att)}
                          className="h-8 px-2.5 text-xs"
                        >
                          <Eye className="h-3.5 w-3.5 mr-1" />
                          Inspect
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* INSPECT ATTEMPT MODAL */}
      <Dialog open={Boolean(selectedAttempt)} onOpenChange={() => setSelectedAttempt(null)}>
        <DialogContent className="max-w-3xl bg-white max-h-[85vh] overflow-y-auto">
          {selectedAttempt && (
            <>
              <DialogHeader>
                <DialogTitle className="font-bold text-gray-900">
                  {selectedAttempt.student_name} — Detailed Typing Diff
                </DialogTitle>
                <DialogDescription className="text-xs text-gray-500">
                  Submitted {new Date(selectedAttempt.submitted_at).toLocaleString()} • Backspaces:{' '}
                  {selectedAttempt.backspace_count} • Keystrokes: {selectedAttempt.total_keystrokes}
                </DialogDescription>
              </DialogHeader>

              <div className="grid grid-cols-4 gap-2.5 py-2 text-center">
                <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-200">
                  <div className="text-[10px] uppercase text-amber-700 font-bold">Net WPM</div>
                  <div className="font-mono text-lg font-black text-amber-900">{selectedAttempt.net_wpm}</div>
                </div>
                <div className="p-2.5 rounded-lg bg-emerald-50 border border-emerald-200">
                  <div className="text-[10px] uppercase text-emerald-700 font-bold">Accuracy</div>
                  <div className="font-mono text-lg font-black text-emerald-900">
                    {selectedAttempt.accuracy_percentage}%
                  </div>
                </div>
                <div className="p-2.5 rounded-lg bg-blue-50 border border-blue-200">
                  <div className="text-[10px] uppercase text-blue-700 font-bold">KDPH</div>
                  <div className="font-mono text-lg font-black text-blue-900">{selectedAttempt.kdph}</div>
                </div>
                <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200">
                  <div className="text-[10px] uppercase text-rose-700 font-bold">Full / Half Err</div>
                  <div className="font-mono text-lg font-black text-rose-900">
                    {selectedAttempt.full_mistakes}F / {selectedAttempt.half_mistakes}H
                  </div>
                </div>
              </div>

              <div className="space-y-3">
                <div className="text-xs font-bold uppercase tracking-wider text-gray-500">
                  Word-by-Word Mistake Diff
                </div>
                <div className="p-4 rounded-xl bg-gray-50 border border-gray-200 font-mono text-xs leading-loose flex flex-wrap gap-2">
                  {(selectedAttempt.mistake_breakdown || []).map((tok, i) => {
                    if (tok.status === 'exact') {
                      return (
                        <span key={i} className="text-gray-700">
                          {tok.expected}
                        </span>
                      )
                    }
                    if (tok.status === 'half') {
                      return (
                        <span
                          key={i}
                          title={tok.reason}
                          className="px-1.5 py-0.5 rounded bg-amber-100 border border-amber-300 text-amber-900"
                        >
                          <span className="line-through text-amber-700 mr-1">{tok.typed}</span>
                          <span className="text-emerald-800 font-bold">{tok.expected}</span>
                        </span>
                      )
                    }
                    if (tok.status === 'omitted') {
                      return (
                        <span key={i} className="px-1.5 py-0.5 rounded bg-rose-100 text-rose-800 underline">
                          [omitted: {tok.expected}]
                        </span>
                      )
                    }
                    if (tok.status === 'extra') {
                      return (
                        <span key={i} className="px-1.5 py-0.5 rounded bg-purple-100 text-purple-800 line-through">
                          +{tok.typed}
                        </span>
                      )
                    }
                    return (
                      <span
                        key={i}
                        title={tok.reason}
                        className="px-1.5 py-0.5 rounded bg-rose-100 border border-rose-300 text-rose-900"
                      >
                        <span className="line-through text-rose-700 mr-1">{tok.typed}</span>
                        <span className="text-emerald-800 font-bold">{tok.expected}</span>
                      </span>
                    )
                  })}
                </div>

                <div className="text-xs font-bold uppercase tracking-wider text-gray-500 pt-2">
                  Raw Student Transcript
                </div>
                <div className="p-3.5 rounded-xl bg-gray-50 border border-gray-200 font-mono text-xs text-gray-700 whitespace-pre-wrap">
                  {selectedAttempt.typed_text || '(empty)'}
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
