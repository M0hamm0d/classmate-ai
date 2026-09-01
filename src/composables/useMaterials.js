import { ref, computed } from 'vue'
import { supabase, isSupabaseConfigured } from '@/lib/supabase'
import { useAuthStore } from '@/stores/auth'

// Supported file types
const SUPPORTED_TYPES = {
  'application/pdf': { type: 'pdf', label: 'PDF' },
  'image/jpeg': { type: 'image', label: 'Image' },
  'image/png': { type: 'image', label: 'Image' },
  'image/webp': { type: 'image', label: 'Image' },
  'image/gif': { type: 'image', label: 'Image' },
  'audio/webm': { type: 'audio', label: 'Audio' },
  'audio/ogg': { type: 'audio', label: 'Audio' },
  'audio/wav': { type: 'audio', label: 'Audio' },
  'audio/mpeg': { type: 'audio', label: 'Audio' },
  'audio/mp4': { type: 'audio', label: 'Audio' },
}

const MAX_FILE_SIZE = 50 * 1024 * 1024 // 50MB

export function useMaterials() {
  const auth = useAuthStore()

  const materials = ref([])
  const loading = ref(false)
  const error = ref(null)

  // Upload state
  const uploadQueue = ref([]) // { id, file, progress, status, error }
  const uploading = ref(false)

  // ── Validate file ──
  function validateFile(file) {
    if (!SUPPORTED_TYPES[file.type]) {
      return `Unsupported file type: ${file.type || 'unknown'}. Supported: PDF, images (JPEG, PNG, WebP, GIF), audio (WebM, OGG, WAV, MP3, MP4).`
    }
    if (file.size > MAX_FILE_SIZE) {
      return `File too large: ${(file.size / 1024 / 1024).toFixed(1)}MB. Maximum is 50MB.`
    }
    return null
  }

  // ── Get file type category ──
  function getFileType(mimeType) {
    return SUPPORTED_TYPES[mimeType]?.type || 'unknown'
  }

  function getFileTypeLabel(mimeType) {
    return SUPPORTED_TYPES[mimeType]?.label || 'File'
  }

  // ── Fetch materials for a course ──
  async function fetchMaterials(courseId) {
    if (!auth.userId || !courseId) return
    if (!isSupabaseConfigured()) return

    loading.value = true
    error.value = null

    try {
      const { data, error: fetchErr } = await supabase
        .from('learning_materials')
        .select('*')
        .eq('user_id', auth.userId)
        .eq('course_id', courseId)
        .order('created_at', { ascending: false })

      if (fetchErr) throw fetchErr
      materials.value = data || []
    } catch (err) {
      console.error('Fetch materials error:', err)
      error.value = err.message ?? 'Failed to load materials'
    } finally {
      loading.value = false
    }
  }

  // ── Upload a file ──
  async function uploadFile(file, courseId, lectureId = null) {
    if (!auth.userId || !isSupabaseConfigured()) {
      throw new Error('Not configured')
    }

    const validationError = validateFile(file)
    if (validationError) throw new Error(validationError)

    const fileType = getFileType(file.type)
    const ext = file.name.split('.').pop() || 'bin'
    const storagePath = `${auth.userId}/${courseId}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`

    // Create DB record first
    const { data: material, error: createErr } = await supabase
      .from('learning_materials')
      .insert({
        user_id: auth.userId,
        course_id: courseId,
        lecture_id: lectureId,
        file_name: file.name,
        file_type: fileType,
        mime_type: file.type,
        file_size: file.size,
        storage_path: storagePath,
        status: 'uploading',
      })
      .select()
      .single()

    if (createErr) throw createErr

    // Add to upload queue
    const queueItem = {
      id: material.id,
      file,
      fileName: file.name,
      fileType,
      progress: 0,
      status: 'uploading',
      error: null,
    }
    uploadQueue.value.push(queueItem)

    try {
      // Upload to Supabase Storage with progress tracking
      const { error: uploadErr } = await supabase.storage
        .from('materials')
        .upload(storagePath, file, {
          upsert: false,
        })

      if (uploadErr) throw uploadErr

      // Update queue item
      queueItem.progress = 100
      queueItem.status = 'processing'

      // Update DB status
      await supabase
        .from('learning_materials')
        .update({ status: 'processing' })
        .eq('id', material.id)

      // Trigger processing
      const { error: fnErr } = await supabase.functions.invoke('process-material', {
        body: { material_id: material.id },
      })

      if (fnErr) {
        console.error('Process error:', fnErr)
        queueItem.status = 'failed'
        queueItem.error = fnErr.message || 'Processing failed'
      } else {
        queueItem.status = 'completed'
        // Refresh material data
        const { data: updated } = await supabase
          .from('learning_materials')
          .select('*')
          .eq('id', material.id)
          .single()

        if (updated) {
          const idx = materials.value.findIndex((m) => m.id === material.id)
          if (idx !== -1) {
            materials.value[idx] = updated
          } else {
            materials.value.unshift(updated)
          }
        }
      }
    } catch (err) {
      console.error('Upload error:', err)
      queueItem.status = 'failed'
      queueItem.error = err.message || 'Upload failed'

      // Update DB
      await supabase
        .from('learning_materials')
        .update({ status: 'failed', error_message: err.message })
        .eq('id', material.id)

      throw err
    }

    return material
  }

  // ── Upload multiple files ──
  async function uploadFiles(files, courseId, lectureId = null) {
    uploading.value = true
    const results = []

    for (const file of files) {
      try {
        const result = await uploadFile(file, courseId, lectureId)
        results.push(result)
      } catch (err) {
        // Continue with other files
        console.error(`Failed to upload ${file.name}:`, err)
      }
    }

    uploading.value = false
    return results
  }

  // ── Retry processing ──
  async function retryProcessing(materialId) {
    const material = materials.value.find((m) => m.id === materialId)
    if (!material) return

    // Reset status
    await supabase
      .from('learning_materials')
      .update({ status: 'processing', error_message: null })
      .eq('id', materialId)

    // Update local
    material.status = 'processing'
    material.error_message = null

    const { error: fnErr } = await supabase.functions.invoke('process-material', {
      body: { material_id: materialId },
    })

    if (fnErr) {
      material.status = 'failed'
      material.error_message = fnErr.message
    } else {
      const { data: updated } = await supabase
        .from('learning_materials')
        .select('*')
        .eq('id', materialId)
        .single()

      if (updated) {
        const idx = materials.value.findIndex((m) => m.id === materialId)
        if (idx !== -1) materials.value[idx] = updated
      }
    }
  }

  // ── Delete a material ──
  async function deleteMaterial(id) {
    const material = materials.value.find((m) => m.id === id)
    if (!material) return false

    // Delete from storage
    try {
      await supabase.storage.from('materials').remove([material.storage_path])
    } catch {
      // Storage delete may fail if file doesn't exist — continue
    }

    // Delete from DB
    const { error: delErr } = await supabase
      .from('learning_materials')
      .delete()
      .eq('id', id)
      .eq('user_id', auth.userId)

    if (delErr) return false

    materials.value = materials.value.filter((m) => m.id !== id)
    return true
  }

  // ── Get signed URL for viewing ──
  async function getSignedUrl(storagePath) {
    const { data, error } = await supabase.storage
      .from('materials')
      .createSignedUrl(storagePath, 3600)

    if (error) return null
    return data?.signedUrl
  }

  // ── Clear completed queue items ──
  function clearCompleted() {
    uploadQueue.value = uploadQueue.value.filter(
      (item) => item.status !== 'completed'
    )
  }

  // ── Computed ──
  const readyMaterials = computed(() =>
    materials.value.filter((m) => m.status === 'ready')
  )

  const processingMaterials = computed(() =>
    materials.value.filter((m) => m.status === 'processing' || m.status === 'uploading')
  )

  const failedMaterials = computed(() =>
    materials.value.filter((m) => m.status === 'failed')
  )

  const materialCount = computed(() => materials.value.length)

  const hasReady = computed(() => readyMaterials.value.length > 0)

  return {
    // Data
    materials,
    loading,
    error,
    uploadQueue,
    uploading,

    // Computed
    readyMaterials,
    processingMaterials,
    failedMaterials,
    materialCount,
    hasReady,

    // Methods
    validateFile,
    getFileType,
    getFileTypeLabel,
    fetchMaterials,
    uploadFile,
    uploadFiles,
    retryProcessing,
    deleteMaterial,
    getSignedUrl,
    clearCompleted,

    // Constants
    SUPPORTED_TYPES,
    MAX_FILE_SIZE,
  }
}
