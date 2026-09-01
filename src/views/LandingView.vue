<script setup>
import { ref, onMounted, onBeforeUnmount } from 'vue'
import { RouterLink } from 'vue-router'

// ── Mobile menu ──
const mobileMenuOpen = ref(false)
function toggleMobileMenu() {
  mobileMenuOpen.value = !mobileMenuOpen.value
}
function closeMobileMenu() {
  mobileMenuOpen.value = false
}

// ── Scroll-based entrance animations ──
const observerTargets = ref([])

onMounted(() => {
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('animate-in')
          observer.unobserve(entry.target)
        }
      })
    },
    { threshold: 0.1, rootMargin: '0px 0px -40px 0px' },
  )

  document.querySelectorAll('.animate-on-scroll').forEach((el) => {
    observer.observe(el)
  })

  onBeforeUnmount(() => observer.disconnect())
})
</script>

<template>
  <div class="landing">
    <!-- ═══════════════════════════════════════
         NAVIGATION
         ═══════════════════════════════════════ -->
    <nav class="nav" aria-label="Main navigation">
      <div class="nav__inner">
        <!-- Logo -->
        <RouterLink to="/" class="nav__brand">
          <svg width="28" height="28" viewBox="0 0 28 28" fill="none" aria-hidden="true">
            <rect width="28" height="28" rx="8" fill="#2563eb" />
            <path
              d="M8 14.5L12 18.5L20 10.5"
              stroke="white"
              stroke-width="2.5"
              stroke-linecap="round"
              stroke-linejoin="round"
            />
          </svg>
          <span class="nav__brand-text">ClassMate</span>
        </RouterLink>

        <!-- Desktop nav -->
        <div class="nav__links">
          <a href="#features" class="nav__link">Features</a>
          <a href="#how-it-works" class="nav__link">How It Works</a>
          <a href="#study-tools" class="nav__link">Study Tools</a>
        </div>

        <!-- Desktop actions -->
        <div class="nav__actions">
          <RouterLink to="/login" class="nav__link nav__link--action">Sign In</RouterLink>
          <RouterLink to="/sign-up" class="nav__cta">Get Started</RouterLink>
        </div>

        <!-- Mobile menu button -->
        <button
          class="nav__mobile-toggle"
          :aria-expanded="mobileMenuOpen"
          aria-controls="mobile-menu"
          aria-label="Toggle navigation menu"
          @click="toggleMobileMenu"
        >
          <svg v-if="!mobileMenuOpen" width="22" height="22" viewBox="0 0 22 22" fill="none">
            <path d="M3 6h16M3 11h16M3 16h16" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" />
          </svg>
          <svg v-else width="22" height="22" viewBox="0 0 22 22" fill="none">
            <path d="M6 6l10 10M16 6L6 16" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" />
          </svg>
        </button>
      </div>

      <!-- Mobile menu -->
      <div id="mobile-menu" class="nav__mobile" :class="{ 'nav__mobile--open': mobileMenuOpen }">
        <div class="nav__mobile-inner">
          <a href="#features" class="nav__mobile-link" @click="closeMobileMenu">Features</a>
          <a href="#how-it-works" class="nav__mobile-link" @click="closeMobileMenu">How It Works</a>
          <a href="#study-tools" class="nav__mobile-link" @click="closeMobileMenu">Study Tools</a>
          <div class="nav__mobile-divider" />
          <RouterLink to="/login" class="nav__mobile-link" @click="closeMobileMenu">Sign In</RouterLink>
          <RouterLink to="/sign-up" class="nav__cta nav__cta--mobile" @click="closeMobileMenu">
            Get Started
          </RouterLink>
        </div>
      </div>
    </nav>

    <!-- ═══════════════════════════════════════
         HERO
         ═══════════════════════════════════════ -->
    <section class="hero">
      <div class="hero__inner">
        <div class="hero__content">
          <h1 class="hero__title">Focus on your lecture.<br />We'll help you remember&nbsp;it.</h1>
          <p class="hero__desc">
            ClassMate captures what happens in class and turns your lectures into clear notes,
            summaries, study materials, and practice — so you can spend less time trying to keep
            up and more time actually learning.
          </p>
          <div class="hero__ctas">
            <RouterLink to="/sign-up" class="hero__cta-primary">Start Learning Free</RouterLink>
            <a href="#how-it-works" class="hero__cta-secondary">See How It Works</a>
          </div>
        </div>

        <!-- Product visualization -->
        <div class="hero__visual animate-on-scroll">
          <div class="mockup">
            <div class="mockup__chrome">
              <div class="mockup__dots">
                <span /><span /><span />
              </div>
              <span class="mockup__title">EEE 204 — Circuit Analysis · Lecture 7</span>
            </div>
            <div class="mockup__body">
              <!-- Status bar -->
              <div class="mockup__status">
                <span class="mockup__status-dot" />
                <span class="mockup__status-text">Processing complete</span>
                <span class="mockup__badge">Ready</span>
              </div>

              <!-- Tab bar -->
              <div class="mockup__tabs">
                <span class="mockup__tab mockup__tab--active">Overview</span>
                <span class="mockup__tab">Transcript</span>
                <span class="mockup__tab">AI Notes</span>
                <span class="mockup__tab">Flashcards</span>
              </div>

              <!-- Content -->
              <div class="mockup__content">
                <div class="mockup__section">
                  <div class="mockup__label">Lecture Summary</div>
                  <div class="mockup__line mockup__line--long" />
                  <div class="mockup__line mockup__line--medium" />
                  <div class="mockup__line mockup__line--long" />
                </div>
                <div class="mockup__section">
                  <div class="mockup__label">Key Takeaways</div>
                  <div class="mockup__bullet" />
                  <div class="mockup__bullet" />
                  <div class="mockup__bullet" />
                </div>
                <div class="mockup__section">
                  <div class="mockup__label">Definitions</div>
                  <div class="mockup__card-row">
                    <div class="mockup__mini-card">
                      <div class="mockup__line mockup__line--short" />
                      <div class="mockup__line mockup__line--full" />
                    </div>
                    <div class="mockup__mini-card">
                      <div class="mockup__line mockup__line--short" />
                      <div class="mockup__line mockup__line--full" />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- ═══════════════════════════════════════
         PROBLEM
         ═══════════════════════════════════════ -->
    <section class="section problem">
      <div class="section__inner">
        <div class="section__header animate-on-scroll">
          <h2 class="section__title">Trying to listen and take notes at the same time?</h2>
          <p class="section__subtitle">Lectures move quickly. Your notes don't always keep up.</p>
        </div>

        <div class="problem__grid animate-on-scroll">
          <div class="problem__item">
            <div class="problem__number">01</div>
            <h3 class="problem__label">Listen</h3>
            <p class="problem__desc">Trying to understand what your lecturer is saying.</p>
          </div>
          <div class="problem__divider" />
          <div class="problem__item">
            <div class="problem__number">02</div>
            <h3 class="problem__label">Write</h3>
            <p class="problem__desc">Trying to capture everything before the lecturer moves on.</p>
          </div>
          <div class="problem__divider" />
          <div class="problem__item">
            <div class="problem__number">03</div>
            <h3 class="problem__label">Keep Up</h3>
            <p class="problem__desc">Trying not to lose the explanation while copying notes.</p>
          </div>
        </div>

        <p class="problem__cta animate-on-scroll">
          <strong>ClassMate helps take the pressure off.</strong>
        </p>
      </div>
    </section>

    <!-- ═══════════════════════════════════════
         HOW IT WORKS
         ═══════════════════════════════════════ -->
    <section id="how-it-works" class="section how">
      <div class="section__inner">
        <div class="section__header animate-on-scroll">
          <h2 class="section__title">From lecture to study material in minutes.</h2>
        </div>

        <div class="how__steps animate-on-scroll">
          <div class="how__step">
            <div class="how__step-num">01</div>
            <h3 class="how__step-title">Record</h3>
            <p class="how__step-desc">Start recording when your lecture begins and focus on the class.</p>
          </div>

          <div class="how__connector" aria-hidden="true">
            <svg width="40" height="2" viewBox="0 0 40 2" fill="none">
              <line x1="0" y1="1" x2="40" y2="1" stroke="currentColor" stroke-width="1.5" stroke-dasharray="4 4" />
            </svg>
          </div>

          <div class="how__step">
            <div class="how__step-num">02</div>
            <h3 class="how__step-title">Understand</h3>
            <p class="how__step-desc">ClassMate turns your lecture into a transcript, summary, and structured notes.</p>
          </div>

          <div class="how__connector" aria-hidden="true">
            <svg width="40" height="2" viewBox="0 0 40 2" fill="none">
              <line x1="0" y1="1" x2="40" y2="1" stroke="currentColor" stroke-width="1.5" stroke-dasharray="4 4" />
            </svg>
          </div>

          <div class="how__step">
            <div class="how__step-num">03</div>
            <h3 class="how__step-title">Study</h3>
            <p class="how__step-desc">Review, ask questions, create flashcards, take quizzes, and prepare for exams.</p>
          </div>
        </div>
      </div>
    </section>

    <!-- ═══════════════════════════════════════
         FEATURES
         ═══════════════════════════════════════ -->
    <section id="features" class="section features">
      <div class="section__inner">
        <div class="section__header animate-on-scroll">
          <h2 class="section__title">More than a lecture recorder.</h2>
          <p class="section__subtitle">
            ClassMate turns the content you learn in class into a complete study experience.
          </p>
        </div>

        <div class="features__grid animate-on-scroll">
          <div class="features__card">
            <div class="features__icon">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
                <rect x="3" y="3" width="18" height="18" rx="2" />
                <path d="M7 8h10M7 12h10M7 16h6" />
              </svg>
            </div>
            <h3 class="features__card-title">AI Lecture Notes</h3>
            <p class="features__card-desc">Turn your lecture into structured, readable notes.</p>
          </div>

          <div class="features__card">
            <div class="features__icon">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
                <circle cx="12" cy="12" r="9" />
                <path d="M9.5 9.5a2.5 2.5 0 013.5 0c0 1.5-3.5 2-3.5 3.5" />
                <circle cx="12" cy="16" r="0.5" fill="currentColor" />
              </svg>
            </div>
            <h3 class="features__card-title">Ask Your Lecture</h3>
            <p class="features__card-desc">Ask questions and get answers using the content from your lecture.</p>
          </div>

          <div class="features__card">
            <div class="features__icon">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
                <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83" />
              </svg>
            </div>
            <h3 class="features__card-title">Explain This</h3>
            <p class="features__card-desc">
              Confused by a concept? Get a simpler explanation without leaving your lecture.
            </p>
          </div>

          <div class="features__card">
            <div class="features__icon">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
                <rect x="2" y="4" width="20" height="16" rx="2" />
                <path d="M12 4v16" />
              </svg>
            </div>
            <h3 class="features__card-title">Flashcards</h3>
            <p class="features__card-desc">Turn important concepts into flashcards for revision.</p>
          </div>

          <div class="features__card">
            <div class="features__icon">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
                <path d="M9 11l3 3L22 4" />
                <path d="M21 12v7a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2h11" />
              </svg>
            </div>
            <h3 class="features__card-title">Quizzes</h3>
            <p class="features__card-desc">Test yourself using questions generated from your learning materials.</p>
          </div>

          <div class="features__card">
            <div class="features__icon">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
                <path d="M22 12h-4l-3 9L9 3l-3 9H2" />
              </svg>
            </div>
            <h3 class="features__card-title">Study Insights</h3>
            <p class="features__card-desc">
              See what you have learned and identify topics that may need more attention.
            </p>
          </div>
        </div>
      </div>
    </section>

    <!-- ═══════════════════════════════════════
         SIGNATURE PRODUCT SECTION
         ═══════════════════════════════════════ -->
    <section class="section transformation">
      <div class="section__inner">
        <div class="section__header animate-on-scroll">
          <h2 class="section__title">One lecture. An entire study&nbsp;pack.</h2>
          <p class="section__subtitle">
            Instead of leaving class with scattered notes and unanswered questions, ClassMate
            helps turn one lecture into materials you can actually study from.
          </p>
        </div>

        <div class="transformation__flow animate-on-scroll">
          <div class="transformation__item transformation__item--start">
            <div class="transformation__icon transformation__icon--primary">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
                <circle cx="12" cy="12" r="6" />
                <path d="M12 6v6l4 2" />
              </svg>
            </div>
            <span class="transformation__label">Lecture Recording</span>
          </div>

          <div class="transformation__arrow" aria-hidden="true">
            <svg width="20" height="24" viewBox="0 0 20 24" fill="none">
              <path d="M10 0v20M4 14l6 6 6-6" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" />
            </svg>
          </div>

          <div class="transformation__item">
            <div class="transformation__icon">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
                <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" />
                <path d="M14 2v6h6M16 13H8M16 17H8M10 9H8" />
              </svg>
            </div>
            <span class="transformation__label">Transcript</span>
          </div>

          <div class="transformation__arrow" aria-hidden="true">
            <svg width="20" height="24" viewBox="0 0 20 24" fill="none">
              <path d="M10 0v20M4 14l6 6 6-6" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" />
            </svg>
          </div>

          <div class="transformation__item">
            <div class="transformation__icon">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
                <path d="M2 3h6a4 4 0 014 4v14a3 3 0 00-3-3H2z" />
                <path d="M22 3h-6a4 4 0 00-4 4v14a3 3 0 013-3h7z" />
              </svg>
            </div>
            <span class="transformation__label">Summary</span>
          </div>

          <div class="transformation__arrow" aria-hidden="true">
            <svg width="20" height="24" viewBox="0 0 20 24" fill="none">
              <path d="M10 0v20M4 14l6 6 6-6" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" />
            </svg>
          </div>

          <div class="transformation__item">
            <div class="transformation__icon">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
                <rect x="3" y="3" width="18" height="18" rx="2" />
                <path d="M7 8h10M7 12h10M7 16h6" />
              </svg>
            </div>
            <span class="transformation__label">Structured Notes</span>
          </div>

          <div class="transformation__arrow" aria-hidden="true">
            <svg width="20" height="24" viewBox="0 0 20 24" fill="none">
              <path d="M10 0v20M4 14l6 6 6-6" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" />
            </svg>
          </div>

          <div class="transformation__item">
            <div class="transformation__icon transformation__icon--success">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
                <path d="M22 11.08V12a10 10 0 11-5.93-9.14" />
                <path d="M22 4L12 14.01l-3-3" />
              </svg>
            </div>
            <span class="transformation__label">Flashcards + Quiz</span>
          </div>

          <div class="transformation__arrow transformation__arrow--desktop" aria-hidden="true">
            <svg width="20" height="24" viewBox="0 0 20 24" fill="none">
              <path d="M10 0v20M4 14l6 6 6-6" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" />
            </svg>
          </div>

          <div class="transformation__item transformation__item--end">
            <div class="transformation__icon transformation__icon--accent">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
                <path d="M4 19.5A2.5 2.5 0 016.5 17H20" />
                <path d="M6.5 2H20v20H6.5A2.5 2.5 0 014 19.5v-15A2.5 2.5 0 016.5 2z" />
                <path d="M9 10l2 2 4-4" />
              </svg>
            </div>
            <span class="transformation__label">Ready to Revise</span>
          </div>
        </div>
      </div>
    </section>

    <!-- ═══════════════════════════════════════
         LEARNING, TOGETHER
         ═══════════════════════════════════════ -->
    <section class="section organize">
      <div class="section__inner">
        <div class="section__header animate-on-scroll">
          <h2 class="section__title">Everything you learn, in one place.</h2>
          <p class="section__subtitle">
            Organize your learning by course and keep all your materials together.
          </p>
        </div>

        <div class="organize__content animate-on-scroll">
          <div class="organize__list">
            <div class="organize__item">
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><circle cx="8" cy="8" r="3" /><path d="M8 5v6M5 8h6" /></svg>
              <span>Lectures</span>
            </div>
            <div class="organize__item">
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><circle cx="8" cy="8" r="3" /><path d="M8 5v6M5 8h6" /></svg>
              <span>Transcripts</span>
            </div>
            <div class="organize__item">
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><circle cx="8" cy="8" r="3" /><path d="M8 5v6M5 8h6" /></svg>
              <span>AI Notes</span>
            </div>
            <div class="organize__item">
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><circle cx="8" cy="8" r="3" /><path d="M8 5v6M5 8h6" /></svg>
              <span>Personal Notes</span>
            </div>
            <div class="organize__item">
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><circle cx="8" cy="8" r="3" /><path d="M8 5v6M5 8h6" /></svg>
              <span>Uploaded Materials</span>
            </div>
            <div class="organize__item">
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><circle cx="8" cy="8" r="3" /><path d="M8 5v6M5 8h6" /></svg>
              <span>Flashcards</span>
            </div>
            <div class="organize__item">
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><circle cx="8" cy="8" r="3" /><path d="M8 5v6M5 8h6" /></svg>
              <span>Quizzes</span>
            </div>
            <div class="organize__item">
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><circle cx="8" cy="8" r="3" /><path d="M8 5v6M5 8h6" /></svg>
              <span>Practice Questions</span>
            </div>
          </div>

          <div class="organize__visual">
            <div class="organize__course-card">
              <div class="organize__course-header">
                <span class="organize__course-code">EEE 204</span>
                <span class="organize__course-name">Circuit Analysis</span>
              </div>
              <div class="organize__course-items">
                <div class="organize__course-item">
                  <span class="organize__course-item-icon">🎙️</span>
                  <span>7 Lectures</span>
                </div>
                <div class="organize__course-item">
                  <span class="organize__course-item-icon">📝</span>
                  <span>5 AI Notes</span>
                </div>
                <div class="organize__course-item">
                  <span class="organize__course-item-icon">🃏</span>
                  <span>42 Flashcards</span>
                </div>
                <div class="organize__course-item">
                  <span class="organize__course-item-icon">❓</span>
                  <span>3 Quizzes</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- ═══════════════════════════════════════
         TRUST / PHILOSOPHY
         ═══════════════════════════════════════ -->
    <section class="section trust">
      <div class="section__inner">
        <div class="trust__content animate-on-scroll">
          <h2 class="section__title">AI should support your learning, not replace&nbsp;it.</h2>
          <p class="trust__desc">
            ClassMate is designed to reduce the burden of note-taking and help you understand and
            revise what you learn. You still think, question, participate, and learn — ClassMate
            simply helps you keep everything organized.
          </p>
        </div>
      </div>
    </section>

    <!-- ═══════════════════════════════════════
         FINAL CTA
         ═══════════════════════════════════════ -->
    <section class="section cta">
      <div class="section__inner">
        <div class="cta__content animate-on-scroll">
          <h2 class="cta__title">Your next lecture can be easier.</h2>
          <p class="cta__desc">
            Focus on understanding. Let ClassMate help you capture, organize, and study what you
            learned.
          </p>
          <RouterLink to="/sign-up" class="cta__button">Get Started Free</RouterLink>
        </div>
      </div>
    </section>

    <!-- ═══════════════════════════════════════
         FOOTER
         ═══════════════════════════════════════ -->
    <footer class="footer">
      <div class="footer__inner">
        <div class="footer__brand">
          <RouterLink to="/" class="footer__logo">
            <svg width="24" height="24" viewBox="0 0 28 28" fill="none" aria-hidden="true">
              <rect width="28" height="28" rx="8" fill="#2563eb" />
              <path
                d="M8 14.5L12 18.5L20 10.5"
                stroke="white"
                stroke-width="2.5"
                stroke-linecap="round"
                stroke-linejoin="round"
              />
            </svg>
            <span>ClassMate</span>
          </RouterLink>
          <p class="footer__tagline">AI-powered learning for university students.</p>
        </div>

        <div class="footer__links">
          <div class="footer__col">
            <h4 class="footer__col-title">Product</h4>
            <a href="#features" class="footer__link">Features</a>
            <a href="#how-it-works" class="footer__link">How It Works</a>
            <a href="#study-tools" class="footer__link">Study Tools</a>
          </div>
          <div class="footer__col">
            <h4 class="footer__col-title">Account</h4>
            <RouterLink to="/login" class="footer__link">Sign In</RouterLink>
            <RouterLink to="/sign-up" class="footer__link">Get Started</RouterLink>
          </div>
          <div class="footer__col">
            <h4 class="footer__col-title">Legal</h4>
            <a href="#" class="footer__link">Privacy</a>
            <a href="#" class="footer__link">Terms</a>
          </div>
        </div>
      </div>

      <div class="footer__bottom">
        <p class="footer__copy">&copy; {{ new Date().getFullYear() }} ClassMate. All rights reserved.</p>
      </div>
    </footer>
  </div>
