<script setup>
import { ref, computed, onMounted } from 'vue'
import { Users, Crown } from 'lucide-vue-next'
import api from '@/services/api'

const props = defineProps({
  projectId: {
    type: [String, Number],
    required: true,
  },
})

const porMiembro = ref([])
const isLoading = ref(true)
const errorMsg = ref(null)

async function fetchStats() {
  isLoading.value = true
  errorMsg.value = null
  try {
    const { data } = await api.get(`/projects/${props.projectId}/stats`)
    porMiembro.value = data.porMiembro ?? []
  } catch (err) {
    console.error('Error al cargar estadísticas del equipo:', err)
    errorMsg.value = 'No se pudieron cargar los datos de actividad del equipo.'
  } finally {
    isLoading.value = false
  }
}

onMounted(fetchStats)

// Miembros normalizados y ordenados por contribución total (ranking).
const ranking = computed(() =>
  porMiembro.value
    .map((m) => ({
      userId: m.userId,
      name: m.name,
      dec: m.decisionesPropuestas ?? 0,
      votos: m.votosEmitidos ?? 0,
      total: (m.decisionesPropuestas ?? 0) + (m.votosEmitidos ?? 0),
    }))
    .sort((a, b) => b.total - a.total),
)

const maxTotal = computed(() => Math.max(1, ...ranking.value.map((m) => m.total)))

const hasActivity = computed(() => ranking.value.some((m) => m.total > 0))

function initials(name) {
  const base = name || 'U'
  return base
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()
}

function segWidth(value) {
  return (value / maxTotal.value) * 100
}

defineExpose({ fetchStats })
</script>

<template>
  <div class="activity-card">
    <div class="chart-head">
      <div>
        <p class="eyebrow">Colaboración</p>
        <h3 class="chart-title">Ranking de actividad</h3>
      </div>
      <div class="legend">
        <span class="legend-item">
          <span class="legend-dot dot-iris"></span>
          Decisiones
        </span>
        <span class="legend-item">
          <span class="legend-dot dot-teal"></span>
          Votos
        </span>
      </div>
    </div>

    <!-- Loading -->
    <div v-if="isLoading" class="mt-6 space-y-3">
      <div v-for="n in 3" :key="n" class="rank-row skeleton">
        <span class="rank-badge skeleton-block"></span>
        <span class="avatar skeleton-block"></span>
        <div class="rank-body">
          <div class="skeleton-line w-28"></div>
          <div class="skeleton-line w-full"></div>
        </div>
      </div>
    </div>

    <!-- Error -->
    <p v-else-if="errorMsg" class="alert-error mt-6">{{ errorMsg }}</p>

    <!-- Estado vacío -->
    <div v-else-if="!ranking.length || !hasActivity" class="empty">
      <Users :size="30" :stroke-width="1.6" class="empty-ic" />
      <p class="mt-2 text-sm text-muted">Todavía no hay actividad registrada en este proyecto.</p>
    </div>

    <!-- Ranking -->
    <div v-else class="mt-5 space-y-2.5">
      <div
        v-for="(m, i) in ranking"
        :key="m.userId"
        class="rank-row"
        :class="{ leader: i === 0 && m.total > 0 }"
      >
        <span class="rank-badge" :class="`pos-${i + 1}`">{{ i + 1 }}</span>
        <span class="avatar">{{ initials(m.name) }}</span>

        <div class="rank-body">
          <div class="rank-head">
            <span class="rank-name">
              {{ m.name }}
              <Crown v-if="i === 0 && m.total > 0" :size="13" :stroke-width="2.2" class="crown" />
            </span>
            <span class="rank-total">{{ m.total }}</span>
          </div>

          <div class="stack-track">
            <div class="seg seg-iris" :style="{ width: segWidth(m.dec) + '%' }"></div>
            <div class="seg seg-teal" :style="{ width: segWidth(m.votos) + '%' }"></div>
          </div>

          <p class="rank-sub">{{ m.dec }} decisiones · {{ m.votos }} votos</p>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.activity-card {
  border-radius: 1rem;
  border: 1px solid rgba(255, 255, 255, 0.1);
  background: linear-gradient(135deg, rgba(23, 26, 56, 0.92), rgba(8, 9, 26, 0.72));
  padding: 1.5rem;
  box-shadow: 0 18px 50px rgba(0, 0, 0, 0.22);
}
.chart-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
}
.eyebrow {
  font-family: var(--font-mono);
  font-size: 0.7rem;
  letter-spacing: 0.18em;
  text-transform: uppercase;
  color: var(--color-teal);
}
.chart-title {
  margin-top: 0.25rem;
  font-family: var(--font-display);
  font-size: 1.2rem;
  font-weight: 800;
}
.legend {
  display: flex;
  gap: 1rem;
}
.legend-item {
  display: flex;
  align-items: center;
  gap: 0.4rem;
  font-size: 0.72rem;
  color: var(--color-muted);
}
.legend-dot {
  width: 0.6rem;
  height: 0.6rem;
  border-radius: 0.2rem;
}
.dot-iris {
  background: var(--color-iris);
}
.dot-teal {
  background: var(--color-teal);
}

