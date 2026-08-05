<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { decisionService } from '@/services/decisionService'
import {
  ArrowLeft,
  AlertTriangle,
  ArrowLeftRight,
  FileText,
  Layers,
  Scale,
  Vote,
  ThumbsUp,
  ThumbsDown,
  Lock,
  Clock,
  MessageSquare,
  Send,
  Check,
} from 'lucide-vue-next'

const route = useRoute()
const router = useRouter()

const projectId = computed(() => route.params.projectId)
const decisionId = computed(() => route.params.decisionId)

const decision = ref(null)
const errorMessage = ref('')
const feedback = ref('')
const isLoading = ref(true)
const isVoting = ref(false)

// Voto emitido por el usuario ('approve' | 'reject' | null).
const myVote = ref(null)
// Conteo real proveniente del backend (GET /votes).
const counts = ref({ approve: 0, reject: 0 })

// Comentarios / discusión
const comments = ref([])
const newComment = ref('')
const isPosting = ref(false)

const hasVoted = computed(() => Boolean(myVote.value))
const totalVotes = computed(() => counts.value.approve + counts.value.reject)

// Nuevos campos: cierre de votación, consecuencias y linaje de decisiones.
const votingClosed = computed(() => Boolean(decision.value?.votingClosed))
const consequences = computed(() => decision.value?.consequences || '')
const supersededBy = computed(() => decision.value?.supersededBy || null)
const supersedes = computed(() => decision.value?.supersedes || null)

const STATUS = {
  aprobada: { label: 'Aprobada', tone: 'teal' },
  rechazada: { label: 'Rechazada', tone: 'rose' },
  pendiente: { label: 'Pendiente', tone: 'amber' },
  obsoleta: { label: 'Reemplazada', tone: 'muted' },
}
const statusMeta = computed(() => STATUS[decision.value?.status] || STATUS.pendiente)

function pct(value) {
  return totalVotes.value ? Math.round((value / totalVotes.value) * 100) : 0
}

function initials(name) {
  const base = name || 'M'
  return base
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()
}

const dateFormatter = new Intl.DateTimeFormat('es-MX', {
  day: '2-digit',
  month: 'long',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
})

const formattedDate = computed(() => {
  if (!decision.value?.createdAt) return ''
  const date = new Date(decision.value.createdAt)
  return Number.isNaN(date.getTime()) ? '' : dateFormatter.format(date)
})

const closesAtFormatted = computed(() => {
  if (!decision.value?.closesAt) return ''
  const date = new Date(decision.value.closesAt)
  return Number.isNaN(date.getTime()) ? '' : dateFormatter.format(date)
})

function commentDate(value) {
  if (!value) return ''
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? '' : dateFormatter.format(date)
}

async function loadVotes() {
  try {
    const { data } = await decisionService.getVotes(decisionId.value)
    counts.value = { approve: data.approve, reject: data.reject }
    myVote.value = data.myVote
  } catch {
    // Si falla el conteo no bloqueamos la vista del detalle.
  }
}

async function loadComments() {
  try {
    const { data } = await decisionService.getComments(decisionId.value)
    comments.value = data
  } catch {
    // Los comentarios no son críticos para mostrar el detalle.
  }
}

async function postComment() {
  const content = newComment.value.trim()
  if (!content || isPosting.value) return

  isPosting.value = true
  try {
    const { data } = await decisionService.addComment(decisionId.value, content)
    comments.value.push(data)
    newComment.value = ''
  } catch (error) {
    errorMessage.value = error.response?.data?.error || 'No se pudo publicar el comentario.'
  } finally {
    isPosting.value = false
  }
}

async function loadDecision() {
  isLoading.value = true
  errorMessage.value = ''

  try {
    const { data } = await decisionService.getDecision(projectId.value, decisionId.value)

    if (!data) {
      errorMessage.value = 'La decisión no existe o no tienes acceso.'
      return
    }

    decision.value = data
    await Promise.all([loadVotes(), loadComments()])
  } catch (error) {
    errorMessage.value = error.response?.data?.error || 'No se pudo cargar la decisión.'
  } finally {
    isLoading.value = false
  }
}