</template>

<style scoped>
/* ============================================
   LANDING PAGE — ALL STYLES
   ============================================ */

/* ── Animations ── */
.animate-on-scroll {
  opacity: 0;
  transform: translateY(20px);
  transition:
    opacity var(--duration-slower) var(--ease-out),
    transform var(--duration-slower) var(--ease-out);
}

.animate-on-scroll.animate-in {
  opacity: 1;
  transform: translateY(0);
}

/* ── Shared ── */
.landing {
  min-height: 100vh;
  overflow-x: hidden;
}

.section {
  padding: var(--space-20) var(--space-6);
}

.section__inner {
  max-width: 1080px;
  margin: 0 auto;
}

.section__header {
  text-align: center;
  margin-bottom: var(--space-12);
}

.section__title {
  font-size: var(--font-size-3xl);
  font-weight: var(--font-weight-bold);
  color: var(--color-text);
  letter-spacing: var(--letter-spacing-tight);
  margin-bottom: var(--space-4);
}

.section__subtitle {
  font-size: var(--font-size-lg);
  color: var(--color-text-secondary);
  max-width: 600px;
  margin: 0 auto;
  line-height: var(--line-height-relaxed);
}

/* ═══════════════════════════════════════
   NAVIGATION
   ═══════════════════════════════════════ */
