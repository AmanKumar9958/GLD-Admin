import { supabase } from '../lib/supabase'

export const DEFAULT_TYPING_CATEGORIES = [
  'SSC CHSL',
  'SSC CGL DEST',
  'Court Exam',
  'Railways',
  'State Exam',
  'Practice',
]

/**
 * Fetch all typing tests with attempt count, top WPM, and pass stats
 */
export async function fetchAdminTypingTests() {
  const { data: tests, error } = await supabase
    .from('typing_tests')
    .select('*')
    .order('created_at', { ascending: false })

  if (error) {
    console.error('Error fetching admin typing tests:', error)
    throw error
  }

  const { data: attempts } = await supabase
    .from('typing_attempts')
    .select('id, typing_test_id, net_wpm, passed')

  const countMap = {}
  const topWpmMap = {}
  const passCountMap = {}

  if (attempts) {
    attempts.forEach((a) => {
      countMap[a.typing_test_id] = (countMap[a.typing_test_id] || 0) + 1
      if (topWpmMap[a.typing_test_id] === undefined || a.net_wpm > topWpmMap[a.typing_test_id]) {
        topWpmMap[a.typing_test_id] = a.net_wpm
      }
      if (a.passed) {
        passCountMap[a.typing_test_id] = (passCountMap[a.typing_test_id] || 0) + 1
      }
    })
  }

  return (tests || []).map((t) => ({
    ...t,
    attempts_count: countMap[t.id] || 0,
    top_wpm: topWpmMap[t.id] !== undefined ? topWpmMap[t.id] : null,
    pass_count: passCountMap[t.id] || 0,
  }))
}

/**
 * Fetch a single typing test by ID
 */
export async function fetchTypingTestById(testId) {
  const { data, error } = await supabase
    .from('typing_tests')
    .select('*')
    .eq('id', testId)
    .single()

  if (error) throw error
  return data
}

/**
 * Create a new typing test
 */
export async function createTypingTest(payload) {
  const { data, error } = await supabase
    .from('typing_tests')
    .insert([
      {
        title: payload.title.trim(),
        description: payload.description?.trim() || null,
        category: payload.category || 'Practice',
        language: payload.language || 'english',
        passage_text: payload.passage_text.replace(/\s+/g, ' ').trim(),
        duration_minutes: Number(payload.duration_minutes) || 10,
        exam_mode: payload.exam_mode === 'exam_strict' ? 'exam_strict' : 'practice',
        allow_backspace: Boolean(payload.allow_backspace),
        highlight_live_errors: Boolean(payload.highlight_live_errors),
        strict_ssc_mistakes: Boolean(payload.strict_ssc_mistakes),
        target_wpm: Number(payload.target_wpm) || 35,
        target_kdph: Number(payload.target_kdph) || 0,
        max_error_percentage: Number(payload.max_error_percentage) ?? 5,
        is_free: payload.is_free !== false,
        is_published: Boolean(payload.is_published),
      },
    ])
    .select()
    .single()

  if (error) {
    console.error('Error creating typing test:', error)
    throw error
  }
  return data
}

/**
 * Update an existing typing test
 */
export async function updateTypingTest(testId, payload) {
  const { data, error } = await supabase
    .from('typing_tests')
    .update({
      title: payload.title.trim(),
      description: payload.description?.trim() || null,
      category: payload.category || 'Practice',
      language: payload.language || 'english',
      passage_text: payload.passage_text.replace(/\s+/g, ' ').trim(),
      duration_minutes: Number(payload.duration_minutes) || 10,
      exam_mode: payload.exam_mode === 'exam_strict' ? 'exam_strict' : 'practice',
      allow_backspace: Boolean(payload.allow_backspace),
      highlight_live_errors: Boolean(payload.highlight_live_errors),
      strict_ssc_mistakes: Boolean(payload.strict_ssc_mistakes),
      target_wpm: Number(payload.target_wpm) || 35,
      target_kdph: Number(payload.target_kdph) || 0,
      max_error_percentage: Number(payload.max_error_percentage) ?? 5,
      is_free: payload.is_free !== false,
      is_published: Boolean(payload.is_published),
      updated_at: new Date().toISOString(),
    })
    .eq('id', testId)
    .select()
    .single()

  if (error) {
    console.error('Error updating typing test:', error)
    throw error
  }
  return data
}

/**
 * Toggle publish state for a typing test
 */
export async function toggleTypingTestPublish(testId, isPublished) {
  const { data, error } = await supabase
    .from('typing_tests')
    .update({ is_published: isPublished, updated_at: new Date().toISOString() })
    .eq('id', testId)
    .select()
    .single()

  if (error) {
    console.error('Error toggling typing test publish state:', error)
    throw error
  }
  return data
}

/**
 * Delete a typing test (cascades to attempts)
 */
export async function deleteTypingTest(testId) {
  const { error } = await supabase.from('typing_tests').delete().eq('id', testId)
  if (error) {
    console.error('Error deleting typing test:', error)
    throw error
  }
  return true
}

/**
 * Fetch ranked student attempts for a typing test
 */
export async function fetchTypingTestAttempts(testId) {
  const { data: attempts, error } = await supabase
    .from('typing_attempts')
    .select('*')
    .eq('typing_test_id', testId)
    .order('net_wpm', { ascending: false })
    .order('error_percentage', { ascending: true })
    .order('time_taken_seconds', { ascending: true })

  if (error) throw error

  const userIds = Array.from(new Set((attempts || []).map((a) => a.user_id).filter(Boolean)))
  let userMap = {}

  if (userIds.length > 0) {
    const { data: users } = await supabase
      .from('users')
      .select('id, name, email, photo_url')
      .in('id', userIds)

    if (users) {
      users.forEach((u) => {
        userMap[u.id] = u
      })
    }
  }

  return (attempts || []).map((a, idx) => ({
    ...a,
    rank: idx + 1,
    student_name:
      userMap[a.user_id]?.name || 'Student #' + (a.user_id ? a.user_id.slice(0, 5) : idx + 1),
    student_email: userMap[a.user_id]?.email || 'N/A',
    student_photo: userMap[a.user_id]?.photo_url || null,
  }))
}
