# ClassMate Database

## Applying the Migration

### Option 1: Supabase Dashboard (Recommended for first setup)

1. Go to your Supabase project dashboard
2. Navigate to **SQL Editor**
3. Open `supabase/migrations/00001_initial_schema.sql`
4. Copy the entire contents and paste into the SQL Editor
5. Click **Run** to execute

### Option 2: Supabase CLI (For development)

```bash
# Install Supabase CLI if not already installed
npm install -g supabase

# Link to your project (one-time setup)
supabase link --project-ref <your-project-ref>

# Push local migrations to Supabase
supabase db push
```

## Schema Overview

```
auth.users (Supabase managed)
  └─ profiles (1:1)
  └─ courses (1:N)
       └─ lectures (1:N)
            └─ recordings (1:N)
            └─ transcripts (1:1)
            └─ lecture_analyses (1:N by summary_mode)
            └─ processing_jobs (1:N)
```

## Tables

### profiles
User profile data. Automatically created when a user signs up (via trigger).

| Column | Type | Notes |
|--------|------|-------|
| id | uuid | PK, references auth.users(id) |
| full_name | text | Optional |
| avatar_url | text | Optional |
| created_at | timestamptz | Auto-set |
| updated_at | timestamptz | Auto-updated |

### courses
University courses belonging to a user.

| Column | Type | Notes |
|--------|------|-------|
| id | uuid | PK, auto-generated |
| user_id | uuid | FK → auth.users(id) |
| name | text | Required |
| code | text | e.g., "CS 4820" |
| lecturer_name | text | Optional |
| description | text | Optional |
| created_at | timestamptz | Auto-set |
| updated_at | timestamptz | Auto-updated |

### lectures
Individual lectures within a course.

| Column | Type | Notes |
|--------|------|-------|
| id | uuid | PK, auto-generated |
| course_id | uuid | FK → courses(id), CASCADE delete |
| user_id | uuid | FK → auth.users(id) |
| title | text | Required |
| description | text | Optional |
| lecture_date | date | When the lecture occurred |
| duration_seconds | integer | Length in seconds |
| status | lecture_status | Enum (see below) |
| created_at | timestamptz | Auto-set |
| updated_at | timestamptz | Auto-updated |

**Status lifecycle:**
`draft` → `recording` → `uploading` → `processing` → `ready`
                                        ↘ `failed`

### recordings
Audio recording files attached to lectures.

| Column | Type | Notes |
|--------|------|-------|
| id | uuid | PK, auto-generated |
| lecture_id | uuid | FK → lectures(id), CASCADE delete |
| user_id | uuid | FK → auth.users(id) |
| storage_path | text | Path in Supabase Storage |
| duration_seconds | integer | Audio length |
| file_size | bigint | File size in bytes |
| created_at | timestamptz | Auto-set |

## Row Level Security (RLS)

All tables have RLS enabled. Users can **only** access their own data:

- **profiles**: Read/update own profile only
- **courses**: Full CRUD on own courses only
- **lectures**: Full CRUD on own lectures only
- **recordings**: Read/create/delete own recordings only

## Indexes

| Table | Index | Purpose |
|-------|-------|---------|
| courses | idx_courses_user_id | "My courses" query |
| lectures | idx_lectures_user_id | "My lectures" query |
| lectures | idx_lectures_course_id | "Lectures in this course" |
| lectures | idx_lectures_status | Filter by processing state |
| lectures | idx_lectures_date | Date-range queries |
| recordings | idx_recordings_lecture_id | "Recordings for this lecture" |
| recordings | idx_recordings_user_id | "My recordings" query |

## Migrations