.nav {
  position: sticky;
  top: 0;
  z-index: var(--z-sticky);
  background-color: rgba(255, 255, 255, 0.92);
  backdrop-filter: blur(12px);
  border-bottom: 1px solid var(--color-border-light);
}

.nav__inner {
  max-width: 1080px;
  margin: 0 auto;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: var(--space-3) var(--space-6);
  height: 64px;
}

.nav__brand {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  text-decoration: none;
  font-weight: var(--font-weight-semibold);
  font-size: var(--font-size-lg);
  color: var(--color-text);
}

.nav__links {
  display: flex;
  align-items: center;
  gap: var(--space-8);
}

.nav__link {
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-medium);
  color: var(--color-text-secondary);
  text-decoration: none;
  transition: color var(--duration-fast) ease;
}

.nav__link:hover {
  color: var(--color-text);
}

.nav__actions {
  display: flex;
  align-items: center;
  gap: var(--space-4);
}

.nav__link--action {
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-medium);
  color: var(--color-text-secondary);
  text-decoration: none;
}

.nav__link--action:hover {
  color: var(--color-text);
}

.nav__cta {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: var(--space-2) var(--space-4);
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-medium);
  color: var(--color-text-inverse);
  background-color: var(--color-primary);
  border-radius: var(--radius-md);
  text-decoration: none;
  transition: background-color var(--duration-fast) ease;
  min-height: var(--touch-target-md);
}

