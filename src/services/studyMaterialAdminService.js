import { supabase } from '../lib/supabase'

const BUCKET_NAME = 'student-documents'

export const DOCUMENT_CATEGORIES = [
  'Test Papers',
  'Previous Year Papers',
  'Notes & Formula Sheets',
  'SSC / Court Sets',
  'Banking & Insurance',
  'Railways & Defence',
  'State Govt Exams',
  'Typing & Computer Skill',
  'Board Exams',
  'Current Affairs',
  'Syllabus & Exam Pattern',
  'Practice Worksheets & Assignments',
  'Answer Keys & Solutions',
  'General Study Material',
]

function sanitizeFileName(name) {
  return String(name || 'document')
    .replace(/[^a-zA-Z0-9._-]/g, '_')
    .replace(/_{2,}/g, '_')
}

function sanitizeFolder(category) {
  return String(category || 'general')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'general'
}

/**
 * Fetch all student documents (published + drafts) for Admin
 */
export async function fetchAdminDocuments() {
  const { data, error } = await supabase
    .from('student_documents')
    .select('*')
    .order('created_at', { ascending: false })

  if (error) {
    console.error('Error fetching student documents:', error)
    throw error
  }
  return data || []
}

/**
 * Upload a file into Supabase Storage private bucket 'student-documents'
 */
export async function uploadDocumentToStorage(file, category) {
  if (!file) throw new Error('No file selected')
  const folder = sanitizeFolder(category)
  const cleanName = sanitizeFileName(file.name)
  const storagePath = `${folder}/${Date.now()}_${cleanName}`

  const { error } = await supabase.storage
    .from(BUCKET_NAME)
    .upload(storagePath, file, {
      contentType: file.type || 'application/octet-stream',
      upsert: false,
    })

  if (error) {
    console.error('Supabase Storage upload error:', error)
    throw error
  }

  return {
    file_path: storagePath,
    file_name: file.name,
    file_size: file.size || 0,
    mime_type: file.type || 'application/pdf',
  }
}

/**
 * Create a new study material document record + upload file
 */
export async function createStudentDocument({ title, description, category, file, is_published }) {
  const uploaded = await uploadDocumentToStorage(file, category)

  const { data, error } = await supabase
    .from('student_documents')
    .insert([
      {
        title: title.trim(),
        description: description?.trim() || null,
        category: category || 'Test Papers',
        file_path: uploaded.file_path,
        file_name: uploaded.file_name,
        file_size: uploaded.file_size,
        mime_type: uploaded.mime_type,
        is_published: Boolean(is_published),
      },
    ])
    .select()
    .single()

  if (error) {
    // Roll back orphaned storage file if metadata insert fails
    try {
      await supabase.storage.from(BUCKET_NAME).remove([uploaded.file_path])
    } catch (cleanupErr) {
      console.warn('Failed to clean up uploaded file after DB error:', cleanupErr)
    }
    console.error('Error inserting student document metadata:', error)
    throw error
  }

  return data
}

/**
 * Update metadata or optionally replace file
 */
export async function updateStudentDocument(doc, { title, description, category, newFile, is_published }) {
  let nextFileMeta = null

  if (newFile) {
    nextFileMeta = await uploadDocumentToStorage(newFile, category || doc.category)
  }

  const updateFields = {
    title: title.trim(),
    description: description?.trim() || null,
    category: category || doc.category || 'Test Papers',
    is_published: Boolean(is_published),
    updated_at: new Date().toISOString(),
  }

  if (nextFileMeta) {
    updateFields.file_path = nextFileMeta.file_path
    updateFields.file_name = nextFileMeta.file_name
    updateFields.file_size = nextFileMeta.file_size
    updateFields.mime_type = nextFileMeta.mime_type
  }

  const { data, error } = await supabase
    .from('student_documents')
    .update(updateFields)
    .eq('id', doc.id)
    .select()
    .single()

  if (error) {
    if (nextFileMeta) {
      try {
        await supabase.storage.from(BUCKET_NAME).remove([nextFileMeta.file_path])
      } catch (e) {}
    }
    throw error
  }

  // Delete old storage object only after DB update succeeds
  if (nextFileMeta && doc.file_path && doc.file_path !== nextFileMeta.file_path) {
    try {
      await supabase.storage.from(BUCKET_NAME).remove([doc.file_path])
    } catch (e) {
      console.warn('Old file cleanup warning:', e)
    }
  }

  return data
}

/**
 * Toggle publish state
 */
export async function toggleDocumentPublish(docId, isPublished) {
  const { data, error } = await supabase
    .from('student_documents')
    .update({ is_published: isPublished, updated_at: new Date().toISOString() })
    .eq('id', docId)
    .select()
    .single()

  if (error) throw error
  return data
}

/**
 * Delete DB record and storage object cleanly
 */
export async function deleteStudentDocument(doc) {
  const { error } = await supabase
    .from('student_documents')
    .delete()
    .eq('id', doc.id)

  if (error) throw error

  if (doc.file_path) {
    const { error: storageErr } = await supabase.storage
      .from(BUCKET_NAME)
      .remove([doc.file_path])
    if (storageErr) {
      console.warn('Metadata deleted, storage cleanup warning:', storageErr)
    }
  }

  return true
}

/**
 * Generate a 5-minute signed URL so Admin can preview or download any uploaded file
 */
export async function getAdminDocumentUrl(filePath, downloadFileName = null) {
  const options = downloadFileName ? { download: downloadFileName } : undefined
  const { data, error } = await supabase.storage
    .from(BUCKET_NAME)
    .createSignedUrl(filePath, 300, options)

  if (error) throw error
  return data.signedUrl
}
