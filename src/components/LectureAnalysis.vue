<script setup>
/**
 * LectureAnalysis — Renders the structured AI analysis output.
 * Clearly distinguishes "From Your Lecture" vs "AI Explanation" content.
 */
defineProps({
  overview: { type: String, default: '' },
  mainTopics: { type: Array, default: () => [] },
  keyTakeaways: { type: Array, default: () => [] },
  definitions: { type: Array, default: () => [] },
  concepts: { type: Array, default: () => [] },
  examples: { type: Array, default: () => [] },
  processes: { type: Array, default: () => [] },
  formulas: { type: Array, default: () => [] },
  distinctions: { type: Array, default: () => [] },
  lecturerEmphasis: { type: Array, default: () => [] },
})

function sourceLabel(source) {
  return source === 'ai' ? 'AI Explanation' : 'From Your Lecture'
}

function sourceClass(source) {
  return source === 'ai' ? 'source--ai' : 'source--lecture'
}
</script>

<template>
  <div class="analysis">
    <!-- ── Overview ── -->
    <section v-if="overview" class="analysis__section">
      <h3 class="analysis__heading">Overview</h3>
      <p class="analysis__overview">{{ overview }}</p>
    </section>

    <!-- ── Main Topics ── -->
    <section v-if="mainTopics.length" class="analysis__section">
      <h3 class="analysis__heading">Main Topics</h3>
      <div class="analysis__topic-list">
        <span v-for="(topic, i) in mainTopics" :key="i" class="topic-chip">
          {{ topic }}
        </span>
      </div>
    </section>

    <!-- ── Key Takeaways ── -->
    <section v-if="keyTakeaways.length" class="analysis__section">
      <h3 class="analysis__heading">Key Takeaways</h3>
      <ul class="analysis__list analysis__list--takeaways">
        <li v-for="(item, i) in keyTakeaways" :key="i" class="analysis__list-item">
          {{ item }}
        </li>
      </ul>
    </section>

    <!-- ── Definitions ── -->
    <section v-if="definitions.length" class="analysis__section">
      <h3 class="analysis__heading">Definitions</h3>
      <div class="definition-list">
        <div v-for="(def, i) in definitions" :key="i" class="definition-card">
          <div class="definition-card__term">{{ def.term }}</div>
          <div class="definition-card__definition">{{ def.definition }}</div>
          <div v-if="def.context" class="definition-card__context">
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
              <circle cx="7" cy="7" r="5.5" stroke="currentColor" stroke-width="1.2" />
              <path
                d="M7 4.5v3M7 9.5h.01"
                stroke="currentColor"
                stroke-width="1.2"
                stroke-linecap="round"
              />
            </svg>
            {{ def.context }}
          </div>
        </div>
      </div>
    </section>

    <!-- ── Concepts ── -->
    <section v-if="concepts.length" class="analysis__section">
      <h3 class="analysis__heading">Concepts</h3>
      <div class="concept-list">
        <div v-for="(concept, i) in concepts" :key="i" class="concept-card">
          <div class="concept-card__header">
            <span class="concept-card__name">{{ concept.name }}</span>
            <span :class="['source-badge', sourceClass(concept.source)]">
              {{ sourceLabel(concept.source) }}
            </span>
          </div>
          <p class="concept-card__explanation">{{ concept.explanation }}</p>
        </div>
      </div>
    </section>

    <!-- ── Examples ── -->
    <section v-if="examples.length" class="analysis__section">
      <h3 class="analysis__heading">Examples</h3>
      <div class="example-list">
        <div v-for="(ex, i) in examples" :key="i" class="example-card">
          <div class="example-card__header">
            <span class="example-card__title">{{ ex.title }}</span>
            <span :class="['source-badge', sourceClass(ex.source)]">
              {{ sourceLabel(ex.source) }}
            </span>
          </div>
          <p class="example-card__description">{{ ex.description }}</p>
        </div>
      </div>
    </section>

    <!-- ── Processes ── -->
    <section v-if="processes.length" class="analysis__section">
      <h3 class="analysis__heading">Processes</h3>
      <div class="process-list">
        <div v-for="(proc, i) in processes" :key="i" class="process-card">
          <h4 class="process-card__title">{{ proc.title }}</h4>
          <ol class="process-card__steps">
            <li v-for="(step, j) in proc.steps" :key="j" class="process-card__step">
              {{ step }}
            </li>
          </ol>
        </div>
      </div>
    </section>

    <!-- ── Formulas ── -->
    <section v-if="formulas.length" class="analysis__section">
      <h3 class="analysis__heading">Formulas</h3>
      <div class="formula-list">
        <div v-for="(f, i) in formulas" :key="i" class="formula-card">
          <div class="formula-card__name">{{ f.name }}</div>
          <div class="formula-card__formula">
            <code>{{ f.formula }}</code>
          </div>
          <div v-if="f.context" class="formula-card__context">{{ f.context }}</div>
        </div>
      </div>
    </section>

    <!-- ── Important Distinctions ── -->
    <section v-if="distinctions.length" class="analysis__section">
      <h3 class="analysis__heading">Important Distinctions</h3>
      <div class="distinction-list">
        <div v-for="(d, i) in distinctions" :key="i" class="distinction-card">
          <div class="distinction-card__title">{{ d.title }}</div>
          <p class="distinction-card__description">{{ d.description }}</p>
        </div>
      </div>
    </section>

    <!-- ── Lecturer Emphasis ── -->
    <section v-if="lecturerEmphasis.length" class="analysis__section">
      <h3 class="analysis__heading">Lecturer Emphasis</h3>
      <div class="emphasis-list">
        <div v-for="(e, i) in lecturerEmphasis" :key="i" class="emphasis-card">
          <div class="emphasis-card__point">{{ e.point }}</div>
          <div v-if="e.reason" class="emphasis-card__reason">{{ e.reason }}</div>
        </div>
      </div>
    </section>
  </div>