.nav__cta:hover {
  background-color: var(--color-primary-hover);
}

.nav__mobile-toggle {
  display: none;
  align-items: center;
  justify-content: center;
  width: var(--touch-target-md);
  height: var(--touch-target-md);
  background: none;
  border: none;
  color: var(--color-text);
  cursor: pointer;
  border-radius: var(--radius-md);
  transition: background-color var(--duration-fast) ease;
}

.nav__mobile-toggle:hover {
  background-color: var(--color-bg-subtle);
}

.nav__mobile {
  display: none;
}

.nav__mobile--open {
  display: block;
}

.nav__mobile-inner {
  padding: var(--space-4) var(--space-6);
  border-top: 1px solid var(--color-border-light);
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
}

.nav__mobile-link {
  display: flex;
  align-items: center;
  padding: var(--space-3) var(--space-2);
  font-size: var(--font-size-base);
  font-weight: var(--font-weight-medium);
  color: var(--color-text);
  text-decoration: none;
  border-radius: var(--radius-md);
  transition: background-color var(--duration-fast) ease;
}

.nav__mobile-link:hover {
  background-color: var(--color-bg-subtle);
}

.nav__mobile-divider {
  height: 1px;
  background-color: var(--color-border-light);
  margin: var(--space-2) 0;
}