| File | Description |
|------|-------------|
| 00001_initial_schema.sql | Core tables (profiles, courses, lectures, recordings) |
| 00002_recordings_storage.sql | Private storage bucket for audio files |
| 00003_transcripts.sql | Transcripts table with timestamped segments |
| 00004_lecture_analyses.sql | AI analysis results + processing jobs |
| 00005_conversations.sql | Chat conversations and messages |
| 00006_personal_notes.sql | Student-owned personal notes |
| 00007_transcripts_unique_constraint.sql | Unique constraint on transcripts for upsert support |
| 00008_flashcards.sql | AI-generated flashcards for lecture review |
| 00009_quizzes.sql | Practice quizzes with questions and answers |
| 00010_study_questions.sql | Saved AI exam practice questions (multiple types) |
| 00011_learning_materials.sql | Uploaded learning materials (PDF, images, audio) |
| 00012_study_plans.sql | AI-generated study plans for upcoming exams |
| 00013_study_reminders.sql | Study reminders and notification preferences |

Run migrations in order via SQL Editor.

## Privacy & Consent

### Recording Consent

The `RecordingConsent` component (`src/components/RecordingConsent.vue`) ensures students are aware of their responsibilities before recording:

- Shown before the first recording is made
- Persisted in localStorage (not re-shown after acknowledgment)
- Explains legal requirements, university policies, and need for lecturer permission
- Describes what ClassMate does with recordings
- Requires explicit checkbox acknowledgment

### Privacy Controls

The `PrivacyControls` component (`src/components/PrivacyControls.vue`) gives students control over their stored data:

- Lists all recordings, transcripts, and uploaded materials
- Delete any recording (removes from Storage + database)
- Delete any transcript (removes the lecture record)
- Delete any material (removes from Storage + database)
- Shows file sizes and dates
- Confirmation dialog before each deletion
- Accessible via Profile → Settings

## Client-Side Analysis

### Needs Review System

The `useNeedsReview` composable (`src/composables/useNeedsReview.js`) analyzes student activity to identify topics requiring additional review:

**Signals analyzed:**
- Quiz questions answered incorrectly (grouped by category)
- Flashcards repeatedly marked as "hard"
- Lectures without flashcards (no review material)
- Low quiz scores (<70% average)

**Output per topic:**
- Topic name
- Course name
- Reason (specific data points)
- Recommended action

**Source:** Client-side SQL queries against existing tables. No Edge Function required.

### Study Reminders

The `useReminders` composable (`src/composables/useReminders.js`) manages intelligent study reminders:

**Reminder types:**
- **Lecture Review** — Reminds about lectures not studied recently
- **Quiz Retake** — Reminds about quizzes scored below 60%
- **Flashcard Review** — Reminds about hard flashcards
- **Study Sessions** — Reminds about upcoming study plan sessions

**Features:**
- Browser Notification API integration (requires user permission)
- In-app reminder banner on Dashboard
- Configurable quiet hours (do-not-disturb)
- Per-type toggle controls
- Exam reminder timing (days before)
- Auto-generates reminders based on student activity
- Dismiss and complete individual reminders

**Settings:** Profile → Settings → Study Reminders

## Rolling Back

To undo the migration, run the rollback script in the SQL Editor:

```sql
-- Run supabase/migrations/00001_initial_schema_rollback.sql
```

⚠️ **Warning**: This destroys all data in the affected tables.

## Edge Functions

### transcribe-lecture

Converts audio recordings to text using OpenAI Whisper API.

- Downloads audio from Supabase Storage
- Sends to OpenAI Whisper for speech-to-text
- Saves transcript with timestamped segments
- Automatically triggered after recording upload

### analyze-lecture

Generates structured AI analysis from transcripts.

- Fetches transcript content
- Calls OpenAI GPT-4o with structured prompt
- Produces: overview, topics, takeaways, definitions, concepts, examples, processes, formulas, distinctions, emphasis
- Idempotent upsert on retry

### ask-lecture

Handles chat conversations about a lecture.

- Uses transcript + generated notes as context
- Supports explanation modes: simple, step-by-step, example, university
- Persists conversation history
- Distinguishes lecture content from AI explanation

### explain-text

Provides contextual explanations for selected text.

- Uses transcript + notes as context for explanation
- Supports modes: simple, step-by-step, example, detailed
- Lightweight contextual interaction (no navigation)