async function submitVote(vote) {
  if (hasVoted.value || isVoting.value || votingClosed.value) return

  isVoting.value = true
  errorMessage.value = ''
  feedback.value = ''

  try {
    await decisionService.vote(Number(decisionId.value), vote)
    await loadVotes()
    feedback.value = '¡Tu voto quedó registrado!'
  } catch (error) {
    if (error.response?.status === 409) {
      // El backend ya tenía un voto de este usuario: sincronizamos el conteo.
      await loadVotes()
      errorMessage.value = 'Ya habías votado en esta decisión.'
    } else {
      errorMessage.value = error.response?.data?.error || 'No se pudo registrar el voto.'
    }
  } finally {
    isVoting.value = false
  }
}

onMounted(loadDecision)

// Al navegar entre decisiones del linaje (mismo componente, distinto id),
// recargamos el detalle.
watch(decisionId, () => {
  loadDecision()
})
</script>

<template>
  <main class="min-h-screen bg-void text-text">
    <!-- Fondo aurora -->
    <div class="aurora" aria-hidden="true">
      <span class="aurora-blob blob-iris"></span>
      <span class="aurora-blob blob-teal"></span>
      <span class="aurora-grid"></span>
    </div>

    <header class="cmd-header">
      <nav class="mx-auto flex max-w-4xl items-center justify-between gap-4 px-6 py-4">
        <div class="flex min-w-0 items-center gap-3">
          <RouterLink to="/dashboard" class="flex items-center gap-2.5">
            <span class="logo-node"></span>
            <span class="font-display text-lg font-bold">DevBrain</span>
          </RouterLink>
          <span class="crumb-sep">/</span>
          <span class="crumb">Decisión #{{ decisionId }}</span>
        </div>

        <button
          class="back-chip"
          type="button"
          @click="router.push({ name: 'project-timeline', params: { projectId } })"
        >
          <ArrowLeft :size="14" :stroke-width="2.2" />
          <span class="hide-sm">Timeline</span>
        </button>
      </nav>
    </header>

    <section class="relative mx-auto max-w-4xl px-6 pb-16 pt-8">
      <p v-if="errorMessage && !decision" class="alert-error">{{ errorMessage }}</p>

      <div v-else-if="isLoading" class="skeleton-card"></div>

      <template v-else-if="decision">
        <!-- Encabezado -->
        <div class="detail-head">
          <div class="head-eyebrow">
            <span class="pill">Decisión #{{ decision.id }}</span>
            <span class="status-chip" :class="`chip-${statusMeta.tone}`">{{ statusMeta.label }}</span>
            <span v-if="formattedDate" class="head-date">
              <Clock :size="12" :stroke-width="2" />
              {{ formattedDate }}
            </span>
          </div>
          <h1 class="detail-title">{{ decision.title }}</h1>
        </div>

        <!-- Linaje de decisiones -->
        <RouterLink
          v-if="supersededBy"
          class="lineage-banner obsolete mt-5"
          :to="{ name: 'decision-detail', params: { projectId, decisionId: supersededBy.id } }"
        >
          <AlertTriangle :size="18" :stroke-width="2" class="lineage-icon" />
          <span>
            Esta decisión fue <strong>reemplazada</strong> por
            <strong>{{ supersededBy.title }}</strong> (#{{ supersededBy.id }}). Ya no es vigente — abrir la actual →
          </span>
        </RouterLink>

        <RouterLink
          v-if="supersedes"
          class="lineage-banner supersedes mt-4"
          :to="{ name: 'decision-detail', params: { projectId, decisionId: supersedes.id } }"
        >
          <ArrowLeftRight :size="18" :stroke-width="2" class="lineage-icon" />
          <span>Reemplaza a <strong>{{ supersedes.title }}</strong> (#{{ supersedes.id }}) — ver la anterior →</span>
        </RouterLink>

        <!-- Descripción -->
        <article class="panel mt-8">
          <div class="panel-head">
            <span class="panel-ic ic-iris"><FileText :size="16" :stroke-width="2" /></span>
            <h2 class="section-title">Descripción</h2>
          </div>
          <p class="mt-4 whitespace-pre-line leading-relaxed text-muted">{{ decision.description }}</p>
        </article>

        <!-- Alternativas -->
        <article v-if="(decision.alternatives || []).length" class="panel mt-5">
          <div class="panel-head">
            <span class="panel-ic ic-iris"><Layers :size="16" :stroke-width="2" /></span>
            <h2 class="section-title">Alternativas evaluadas</h2>
          </div>
          <ul class="mt-4 space-y-2.5">
            <li v-for="(alt, index) in decision.alternatives" :key="index" class="alt-row">
              <span class="alt-index">{{ index + 1 }}</span>
              <span>{{ alt }}</span>
            </li>
          </ul>
        </article>

        <!-- Consecuencias -->
        <article v-if="consequences" class="panel mt-5 consequences-panel">
          <div class="panel-head">
            <span class="panel-ic ic-amber"><Scale :size="16" :stroke-width="2" /></span>
            <h2 class="section-title">Consecuencias / trade-offs aceptados</h2>
          </div>
          <p class="mt-4 whitespace-pre-line leading-relaxed text-muted">{{ consequences }}</p>
        </article>

        <!-- Votación -->
        <article class="panel mt-5">
          <div class="flex flex-wrap items-center justify-between gap-3">
            <div class="panel-head">
              <span class="panel-ic ic-teal"><Vote :size="16" :stroke-width="2" /></span>
              <h2 class="section-title">Votación</h2>
            </div>
            <div class="flex items-center gap-2">
              <span v-if="closesAtFormatted" class="close-chip" :class="votingClosed ? 'closed' : 'open'">
                <component :is="votingClosed ? Lock : Clock" :size="12" :stroke-width="2.2" />
                {{ votingClosed ? 'Cerrada' : 'Cierra ' + closesAtFormatted }}
              </span>
              <span class="font-mono text-xs text-faint">{{ totalVotes }} {{ totalVotes === 1 ? 'voto' : 'votos' }}</span>
            </div>
          </div>

          <div class="mt-5 grid gap-3 sm:grid-cols-2">
            <button
              class="vote-btn vote-approve"
              :class="{ 'is-selected': myVote === 'approve' }"
              type="button"
              :disabled="hasVoted || isVoting || votingClosed"
              @click="submitVote('approve')"
            >
              <ThumbsUp :size="18" :stroke-width="2" />
              <span>A favor</span>
              <strong class="vote-count">{{ counts.approve }}</strong>
            </button>

            <button
              class="vote-btn vote-reject"
              :class="{ 'is-selected': myVote === 'reject' }"
              type="button"
              :disabled="hasVoted || isVoting || votingClosed"
              @click="submitVote('reject')"
            >
              <ThumbsDown :size="18" :stroke-width="2" />
              <span>En contra</span>
              <strong class="vote-count">{{ counts.reject }}</strong>
            </button>
          </div>

          <div class="vote-bar mt-5">
            <div class="vote-bar-fill approve" :style="{ width: `${pct(counts.approve)}%` }"></div>
            <div class="vote-bar-fill reject" :style="{ width: `${pct(counts.reject)}%` }"></div>
          </div>
          <div class="mt-2 flex justify-between font-mono text-xs text-faint">
            <span class="text-teal">{{ pct(counts.approve) }}% a favor</span>
            <span class="text-rose">{{ pct(counts.reject) }}% en contra</span>
          </div>

          <p v-if="feedback" class="alert-ok mt-4">
            <Check :size="15" :stroke-width="2.5" /> {{ feedback }}
          </p>
          <p v-if="errorMessage" class="alert-error mt-4">{{ errorMessage }}</p>
          <p v-else-if="votingClosed" class="vote-note mt-4">
            <Lock :size="14" :stroke-width="2" />
            La votación ya cerró. El resultado quedó en la memoria del proyecto.
          </p>
          <p v-else-if="hasVoted" class="vote-note mt-4">
            <Check :size="14" :stroke-width="2" />
            Ya emitiste tu voto en esta decisión.
          </p>
        </article>

        <!-- Discusión -->
        <article class="panel mt-5">
          <div class="panel-head">
            <span class="panel-ic ic-iris"><MessageSquare :size="16" :stroke-width="2" /></span>
            <h2 class="section-title">Discusión ({{ comments.length }})</h2>
          </div>

          <ul v-if="comments.length" class="mt-4 space-y-3">
            <li v-for="comment in comments" :key="comment.id" class="comment">
              <span class="comment-avatar">{{ initials(comment.author?.name) }}</span>
              <div class="min-w-0 flex-1">
                <div class="flex items-center justify-between gap-3">
                  <span class="text-sm font-semibold text-text">{{ comment.author?.name || 'Miembro' }}</span>
                  <span class="font-mono text-xs text-faint">{{ commentDate(comment.createdAt) }}</span>
                </div>
                <p class="mt-1 whitespace-pre-line text-sm leading-relaxed text-muted">{{ comment.content }}</p>
              </div>
            </li>
          </ul>
          <p v-else class="mt-3 text-sm text-muted">Aún no hay comentarios. Abre la discusión.</p>

          <form class="mt-4 flex flex-col gap-2" @submit.prevent="postComment">
            <textarea
              v-model="newComment"
              class="comment-input"
              rows="3"
              placeholder="Comparte tu punto de vista sobre esta decisión..."
            ></textarea>
            <button class="comment-btn self-end" type="submit" :disabled="isPosting || !newComment.trim()">
              <Send :size="15" :stroke-width="2.2" />
              {{ isPosting ? 'Publicando...' : 'Comentar' }}
            </button>
          </form>
        </article>
      </template>
    </section>
  </main>
</template>

<style scoped>
/* ── Fondo aurora ── */
.aurora {
  position: fixed;
  inset: 0;
  z-index: 0;
  overflow: hidden;
  pointer-events: none;
}
.aurora-blob {
  position: absolute;
  border-radius: 9999px;
  filter: blur(90px);
  opacity: 0.5;
}
.blob-iris {
  top: -14rem;
  right: -8rem;
  width: 40rem;
  height: 40rem;
  background: radial-gradient(circle, rgba(123, 123, 255, 0.42), transparent 66%);
  animation: drift 24s ease-in-out infinite;
}
.blob-teal {
  bottom: -16rem;
  left: -10rem;
  width: 34rem;
  height: 34rem;
  background: radial-gradient(circle, rgba(47, 230, 200, 0.22), transparent 66%);
  animation: drift 28s ease-in-out infinite reverse;
}
.aurora-grid {
  position: absolute;
  inset: 0;
  opacity: 0.5;
  background-image:
    linear-gradient(rgba(255, 255, 255, 0.025) 1px, transparent 1px),
    linear-gradient(90deg, rgba(255, 255, 255, 0.025) 1px, transparent 1px);
  background-size: 54px 54px;
  mask-image: radial-gradient(circle at 50% 20%, black, transparent 75%);
}
@keyframes drift {
  0%, 100% { transform: translate(0, 0) scale(1); }
  50% { transform: translate(-2.5rem, 2rem) scale(1.08); }
}

/* ── Header ── */
.cmd-header {
  position: sticky;
  top: 0;
  z-index: 30;
  border-bottom: 1px solid rgba(255, 255, 255, 0.08);
  background: rgba(8, 9, 26, 0.72);
  backdrop-filter: blur(18px);
}
.logo-node {
  width: 12px;
  height: 12px;
  border-radius: 9999px;
  background: var(--color-iris);
  box-shadow: 0 0 12px var(--color-iris), inset 0 0 0 3px var(--color-void);
}
.crumb-sep {
  color: var(--color-faint);
  opacity: 0.5;
}
.crumb {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-family: var(--font-mono);
  font-size: 0.8rem;
  color: var(--color-muted);
}
.back-chip {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  border-radius: 9999px;
  border: 1px solid rgba(255, 255, 255, 0.1);
  padding: 0.4rem 0.85rem 0.4rem 0.7rem;
  font-size: 0.82rem;
  font-weight: 700;
  color: var(--color-muted);
  transition: border-color 0.18s ease, color 0.18s ease, transform 0.18s ease;
}
.back-chip:hover {
  transform: translateX(-3px);
  border-color: rgba(123, 123, 255, 0.4);
  color: var(--color-text);
}

/* ── Encabezado de la decisión ── */
.detail-head {
  position: relative;
}
.head-eyebrow {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.6rem;
}
.pill {
  border-radius: 9999px;
  border: 1px solid rgba(123, 123, 255, 0.3);
  background: rgba(123, 123, 255, 0.1);
  padding: 0.25rem 0.7rem;
  font-family: var(--font-mono);
  font-size: 0.68rem;
  letter-spacing: 0.08em;
  color: var(--color-iris);
}
.head-date {
  display: inline-flex;
  align-items: center;
  gap: 0.3rem;
  font-family: var(--font-mono);
  font-size: 0.72rem;
  color: var(--color-faint);
}
.detail-title {
  margin-top: 1rem;
  font-family: var(--font-display);
  font-size: clamp(2.1rem, 4.5vw, 3.2rem);
  font-weight: 900;
  line-height: 1.05;
  letter-spacing: -0.03em;
  background: linear-gradient(120deg, #ffffff, #c9caff 60%, #8fe9dc);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
}
.status-chip {
  border-radius: 9999px;
  padding: 0.28rem 0.72rem;
  font-size: 0.72rem;
  font-weight: 700;
}
.chip-teal {
  border: 1px solid rgba(47, 230, 200, 0.32);
  background: rgba(47, 230, 200, 0.1);
  color: var(--color-teal);
}
.chip-rose {
  border: 1px solid rgba(255, 110, 138, 0.32);
  background: rgba(255, 110, 138, 0.1);
  color: var(--color-rose);
}
.chip-amber {
  border: 1px solid rgba(255, 180, 84, 0.32);
  background: rgba(255, 180, 84, 0.1);
  color: var(--color-amber);
}
.chip-muted {
  border: 1px solid rgba(255, 255, 255, 0.16);
  background: rgba(255, 255, 255, 0.05);
  color: var(--color-faint);
}

/* ── Paneles ── */
.panel {
  position: relative;
  z-index: 1;
  border-radius: 1rem;
  border: 1px solid rgba(255, 255, 255, 0.1);
  background: linear-gradient(160deg, rgba(23, 26, 56, 0.66), rgba(17, 19, 43, 0.6));
  padding: 1.5rem;
  box-shadow: 0 20px 50px -30px rgba(0, 0, 0, 0.6);
}
.panel-head {
  display: flex;
  align-items: center;
  gap: 0.65rem;
}
.panel-ic {
  display: grid;
  width: 2rem;
  height: 2rem;
  place-items: center;
  border-radius: 0.6rem;
}
.panel-ic.ic-iris {
  background: rgba(123, 123, 255, 0.14);
  color: var(--color-iris);
}
.panel-ic.ic-teal {
  background: rgba(47, 230, 200, 0.14);
  color: var(--color-teal);
}
.panel-ic.ic-amber {
  background: rgba(255, 180, 84, 0.14);
  color: var(--color-amber);
}
.section-title {
  font-family: var(--font-display);
  font-size: 1.12rem;
  font-weight: 700;
}
.alt-row {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  border-radius: 0.7rem;
  border: 1px solid rgba(255, 255, 255, 0.08);
  background: rgba(8, 9, 26, 0.5);
  padding: 0.75rem 0.9rem;
  transition: border-color 0.16s ease, background 0.16s ease;
}
.alt-row:hover {
  border-color: rgba(123, 123, 255, 0.24);
  background: rgba(23, 26, 56, 0.5);
}
.alt-index {
  display: inline-grid;
  width: 1.8rem;
  height: 1.8rem;
  flex-shrink: 0;
  place-items: center;
  border-radius: 0.5rem;
  background: rgba(123, 123, 255, 0.14);
  font-family: var(--font-mono);
  font-size: 0.78rem;
  color: var(--color-iris);
}
.vote-btn {
  display: flex;
  align-items: center;
  gap: 0.7rem;
  border-radius: 0.85rem;
  border: 1px solid rgba(255, 255, 255, 0.12);
  background: rgba(8, 9, 26, 0.55);
  padding: 1rem 1.2rem;
  font-family: var(--font-display);
  font-weight: 800;
  transition: transform 0.16s ease, border-color 0.16s ease, background 0.16s ease;
}
.vote-btn:not(:disabled):hover {
  transform: translateY(-2px);
}
.vote-btn:disabled {
  cursor: not-allowed;
  opacity: 0.55;
}
.vote-btn .vote-count {
  margin-left: auto;
  font-size: 1.3rem;
}
.vote-approve {
  color: var(--color-teal);
}
.vote-approve:not(:disabled):hover,
.vote-approve.is-selected {
  border-color: rgba(47, 230, 200, 0.5);
  background: rgba(47, 230, 200, 0.1);
  opacity: 1;
}
.vote-reject {
  color: var(--color-rose);
}
.vote-reject:not(:disabled):hover,
.vote-reject.is-selected {
  border-color: rgba(255, 110, 138, 0.5);
  background: rgba(255, 110, 138, 0.1);
  opacity: 1;
}
.vote-bar {
  display: flex;
  height: 0.55rem;
  overflow: hidden;
  border-radius: 9999px;
  background: rgba(255, 255, 255, 0.06);
}
.vote-bar-fill {
  transition: width 0.5s cubic-bezier(0.22, 0.61, 0.36, 1);
}
.vote-bar-fill.approve {
  background: linear-gradient(90deg, var(--color-teal), #7bffe4);
}
.vote-bar-fill.reject {
  background: linear-gradient(90deg, var(--color-rose), #ff9db0);
}
.vote-note {
  display: flex;
  align-items: center;
  gap: 0.45rem;
  font-size: 0.85rem;
  color: var(--color-muted);
}
.skeleton-card {
  min-height: 22rem;
  border-radius: 1rem;
  border: 1px solid rgba(255, 255, 255, 0.1);
  overflow: hidden;
  background: linear-gradient(90deg, rgba(17, 19, 43, 0.7), rgba(255, 255, 255, 0.08), rgba(17, 19, 43, 0.7));
  background-size: 220% 100%;
  animation: shimmer 1.4s infinite;
}
@keyframes shimmer {
  to {
    background-position: -220% 0;
  }
}
.alert-error {
  border-radius: 0.75rem;
  border: 1px solid rgba(255, 110, 138, 0.28);
  background: rgba(255, 110, 138, 0.1);
  padding: 0.85rem 1rem;
  color: var(--color-rose);
}
.alert-ok {
  display: flex;
  align-items: center;
  gap: 0.45rem;
  border-radius: 0.75rem;
  border: 1px solid rgba(47, 230, 200, 0.28);
  background: rgba(47, 230, 200, 0.1);
  padding: 0.85rem 1rem;
  color: var(--color-teal);
}

/* ── Linaje ── */
.lineage-banner {
  display: flex;
  align-items: center;
  gap: 0.7rem;
  border-radius: 0.8rem;
  padding: 0.85rem 1rem;
  font-size: 0.9rem;
  line-height: 1.4;
  transition: transform 0.16s ease, border-color 0.16s ease;
}
.lineage-banner:hover {
  transform: translateX(3px);
}
.lineage-icon {
  flex-shrink: 0;
}
.lineage-banner.obsolete {
  border: 1px solid rgba(255, 110, 138, 0.32);
  background: rgba(255, 110, 138, 0.1);
  color: var(--color-rose);
}
.lineage-banner.obsolete strong {
  color: #ffd0da;
}
.lineage-banner.supersedes {
  border: 1px solid rgba(123, 123, 255, 0.3);
  background: rgba(123, 123, 255, 0.08);
  color: var(--color-iris);
}
.lineage-banner.supersedes strong {
  color: #c8c8ff;
}

/* ── Consecuencias ── */
.consequences-panel {
  border-color: rgba(255, 180, 84, 0.24);
  background: linear-gradient(160deg, rgba(255, 180, 84, 0.07), rgba(17, 19, 43, 0.6));
}

/* ── Chip de cierre ── */
.close-chip {
  display: inline-flex;
  align-items: center;
  gap: 0.3rem;
  flex-shrink: 0;
  border-radius: 9999px;
  padding: 0.28rem 0.65rem;
  font-family: var(--font-mono);
  font-size: 0.7rem;
  white-space: nowrap;
}
.close-chip.open {
  border: 1px solid rgba(47, 230, 200, 0.3);
  background: rgba(47, 230, 200, 0.08);
  color: var(--color-teal);
}
.close-chip.closed {
  border: 1px solid rgba(255, 255, 255, 0.16);
  background: rgba(255, 255, 255, 0.05);
  color: var(--color-faint);
}

/* ── Comentarios ── */
.comment {
  display: flex;
  gap: 0.75rem;
  border-radius: 0.7rem;
  border: 1px solid rgba(255, 255, 255, 0.08);
  background: rgba(8, 9, 26, 0.5);
  padding: 0.85rem 1rem;
}
.comment-avatar {
  display: inline-grid;
  width: 2rem;
  height: 2rem;
  flex-shrink: 0;
  place-items: center;
  border-radius: 9999px;
  background: linear-gradient(135deg, var(--color-iris), var(--color-teal));
  color: #08091a;
  font-family: var(--font-display);
  font-size: 0.72rem;
  font-weight: 900;
}
.comment-input {
  width: 100%;
  border-radius: 0.7rem;
  border: 1px solid rgba(255, 255, 255, 0.1);
  background: rgba(8, 9, 26, 0.78);
  padding: 0.8rem 0.95rem;
  color: var(--color-text);
  outline: none;
  resize: vertical;
  transition: border-color 0.18s ease, box-shadow 0.18s ease;
}
.comment-input:focus {
  border-color: var(--color-iris);
  box-shadow: 0 0 0 3px rgba(123, 123, 255, 0.1);
}
.comment-btn {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  border-radius: 0.7rem;
  background: linear-gradient(135deg, var(--color-iris), #6fdfff);
  padding: 0.65rem 1.2rem;
  font-family: var(--font-display);
  font-weight: 800;
  color: #08091a;
  transition: transform 0.16s ease;
}
.comment-btn:not(:disabled):hover {
  transform: translateY(-2px);
}
.comment-btn:disabled {
  cursor: not-allowed;
  opacity: 0.55;
}

@media (max-width: 640px) {
  .crumb-sep,
  .crumb,
  .hide-sm {
    display: none;
  }
}
@media (prefers-reduced-motion: reduce) {
  .aurora-blob {
    animation: none;
  }
}
</style>