.nav__cta--mobile {
  margin-top: var(--space-2);
  width: 100%;
  text-align: center;
}

/* ═══════════════════════════════════════
   HERO
   ═══════════════════════════════════════ */
.hero {
  padding: var(--space-20) var(--space-6) var(--space-16);
}

.hero__inner {
  max-width: 1080px;
  margin: 0 auto;
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: var(--space-16);
  align-items: center;
}

.hero__title {
  font-size: var(--font-size-4xl);
  font-weight: var(--font-weight-bold);
  line-height: var(--line-height-tight);
  letter-spacing: var(--letter-spacing-tight);
  color: var(--color-text);
  margin-bottom: var(--space-5);
}

.hero__desc {
  font-size: var(--font-size-lg);
  color: var(--color-text-secondary);
  line-height: var(--line-height-relaxed);
  margin-bottom: var(--space-8);
  max-width: 520px;
}

.hero__ctas {
  display: flex;
  align-items: center;
  gap: var(--space-4);
  flex-wrap: wrap;
}

.hero__cta-primary {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: var(--space-3) var(--space-6);
  font-size: var(--font-size-base);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-inverse);
  background-color: var(--color-primary);
  border-radius: var(--radius-md);
  text-decoration: none;
  transition: background-color var(--duration-fast) ease;
  min-height: var(--touch-target-lg);
}