### generate-quiz

Generates practice quiz questions from lecture content.

- Creates 1-30 multiple-choice questions with 4 options each
- Supports difficulty levels: easy, medium, hard, mixed
- Categories: definition, concept, formula, process, fact, relationship
- Includes explanations referencing lecture content
- Clearly labeled as practice questions
- Persists quiz and question records

### generate-flashcards

Generates AI-powered flashcards from lecture content.

- Uses transcript and analysis as context
- Creates 10-20 flashcards across 6 categories
- Categories: definition, concept, formula, process, fact, relationship
- Deletes existing flashcards before regenerating
- Supports edit and delete of individual cards

### global-search

Searches across the student's entire learning library.

- Searches 8 data types: courses, lectures, transcripts, AI notes, personal notes, materials, flashcards, study questions
- Respects Supabase RLS — user can only search their own data
- Returns results with type labels, course breadcrumbs, and content snippets
- Highlights matching text in results
- Sorts by relevance (exact title matches first)
- Min query length: 2 characters

### process-material

Processes uploaded learning materials.

- PDF: extracts text via GPT-4o Vision
- Image: OCR text extraction via GPT-4o Vision
- Audio: transcription via OpenAI Whisper
- Generates AI summary of extracted content
- Stores extracted text for downstream use (quizzes, flashcards, etc.)

### generate-exam-practice

Generates exam practice questions from one or more lectures.

- Supports multiple lectures simultaneously
- Three question types: multiple choice, short answer, theory/essay
- Supports difficulty levels: easy, medium, hard, mixed
- Each question labeled as AI-generated practice
- Includes explanations referencing lecture content
- Saves questions to study_questions table for later review
- Students can star questions for quick access

### send-reminder-email

Sends study reminder emails via Resend.

- Sends notification for study reminders that are due
- Configurable quiet hours (do-not-disturb)
- Per-type email toggling
- Requires RESEND_API_KEY secret

### generate-study-plan

Creates a personalized study plan for an upcoming exam.

- Fetches student's lecture transcripts, quiz performance, flashcard status
- Identifies weak areas needing review
- Generates day-by-day study schedule with time slots
- Prioritizes topics based on actual performance data
- Respects available study days and daily hours
- Clearly labeled as AI-generated recommendation
- Students can edit, complete, or skip individual sessions
- Persists plan and plan items in Supabase

### Setup

1. Set OpenAI API key in Supabase Edge Function secrets:
   ```bash
   supabase secrets set OPENAI_API_KEY=sk-your-key-here
   ```

2. Deploy all functions:
   ```bash
   supabase functions deploy transcribe-lecture
   supabase functions deploy analyze-lecture
   supabase functions deploy ask-lecture
   supabase functions deploy explain-text
   supabase functions deploy generate-flashcards
   supabase functions deploy generate-quiz
   supabase functions deploy generate-exam-practice
   supabase functions deploy process-material
   supabase functions deploy global-search
   supabase functions deploy generate-study-plan
   ```

   Note: `generate-flashcards` and `generate-quiz` now also accept optional `material_ids` array to include uploaded materials as additional context.

3. Also deploy email reminders:
   ```bash
   supabase functions deploy send-reminder-email
   ```

4. Or use the Supabase Dashboard → Edge Functions → Deploy.

### How it works

**Transcription flow:**
1. User records lecture → audio uploaded to Storage
2. Client invokes `transcribe-lecture` Edge Function
3. Function downloads audio, calls Whisper API, saves transcript
4. Transcript status updates to `ready`
5. "Generate Notes" button appears on lecture detail page

**Analysis flow:**
1. User clicks "Generate Notes"
2. Client invokes `analyze-lecture` Edge Function
3. Function fetches transcript, calls GPT-4o, saves analysis
4. Structured analysis displayed with source labels

### Security

- OpenAI API key stored as Edge Function secret (never exposed to client)
- All functions verify user authentication via JWT
- Users can only process their own lectures
- Audio files stored in private bucket with signed URLs