</template>

<style scoped>
.analysis {
  display: flex;
  flex-direction: column;
  gap: var(--space-8);
}

.analysis__section {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}

.analysis__heading {
  font-size: var(--font-size-base);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text);
  letter-spacing: var(--letter-spacing-tight);
  margin: 0;
}

.analysis__overview {
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
  line-height: var(--line-height-relaxed);
  margin: 0;
}

/* ── Topic chips ── */
.analysis__topic-list {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
}

.topic-chip {
  display: inline-flex;
  align-items: center;
  padding: var(--space-1) var(--space-3);
  background-color: var(--color-primary-light);
  color: var(--color-primary);
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-medium);
  border-radius: var(--radius-full);
}

/* ── Takeaway list ── */
.analysis__list {
  margin: 0;
  padding-left: 0;
  list-style: none;
}

.analysis__list--takeaways {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}

.analysis__list-item {
  position: relative;
  padding-left: var(--space-5);
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
  line-height: var(--line-height-relaxed);
}

.analysis__list-item::before {
  content: '';
  position: absolute;
  left: 0;
  top: 8px;
  width: 6px;
  height: 6px;
  border-radius: var(--radius-full);
  background-color: var(--color-success);
}

/* ── Source badges ── */
.source-badge {
  display: inline-flex;
  align-items: center;
  padding: 1px var(--space-2);
  font-size: var(--font-size-2xs);
  font-weight: var(--font-weight-medium);
  border-radius: var(--radius-sm);
  white-space: nowrap;
}

.source--lecture {
  background-color: var(--color-bg-subtle);
  color: var(--color-text-tertiary);
}

.source--ai {
  background-color: #f0f0ff;
  color: #6366f1;
}

/* ── Definition cards ── */
.definition-list {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}

.definition-card {
  padding: var(--space-4);
  background-color: var(--color-bg-subtle);
  border-radius: var(--radius-md);
  border-left: 3px solid var(--color-primary);
}

.definition-card__term {
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text);
  margin-bottom: var(--space-1);
}

.definition-card__definition {
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
  line-height: var(--line-height-relaxed);
}

.definition-card__context {
  display: flex;
  align-items: flex-start;
  gap: var(--space-1);
  margin-top: var(--space-2);
  font-size: var(--font-size-xs);
  color: var(--color-text-tertiary);
  line-height: var(--line-height-relaxed);
}

/* ── Concept cards ── */
.concept-list {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}

.concept-card {
  padding: var(--space-4);
  background-color: var(--color-bg-subtle);
  border-radius: var(--radius-md);
}

.concept-card__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2);
  margin-bottom: var(--space-2);
}

.concept-card__name {
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text);
}

.concept-card__explanation {
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
  line-height: var(--line-height-relaxed);
  margin: 0;
}

/* ── Example cards ── */
.example-list {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}

.example-card {
  padding: var(--space-4);
  background-color: var(--color-bg-subtle);
  border-radius: var(--radius-md);
}

.example-card__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2);
  margin-bottom: var(--space-2);
}

.example-card__title {
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text);
}

.example-card__description {
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
  line-height: var(--line-height-relaxed);
  margin: 0;
}

/* ── Process cards ── */
.process-list {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.process-card {
  padding: var(--space-4);
  background-color: var(--color-bg-subtle);
  border-radius: var(--radius-md);
}

.process-card__title {
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text);
  margin: 0 0 var(--space-3) 0;
}

.process-card__steps {
  margin: 0;
  padding-left: var(--space-5);
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}

.process-card__step {
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
  line-height: var(--line-height-relaxed);
}

/* ── Formula cards ── */
.formula-list {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}

.formula-card {
  padding: var(--space-4);
  background-color: var(--color-bg-subtle);
  border-radius: var(--radius-md);
}

.formula-card__name {
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-medium);
  color: var(--color-text-tertiary);
  text-transform: uppercase;
  letter-spacing: var(--letter-spacing-wide);
  margin-bottom: var(--space-2);
}

.formula-card__formula {
  font-family: var(--font-family-mono);
  font-size: var(--font-size-md);
  color: var(--color-text);
  padding: var(--space-3) var(--space-4);
  background-color: var(--color-bg-white);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  overflow-x: auto;
}

.formula-card__formula code {
  font-family: inherit;
}

.formula-card__context {
  margin-top: var(--space-2);
  font-size: var(--font-size-xs);
  color: var(--color-text-tertiary);
}

/* ── Distinction cards ── */
.distinction-list {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}

.distinction-card {
  padding: var(--space-4);
  background-color: var(--color-bg-subtle);
  border-radius: var(--radius-md);
}

.distinction-card__title {
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text);
  margin-bottom: var(--space-1);
}

.distinction-card__description {
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
  line-height: var(--line-height-relaxed);
  margin: 0;
}

/* ── Emphasis cards ── */
.emphasis-list {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}

.emphasis-card {
  padding: var(--space-4);
  background-color: var(--color-warning-subtle);
  border-radius: var(--radius-md);
  border-left: 3px solid var(--color-warning);
}

.emphasis-card__point {
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-medium);
  color: var(--color-text);
  margin-bottom: var(--space-1);
}

.emphasis-card__reason {
  font-size: var(--font-size-xs);
  color: var(--color-text-tertiary);
}

/* ── Responsive ── */
@media (max-width: 640px) {
  .concept-card__header,
  .example-card__header {
    flex-direction: column;
    align-items: flex-start;
    gap: var(--space-1);
  }
}
</style>