.hero__cta-primary:hover {
  background-color: var(--color-primary-hover);
}

.hero__cta-secondary {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: var(--space-3) var(--space-6);
  font-size: var(--font-size-base);
  font-weight: var(--font-weight-medium);
  color: var(--color-text-secondary);
  background-color: transparent;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  text-decoration: none;
  transition: all var(--duration-fast) ease;
  min-height: var(--touch-target-lg);
}

.hero__cta-secondary:hover {
  border-color: var(--color-border-strong);
  color: var(--color-text);
  background-color: var(--color-bg-subtle);
}

/* ── Product Mockup ── */
.hero__visual {
  display: flex;
  justify-content: center;
}

.mockup {
  width: 100%;
  max-width: 520px;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  background-color: var(--color-bg-white);
  box-shadow: var(--shadow-lg);
  overflow: hidden;
}

.mockup__chrome {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  padding: var(--space-3) var(--space-4);
  background-color: var(--color-bg-subtle);
  border-bottom: 1px solid var(--color-border);
}

.mockup__dots {
  display: flex;
  gap: 6px;
}

.mockup__dots span {
  width: 10px;
  height: 10px;
  border-radius: var(--radius-full);
  background-color: var(--color-border-strong);
}

.mockup__title {
  font-size: var(--font-size-xs);
  color: var(--color-text-tertiary);
  font-weight: var(--font-weight-medium);
}

.mockup__body {
  padding: var(--space-4);
}

.mockup__status {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  margin-bottom: var(--space-3);
}

.mockup__status-dot {
  width: 8px;
  height: 8px;
  border-radius: var(--radius-full);
  background-color: var(--color-success);
}

.mockup__status-text {
  font-size: var(--font-size-xs);
  color: var(--color-text-secondary);
  font-weight: var(--font-weight-medium);
}

.mockup__badge {
  margin-left: auto;
  font-size: var(--font-size-2xs);
  font-weight: var(--font-weight-semibold);
  color: var(--color-success);
  background-color: var(--color-success-light);
  padding: 2px 8px;
  border-radius: var(--radius-full);
}

.mockup__tabs {
  display: flex;
  gap: var(--space-1);
  margin-bottom: var(--space-4);
  border-bottom: 1px solid var(--color-border);
  padding-bottom: var(--space-2);
}

.mockup__tab {
  font-size: var(--font-size-xs);
  padding: var(--space-1) var(--space-2);
  color: var(--color-text-tertiary);
  font-weight: var(--font-weight-medium);
}

.mockup__tab--active {
  color: var(--color-primary);
  border-bottom: 2px solid var(--color-primary);
}

.mockup__content {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.mockup__section {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}

.mockup__label {
  font-size: var(--font-size-2xs);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-tertiary);
  text-transform: uppercase;
  letter-spacing: 0.05em;
}

.mockup__line {
  height: 8px;
  border-radius: var(--radius-xs);
  background-color: var(--color-bg-subtle);
}

.mockup__line--long {
  width: 100%;
}

.mockup__line--medium {
  width: 75%;
}

.mockup__line--short {
  width: 40%;
}

.mockup__line--full {
  width: 100%;
  margin-top: var(--space-1);
}

.mockup__bullet {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  padding-left: var(--space-3);
}

.mockup__bullet::before {
  content: '';
  width: 4px;
  height: 4px;
  border-radius: var(--radius-full);
  background-color: var(--color-primary);
  flex-shrink: 0;
}

.mockup__bullet::after {
  content: '';
  flex: 1;
  height: 6px;
  border-radius: var(--radius-xs);
  background-color: var(--color-bg-subtle);
}

.mockup__card-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: var(--space-2);
}

.mockup__mini-card {
  padding: var(--space-2);
  border: 1px solid var(--color-border-light);
  border-radius: var(--radius-sm);
}

/* ═══════════════════════════════════════
   PROBLEM
   ═══════════════════════════════════════ */
.problem {
  background-color: var(--color-bg-white);
  border-top: 1px solid var(--color-border-light);
  border-bottom: 1px solid var(--color-border-light);
}

.problem__grid {
  display: grid;
  grid-template-columns: 1fr auto 1fr auto 1fr;
  gap: var(--space-8);
  align-items: start;
  margin-bottom: var(--space-10);
}

.problem__divider {
  width: 1px;
  height: 80px;
  background-color: var(--color-border);
  align-self: center;
}

.problem__number {
  font-size: var(--font-size-3xl);
  font-weight: var(--font-weight-bold);
  color: var(--color-bg-muted);
  line-height: 1;
  margin-bottom: var(--space-3);
}

.problem__label {
  font-size: var(--font-size-xl);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text);
  margin-bottom: var(--space-2);
}

.problem__desc {
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
  line-height: var(--line-height-relaxed);
}

.problem__cta {
  text-align: center;
  font-size: var(--font-size-lg);
  color: var(--color-text);
}

/* ═══════════════════════════════════════
   HOW IT WORKS
   ═══════════════════════════════════════ */
.how__steps {
  display: flex;
  align-items: flex-start;
  justify-content: center;
  gap: var(--space-6);
}

.how__step {
  flex: 1;
  max-width: 280px;
  text-align: center;
}

