<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { radarService } from '@/services/radarService'
import {
  Radar,
  AlertTriangle,
  History,
  Hourglass,
  FileWarning,
  FileQuestion,
  RotateCw,
  ShieldCheck,
  ArrowLeft,
  Sparkles,
} from 'lucide-vue-next'

const route = useRoute()
const router = useRouter()
const projectId = computed(() => route.params.projectId)

const radar = ref(null)
const isLoading = ref(true)
const errorMessage = ref('')

const TYPE_META = {
  contradiccion: { label: 'Contradicción', icon: AlertTriangle, tone: 'rose' },
  obsolescencia: { label: 'Obsolescencia', icon: History, tone: 'amber' },
  estancada: { label: 'Estancada', icon: Hourglass, tone: 'iris' },
  hueco: { label: 'Hueco', icon: FileWarning, tone: 'teal' },
  claridad: { label: 'Poco clara', icon: FileQuestion, tone: 'teal' },
}
function typeMeta(type) {
  return TYPE_META[type] || { label: type, icon: AlertTriangle, tone: 'iris' }
}

const SEVERITY = {
  alta: { label: 'Alta', tone: 'rose' },
  media: { label: 'Media', tone: 'amber' },
  baja: { label: 'Baja', tone: 'iris' },
}
function severityMeta(s) {
  return SEVERITY[s] || { label: s, tone: 'iris' }
}

const signals = computed(() => radar.value?.signals || [])
const summary = computed(() => radar.value?.summary || { total: 0, bySeverity: {} })
const analyzedDecisions = computed(() => radar.value?.analyzedDecisions ?? 0)

async function loadRadar() {
  isLoading.value = true
  errorMessage.value = ''
  try {
    const { data } = await radarService.getRadar(projectId.value)
    radar.value = data
  } catch (error) {
    errorMessage.value = error.response?.data?.error || 'No se pudo generar el radar.'
  } finally {
    isLoading.value = false
  }
}

function goToDecision(id) {
  router.push({ name: 'decision-detail', params: { projectId: projectId.value, decisionId: id } })
}

// Posición determinista de los "blips" en el radar (ángulo áureo).
function blipStyle(i) {
  const angle = (i * 137.5 * Math.PI) / 180
  const r = 16 + (i % 4) * 9
  const x = 50 + Math.cos(angle) * r
  const y = 50 + Math.sin(angle) * r
  return { left: `${x}%`, top: `${y}%`, animationDelay: `${(i % 5) * 0.4}s` }
}

onMounted(loadRadar)
</script>

