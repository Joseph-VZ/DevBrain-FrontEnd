<script setup>
import { ref, computed, onMounted } from 'vue'
import { Doughnut } from 'vue-chartjs'
import { Chart as ChartJS, ArcElement, Tooltip, Legend } from 'chart.js'
import { ChartPie } from 'lucide-vue-next'
import api from '@/services/api'

ChartJS.register(ArcElement, Tooltip, Legend)

const props = defineProps({
  projectId: {
    type: [String, Number],
    required: true,
  },
})

const stats = ref({ aprobadas: 0, rechazadas: 0, pendientes: 0 })
const isLoading = ref(true)
const errorMsg = ref(null)

async function fetchStats() {
  isLoading.value = true
  errorMsg.value = null
  try {
    const { data } = await api.get(`/projects/${props.projectId}/stats`)
    stats.value = {
      aprobadas: data.aprobadas ?? 0,
      rechazadas: data.rechazadas ?? 0,
      pendientes: data.pendientes ?? 0,
    }
  } catch (error) {
    console.error('Error cargando estados de decisiones:', error)
    errorMsg.value = 'No se pudieron cargar las estadísticas.'
  } finally {
    isLoading.value = false
  }
}

onMounted(fetchStats)

const total = computed(
  () => stats.value.aprobadas + stats.value.rechazadas + stats.value.pendientes,
)

// Colores alineados con los tonos de estado del resto de la app.
const COLORS = { aprobadas: '#2fe6c8', rechazadas: '#ff6e8a', pendientes: '#ffb454' }

const segments = computed(() => [
  { key: 'aprobadas', label: 'Aprobadas', value: stats.value.aprobadas, color: COLORS.aprobadas },
  { key: 'rechazadas', label: 'Rechazadas', value: stats.value.rechazadas, color: COLORS.rechazadas },
  { key: 'pendientes', label: 'Pendientes', value: stats.value.pendientes, color: COLORS.pendientes },
])

function pct(value) {
  return total.value ? Math.round((value / total.value) * 100) : 0
}

const chartData = computed(() => ({
  labels: segments.value.map((s) => s.label),
  datasets: [
    {
      data: segments.value.map((s) => s.value),
      backgroundColor: segments.value.map((s) => s.color),
      borderColor: 'rgba(8, 9, 26, 0.85)',
      borderWidth: 3,
      hoverOffset: 6,
    },
  ],
}))

const chartOptions = {
  cutout: '70%',
  responsive: true,
  maintainAspectRatio: false,
  plugins: {
    legend: { display: false },
    tooltip: {
      backgroundColor: 'rgba(17, 19, 43, 0.96)',
      borderColor: 'rgba(123, 123, 255, 0.3)',
      borderWidth: 1,
      padding: 10,
      cornerRadius: 8,
      titleColor: '#eaebf5',
      bodyColor: '#a9abcd',
      callbacks: {
        label: (ctx) => ` ${ctx.parsed} (${pct(ctx.parsed)}%)`,
      },
    },
  },
}

defineExpose({ fetchStats })
</script>

<template>
  <div class="chart-card">
    <div class="chart-head">
      <p class="eyebrow">Distribución</p>
      <h3 class="chart-title">Estado de decisiones</h3>
    </div>

    <div v-if="isLoading" class="skeleton-donut"></div>

    <p v-else-if="errorMsg" class="alert-error">{{ errorMsg }}</p>

    <div v-else-if="total === 0" class="empty">
      <ChartPie :size="30" :stroke-width="1.6" class="empty-ic" />
      <p class="mt-2 text-sm text-muted">No existen decisiones registradas.</p>
    </div>

    <div v-else class="donut-layout">
      <div class="donut">
        <Doughnut :data="chartData" :options="chartOptions" />
        <div class="donut-center">
          <strong>{{ total }}</strong>
          <small>decisiones</small>
        </div>
      </div>

      <ul class="legend">
        <li v-for="s in segments" :key="s.key" class="legend-row">
          <span class="legend-dot" :style="{ background: s.color }"></span>
          <span class="legend-label">{{ s.label }}</span>
          <span class="legend-count">{{ s.value }}</span>
          <span class="legend-pct">{{ pct(s.value) }}%</span>
        </li>
      </ul>
    </div>
  </div>
</template>

<style scoped>
.chart-card {
  border-radius: 1rem;
  border: 1px solid rgba(255, 255, 255, 0.1);
  background: linear-gradient(135deg, rgba(23, 26, 56, 0.92), rgba(8, 9, 26, 0.72));
  padding: 1.5rem;
  box-shadow: 0 18px 50px rgba(0, 0, 0, 0.22);
}
.chart-head {
  margin-bottom: 0.25rem;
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
.donut-layout {
  display: flex;
  align-items: center;
  gap: 1.75rem;
  margin-top: 1.25rem;
}
.donut {
  position: relative;
  width: 170px;
  height: 170px;
  flex-shrink: 0;
}
.donut-center {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  pointer-events: none;
}
.donut-center strong {
  font-family: var(--font-display);
  font-size: 2.1rem;
  font-weight: 900;
  line-height: 1;
  color: var(--color-text);
}
.donut-center small {
  margin-top: 0.2rem;
  font-family: var(--font-mono);
  font-size: 0.58rem;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: var(--color-faint);
}
.legend {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 0.6rem;
}
.legend-row {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  border-radius: 0.6rem;
  padding: 0.5rem 0.7rem;
  background: rgba(8, 9, 26, 0.4);
  border: 1px solid rgba(255, 255, 255, 0.06);
}
.legend-dot {
  width: 0.7rem;
  height: 0.7rem;
  flex-shrink: 0;
  border-radius: 0.25rem;
}
.legend-label {
  font-size: 0.85rem;
  font-weight: 600;
  color: var(--color-text);
}
.legend-count {
  margin-left: auto;
  font-family: var(--font-display);
  font-weight: 800;
  color: var(--color-text);
}
.legend-pct {
  width: 2.6rem;
  text-align: right;
  font-family: var(--font-mono);
  font-size: 0.75rem;
  color: var(--color-faint);
}
.skeleton-donut {
  width: 170px;
  height: 170px;
  margin: 1.25rem auto 0;
  border-radius: 9999px;
  background: conic-gradient(rgba(255, 255, 255, 0.1), rgba(255, 255, 255, 0.03), rgba(255, 255, 255, 0.1));
  mask: radial-gradient(circle, transparent 58%, black 60%);
  animation: pulse 1.4s ease-in-out infinite;
}
@keyframes pulse {
  50% {
    opacity: 0.55;
  }
}
.empty {
  padding: 2.25rem 1rem;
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
@media (max-width: 560px) {
  .donut-layout {
    flex-direction: column;
  }
}
@media (prefers-reduced-motion: reduce) {
  .skeleton-donut {
    animation: none;
  }
}
</style>