.how__step-num {
  font-size: var(--font-size-2xs);
  font-weight: var(--font-weight-bold);
  color: var(--color-primary);
  background-color: var(--color-primary-light);
  width: 32px;
  height: 32px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: var(--radius-full);
  margin-bottom: var(--space-4);
}

.how__step-title {
  font-size: var(--font-size-xl);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text);
  margin-bottom: var(--space-2);
}

.how__step-desc {
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
  line-height: var(--line-height-relaxed);
}

.how__connector {
  display: flex;
  align-items: center;
  padding-top: var(--space-10);
  color: var(--color-border-strong);
}

/* ═══════════════════════════════════════
   FEATURES
   ═══════════════════════════════════════ */
.features {
  background-color: var(--color-bg-white);
  border-top: 1px solid var(--color-border-light);
  border-bottom: 1px solid var(--color-border-light);
}

.features__grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: var(--space-6);
}

.features__card {
  padding: var(--space-6);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  transition: border-color var(--duration-fast) ease;
}

.features__card:hover {
  border-color: var(--color-border-strong);
}

.features__icon {
  width: 40px;
  height: 40px;
  display: flex;
  align-items: center;
  justify-content: center;
  background-color: var(--color-bg-subtle);
  border-radius: var(--radius-md);
  color: var(--color-primary);
  margin-bottom: var(--space-4);
}

.features__card-title {
  font-size: var(--font-size-base);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text);
  margin-bottom: var(--space-2);
}

.features__card-desc {
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
  line-height: var(--line-height-relaxed);
}

/* ═══════════════════════════════════════
   TRANSFORMATION
   ═══════════════════════════════════════ */
.transformation__flow {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--space-2);
}

.transformation__item {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  padding: var(--space-3) var(--space-5);
  background-color: var(--color-bg-white);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  width: 100%;
  max-width: 320px;
  transition: border-color var(--duration-fast) ease;
}

.transformation__item:hover {
  border-color: var(--color-border-strong);
}

.transformation__icon {
  width: 36px;
  height: 36px;
  display: flex;
  align-items: center;
  justify-content: center;
  background-color: var(--color-bg-subtle);
  border-radius: var(--radius-md);
  color: var(--color-text-secondary);
  flex-shrink: 0;
}

.transformation__icon--primary {
  background-color: var(--color-primary-light);
  color: var(--color-primary);
}

.transformation__icon--success {
  background-color: var(--color-success-light);
  color: var(--color-success);
}

.transformation__icon--accent {
  background-color: var(--color-primary-subtle);
  color: var(--color-primary);
}

.transformation__label {
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-medium);
  color: var(--color-text);
}

.transformation__arrow {
  color: var(--color-border-strong);
  display: flex;
  justify-content: center;
}

.transformation__arrow--desktop {
  display: none;
}

/* ═══════════════════════════════════════
   ORGANIZE
   ═══════════════════════════════════════ */
.organize__content {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: var(--space-12);
  align-items: center;
}

.organize__list {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}

.organize__item {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  font-size: var(--font-size-base);
  color: var(--color-text);
  font-weight: var(--font-weight-medium);
  padding: var(--space-2) 0;
}

.organize__item svg {
  color: var(--color-primary);
  flex-shrink: 0;
}

.organize__visual {
  display: flex;
  justify-content: center;
}

.organize__course-card {
  width: 100%;
  max-width: 360px;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  background-color: var(--color-bg-white);
  box-shadow: var(--shadow-md);
  overflow: hidden;
}

.organize__course-header {
  padding: var(--space-4) var(--space-5);
  border-bottom: 1px solid var(--color-border-light);
}

.organize__course-code {
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-semibold);
  color: var(--color-primary);
  margin-right: var(--space-2);
}

.organize__course-name {
  font-size: var(--font-size-base);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text);
}

.organize__course-items {
  padding: var(--space-3) var(--space-5);
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}

.organize__course-item {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
}

.organize__course-item-icon {
  font-size: var(--font-size-base);
}

/* ═══════════════════════════════════════
   TRUST
   ═══════════════════════════════════════ */
.trust {
  background-color: var(--color-bg-white);
  border-top: 1px solid var(--color-border-light);
  border-bottom: 1px solid var(--color-border-light);
}

.trust__content {
  text-align: center;
  max-width: 640px;
  margin: 0 auto;
}

.trust__desc {
  font-size: var(--font-size-lg);
  color: var(--color-text-secondary);
  line-height: var(--line-height-relaxed);
}

/* ═══════════════════════════════════════
   CTA
   ═══════════════════════════════════════ */
.cta {
  padding: var(--space-24) var(--space-6);
}

.cta__content {
  text-align: center;
}

.cta__title {
  font-size: var(--font-size-3xl);
  font-weight: var(--font-weight-bold);
  color: var(--color-text);
  margin-bottom: var(--space-4);
}

.cta__desc {
  font-size: var(--font-size-lg);
  color: var(--color-text-secondary);
  max-width: 500px;
  margin: 0 auto var(--space-8);
  line-height: var(--line-height-relaxed);
}

.cta__button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: var(--space-3) var(--space-8);
  font-size: var(--font-size-base);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-inverse);
  background-color: var(--color-primary);
  border-radius: var(--radius-md);
  text-decoration: none;
  transition: background-color var(--duration-fast) ease;
  min-height: var(--touch-target-lg);
}