<template>
  <main class="min-h-screen bg-void text-text">
    <div class="aurora" aria-hidden="true">
      <span class="aurora-blob blob-iris"></span>
      <span class="aurora-blob blob-rose"></span>
      <span class="aurora-grid"></span>
    </div>

    <header class="cmd-header">
      <nav class="mx-auto flex max-w-5xl items-center justify-between gap-4 px-6 py-4">
        <div class="flex min-w-0 items-center gap-3">
          <RouterLink to="/dashboard" class="flex items-center gap-2.5">
            <span class="logo-node"></span>
            <span class="font-display text-lg font-bold">DevBrain</span>
          </RouterLink>
          <span class="crumb-sep">/</span>
          <span class="crumb">Radar</span>
        </div>
        <button
          class="back-chip"
          type="button"
          @click="router.push({ name: 'project-timeline', params: { projectId } })"
        >
          <ArrowLeft :size="14" :stroke-width="2.2" />
          <span class="hide-sm">Volver al proyecto</span>
        </button>
      </nav>
    </header>

    <section class="relative mx-auto max-w-5xl px-6 pb-16 pt-8">
      <!-- HERO -->
      <div class="hero">
        <div class="hero-content">
          <div class="hero-eyebrow">
            <span class="pill"><Sparkles :size="12" :stroke-width="2.2" /> IA · Análisis de riesgos</span>
          </div>
          <h1 class="hero-title">Radar de decisiones</h1>
          <p class="hero-desc">
            Detecta <strong>contradicciones</strong> entre decisiones vigentes, decisiones
            <strong>obsoletas</strong> y <strong>huecos</strong> de conocimiento antes de que duelan.
          </p>

          <div class="hero-stats">
            <span class="stat-chip">
              <strong>{{ summary.total }}</strong> {{ summary.total === 1 ? 'señal' : 'señales' }}
            </span>
            <span v-if="summary.bySeverity?.alta" class="stat-chip tone-rose">
              <strong>{{ summary.bySeverity.alta }}</strong> alta
            </span>
            <span v-if="summary.bySeverity?.media" class="stat-chip tone-amber">
              <strong>{{ summary.bySeverity.media }}</strong> media
            </span>
            <span class="stat-chip tone-muted">
              {{ analyzedDecisions }} analizadas
            </span>
          </div>

          <button class="scan-btn" type="button" :disabled="isLoading" @click="loadRadar">
            <RotateCw :size="16" :stroke-width="2.2" :class="{ spin: isLoading }" />
            {{ isLoading ? 'Escaneando…' : 'Re-escanear' }}
          </button>
        </div>

        <!-- Visual del radar -->
        <div class="radar-viz" :class="{ scanning: isLoading }" aria-hidden="true">
          <span class="radar-ring r1"></span>
          <span class="radar-ring r2"></span>
          <span class="radar-ring r3"></span>
          <span class="radar-cross radar-cross-h"></span>
          <span class="radar-cross radar-cross-v"></span>
          <span class="radar-sweep"></span>
          <span
            v-for="(s, i) in signals"
            :key="i"
            class="radar-blip"
            :class="`tone-${severityMeta(s.severity).tone}`"
            :style="blipStyle(i)"
          ></span>
          <span class="radar-core"><Radar :size="20" :stroke-width="2" /></span>
        </div>
      </div>

      <!-- Estados -->
      <div v-if="isLoading" class="state-panel">
        <span class="scan-orb"></span>
        <p>Analizando las decisiones del proyecto con IA…</p>
      </div>

      <p v-else-if="errorMessage" class="alert-error mt-6">{{ errorMessage }}</p>

      <div v-else-if="!signals.length" class="all-clear mt-6">
        <ShieldCheck :size="40" :stroke-width="1.6" />
        <h2>Todo en orden</h2>
        <p>No se detectaron contradicciones, decisiones obsoletas ni huecos de conocimiento.</p>
      </div>

      <!-- Señales -->
      <div v-else class="mt-8 space-y-3">
        <article
          v-for="(s, i) in signals"
          :key="i"
          class="signal-card"
          :class="`sev-${severityMeta(s.severity).tone}`"
        >
          <div class="signal-icon" :class="`tone-${typeMeta(s.type).tone}`">
            <component :is="typeMeta(s.type).icon" :size="18" :stroke-width="2" />
          </div>

          <div class="signal-body">
            <div class="signal-head">
              <h3>{{ s.title }}</h3>
              <div class="signal-tags">
                <span class="tag" :class="`tone-${severityMeta(s.severity).tone}`">
                  {{ severityMeta(s.severity).label }}
                </span>
                <span class="tag tone-type">{{ typeMeta(s.type).label }}</span>
                <span v-if="s.source === 'ia'" class="tag tone-ia"><Sparkles :size="10" :stroke-width="2.2" /> IA</span>
              </div>
            </div>

            <p class="signal-detail">{{ s.detail }}</p>

            <p v-if="s.recommendation" class="signal-reco">
              <strong>Recomendación:</strong> {{ s.recommendation }}
            </p>

            <div v-if="s.decisions && s.decisions.length" class="signal-decisions">
              <button
                v-for="d in s.decisions"
                :key="d.id"
                type="button"
                class="decision-chip"
                @click="goToDecision(d.id)"
              >
                #{{ d.id }} · {{ d.title }}
              </button>
            </div>
          </div>
        </article>
      </div>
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
.blob-rose {
  bottom: -16rem;
  left: -10rem;
  width: 34rem;
  height: 34rem;
  background: radial-gradient(circle, rgba(255, 110, 138, 0.16), transparent 66%);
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
  mask-image: radial-gradient(circle at 70% 20%, black, transparent 75%);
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

/* ── Hero ── */
.hero {
  position: relative;
  z-index: 1;
  display: grid;
  grid-template-columns: 1fr auto;
  align-items: center;
  gap: 2rem;
  overflow: hidden;
  border-radius: 1.5rem;
  border: 1px solid rgba(123, 123, 255, 0.2);
  background:
    radial-gradient(circle at 90% 10%, rgba(123, 123, 255, 0.26), transparent 42%),
    radial-gradient(circle at 5% 95%, rgba(255, 110, 138, 0.12), transparent 46%),
    linear-gradient(135deg, rgba(23, 26, 56, 0.94), rgba(8, 9, 26, 0.82));
  padding: 2.5rem;
  box-shadow: 0 40px 100px -30px rgba(0, 0, 0, 0.7);
}
.hero-content {
  min-width: 0;
}
.hero-eyebrow {
  display: flex;
  gap: 0.6rem;
}
.pill {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  border-radius: 9999px;
  border: 1px solid rgba(123, 123, 255, 0.3);
  background: rgba(123, 123, 255, 0.1);
  padding: 0.28rem 0.7rem;
  font-family: var(--font-mono);
  font-size: 0.66rem;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--color-iris);
}
.hero-title {
  margin-top: 1rem;
  font-family: var(--font-display);
  font-size: clamp(2.1rem, 4.5vw, 3.1rem);
  font-weight: 900;
  line-height: 1.05;
  letter-spacing: -0.03em;
  background: linear-gradient(120deg, #ffffff, #c9caff 60%, #ffb3c2);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
}
.hero-desc {
  max-width: 46ch;
  margin-top: 0.9rem;
  color: var(--color-muted);
  line-height: 1.65;
}
.hero-desc strong {
  color: var(--color-text);
}
.hero-stats {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  margin-top: 1.4rem;
}
.stat-chip {
  border-radius: 9999px;
  border: 1px solid rgba(255, 255, 255, 0.12);
  background: rgba(8, 9, 26, 0.5);
  padding: 0.3rem 0.75rem;
  font-size: 0.78rem;
  color: var(--color-muted);
}
.stat-chip strong {
  color: var(--color-text);
}
.stat-chip.tone-rose {
  border-color: rgba(255, 110, 138, 0.32);
  color: var(--color-rose);
}
.stat-chip.tone-amber {
  border-color: rgba(255, 180, 84, 0.32);
  color: var(--color-amber);
}
.stat-chip.tone-muted {
  color: var(--color-faint);
}
.scan-btn {
  display: inline-flex;
  align-items: center;
  gap: 0.45rem;
  margin-top: 1.5rem;
  border-radius: 0.85rem;
  background: linear-gradient(135deg, var(--color-iris), #6fdfff);
  padding: 0.75rem 1.3rem;
  font-family: var(--font-display);
  font-weight: 900;
  color: #08091a;
  box-shadow: 0 16px 38px rgba(123, 123, 255, 0.3);
  transition: transform 0.18s ease;
}
.scan-btn:not(:disabled):hover {
  transform: translateY(-2px);
}
.scan-btn:disabled {
  opacity: 0.7;
  cursor: not-allowed;
}
.spin {
  animation: spin 0.9s linear infinite;
}
@keyframes spin {
  to { transform: rotate(360deg); }
}

/* ── Visual del radar ── */
.radar-viz {
  position: relative;
  width: 15rem;
  height: 15rem;
  flex-shrink: 0;
  border-radius: 9999px;
}
.radar-ring {
  position: absolute;
  border-radius: 9999px;
  border: 1px solid rgba(123, 123, 255, 0.22);
}
.radar-ring.r1 { inset: 0; }
.radar-ring.r2 { inset: 2.4rem; border-color: rgba(123, 123, 255, 0.16); }
.radar-ring.r3 { inset: 4.8rem; border-color: rgba(123, 123, 255, 0.12); }
.radar-cross {
  position: absolute;
  background: rgba(123, 123, 255, 0.14);
}
.radar-cross-h { left: 0; right: 0; top: 50%; height: 1px; }
.radar-cross-v { top: 0; bottom: 0; left: 50%; width: 1px; }
.radar-sweep {
  position: absolute;
  inset: 0;
  border-radius: 9999px;
  background: conic-gradient(
    from 0deg,
    rgba(47, 230, 200, 0.35),
    rgba(47, 230, 200, 0.05) 40deg,
    transparent 90deg,
    transparent 360deg
  );
  animation: sweep 4s linear infinite;
}
.radar-viz.scanning .radar-sweep {
  animation: sweep 1.6s linear infinite;
}
@keyframes sweep {
  to { transform: rotate(360deg); }
}
.radar-core {
  position: absolute;
  left: 50%;
  top: 50%;
  transform: translate(-50%, -50%);
  display: grid;
  place-items: center;
  width: 3rem;
  height: 3rem;
  border-radius: 9999px;
  background: radial-gradient(circle, rgba(23, 26, 56, 0.95), rgba(8, 9, 26, 0.95));
  border: 1px solid rgba(123, 123, 255, 0.35);
  color: var(--color-iris);
  box-shadow: 0 0 30px rgba(123, 123, 255, 0.3);
}
.radar-blip {
  position: absolute;
  width: 0.7rem;
  height: 0.7rem;
  transform: translate(-50%, -50%);
  border-radius: 9999px;
  animation: blip 2.4s ease-in-out infinite;
}
.radar-blip.tone-rose {
  background: var(--color-rose);
  box-shadow: 0 0 12px var(--color-rose);
}
.radar-blip.tone-amber {
  background: var(--color-amber);
  box-shadow: 0 0 12px var(--color-amber);
}
.radar-blip.tone-iris {
  background: var(--color-iris);
  box-shadow: 0 0 12px var(--color-iris);
}
.radar-blip.tone-teal {
  background: var(--color-teal);
  box-shadow: 0 0 12px var(--color-teal);
}
@keyframes blip {
  0%, 100% { opacity: 0.4; transform: translate(-50%, -50%) scale(0.85); }
  50% { opacity: 1; transform: translate(-50%, -50%) scale(1.15); }
}

/* ── Estados ── */
.state-panel {
  position: relative;
  z-index: 1;
  display: flex;
  align-items: center;
  gap: 1rem;
  margin-top: 1.5rem;
  border-radius: 1rem;
  border: 1px solid rgba(255, 255, 255, 0.1);
  background: rgba(17, 19, 43, 0.6);
  padding: 1.25rem 1.5rem;
  color: var(--color-muted);
}
.scan-orb {
  width: 1.4rem;
  height: 1.4rem;
  flex-shrink: 0;
  border-radius: 9999px;
  background: radial-gradient(circle at 35% 30%, #9a9bff, var(--color-iris));
  box-shadow: 0 0 22px rgba(123, 123, 255, 0.6);
  animation: pulse 1.3s ease-in-out infinite;
}
@keyframes pulse {
  50% { transform: scale(1.25); opacity: 0.65; }
}
.all-clear {
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.4rem;
  border-radius: 1.25rem;
  border: 1px solid rgba(47, 230, 200, 0.28);
  background: linear-gradient(160deg, rgba(47, 230, 200, 0.08), rgba(17, 19, 43, 0.6));
  padding: 3rem 1.5rem;
  text-align: center;
  color: var(--color-teal);
}
.all-clear h2 {
  font-family: var(--font-display);
  font-size: 1.6rem;
  font-weight: 800;
  color: var(--color-text);
}
.all-clear p {
  max-width: 40ch;
  color: var(--color-muted);
}
.alert-error {
  position: relative;
  z-index: 1;
  border-radius: 0.75rem;
  border: 1px solid rgba(255, 110, 138, 0.28);
  background: rgba(255, 110, 138, 0.1);
  padding: 0.85rem 1rem;
  color: var(--color-rose);
}

/* ── Tarjetas de señal ── */
.signal-card {
  position: relative;
  z-index: 1;
  display: flex;
  gap: 1rem;
  border-radius: 1rem;
  border: 1px solid rgba(255, 255, 255, 0.1);
  background: linear-gradient(160deg, rgba(23, 26, 56, 0.66), rgba(17, 19, 43, 0.6));
  padding: 1.25rem 1.4rem;
  box-shadow: 0 18px 44px -30px rgba(0, 0, 0, 0.6);
  transition: transform 0.16s ease, border-color 0.16s ease;
}
.signal-card:hover {
  transform: translateY(-2px);
}
.signal-card::before {
  content: '';
  position: absolute;
  left: 0;
  top: 0.9rem;
  bottom: 0.9rem;
  width: 3px;
  border-radius: 9999px;
}
.signal-card.sev-rose::before { background: var(--color-rose); }
.signal-card.sev-amber::before { background: var(--color-amber); }
.signal-card.sev-iris::before { background: var(--color-iris); }
.signal-icon {
  display: grid;
  width: 2.5rem;
  height: 2.5rem;
  flex-shrink: 0;
  place-items: center;
  border-radius: 0.7rem;
}
.signal-icon.tone-rose { background: rgba(255, 110, 138, 0.14); color: var(--color-rose); }
.signal-icon.tone-amber { background: rgba(255, 180, 84, 0.14); color: var(--color-amber); }
.signal-icon.tone-iris { background: rgba(123, 123, 255, 0.14); color: var(--color-iris); }
.signal-icon.tone-teal { background: rgba(47, 230, 200, 0.14); color: var(--color-teal); }
.signal-body {
  flex: 1;
  min-width: 0;
}
.signal-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.6rem;
}
.signal-head h3 {
  font-family: var(--font-display);
  font-size: 1.05rem;
  font-weight: 800;
}
.signal-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 0.35rem;
}
.tag {
  display: inline-flex;
  align-items: center;
  gap: 0.25rem;
  border-radius: 9999px;
  border: 1px solid rgba(255, 255, 255, 0.14);
  padding: 0.12rem 0.55rem;
  font-family: var(--font-mono);
  font-size: 0.64rem;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: var(--color-muted);
}
.tag.tone-rose { border-color: rgba(255, 110, 138, 0.35); color: var(--color-rose); }
.tag.tone-amber { border-color: rgba(255, 180, 84, 0.35); color: var(--color-amber); }
.tag.tone-iris { border-color: rgba(123, 123, 255, 0.35); color: var(--color-iris); }
.tag.tone-type { color: var(--color-faint); }
.tag.tone-ia {
  border-color: rgba(123, 123, 255, 0.4);
  background: rgba(123, 123, 255, 0.1);
  color: var(--color-iris);
}
.signal-detail {
  margin-top: 0.6rem;
  color: var(--color-muted);
  line-height: 1.55;
}
.signal-reco {
  margin-top: 0.6rem;
  border-radius: 0.6rem;
  border: 1px solid rgba(47, 230, 200, 0.2);
  background: rgba(47, 230, 200, 0.06);
  padding: 0.55rem 0.75rem;
  font-size: 0.85rem;
  color: var(--color-muted);
}
.signal-reco strong {
  color: var(--color-teal);
}
.signal-decisions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem;
  margin-top: 0.75rem;
}
.decision-chip {
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  border-radius: 0.6rem;
  border: 1px solid rgba(123, 123, 255, 0.28);
  background: rgba(123, 123, 255, 0.08);
  padding: 0.35rem 0.65rem;
  font-size: 0.78rem;
  font-weight: 600;
  color: #b8b9ff;
  transition: background 0.16s ease, transform 0.16s ease;
}
.decision-chip:hover {
  transform: translateY(-1px);
  background: rgba(123, 123, 255, 0.18);
}

@media (max-width: 820px) {
  .hero {
    grid-template-columns: 1fr;
    padding: 1.75rem;
  }
  .radar-viz {
    margin: 0 auto;
  }
}
@media (max-width: 640px) {
  .crumb-sep,
  .crumb,
  .hide-sm {
    display: none;
  }
}
@media (prefers-reduced-motion: reduce) {
  .aurora-blob,
  .radar-sweep,
  .radar-blip,
  .scan-orb,
  .spin {
    animation: none;
  }
}
</style>
