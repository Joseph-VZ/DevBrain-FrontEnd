<script setup>
import { ref, computed, watch, onMounted, onUnmounted, nextTick } from 'vue'
import { Network } from 'lucide-vue-next'

const props = defineProps({
  decisions: { type: Array, default: () => [] },
  loading: { type: Boolean, default: false },
})
const emit = defineEmits(['select'])

const STATUS = {
  aprobada: { color: '#2fe6c8', label: 'Aprobada' },
  rechazada: { color: '#ff6e8a', label: 'Rechazada' },
  pendiente: { color: '#ffb454', label: 'Pendiente' },
  obsoleta: { color: '#8a8fb5', label: 'Reemplazada' },
}

function statusOf(d) {
  return STATUS[d.status] || { color: '#7b7bff', label: d.status || 'Decisión' }
}

const nodes = ref([])
const links = ref([])

// ── Layout tipo fuerza (repulsión + atracción por linaje + gravedad) ──
function buildGraph() {
  const list = props.decisions || []
  const indexById = new Map()

  const ns = list.map((d, i) => {
    indexById.set(String(d.id), i)
    const votes = (d.votes?.approve ?? 0) + (d.votes?.reject ?? 0)
    // Semilla determinista por id para que la profundidad no salte en cada render.
    const seed = (Number(d.id) * 2654435761) % 1000 / 1000
    return {
      id: d.id,
      title: d.title,
      status: d.status,
      color: statusOf(d).color,
      votes,
      size: 16 + Math.min(votes, 10) * 2.1,
      depth: 0.2 + seed * 0.8,
      x: 50,
      y: 50,
      decision: d,
    }
  })

  const ls = []
  list.forEach((d) => {
    if (d.supersedes && indexById.has(String(d.supersedes.id))) {
      ls.push({
        source: indexById.get(String(d.id)),
        target: indexById.get(String(d.supersedes.id)),
      })
    }
  })

  // Posición inicial en círculo + jitter (un solo nodo va al centro).
  const n = ns.length
  ns.forEach((node, i) => {
    if (n === 1) {
      node.x = 50
      node.y = 48
      return
    }
    const a = (i / n) * Math.PI * 2
    node.x = 50 + Math.cos(a) * 24 + (Math.random() - 0.5) * 8
    node.y = 50 + Math.sin(a) * 24 + (Math.random() - 0.5) * 8
  })

  const iters = n > 1 ? 240 : 0
  for (let it = 0; it < iters; it++) {
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        let dx = ns[i].x - ns[j].x
        let dy = ns[i].y - ns[j].y
        let d2 = dx * dx + dy * dy || 0.01
        const d = Math.sqrt(d2)
        const f = 70 / d2
        const ux = dx / d
        const uy = dy / d
        ns[i].x += ux * f
        ns[i].y += uy * f
        ns[j].x -= ux * f
        ns[j].y -= uy * f
      }
    }
    for (const l of ls) {
      const s = ns[l.source]
      const t = ns[l.target]
      let dx = t.x - s.x
      let dy = t.y - s.y
      const d = Math.sqrt(dx * dx + dy * dy) || 0.01
      const f = (d - 20) * 0.06
      const ux = dx / d
      const uy = dy / d
      s.x += ux * f
      s.y += uy * f
      t.x -= ux * f
      t.y -= uy * f
    }
    for (const node of ns) {
      node.x += (50 - node.x) * 0.01
      node.y += (50 - node.y) * 0.01
      node.x = Math.max(9, Math.min(91, node.x))
      node.y = Math.max(11, Math.min(89, node.y))
    }
  }

  nodes.value = ns
  links.value = ls.map((l) => ({ s: ns[l.source], t: ns[l.target] }))
}

function edgePath(link) {
  const { s, t } = link
  const mx = (s.x + t.x) / 2
  const my = (s.y + t.y) / 2
  // Curva sutil desplazando el punto de control perpendicular.
  const dx = t.x - s.x
  const dy = t.y - s.y
  const cx = mx - dy * 0.12
  const cy = my + dx * 0.12
  return `M ${s.x} ${s.y} Q ${cx} ${cy} ${t.x} ${t.y}`
}

// ── Tilt 3D suave siguiendo el mouse + vaivén idle ──
const planeEl = ref(null)
const mapEl = ref(null)
const target = { rx: 0, ry: 0 }
const smooth = { rx: 0, ry: 0 }
let raf = 0
let t0 = 0
let mounted = false

function onMove(e) {
  const el = mapEl.value
  if (!el) return
  const r = el.getBoundingClientRect()
  const px = (e.clientX - r.left) / r.width - 0.5
  const py = (e.clientY - r.top) / r.height - 0.5
  target.ry = px * 30
  target.rx = -py * 24
}
function onLeave() {
  target.rx = 0
  target.ry = 0
}