.cta__button:hover {
  background-color: var(--color-primary-hover);
}

/* ═══════════════════════════════════════
   FOOTER
   ═══════════════════════════════════════ */
.footer {
  border-top: 1px solid var(--color-border);
  padding: var(--space-12) var(--space-6) var(--space-8);
}

.footer__inner {
  max-width: 1080px;
  margin: 0 auto;
  display: grid;
  grid-template-columns: 1.5fr 2fr;
  gap: var(--space-12);
  margin-bottom: var(--space-8);
}

.footer__logo {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  text-decoration: none;
  font-weight: var(--font-weight-semibold);
  font-size: var(--font-size-md);
  color: var(--color-text);
  margin-bottom: var(--space-3);
}

.footer__tagline {
  font-size: var(--font-size-sm);
  color: var(--color-text-tertiary);
}

.footer__links {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: var(--space-8);
}

.footer__col {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}

.footer__col-title {
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text);
  text-transform: uppercase;
  letter-spacing: 0.05em;
  margin-bottom: var(--space-1);
}

.footer__link {
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
  text-decoration: none;
  transition: color var(--duration-fast) ease;
}

.footer__link:hover {
  color: var(--color-text);
}

.footer__bottom {
  max-width: 1080px;
  margin: 0 auto;
  padding-top: var(--space-6);
  border-top: 1px solid var(--color-border-light);
}

.footer__copy {
  font-size: var(--font-size-xs);
  color: var(--color-text-tertiary);
}

/* ═══════════════════════════════════════
   RESPONSIVE — Tablet (≤1024px)
   ═══════════════════════════════════════ */
@media (max-width: 1024px) {
  .hero__inner {
    grid-template-columns: 1fr;
    gap: var(--space-12);
    text-align: center;
  }

  .hero__desc {
    margin-left: auto;
    margin-right: auto;
  }

  .hero__ctas {
    justify-content: center;
  }

  .hero__visual {
    justify-content: center;
  }

  .mockup {
    max-width: 480px;
  }

  .features__grid {
    grid-template-columns: repeat(2, 1fr);
  }

  .organize__content {
    grid-template-columns: 1fr;
    gap: var(--space-8);
  }

  .organize__list {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: var(--space-2);
  }
}

/* ═══════════════════════════════════════
   RESPONSIVE — Mobile (≤768px)
   ═══════════════════════════════════════ */
@media (max-width: 768px) {
  .section {
    padding: var(--space-16) var(--space-5);
  }

  .section__title {
    font-size: var(--font-size-2xl);
  }

  .section__subtitle {
    font-size: var(--font-size-base);
  }

  /* Nav */
  .nav__links,
  .nav__actions {
    display: none;
  }

  .nav__mobile-toggle {
    display: flex;
  }

  /* Hero */
  .hero {
    padding: var(--space-12) var(--space-5) var(--space-10);
  }

  .hero__title {
    font-size: var(--font-size-3xl);
  }

  .hero__desc {
    font-size: var(--font-size-base);
  }

  .hero__cta-primary,
  .hero__cta-secondary {
    width: 100%;
    justify-content: center;
  }

  .mockup {
    max-width: 100%;
  }

  /* Problem */
  .problem__grid {
    grid-template-columns: 1fr;
    gap: var(--space-6);
  }

  .problem__divider {
    width: 48px;
    height: 1px;
    align-self: center;
  }

  .problem__number {
    font-size: var(--font-size-2xl);
  }

  /* How it works */
  .how__steps {
    flex-direction: column;
    align-items: center;
    gap: var(--space-2);
  }

  .how__step {
    max-width: 100%;
    text-align: center;
  }

  .how__connector {
    padding-top: 0;
    transform: rotate(90deg);
  }

  /* Features */
  .features__grid {
    grid-template-columns: 1fr;
  }

  /* Transformation */
  .transformation__item {
    max-width: 100%;
  }

  /* Organize */
  .organize__list {
    grid-template-columns: 1fr;
  }

  /* CTA */
  .cta {
    padding: var(--space-16) var(--space-5);
  }

  .cta__title {
    font-size: var(--font-size-2xl);
  }

  /* Footer */
  .footer__inner {
    grid-template-columns: 1fr;
    gap: var(--space-8);
  }

  .footer__links {
    grid-template-columns: repeat(3, 1fr);
    gap: var(--space-4);
  }
}

/* ═══════════════════════════════════════
   RESPONSIVE — Small mobile (≤480px)
   ═══════════════════════════════════════ */
@media (max-width: 480px) {
  .section {
    padding: var(--space-12) var(--space-4);
  }

  .hero {
    padding: var(--space-10) var(--space-4) var(--space-8);
  }

  .hero__title {
    font-size: var(--font-size-2xl);
  }

  .hero__ctas {
    flex-direction: column;
  }

  .mockup__tabs {
    overflow-x: auto;
  }

  .footer__links {
    grid-template-columns: 1fr 1fr;
  }
}

/* ═══════════════════════════════════════
   PREFERS REDUCED MOTION
   ═══════════════════════════════════════ */
@media (prefers-reduced-motion: reduce) {
  .animate-on-scroll {
    opacity: 1;
    transform: none;
    transition: none;
  }
}
</style>