/* ── Fila del ranking ── */
.rank-row {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  border-radius: 0.85rem;
  border: 1px solid rgba(255, 255, 255, 0.07);
  background: rgba(8, 9, 26, 0.38);
  padding: 0.8rem 0.95rem;
  transition: border-color 0.16s ease, background 0.16s ease, transform 0.16s ease;
}
.rank-row:hover {
  transform: translateX(3px);
  border-color: rgba(123, 123, 255, 0.28);
  background: rgba(23, 26, 56, 0.55);
}
.rank-row.leader {
  border-color: rgba(255, 180, 84, 0.32);
  background: linear-gradient(90deg, rgba(255, 180, 84, 0.08), rgba(8, 9, 26, 0.38) 45%);
}
.rank-badge {
  display: grid;
  width: 1.55rem;
  height: 1.55rem;
  flex-shrink: 0;
  place-items: center;
  border-radius: 0.5rem;
  border: 1px solid rgba(255, 255, 255, 0.1);
  background: rgba(255, 255, 255, 0.04);
  font-family: var(--font-mono);
  font-size: 0.78rem;
  font-weight: 800;
  color: var(--color-muted);
}
.rank-badge.pos-1 {
  border-color: rgba(255, 180, 84, 0.4);
  background: rgba(255, 180, 84, 0.14);
  color: var(--color-amber);
}
.rank-badge.pos-2 {
  border-color: rgba(200, 205, 225, 0.35);
  background: rgba(200, 205, 225, 0.12);
  color: #c8cde1;
}
.rank-badge.pos-3 {
  border-color: rgba(205, 145, 105, 0.35);
  background: rgba(205, 145, 105, 0.12);
  color: #d8a583;
}
.avatar {
  display: inline-grid;
  width: 2.1rem;
  height: 2.1rem;
  flex-shrink: 0;
  place-items: center;
  border-radius: 9999px;
  background: linear-gradient(135deg, var(--color-iris), var(--color-teal));
  color: #08091a;
  font-family: var(--font-display);
  font-size: 0.74rem;
  font-weight: 900;
}
.rank-body {
  flex: 1;
  min-width: 0;
}
.rank-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
}
.rank-name {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 0.9rem;
  font-weight: 700;
}
.crown {
  flex-shrink: 0;
  color: var(--color-amber);
}
.rank-total {
  flex-shrink: 0;
  font-family: var(--font-display);
  font-size: 1.05rem;
  font-weight: 900;
  color: var(--color-text);
}
.stack-track {
  display: flex;
  height: 0.6rem;
  margin-top: 0.5rem;
  border-radius: 9999px;
  background: rgba(255, 255, 255, 0.06);
  overflow: hidden;
}
.seg {
  height: 100%;
  transition: width 0.6s cubic-bezier(0.22, 0.61, 0.36, 1);
}
.seg-iris {
  background: linear-gradient(90deg, var(--color-iris), #9a9bff);
}
.seg-teal {
  background: linear-gradient(90deg, #2fe6c8, #7bffe4);
}
.rank-sub {
  margin-top: 0.45rem;
  font-family: var(--font-mono);
  font-size: 0.68rem;
  color: var(--color-faint);
}

/* ── Skeleton / vacío / error ── */
.skeleton-block {
  background: rgba(255, 255, 255, 0.06);
  animation: shimmer 1.4s infinite;
}
.skeleton-line {
  height: 0.6rem;
  border-radius: 9999px;
  background: linear-gradient(90deg, rgba(17, 19, 43, 0.7), rgba(255, 255, 255, 0.08), rgba(17, 19, 43, 0.7));
  background-size: 220% 100%;
  animation: shimmer 1.4s infinite;
}
.skeleton-line + .skeleton-line {
  margin-top: 0.5rem;
}
@keyframes shimmer {
  to {
    background-position: -220% 0;
  }
}
.empty {
  padding: 2.5rem 1rem;
  text-align: center;
}
.empty-ic {
  color: var(--color-faint);
  opacity: 0.7;
}
.alert-error {
  border-radius: 0.75rem;
  border: 1px solid rgba(255, 110, 138, 0.28);
  background: rgba(255, 110, 138, 0.1);
  padding: 0.85rem 1rem;
  color: var(--color-rose);
}
@media (prefers-reduced-motion: reduce) {
  .seg,
  .skeleton-line,
  .skeleton-block,
  .rank-row {
    transition: none;
    animation: none;
  }
}
</style>