function frame(ts) {
  if (!t0) t0 = ts
  const time = (ts - t0) / 1000
  // Auto-rotación / vaivén continuo (más notorio), se combina con el mouse.
  const idleY = Math.sin(time * 0.5) * 11
  const idleX = Math.cos(time * 0.37) * 6
  smooth.rx += (target.rx + idleX - smooth.rx) * 0.06
  smooth.ry += (target.ry + idleY - smooth.ry) * 0.06
  if (planeEl.value) {
    planeEl.value.style.transform = `rotateX(${smooth.rx}deg) rotateY(${smooth.ry}deg)`
  }
  raf = requestAnimationFrame(frame)
}

const hovered = ref(null)
const reduce =
  typeof window !== 'undefined' && window.matchMedia
    ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
    : false

onMounted(() => {
  mounted = true
  buildGraph()
  if (!reduce) raf = requestAnimationFrame(frame)
})
onUnmounted(() => {
  mounted = false
  cancelAnimationFrame(raf)
})

watch(
  () => props.decisions,
  () => {
    if (mounted) buildGraph()
  },
  { deep: false },
)

const legend = computed(() => Object.values(STATUS))
</script>

<template>
  <div class="neural">
    <!-- Loading -->
    <div v-if="loading" class="neural-state">
      <span class="loader-orb"></span>
      <p>Trazando el mapa de decisiones…</p>
    </div>

    <!-- Vacío -->
    <div v-else-if="!nodes.length" class="neural-state">
      <Network :size="34" :stroke-width="1.4" class="state-ic" />
      <p>Aún no hay decisiones que mapear.</p>
    </div>

    <!-- Mapa -->
    <div v-else ref="mapEl" class="map" @mousemove="onMove" @mouseleave="onLeave">
      <div ref="planeEl" class="plane">
        <svg class="edges" viewBox="0 0 100 100" preserveAspectRatio="none">
          <defs>
            <linearGradient id="edgeGrad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stop-color="rgba(123,123,255,0.55)" />
              <stop offset="100%" stop-color="rgba(47,230,200,0.4)" />
            </linearGradient>
          </defs>
          <path
            v-for="(l, i) in links"
            :key="i"
            :d="edgePath(l)"
            class="edge"
            fill="none"
            vector-effect="non-scaling-stroke"
          />
        </svg>

        <div
          v-for="node in nodes"
          :key="node.id"
          class="node-wrap"
          :style="{ left: node.x + '%', top: node.y + '%', '--z': (node.depth * 150 - 18) + 'px' }"
        >
          <button
            class="node"
            :class="{ dim: hovered && hovered.id !== node.id }"
            :style="{
              '--c': node.color,
              width: node.size + 'px',
              height: node.size + 'px',
              animationDelay: (node.depth * -3) + 's',
            }"
            :title="node.title"
            type="button"
            @click="emit('select', node.decision)"
            @mouseenter="hovered = node"
            @mouseleave="hovered = null"
          >
            <span class="node-core"></span>
          </button>
        </div>
      </div>

      <!-- Tooltip -->
      <div
        v-if="hovered"
        class="tip"
        :style="{ left: hovered.x + '%', top: hovered.y + '%' }"
      >
        <span class="tip-status" :style="{ '--c': hovered.color }">
          {{ statusOf(hovered.decision).label }}
        </span>
        <p class="tip-title">{{ hovered.title }}</p>
        <p class="tip-meta">#{{ hovered.id }} · {{ hovered.votes }} {{ hovered.votes === 1 ? 'voto' : 'votos' }} · abrir →</p>
      </div>

      <!-- Leyenda -->
      <div class="legend">
        <span v-for="s in legend" :key="s.label" class="legend-item">
          <span class="legend-dot" :style="{ background: s.color }"></span>
          {{ s.label }}
        </span>
      </div>
    </div>
  </div>
</template>

