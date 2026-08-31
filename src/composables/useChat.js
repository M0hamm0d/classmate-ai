import { ref, computed } from 'vue'
import { supabase, isSupabaseConfigured } from '@/lib/supabase'
import { useAuthStore } from '@/stores/auth'

/**
 * Manages chat conversations for a specific lecture.
 * - Create/list/delete conversations
 * - Send messages and receive AI responses
 * - Load conversation history
 */
export function useChat(lectureId) {
  const auth = useAuthStore()

  const conversations = ref([])
  const activeConversation = ref(null)
  const messages = ref([])
  const loading = ref(false)
  const sending = ref(false)
  const error = ref(null)
  const explanationMode = ref('simple')

  // ── Fetch conversations for this lecture ──
  async function fetchConversations() {
    if (!auth.userId || !lectureId) return
    if (!isSupabaseConfigured()) return

    loading.value = true
    error.value = null

    try {
      const { data, error: fetchErr } = await supabase
        .from('conversations')
        .select('id, title, created_at, updated_at')
        .eq('lecture_id', lectureId)
        .eq('user_id', auth.userId)
        .order('updated_at', { ascending: false })

      if (fetchErr) throw fetchErr
      conversations.value = data ?? []
    } catch (err) {
      console.error('Fetch conversations error:', err)
      error.value = err.message ?? 'Failed to load conversations'
    } finally {
      loading.value = false
    }
  }

  // ── Create a new conversation ──
  async function createConversation() {
    if (!auth.userId || !lectureId) return null
    if (!isSupabaseConfigured()) return null

    try {
      const { data, error: createErr } = await supabase
        .from('conversations')
        .insert({
          lecture_id: lectureId,
          user_id: auth.userId,
          title: 'New conversation',
        })
        .select('id, title, created_at')
        .single()

      if (createErr) throw createErr

      conversations.value.unshift(data)
      activeConversation.value = data
      messages.value = []

      return data
    } catch (err) {
      console.error('Create conversation error:', err)
      error.value = err.message ?? 'Failed to create conversation'
      return null
    }
  }

  // ── Select and load a conversation ──
  async function selectConversation(conversation) {
    activeConversation.value = conversation
    await fetchMessages(conversation.id)
  }

  // ── Fetch messages for a conversation ──
  async function fetchMessages(conversationId) {
    if (!auth.userId || !conversationId) return

    try {
      const { data, error: fetchErr } = await supabase
        .from('messages')
        .select('id, role, content, sources, created_at')
        .eq('conversation_id', conversationId)
        .eq('user_id', auth.userId)
        .order('created_at', { ascending: true })

      if (fetchErr) throw fetchErr
      messages.value = data ?? []
    } catch (err) {
      console.error('Fetch messages error:', err)
      error.value = err.message ?? 'Failed to load messages'
    }
  }

  // ── Send a message ──
  async function sendMessage(text) {
    if (!auth.userId || !lectureId) return
    if (!isSupabaseConfigured()) {
      error.value = 'Supabase is not configured.'
      return
    }
    if (!text?.trim()) return

    // Create conversation if none active
    if (!activeConversation.value) {
      const conv = await createConversation()
      if (!conv) return
    }

    const userMessage = {
      id: crypto.randomUUID(),
      role: 'user',
      content: text.trim(),
      created_at: new Date().toISOString(),
      _pending: true,
    }

    // Optimistic UI — show user message immediately
    messages.value.push(userMessage)
    sending.value = true
    error.value = null

    try {
      const { data, error: fnErr } = await supabase.functions.invoke('ask-lecture', {
        body: {
          conversation_id: activeConversation.value.id,
          message: text.trim(),
          explanation_mode: explanationMode.value,
        },
      })

      if (fnErr) throw fnErr
      if (data?.error) throw new Error(data.error)

      // Add assistant response
      const assistantMessage = {
        id: crypto.randomUUID(),
        role: 'assistant',
        content: data.reply,
        sources: [],
        created_at: new Date().toISOString(),
      }

      messages.value.push(assistantMessage)

      // Update conversation in list (move to top)
      const idx = conversations.value.findIndex((c) => c.id === activeConversation.value.id)
      if (idx >= 0) {
        conversations.value[idx].updated_at = new Date().toISOString()
        // Sort: most recently updated first
        conversations.value.sort((a, b) => new Date(b.updated_at) - new Date(a.updated_at))
      }
    } catch (err) {
      console.error('Send message error:', err)
      error.value = err.message ?? 'Failed to get response. Please try again.'

      // Remove the pending user message on error
      messages.value = messages.value.filter((m) => !m._pending)
    } finally {
      sending.value = false
    }
  }

  // ── Delete a conversation ──
  async function deleteConversation(conversationId) {
    if (!auth.userId) return

    try {
      const { error: delErr } = await supabase
        .from('conversations')
        .delete()
        .eq('id', conversationId)
        .eq('user_id', auth.userId)

      if (delErr) throw delErr

      conversations.value = conversations.value.filter((c) => c.id !== conversationId)

      if (activeConversation.value?.id === conversationId) {
        activeConversation.value = null
        messages.value = []
      }
    } catch (err) {
      console.error('Delete conversation error:', err)
      error.value = err.message ?? 'Failed to delete conversation'
    }
  }

  // ── Computed ──
  const hasConversations = computed(() => conversations.value.length > 0)
  const hasMessages = computed(() => messages.value.length > 0)
  const isActive = computed(() => !!activeConversation.value)

  const explanationModes = [
    { value: 'simple', label: 'Simple', description: 'Beginner-friendly explanation' },
    { value: 'stepByStep', label: 'Step-by-step', description: 'Numbered, methodical breakdown' },
    { value: 'example', label: 'Example', description: 'Concrete, practical illustration' },
    { value: 'university', label: 'University', description: 'Academic-level explanation' },
  ]

  return {
    // Data
    conversations,
    activeConversation,
    messages,
    loading,
    sending,
    error,
    explanationMode,
    explanationModes,

    // Computed
    hasConversations,
    hasMessages,
    isActive,

    // Actions
    fetchConversations,
    createConversation,
    selectConversation,
    sendMessage,
    deleteConversation,
  }
}
