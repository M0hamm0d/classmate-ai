import { ref } from 'vue'
import { supabase, isSupabaseConfigured } from '@/lib/supabase'
import { useAuthStore } from '@/stores/auth'

/**
 * Provides contextual explanations for selected text.
 * Uses lecture transcript + notes as context.
 */
export function useExplain(lectureId) {
  const auth = useAuthStore()

  const explaining = ref(false)
  const explanation = ref(null)
  const error = ref(null)
  const selectedText = ref('')
  const explanationMode = ref('simple')

  const explanationModes = [
    { value: 'simple', label: 'Simple', icon: '💡' },
    { value: 'stepByStep', label: 'Step-by-step', icon: '📋' },
    { value: 'example', label: 'Example', icon: '🔍' },
    { value: 'detailed', label: 'More detailed', icon: '📖' },
  ]

  /**
   * Get explanation for selected text.
   * @param {string} text - The selected text to explain
   * @param {string} mode - Explanation mode
   */
  async function explain(text, mode) {
    if (!auth.userId || !lectureId) return
    if (!isSupabaseConfigured()) {
      error.value = 'Supabase is not configured.'
      return
    }
    if (!text?.trim()) return

    selectedText.value = text.trim()
    explanationMode.value = mode || explanationMode.value
    explaining.value = true
    explanation.value = null
    error.value = null

    try {
      const { data, error: fnErr } = await supabase.functions.invoke('explain-text', {
        body: {
          lecture_id: lectureId,
          selected_text: selectedText.value,
          explanation_mode: explanationMode.value,
        },
      })

      if (fnErr) throw fnErr
      if (data?.error) throw new Error(data.error)

      explanation.value = data.reply
    } catch (err) {
      console.error('Explain error:', err)
      error.value = err.message ?? 'Failed to generate explanation. Please try again.'
    } finally {
      explaining.value = false
    }
  }

  /**
   * Clear the current explanation.
   */
  function clear() {
    explanation.value = null
    error.value = null
    selectedText.value = ''
  }

  return {
    explaining,
    explanation,
    error,
    selectedText,
    explanationMode,
    explanationModes,
    explain,
    clear,
  }
}