<style scoped>
.neural {
  position: relative;
  border-radius: 1.25rem;
  border: 1px solid rgba(123, 123, 255, 0.16);
  background:
    radial-gradient(70% 80% at 50% 32%, rgba(123, 123, 255, 0.16), transparent 70%),
    radial-gradient(55% 65% at 88% 105%, rgba(47, 230, 200, 0.1), transparent 70%),
    radial-gradient(50% 60% at 8% 0%, rgba(255, 110, 138, 0.07), transparent 70%),
    linear-gradient(160deg, rgba(17, 19, 43, 0.74), rgba(8, 9, 26, 0.82));
  overflow: hidden;
}
/* Sustrato neuronal: rejilla de puntos difuminada hacia los bordes. */
.neural::before {
  content: '';
  position: absolute;
  inset: 0;
  z-index: 0;
  pointer-events: none;
  background-image: radial-gradient(rgba(123, 123, 255, 0.18) 1px, transparent 1.6px);
  background-size: 24px 24px;
  mask-image: radial-gradient(circle at 50% 42%, black, transparent 80%);
}
.map {
  position: relative;
  z-index: 1;
  height: 500px;
  perspective: 780px;
  perspective-origin: 50% 45%;
}
.plane {
  position: absolute;
  inset: 0;
  transform-style: preserve-3d;
  will-change: transform;
}
.edges {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  overflow: visible;
  /* Nunca interceptar el mouse: los nodos detrás del plano deben ser clicables. */
  pointer-events: none;
}
.edge {
  stroke: url(#edgeGrad);
  stroke-width: 1.4;
  stroke-linecap: round;
  stroke-dasharray: 4 6;
  animation: flow 3.5s linear infinite;
  opacity: 0.7;
}
@keyframes flow {
  to {
    stroke-dashoffset: -20;
  }
}
.node-wrap {
  position: absolute;
  transform: translate(-50%, -50%) translateZ(var(--z));
  transform-style: preserve-3d;
}
.node {
  display: grid;
  place-items: center;
  border-radius: 9999px;
  background: radial-gradient(circle at 35% 30%, color-mix(in srgb, var(--c) 90%, white), var(--c));
  box-shadow:
    0 0 0 2px rgba(8, 9, 26, 0.6),
    0 0 26px 4px color-mix(in srgb, var(--c) 70%, transparent),
    0 14px 30px rgba(0, 0, 0, 0.5);
  cursor: pointer;
  animation: bob 5s ease-in-out infinite;
  transition: transform 0.18s ease, box-shadow 0.18s ease, opacity 0.25s ease;
}
.node-core {
  width: 34%;
  height: 34%;
  border-radius: 9999px;
  background: rgba(255, 255, 255, 0.85);
  box-shadow: 0 0 8px rgba(255, 255, 255, 0.7);
}
.node:hover {
  transform: scale(1.35);
  box-shadow:
    0 0 0 2px rgba(8, 9, 26, 0.6),
    0 0 30px 6px color-mix(in srgb, var(--c) 80%, transparent),
    0 14px 30px rgba(0, 0, 0, 0.5);
  z-index: 5;
}
.node.dim {
  opacity: 0.35;
}
@keyframes bob {
  0%, 100% {
    transform: translateY(0);
  }
  50% {
    transform: translateY(-8px);
  }
}
.tip {
  position: absolute;
  z-index: 10;
  width: 200px;
  transform: translate(-50%, calc(-100% - 18px));
  border-radius: 0.8rem;
  border: 1px solid rgba(255, 255, 255, 0.14);
  background: rgba(13, 15, 34, 0.96);
  backdrop-filter: blur(10px);
  padding: 0.7rem 0.85rem;
  box-shadow: 0 18px 40px rgba(0, 0, 0, 0.55);
  pointer-events: none;
}
.tip-status {
  display: inline-flex;
  align-items: center;
  border-radius: 9999px;
  border: 1px solid color-mix(in srgb, var(--c) 45%, transparent);
  background: color-mix(in srgb, var(--c) 14%, transparent);
  padding: 0.1rem 0.5rem;
  font-family: var(--font-mono);
  font-size: 0.62rem;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: var(--c);
}
.tip-title {
  margin-top: 0.4rem;
  font-family: var(--font-display);
  font-size: 0.92rem;
  font-weight: 700;
  line-height: 1.25;
  color: var(--color-text);
}
.tip-meta {
  margin-top: 0.3rem;
  font-family: var(--font-mono);
  font-size: 0.66rem;
  color: var(--color-faint);
}
.legend {
  position: absolute;
  left: 1rem;
  bottom: 0.9rem;
  display: flex;
  flex-wrap: wrap;
  gap: 0.9rem;
  padding: 0.5rem 0.75rem;
  border-radius: 0.7rem;
  border: 1px solid rgba(255, 255, 255, 0.08);
  background: rgba(8, 9, 26, 0.55);
  backdrop-filter: blur(8px);
}
.legend-item {
  display: flex;
  align-items: center;
  gap: 0.4rem;
  font-size: 0.68rem;
  color: var(--color-muted);
}
.legend-dot {
  width: 0.6rem;
  height: 0.6rem;
  border-radius: 9999px;
}
.neural-state {
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 0.9rem;
  height: 340px;
  color: var(--color-faint);
  text-align: center;
}
.state-ic {
  color: var(--color-iris);
  opacity: 0.7;
}
.loader-orb {
  width: 2.4rem;
  height: 2.4rem;
  border-radius: 9999px;
  background: radial-gradient(circle at 35% 30%, #9a9bff, var(--color-iris));
  box-shadow: 0 0 26px rgba(123, 123, 255, 0.6);
  animation: pulse 1.3s ease-in-out infinite;
}
@keyframes pulse {
  50% {
    transform: scale(1.2);
    opacity: 0.7;
  }
}
@media (max-width: 640px) {
  .map {
    height: 380px;
  }
}
@media (prefers-reduced-motion: reduce) {
  .edge,
  .node,
  .loader-orb {
    animation: none;
  }
}
</style>
