<script setup>
import { computed, onMounted, ref } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { decisionService } from '@/services/decisionService'
import { projectService } from '@/services/projectService'
import { statsService } from '@/services/statsService'
import { useAuthStore } from '@/stores/auth'
import {
  Users,
  Plus,
  ArrowLeft,
  Search,
  Trash2,
  X,
  Crown,
  Code2,
  Eye,
  User,
  Brain,
  Vote,
  AlertTriangle,
  ArrowLeftRight,
  Lock,
  Clock,
  Network,
  List,
  KanbanSquare,
  Radar,
} from 'lucide-vue-next'
import TeamActivityChart from '@/components/TeamActivityChart.vue'
import DecisionChart from '@/components/DecisionChart.vue'
import NeuralDecisionMap from '@/components/NeuralDecisionMap.vue'
import ConfirmModal from '@/components/common/ConfirmModal.vue'

const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()

const currentUserId = computed(() => authStore.user?.id)

const projectId = computed(() => route.params.projectId)

const decisions = ref([])
const project = ref(null)
const errorMessage = ref('')
const isLoading = ref(true)

// Participantes / invitaciones
const showMembers = ref(false)
const members = ref([])
const invitations = ref([])
const inviteEmail = ref('')
const inviteRole = ref('colaborador')
const inviteError = ref('')
const inviteOk = ref('')
const isInviting = ref(false)
const stats = ref({ totalDecisions: 0, totalVotes: 0, activeMembers: 0 })
const statsLoading = ref(true)

const projectName = computed(() => project.value?.name || project.value?.nombre || 'Proyecto')
const projectDescription = computed(
  () => project.value?.description || 'El historial cronológico de decisiones de este proyecto. Lo más reciente primero.',
)
const isAdmin = computed(() => project.value?.role === 'administrador')

// Rol del usuario en el proyecto: etiqueta + icono + tono para el badge del hero.
const roleInfo = computed(() => {
  const map = {
    administrador: { label: 'Administrador', icon: Crown, tone: 'amber' },
    desarrollador: { label: 'Desarrollador', icon: Code2, tone: 'iris' },
    colaborador: { label: 'Colaborador', icon: Users, tone: 'iris' },
    lector: { label: 'Lector', icon: Eye, tone: 'muted' },
  }
  return map[project.value?.role] || { label: 'Miembro', icon: User, tone: 'iris' }
})

// Stack de avatares del hero.
const visibleMembers = computed(() => members.value.slice(0, 5))
const extraMembers = computed(() => Math.max(0, members.value.length - visibleMembers.value.length))

// Fecha de creación del proyecto para el encabezado.
const projectCreated = computed(() => {
  const value = project.value?.createdAt
  if (!value) return ''
  const date = new Date(value)
  return Number.isNaN(date.getTime())
    ? ''
    : new Intl.DateTimeFormat('es-MX', { day: '2-digit', month: 'long', year: 'numeric' }).format(date)
})

const roleLabels = {
  administrador: 'Administrador',
  desarrollador: 'Desarrollador',
  colaborador: 'Colaborador',
  lector: 'Lector',
}

function initials(name, email) {
  const base = name || email || 'U'
  return base
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()
}

async function loadMembers() {
  try {
    const [membersResponse, invitationsResponse] = await Promise.all([
      projectService.getMembers(projectId.value),
      projectService.getInvitations(projectId.value),
    ])
    members.value = membersResponse.data
    invitations.value = invitationsResponse.data.filter((item) => item.status === 'pendiente')
  } catch {
    // No bloqueamos el timeline si falla la carga de miembros.
  }
}

function openMembers() {
  showMembers.value = true
  loadMembers()
}

async function cancelInvite(invitation) {
  inviteError.value = ''
  inviteOk.value = ''

  try {
    await projectService.cancelInvitation(projectId.value, invitation.id)
    invitations.value = invitations.value.filter((item) => item.id !== invitation.id)
    inviteOk.value = `Invitación a ${invitation.email} cancelada.`
  } catch (error) {
    inviteError.value = error.response?.data?.error || 'No se pudo cancelar la invitación.'
  }
}

// Eliminar participante (solo administradores).
const memberToRemove = ref(null)
const isRemovingMember = ref(false)

function askRemoveMember(member) {
  memberToRemove.value = member
}

async function confirmRemoveMember() {
  if (!memberToRemove.value) return

  isRemovingMember.value = true
  inviteError.value = ''
  inviteOk.value = ''

  const target = memberToRemove.value

  try {
    await projectService.removeMember(projectId.value, target.id)
    members.value = members.value.filter((item) => item.id !== target.id)
    inviteOk.value = `${target.name || target.email} fue eliminado del proyecto.`
    memberToRemove.value = null
  } catch (error) {
    inviteError.value = error.response?.data?.error || 'No se pudo quitar al participante.'
  } finally {
    isRemovingMember.value = false
  }
}

async function sendInvite() {
  inviteError.value = ''
  inviteOk.value = ''

  const email = inviteEmail.value.trim()
  if (!email) {
    inviteError.value = 'Ingresa un correo.'
    return
  }

  isInviting.value = true

  try {
    await projectService.invite(projectId.value, { email, role: inviteRole.value })
    inviteOk.value = `Invitación enviada a ${email}.`
    inviteEmail.value = ''
    await loadMembers()
  } catch (error) {
    inviteError.value = error.response?.data?.error || 'No se pudo enviar la invitación.'
  } finally {
    isInviting.value = false
  }
}

const dateFormatter = new Intl.DateTimeFormat('es-MX', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
})

function formatDate(value) {
  if (!value) return 'Sin fecha'
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? 'Sin fecha' : dateFormatter.format(date)
}

const statusMeta = {
  aprobada: { label: 'Aprobada', tone: 'teal' },
  rechazada: { label: 'Rechazada', tone: 'rose' },
  pendiente: { label: 'Pendiente', tone: 'amber' },
  obsoleta: { label: 'Reemplazada', tone: 'muted' },
}

// Formato corto para la fecha de cierre de votación en las tarjetas.
const closeDateFormatter = new Intl.DateTimeFormat('es-MX', {
  day: '2-digit',
  month: 'short',
  hour: '2-digit',
  minute: '2-digit',
})

function formatCloseDate(value) {
  if (!value) return ''
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? '' : closeDateFormatter.format(date)
}

function statusFor(decision) {
  return statusMeta[decision.status] || statusMeta.pendiente
}

const searchQuery = ref('')

// Vista de la memoria: mapa neuronal (grafo) o lista cronológica.
const viewMode = ref('graph')

// Decisiones: es lo principal, se muestra en cuanto responde el endpoint
// (sin esperar a stats ni al proyecto → el mapa aparece más rápido).
async function loadTimeline() {
  isLoading.value = true
  errorMessage.value = ''

  try {
    const { data } = await decisionService.getDecisions(projectId.value, searchQuery.value.trim())
    decisions.value = data
  } catch (error) {
    errorMessage.value = 'No se pudieron cargar las decisiones del proyecto.'
  } finally {
    isLoading.value = false
  }
}

// Metadatos (proyecto + estadísticas) en paralelo, sin bloquear las decisiones.
async function loadMeta() {
  statsLoading.value = true

  try {
    const [projectsResponse, statsResponse] = await Promise.all([
      projectService.getProjects().catch(() => ({ data: [] })),
      statsService.getProjectStats(projectId.value).catch(() => ({
        data: { totalDecisiones: 0, totalVotos: 0, totalMiembros: 0 },
      })),
    ])

    project.value = projectsResponse.data.find((item) => String(item.id) === String(projectId.value))
    stats.value = statsResponse.data
  } finally {
    statsLoading.value = false
  }
}

function goToDecision(decision) {
  router.push({
    name: 'decision-detail',
    params: { projectId: projectId.value, decisionId: decision.id },
  })
}

onMounted(() => {
  loadTimeline()
  loadMeta()
  loadMembers()
})
</script>

<template>
  <main class="min-h-screen bg-void text-text">
    <!-- Fondo aurora animado -->
    <div class="aurora" aria-hidden="true">
      <span class="aurora-blob blob-iris"></span>
      <span class="aurora-blob blob-teal"></span>
      <span class="aurora-blob blob-rose"></span>
      <span class="aurora-grid"></span>
    </div>

    <header class="cmd-header">
      <nav class="mx-auto flex max-w-6xl items-center justify-between gap-4 px-6 py-4">
        <div class="flex min-w-0 items-center gap-3">
          <RouterLink to="/dashboard" class="flex items-center gap-2.5">
            <span class="logo-node"></span>
            <span class="font-display text-lg font-bold">DevBrain</span>
          </RouterLink>
          <span class="crumb-sep">/</span>
          <span class="crumb-project">{{ projectName }}</span>
        </div>

        <div class="flex items-center gap-2.5">
          <button class="header-btn" type="button" @click="openMembers">
            <Users :size="16" :stroke-width="2" />
            <span class="hide-sm">Participantes</span>
            <span class="btn-badge">{{ members.length }}</span>
          </button>
          <RouterLink class="header-btn primary" :to="{ name: 'decision-create', params: { projectId } }">
            <Plus :size="16" :stroke-width="2.5" />
            <span class="hide-sm">Nueva decisión</span>
          </RouterLink>
        </div>
      </nav>
    </header>

    <!-- Panel de participantes / invitaciones -->
    <Transition name="drawer">
      <div v-if="showMembers" class="drawer-overlay" @click.self="showMembers = false">
        <aside class="drawer">
          <!-- Cabecera -->
          <div class="drawer-head">
            <div class="flex items-start justify-between">
              <div class="flex items-center gap-3">
                <span class="drawer-icon"><Users :size="22" :stroke-width="2" /></span>
                <div>
                  <p class="font-mono text-xs uppercase tracking-[0.2em] text-iris">Participantes</p>
                  <h2 class="mt-1 font-display text-2xl font-bold leading-tight">{{ projectName }}</h2>
                </div>
              </div>
              <button class="drawer-close" type="button" @click="showMembers = false">×</button>
            </div>

            <div class="drawer-summary">
              <span class="summary-pill">
                <strong>{{ members.length }}</strong> {{ members.length === 1 ? 'miembro' : 'miembros' }}
              </span>
              <span class="summary-pill amber">
                <strong>{{ invitations.length }}</strong> {{ invitations.length === 1 ? 'pendiente' : 'pendientes' }}
              </span>
            </div>
          </div>

          <!-- Invitar -->
          <form class="invite-box mt-5" @submit.prevent="sendInvite">
            <p class="field-label">Invitar por correo</p>
            <div class="mt-2 flex flex-col gap-2">
              <input
                v-model="inviteEmail"
                class="field-input"
                type="email"
                placeholder="persona@empresa.com"
              />
              <div class="flex gap-2">
                <select v-model="inviteRole" class="field-input flex-1">
                  <option value="colaborador">Colaborador</option>
                  <option value="desarrollador">Desarrollador</option>
                  <option value="administrador">Administrador</option>
                  <option value="lector">Lector</option>
                </select>
                <button class="invite-btn" type="submit" :disabled="isInviting">
                  {{ isInviting ? '...' : 'Invitar' }}
                </button>
              </div>
            </div>
            <p v-if="inviteError" class="invite-msg error">{{ inviteError }}</p>
            <p v-if="inviteOk" class="invite-msg ok">{{ inviteOk }}</p>
          </form>

          <!-- Miembros -->
          <div class="mt-7">
            <p class="section-label">En el equipo</p>
            <ul class="mt-3 space-y-2">
              <li v-for="member in members" :key="member.id" class="member-row">
                <span class="member-avatar">{{ initials(member.name, member.email) }}</span>
                <div class="min-w-0">
                  <p class="flex items-center gap-2 truncate text-sm font-semibold">
                    <span class="truncate">{{ member.name || member.email }}</span>
                    <span v-if="member.id === currentUserId" class="you-badge">Tú</span>
                  </p>
                  <p class="truncate text-xs text-muted">{{ member.email }}</p>
                </div>
                <span class="member-role" :class="`role-${member.role}`">
                  {{ roleLabels[member.role] || member.role }}
                </span>
                <button
                  v-if="isAdmin && member.id !== currentUserId"
                  class="member-remove"
                  type="button"
                  title="Quitar del proyecto"
                  @click="askRemoveMember(member)"
                >
                  <Trash2 :size="15" :stroke-width="2" />
                </button>
              </li>
            </ul>
          </div>

          <!-- Invitaciones pendientes -->
          <div v-if="invitations.length" class="mt-6">
            <p class="section-label">Invitaciones pendientes</p>
            <ul class="mt-3 space-y-2">
              <li v-for="invite in invitations" :key="invite.id" class="member-row pending">
                <span class="member-avatar pending-avatar">@</span>
                <div class="min-w-0">
                  <p class="truncate text-sm font-semibold">{{ invite.email }}</p>
                  <p class="truncate text-xs text-muted">{{ roleLabels[invite.role] || invite.role }}</p>
                </div>
                <span class="member-role pending-chip">Pendiente</span>
                <button
                  class="member-remove"
                  type="button"
                  title="Cancelar invitación"
                  @click="cancelInvite(invite)"
                >
                  <X :size="15" :stroke-width="2.2" />
                </button>
              </li>
            </ul>
          </div>
        </aside>
      </div>
    </Transition>

    <ConfirmModal
      :open="Boolean(memberToRemove)"
      title="Quitar participante"
      :message="`¿Seguro que quieres quitar a '${memberToRemove?.name || memberToRemove?.email || ''}' del proyecto? Perderá acceso de inmediato.`"
      confirm-text="Quitar"
      cancel-text="Cancelar"
      :is-loading="isRemovingMember"
      @confirm="confirmRemoveMember"
      @cancel="memberToRemove = null"
    />

    <section class="relative mx-auto max-w-6xl px-6 pb-16 pt-8">
      <RouterLink class="back-chip" :to="{ name: 'projects' }">
        <ArrowLeft :size="14" :stroke-width="2.2" />
        Proyectos
      </RouterLink>

      <!-- HERO -->
      <div class="hero mt-4">
        <div class="hero-content">
          <div class="hero-eyebrow">
            <span class="pill">Proyecto #{{ projectId }}</span>
            <span v-if="projectCreated" class="hero-meta">creado el {{ projectCreated }}</span>
            <span class="hero-role" :class="`tone-${roleInfo.tone}`">
              <component :is="roleInfo.icon" :size="13" :stroke-width="2.2" />
              {{ roleInfo.label }}
            </span>
          </div>

          <h1 class="hero-title">{{ projectName }}</h1>
          <p class="hero-desc">{{ projectDescription }}</p>

          <div class="hero-footer">
            <button
              class="avatar-stack"
              type="button"
              :title="`${members.length} participantes`"
              @click="openMembers"
            >
              <span
                v-for="member in visibleMembers"
                :key="member.id"
                class="stack-avatar"
              >{{ initials(member.name, member.email) }}</span>
              <span v-if="extraMembers" class="stack-avatar more">+{{ extraMembers }}</span>
              <span v-if="!members.length" class="stack-avatar ghost">?</span>
              <span class="stack-label">
                {{ members.length }} {{ members.length === 1 ? 'participante' : 'participantes' }}
              </span>
            </button>

            <RouterLink class="hero-cta secondary" :to="{ name: 'project-radar', params: { projectId } }">
              <Radar :size="18" :stroke-width="2.2" />
              Radar IA
            </RouterLink>

            <RouterLink class="hero-cta secondary" :to="{ name: 'project-kanban', params: { projectId } }">
              <KanbanSquare :size="18" :stroke-width="2.2" />
              Tablero Kanban
            </RouterLink>

            <RouterLink class="hero-cta" :to="{ name: 'decision-create', params: { projectId } }">
              <Plus :size="18" :stroke-width="2.5" />
              Registrar decisión
            </RouterLink>
          </div>
        </div>

        <!-- Núcleo de memoria (aritos) -->
        <div class="hero-orbit-wrap" aria-hidden="true">
          <div class="hero-orbit">
            <span class="orbit-ring ring-1"></span>
            <span class="orbit-ring ring-2"></span>
            <span class="orbit-ring ring-3"></span>
            <div class="orbit-core">
              <strong>{{ statsLoading ? '·' : (stats.totalDecisiones ?? 0) }}</strong>
            </div>
          </div>
          <span class="orbit-caption">decisiones registradas</span>
        </div>
      </div>

      <!-- STATS -->
      <div class="stats-grid mt-6">
        <template v-if="statsLoading">
          <div v-for="i in 3" :key="i" class="skeleton-card stat-skeleton"></div>
        </template>
        <template v-else>
          <article class="stat-card">
            <div class="stat-top">
              <span class="stat-icon icon-iris"><Brain :size="20" :stroke-width="2" /></span>
              <span class="stat-label">Decisiones</span>
            </div>
            <strong class="stat-value">{{ stats.totalDecisiones }}</strong>
            <span class="stat-hint">en la memoria del proyecto</span>
          </article>
          <article class="stat-card">
            <div class="stat-top">
              <span class="stat-icon icon-teal"><Vote :size="20" :stroke-width="2" /></span>
              <span class="stat-label">Votos</span>
            </div>
            <strong class="stat-value">{{ stats.totalVotos }}</strong>
            <span class="stat-hint">emitidos por el equipo</span>
          </article>
          <article class="stat-card">
            <div class="stat-top">
              <span class="stat-icon icon-amber"><Users :size="20" :stroke-width="2" /></span>
              <span class="stat-label">Miembros</span>
            </div>
            <strong class="stat-value">{{ stats.totalMiembros }}</strong>
            <span class="stat-hint">activos en el proyecto</span>
          </article>
        </template>
      </div>

      <!-- MEMORIA: mapa neuronal / lista -->
      <div class="section-head decisions-head mt-12">
        <div>
          <p class="eyebrow-mono">Memoria viva</p>
          <h2 class="section-title-lg">
            {{ decisions.length }} {{ decisions.length === 1 ? 'decisión conectada' : 'decisiones conectadas' }}
          </h2>
        </div>
        <div class="memory-tools">
          <div class="view-toggle">
            <button type="button" :class="{ active: viewMode === 'graph' }" @click="viewMode = 'graph'">
              <Network :size="15" :stroke-width="2" />
              <span class="hide-xs">Mapa</span>
            </button>
            <button type="button" :class="{ active: viewMode === 'list' }" @click="viewMode = 'list'">
              <List :size="15" :stroke-width="2" />
              <span class="hide-xs">Lista</span>
            </button>
          </div>
          <div class="search-box">
            <Search class="search-icon" :size="16" :stroke-width="2" />
            <input
              v-model="searchQuery"
              class="search-input"
              type="search"
              placeholder="¿Por qué elegimos...?"
              @keyup.enter="loadTimeline"
              @search="loadTimeline"
            />
          </div>
          <button class="ghost-btn" type="button" @click="loadTimeline">Buscar</button>
        </div>
      </div>

      <p v-if="errorMessage" class="alert-error mt-6">{{ errorMessage }}</p>

      <!-- Mapa neuronal 3D -->
      <NeuralDecisionMap
        v-else-if="viewMode === 'graph'"
        class="mt-6"
        :decisions="decisions"
        :loading="isLoading"
        @select="goToDecision"
      />

      <div v-else-if="isLoading" class="mt-6 space-y-4">
        <div v-for="item in 3" :key="item" class="skeleton-card"></div>
      </div>

      <ol v-else-if="decisions.length" class="timeline mt-8">
        <li v-for="decision in decisions" :key="decision.id" class="timeline-row">
          <span class="timeline-dot" :class="`dot-${statusFor(decision).tone}`"></span>

          <article
            class="decision-card"
            role="button"
            tabindex="0"
            @click="goToDecision(decision)"
            @keydown.enter="goToDecision(decision)"
          >
            <div class="flex items-start justify-between gap-4">
              <div class="min-w-0">
                <p class="font-mono text-xs text-faint">{{ formatDate(decision.createdAt) }}</p>
                <h3 class="mt-1.5 font-display text-2xl font-semibold">{{ decision.title }}</h3>
              </div>
              <span class="status-chip" :class="`chip-${statusFor(decision).tone}`">
                {{ statusFor(decision).label }}
              </span>
            </div>

            <p class="mt-3 line-clamp-2 text-sm leading-relaxed text-muted">{{ decision.description }}</p>

            <div
              v-if="decision.supersededBy || decision.supersedes || decision.closesAt"
              class="mt-3 flex flex-wrap items-center gap-2"
            >
              <span v-if="decision.supersededBy" class="meta-badge rose">
                <AlertTriangle :size="12" :stroke-width="2.2" />
                Reemplazada por #{{ decision.supersededBy.id }}
              </span>
              <span v-if="decision.supersedes" class="meta-badge iris">
                <ArrowLeftRight :size="12" :stroke-width="2.2" />
                Reemplaza a #{{ decision.supersedes.id }}
              </span>
              <span
                v-if="decision.closesAt"
                class="meta-badge"
                :class="decision.votingClosed ? 'muted' : 'teal'"
              >
                <component :is="decision.votingClosed ? Lock : Clock" :size="12" :stroke-width="2.2" />
                {{ decision.votingClosed ? 'Votación cerrada' : 'Cierra ' + formatCloseDate(decision.closesAt) }}
              </span>
            </div>

            <div class="mt-5 flex items-center justify-between border-t border-white/10 pt-4">
              <div class="flex items-center gap-3 font-mono text-xs text-faint">
                <span class="uppercase tracking-[0.14em]">
                  {{ (decision.alternatives || []).length }} alt.
                </span>
                <span class="vote-pill approve">▲ {{ decision.votes?.approve ?? 0 }}</span>
                <span class="vote-pill reject">▼ {{ decision.votes?.reject ?? 0 }}</span>
              </div>
              <span class="text-sm font-semibold text-iris">Ver decisión →</span>
            </div>
          </article>
        </li>
      </ol>

      <div v-else class="empty-state mt-8">
        <div class="empty-orbit"><span></span></div>
        <h2 class="mt-6 font-display text-3xl font-semibold">Aún no hay decisiones</h2>
        <p class="mx-auto mt-3 max-w-md text-muted">
          Este proyecto todavía no tiene decisiones registradas. Crea la primera y empieza a construir su memoria.
        </p>
        <RouterLink class="primary-btn mt-6" :to="{ name: 'decision-create', params: { projectId } }">
          Registrar primera decisión
        </RouterLink>
      </div>

      <!-- ANALÍTICA -->
      <div class="section-block mt-14">
        <div class="section-head">
          <div>
            <p class="eyebrow-mono">Analítica</p>
            <h2 class="section-title-lg">Pulso del equipo</h2>
          </div>
        </div>
        <div class="analytics-grid mt-5">
          <TeamActivityChart :project-id="projectId" />
          <DecisionChart :project-id="projectId" />
        </div>
      </div>
    </section>
  </main>
</template>

<style scoped>
/* ══════════════ FONDO AURORA ══════════════ */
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
  opacity: 0.55;
  will-change: transform;
}
.blob-iris {
  top: -14rem;
  right: -8rem;
  width: 42rem;
  height: 42rem;
  background: radial-gradient(circle, rgba(123, 123, 255, 0.5), transparent 66%);
  animation: drift-a 22s ease-in-out infinite;
}
.blob-teal {
  bottom: -16rem;
  left: -10rem;
  width: 38rem;
  height: 38rem;
  background: radial-gradient(circle, rgba(47, 230, 200, 0.28), transparent 66%);
  animation: drift-b 26s ease-in-out infinite;
}
.blob-rose {
  top: 32%;
  left: 42%;
  width: 26rem;
  height: 26rem;
  background: radial-gradient(circle, rgba(255, 110, 138, 0.16), transparent 66%);
  animation: drift-a 30s ease-in-out infinite reverse;
}
.aurora-grid {
  position: absolute;
  inset: 0;
  opacity: 0.5;
  background-image:
    linear-gradient(rgba(255, 255, 255, 0.028) 1px, transparent 1px),
    linear-gradient(90deg, rgba(255, 255, 255, 0.028) 1px, transparent 1px);
  background-size: 54px 54px;
  mask-image: radial-gradient(circle at 50% 30%, black, transparent 78%);
}
@keyframes drift-a {
  0%, 100% { transform: translate(0, 0) scale(1); }
  50% { transform: translate(-3rem, 2rem) scale(1.08); }
}
@keyframes drift-b {
  0%, 100% { transform: translate(0, 0) scale(1); }
  50% { transform: translate(3rem, -2.5rem) scale(1.1); }
}

/* ══════════════ HEADER ══════════════ */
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
.crumb-project {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-weight: 700;
  color: var(--color-muted);
}
.header-btn {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  border-radius: 0.7rem;
  border: 1px solid rgba(255, 255, 255, 0.1);
  padding: 0.5rem 0.9rem;
  font-size: 0.85rem;
  font-weight: 700;
  color: var(--color-muted);
  transition: border-color 0.18s ease, color 0.18s ease, transform 0.18s ease, background 0.18s ease;
}
.header-btn:hover {
  transform: translateY(-1px);
  border-color: rgba(123, 123, 255, 0.4);
  color: var(--color-text);
}
.header-btn.primary {
  border-color: transparent;
  background: linear-gradient(135deg, var(--color-iris), #6fdfff);
  color: #08091a;
  font-weight: 900;
  box-shadow: 0 10px 26px rgba(123, 123, 255, 0.28);
}
.btn-badge {
  display: inline-grid;
  min-width: 1.25rem;
  height: 1.25rem;
  place-items: center;
  padding: 0 0.35rem;
  border-radius: 9999px;
  background: rgba(123, 123, 255, 0.18);
  color: var(--color-iris);
  font-family: var(--font-mono);
  font-size: 0.66rem;
  font-weight: 800;
}

/* ══════════════ HERO ══════════════ */
.back-chip {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  border-radius: 9999px;
  border: 1px solid rgba(255, 255, 255, 0.1);
  padding: 0.35rem 0.85rem 0.35rem 0.7rem;
  font-size: 0.78rem;
  font-weight: 700;
  color: var(--color-muted);
  transition: border-color 0.18s ease, color 0.18s ease, transform 0.18s ease;
}
.back-chip:hover {
  transform: translateX(-3px);
  border-color: rgba(123, 123, 255, 0.4);
  color: var(--color-text);
}
.hero {
  position: relative;
  display: grid;
  grid-template-columns: 1fr auto;
  align-items: center;
  gap: 2rem;
  overflow: hidden;
  border-radius: 1.5rem;
  border: 1px solid rgba(123, 123, 255, 0.2);
  background:
    radial-gradient(circle at 88% 8%, rgba(123, 123, 255, 0.3), transparent 40%),
    radial-gradient(circle at 4% 94%, rgba(47, 230, 200, 0.16), transparent 44%),
    linear-gradient(135deg, rgba(23, 26, 56, 0.94), rgba(8, 9, 26, 0.82));
  padding: 2.75rem;
  box-shadow: 0 40px 100px -30px rgba(0, 0, 0, 0.7), inset 0 1px 0 rgba(255, 255, 255, 0.04);
}
/* Rejilla sutil de fondo del hero (textura premium). */
.hero > * {
  position: relative;
  z-index: 1;
}
.hero::after {
  content: '';
  position: absolute;
  inset: 0;
  z-index: 0;
  pointer-events: none;
  background-image:
    linear-gradient(rgba(255, 255, 255, 0.03) 1px, transparent 1px),
    linear-gradient(90deg, rgba(255, 255, 255, 0.03) 1px, transparent 1px);
  background-size: 40px 40px;
  mask-image: radial-gradient(circle at 80% 20%, black, transparent 70%);
}
.hero::before {
  content: '';
  position: absolute;
  inset: 0;
  pointer-events: none;
  background: linear-gradient(90deg, transparent, rgba(123, 123, 255, 0.06));
  mask-image: linear-gradient(90deg, transparent, black 85%);
}
.hero-content {
  position: relative;
  z-index: 2;
  min-width: 0;
}
.hero-eyebrow {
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
.hero-meta {
  font-family: var(--font-mono);
  font-size: 0.72rem;
  color: var(--color-faint);
}
.hero-role {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  border-radius: 9999px;
  border: 1px solid rgba(123, 123, 255, 0.3);
  background: rgba(123, 123, 255, 0.08);
  padding: 0.28rem 0.72rem;
  font-size: 0.7rem;
  font-weight: 700;
  color: var(--color-iris);
}
.hero-role.tone-amber {
  border-color: rgba(255, 180, 84, 0.36);
  background: rgba(255, 180, 84, 0.1);
  color: var(--color-amber);
}
.hero-role.tone-iris {
  border-color: rgba(123, 123, 255, 0.32);
  background: rgba(123, 123, 255, 0.08);
  color: var(--color-iris);
}
.hero-role.tone-muted {
  border-color: rgba(255, 255, 255, 0.16);
  background: rgba(255, 255, 255, 0.05);
  color: var(--color-faint);
}
.hero-title {
  margin-top: 1rem;
  font-family: var(--font-display);
  font-size: clamp(2.4rem, 5vw, 3.6rem);
  font-weight: 900;
  line-height: 1.02;
  letter-spacing: -0.03em;
  background: linear-gradient(120deg, #ffffff, #c9caff 55%, #8fe9dc);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
}
.hero-desc {
  max-width: 44ch;
  margin-top: 1rem;
  color: var(--color-muted);
  line-height: 1.7;
}
.hero-footer {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 1rem;
  margin-top: 1.75rem;
}
.avatar-stack {
  display: inline-flex;
  align-items: center;
  padding: 0.3rem 0.9rem 0.3rem 0.3rem;
  border-radius: 9999px;
  border: 1px solid rgba(255, 255, 255, 0.1);
  background: rgba(8, 9, 26, 0.5);
  transition: border-color 0.18s ease, transform 0.18s ease;
}
.avatar-stack:hover {
  transform: translateY(-1px);
  border-color: rgba(123, 123, 255, 0.4);
}
.stack-avatar {
  display: inline-grid;
  width: 2.1rem;
  height: 2.1rem;
  place-items: center;
  margin-left: -0.55rem;
  border-radius: 9999px;
  border: 2px solid var(--color-void);
  background: linear-gradient(135deg, var(--color-iris), var(--color-teal));
  font-family: var(--font-display);
  font-size: 0.72rem;
  font-weight: 900;
  color: #08091a;
}
.stack-avatar:first-child {
  margin-left: 0;
}
.stack-avatar.more {
  background: rgba(123, 123, 255, 0.2);
  color: var(--color-iris);
}
.stack-avatar.ghost {
  background: rgba(255, 255, 255, 0.06);
  color: var(--color-faint);
}
.stack-label {
  margin-left: 0.7rem;
  font-size: 0.82rem;
  font-weight: 700;
  color: var(--color-muted);
}
.hero-cta {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  border-radius: 0.85rem;
  background: linear-gradient(135deg, var(--color-iris), #6fdfff);
  padding: 0.8rem 1.35rem;
  font-family: var(--font-display);
  font-weight: 900;
  color: #08091a;
  box-shadow: 0 16px 38px rgba(123, 123, 255, 0.3);
  transition: transform 0.18s ease, box-shadow 0.18s ease;
}
.hero-cta:hover {
  transform: translateY(-2px);
  box-shadow: 0 22px 48px rgba(123, 123, 255, 0.45);
}
.hero-cta.secondary {
  background: rgba(255, 255, 255, 0.04);
  border: 1px solid rgba(255, 255, 255, 0.14);
  color: var(--color-text);
  box-shadow: none;
}
.hero-cta.secondary:hover {
  border-color: rgba(123, 123, 255, 0.4);
  background: rgba(123, 123, 255, 0.08);
  box-shadow: none;
}

/* ── Núcleo de memoria (orbita) ── */
.hero-orbit-wrap {
  position: relative;
  z-index: 2;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 1rem;
  flex-shrink: 0;
}
.orbit-caption {
  font-family: var(--font-mono);
  font-size: 0.62rem;
  letter-spacing: 0.16em;
  text-transform: uppercase;
  color: var(--color-faint);
}
.hero-orbit {
  position: relative;
  display: grid;
  width: 12rem;
  height: 12rem;
  place-items: center;
}
.orbit-ring {
  position: absolute;
  border-radius: 9999px;
  border: 1px solid rgba(123, 123, 255, 0.25);
}
.orbit-ring.ring-1 {
  inset: 0;
  animation: spin 16s linear infinite;
}
.orbit-ring.ring-1::after {
  content: '';
  position: absolute;
  left: 50%;
  top: -0.3rem;
  width: 0.6rem;
  height: 0.6rem;
  border-radius: 9999px;
  background: var(--color-iris);
  box-shadow: 0 0 14px var(--color-iris);
}
.orbit-ring.ring-2 {
  inset: 1.7rem;
  border-color: rgba(47, 230, 200, 0.22);
  animation: spin 11s linear infinite reverse;
}
.orbit-ring.ring-2::after {
  content: '';
  position: absolute;
  right: 0.1rem;
  bottom: 0.4rem;
  width: 0.5rem;
  height: 0.5rem;
  border-radius: 9999px;
  background: var(--color-teal);
  box-shadow: 0 0 14px var(--color-teal);
}
.orbit-ring.ring-3 {
  inset: 3.4rem;
  border-color: rgba(255, 255, 255, 0.1);
  animation: spin 8s linear infinite;
}
.orbit-core {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 5.6rem;
  height: 5.6rem;
  border-radius: 9999px;
  background: radial-gradient(circle, rgba(23, 26, 56, 0.95), rgba(8, 9, 26, 0.95));
  border: 1px solid rgba(123, 123, 255, 0.3);
  box-shadow: 0 0 40px rgba(123, 123, 255, 0.25), inset 0 0 20px rgba(123, 123, 255, 0.1);
}
/* Solo el número, grande y centrado dentro del círculo. */
.orbit-core strong {
  font-family: var(--font-display);
  font-size: 2.5rem;
  font-weight: 900;
  line-height: 1;
  background: linear-gradient(120deg, var(--color-iris), var(--color-teal));
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
}
@keyframes spin {
  to { transform: rotate(360deg); }
}

/* ══════════════ STATS ══════════════ */
.stats-grid {
  display: grid;
  gap: 1rem;
  grid-template-columns: repeat(3, 1fr);
}
.stat-card {
  position: relative;
  overflow: hidden;
  border-radius: 1rem;
  border: 1px solid rgba(255, 255, 255, 0.1);
  background: linear-gradient(180deg, rgba(23, 26, 56, 0.7), rgba(17, 19, 43, 0.6));
  padding: 1.35rem;
  transition: transform 0.2s ease, border-color 0.2s ease, box-shadow 0.2s ease;
}
.stat-card::before {
  content: '';
  position: absolute;
  inset: 0 0 auto 0;
  height: 2px;
  background: linear-gradient(90deg, var(--color-iris), transparent);
  opacity: 0.7;
}
.stat-card:hover {
  transform: translateY(-4px);
  border-color: rgba(123, 123, 255, 0.35);
  box-shadow: 0 24px 50px -24px rgba(123, 123, 255, 0.5);
}
.stat-top {
  display: flex;
  align-items: center;
  gap: 0.6rem;
}
.stat-icon {
  display: grid;
  width: 2.2rem;
  height: 2.2rem;
  place-items: center;
  border-radius: 0.65rem;
  font-size: 1.1rem;
}
.stat-icon.icon-iris { background: rgba(123, 123, 255, 0.14); color: var(--color-iris); }
.stat-icon.icon-teal { background: rgba(47, 230, 200, 0.14); color: var(--color-teal); }
.stat-icon.icon-amber { background: rgba(255, 180, 84, 0.14); color: var(--color-amber); }
.stat-label {
  font-size: 0.8rem;
  font-weight: 700;
  color: var(--color-muted);
}
.stat-value {
  display: block;
  margin-top: 0.9rem;
  font-family: var(--font-display);
  font-size: 2.4rem;
  font-weight: 900;
  line-height: 1;
  background: linear-gradient(120deg, #ffffff, #b9baff);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
}
.stat-hint {
  display: block;
  margin-top: 0.4rem;
  font-size: 0.74rem;
  color: var(--color-faint);
}
.stat-skeleton {
  min-height: 8.5rem;
}

/* ══════════════ SECCIONES ══════════════ */
.section-block {
  position: relative;
}
.section-head {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  justify-content: space-between;
  gap: 1rem;
}
.eyebrow-mono {
  font-family: var(--font-mono);
  font-size: 0.7rem;
  letter-spacing: 0.18em;
  text-transform: uppercase;
  color: var(--color-teal);
}
.section-title-lg {
  margin-top: 0.35rem;
  font-family: var(--font-display);
  font-size: 1.7rem;
  font-weight: 800;
}
.timeline-tools {
  display: flex;
  gap: 0.5rem;
}
.memory-tools {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
}
.view-toggle {
  display: inline-flex;
  gap: 0.15rem;
  padding: 0.2rem;
  border-radius: 0.75rem;
  border: 1px solid rgba(255, 255, 255, 0.1);
  background: rgba(8, 9, 26, 0.5);
}
.view-toggle button {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  border-radius: 0.55rem;
  padding: 0.45rem 0.75rem;
  font-size: 0.82rem;
  font-weight: 700;
  color: var(--color-muted);
  transition: background 0.16s ease, color 0.16s ease;
}
.view-toggle button:hover {
  color: var(--color-text);
}
.view-toggle button.active {
  background: linear-gradient(135deg, var(--color-iris), #6fdfff);
  color: #08091a;
  box-shadow: 0 6px 16px rgba(123, 123, 255, 0.3);
}
.analytics-grid {
  display: grid;
  gap: 1.25rem;
  grid-template-columns: 1fr;
}
@media (min-width: 900px) {
  .analytics-grid {
    grid-template-columns: 1fr 1fr;
    align-items: start;
  }
}
@media (max-width: 420px) {
  .hide-xs {
    display: none;
  }
}
.search-box {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  border-radius: 0.8rem;
  border: 1px solid rgba(255, 255, 255, 0.12);
  background: rgba(8, 9, 26, 0.55);
  padding: 0 0.9rem;
  transition: border-color 0.18s ease, box-shadow 0.18s ease;
}
.search-box:focus-within {
  border-color: var(--color-iris);
  box-shadow: 0 0 0 3px rgba(123, 123, 255, 0.1);
}
.search-icon {
  color: var(--color-faint);
  font-size: 1.1rem;
}
.search-input {
  width: min(16rem, 55vw);
  border: none;
  background: transparent;
  padding: 0.7rem 0;
  color: var(--color-text);
  outline: none;
}
.ghost-btn {
  border-radius: 0.8rem;
  border: 1px solid rgba(123, 123, 255, 0.28);
  background: rgba(123, 123, 255, 0.08);
  padding: 0.7rem 1.1rem;
  font-weight: 700;
  color: var(--color-iris);
  transition: background 0.18s ease, transform 0.18s ease;
}
.ghost-btn:hover {
  transform: translateY(-1px);
  background: rgba(123, 123, 255, 0.16);
}
.primary-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: 0.75rem;
  background: linear-gradient(135deg, var(--color-iris), #6fdfff);
  padding: 0.85rem 1.2rem;
  font-family: var(--font-display);
  font-weight: 900;
  color: #08091a;
  box-shadow: 0 18px 40px rgba(123, 123, 255, 0.25);
  transition: transform 0.18s ease;
}
.primary-btn:hover {
  transform: translateY(-2px);
}
.vote-pill {
  border-radius: 9999px;
  padding: 0.15rem 0.5rem;
}
.vote-pill.approve {
  background: rgba(47, 230, 200, 0.1);
  color: var(--color-teal);
}
.vote-pill.reject {
  background: rgba(255, 110, 138, 0.1);
  color: var(--color-rose);
}
.timeline {
  position: relative;
  list-style: none;
  padding-left: 1.75rem;
}
.timeline::before {
  content: '';
  position: absolute;
  left: 0.42rem;
  top: 0.4rem;
  bottom: 0.4rem;
  width: 2px;
  background: linear-gradient(180deg, rgba(123, 123, 255, 0.5), rgba(123, 123, 255, 0.05));
}
.timeline-row {
  position: relative;
  margin-bottom: 1.1rem;
}
.timeline-dot {
  position: absolute;
  left: -1.55rem;
  top: 1.4rem;
  width: 0.9rem;
  height: 0.9rem;
  border-radius: 9999px;
  border: 3px solid var(--color-void);
}
.dot-teal {
  background: var(--color-teal);
  box-shadow: 0 0 12px rgba(47, 230, 200, 0.7);
}
.dot-rose {
  background: var(--color-rose);
  box-shadow: 0 0 12px rgba(255, 110, 138, 0.7);
}
.dot-amber {
  background: var(--color-amber);
  box-shadow: 0 0 12px rgba(255, 180, 84, 0.7);
}
.decision-card {
  cursor: pointer;
  border-radius: 0.9rem;
  border: 1px solid rgba(255, 255, 255, 0.1);
  background: rgba(17, 19, 43, 0.72);
  padding: 1.25rem;
  transition: transform 0.18s ease, border-color 0.18s ease, background 0.18s ease;
}
.decision-card:hover {
  transform: translateX(4px);
  border-color: rgba(123, 123, 255, 0.36);
  background: rgba(23, 26, 56, 0.92);
}
.decision-card:focus-visible {
  outline: 2px solid var(--color-iris);
  outline-offset: 2px;
}
.status-chip {
  flex-shrink: 0;
  border-radius: 9999px;
  padding: 0.3rem 0.7rem;
  font-size: 0.72rem;
  font-weight: 700;
}
.chip-teal {
  border: 1px solid rgba(47, 230, 200, 0.28);
  background: rgba(47, 230, 200, 0.08);
  color: var(--color-teal);
}
.chip-rose {
  border: 1px solid rgba(255, 110, 138, 0.28);
  background: rgba(255, 110, 138, 0.08);
  color: var(--color-rose);
}
.chip-amber {
  border: 1px solid rgba(255, 180, 84, 0.28);
  background: rgba(255, 180, 84, 0.08);
  color: var(--color-amber);
}
.line-clamp-2 {
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.skeleton-card {
  min-height: 8rem;
  border-radius: 0.9rem;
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
.empty-state {
  border-radius: 1rem;
  border: 1px dashed rgba(255, 255, 255, 0.18);
  background: rgba(17, 19, 43, 0.54);
  padding: 3rem 1.5rem;
  text-align: center;
}
.empty-orbit {
  position: relative;
  margin: 0 auto;
  width: 5.2rem;
  height: 5.2rem;
  border-radius: 9999px;
  border: 1px solid rgba(123, 123, 255, 0.28);
}
.empty-orbit span {
  position: absolute;
  inset: 1.4rem;
  border-radius: 9999px;
  background: var(--color-iris);
  box-shadow: 0 0 24px var(--color-iris);
}
.alert-error {
  border-radius: 0.75rem;
  border: 1px solid rgba(255, 110, 138, 0.28);
  background: rgba(255, 110, 138, 0.1);
  padding: 0.85rem 1rem;
  color: var(--color-rose);
}
.drawer-overlay {
  position: fixed;
  inset: 0;
  z-index: 40;
  display: flex;
  justify-content: flex-end;
  background: rgba(4, 5, 15, 0.6);
  backdrop-filter: blur(4px);
}
.drawer {
  width: min(24rem, 100%);
  height: 100%;
  overflow-y: auto;
  border-left: 1px solid rgba(255, 255, 255, 0.12);
  background: rgba(17, 19, 43, 0.98);
  padding: 1.75rem;
  box-shadow: -24px 0 70px rgba(0, 0, 0, 0.5);
}
.drawer-close {
  display: grid;
  width: 2.2rem;
  height: 2.2rem;
  place-items: center;
  border-radius: 0.6rem;
  border: 1px solid rgba(255, 255, 255, 0.12);
  font-size: 1.3rem;
  line-height: 1;
  color: var(--color-muted);
}
.invite-box {
  border-radius: 0.9rem;
  border: 1px solid rgba(255, 255, 255, 0.1);
  background: rgba(8, 9, 26, 0.5);
  padding: 1rem;
}
.field-label {
  font-size: 0.8rem;
  font-weight: 800;
  color: var(--color-muted);
}
.field-input {
  width: 100%;
  border-radius: 0.7rem;
  border: 1px solid rgba(255, 255, 255, 0.1);
  background: rgba(8, 9, 26, 0.78);
  padding: 0.7rem 0.85rem;
  color: var(--color-text);
  outline: none;
  transition: border-color 0.18s ease;
}
.field-input:focus {
  border-color: var(--color-iris);
}
.invite-btn {
  border-radius: 0.7rem;
  background: linear-gradient(135deg, var(--color-iris), #6fdfff);
  padding: 0 1.1rem;
  font-family: var(--font-display);
  font-weight: 900;
  color: #08091a;
}
.invite-btn:disabled {
  opacity: 0.6;
}
.invite-msg {
  margin-top: 0.65rem;
  font-size: 0.8rem;
}
.invite-msg.error {
  color: var(--color-rose);
}
.invite-msg.ok {
  color: var(--color-teal);
}
.section-label {
  font-family: var(--font-mono);
  font-size: 0.72rem;
  text-transform: uppercase;
  letter-spacing: 0.14em;
  color: var(--color-faint);
}
.member-row {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  border-radius: 0.7rem;
  border: 1px solid rgba(255, 255, 255, 0.08);
  background: rgba(8, 9, 26, 0.4);
  padding: 0.6rem 0.75rem;
}
.member-avatar {
  display: inline-grid;
  width: 2.2rem;
  height: 2.2rem;
  flex-shrink: 0;
  place-items: center;
  border-radius: 9999px;
  background: linear-gradient(135deg, var(--color-iris), var(--color-teal));
  font-family: var(--font-display);
  font-size: 0.8rem;
  font-weight: 900;
  color: #08091a;
}
.pending-avatar {
  background: rgba(255, 180, 84, 0.16);
  color: var(--color-amber);
}
.member-role {
  margin-left: auto;
  flex-shrink: 0;
  border-radius: 9999px;
  border: 1px solid rgba(123, 123, 255, 0.28);
  background: rgba(123, 123, 255, 0.08);
  padding: 0.25rem 0.6rem;
  font-size: 0.7rem;
  color: var(--color-iris);
}
.pending-chip {
  border-color: rgba(255, 180, 84, 0.28);
  background: rgba(255, 180, 84, 0.08);
  color: var(--color-amber);
}
.member-remove {
  display: grid;
  width: 1.9rem;
  height: 1.9rem;
  flex-shrink: 0;
  place-items: center;
  border-radius: 0.5rem;
  border: 1px solid rgba(255, 110, 138, 0.28);
  background: rgba(255, 110, 138, 0.08);
  font-size: 0.9rem;
  line-height: 1;
  color: var(--color-rose);
  opacity: 0.75;
  transition: background 0.16s ease, opacity 0.16s ease;
}
.member-remove:hover {
  background: rgba(255, 110, 138, 0.2);
  opacity: 1;
}

/* ── Cabecera del drawer ── */
.drawer-head {
  border-bottom: 1px solid rgba(255, 255, 255, 0.08);
  padding-bottom: 1.1rem;
}
.drawer-icon {
  display: grid;
  width: 2.6rem;
  height: 2.6rem;
  flex-shrink: 0;
  place-items: center;
  border-radius: 0.8rem;
  background: rgba(123, 123, 255, 0.14);
  color: var(--color-iris);
}
.drawer-summary {
  margin-top: 1rem;
  display: flex;
  gap: 0.5rem;
}
.summary-pill {
  border-radius: 9999px;
  border: 1px solid rgba(123, 123, 255, 0.28);
  background: rgba(123, 123, 255, 0.08);
  padding: 0.3rem 0.75rem;
  font-size: 0.78rem;
  color: var(--color-muted);
}
.summary-pill strong {
  color: var(--color-iris);
}
.summary-pill.amber {
  border-color: rgba(255, 180, 84, 0.28);
  background: rgba(255, 180, 84, 0.08);
}
.summary-pill.amber strong {
  color: var(--color-amber);
}
.member-row {
  transition: border-color 0.16s ease, background 0.16s ease;
}
.member-row:hover {
  border-color: rgba(123, 123, 255, 0.24);
  background: rgba(23, 26, 56, 0.55);
}
.you-badge {
  flex-shrink: 0;
  border-radius: 9999px;
  border: 1px solid rgba(47, 230, 200, 0.32);
  background: rgba(47, 230, 200, 0.1);
  padding: 0.05rem 0.4rem;
  font-size: 0.6rem;
  font-weight: 800;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: var(--color-teal);
}
.role-administrador {
  border-color: rgba(255, 180, 84, 0.32);
  background: rgba(255, 180, 84, 0.08);
  color: var(--color-amber);
}

/* ── Badges de meta en las tarjetas (linaje / cierre) ── */
.meta-badge {
  display: inline-flex;
  align-items: center;
  gap: 0.3rem;
  border-radius: 9999px;
  border: 1px solid rgba(255, 255, 255, 0.12);
  padding: 0.2rem 0.6rem;
  font-family: var(--font-mono);
  font-size: 0.68rem;
  color: var(--color-muted);
  white-space: nowrap;
}
.meta-badge.rose {
  border-color: rgba(255, 110, 138, 0.32);
  background: rgba(255, 110, 138, 0.08);
  color: var(--color-rose);
}
.meta-badge.iris {
  border-color: rgba(123, 123, 255, 0.32);
  background: rgba(123, 123, 255, 0.08);
  color: var(--color-iris);
}
.meta-badge.teal {
  border-color: rgba(47, 230, 200, 0.32);
  background: rgba(47, 230, 200, 0.08);
  color: var(--color-teal);
}
.meta-badge.muted {
  border-color: rgba(255, 255, 255, 0.14);
  background: rgba(255, 255, 255, 0.04);
  color: var(--color-faint);
}

/* ── Estado "Reemplazada" (obsoleta) ── */
.chip-muted {
  border: 1px solid rgba(255, 255, 255, 0.16);
  background: rgba(255, 255, 255, 0.05);
  color: var(--color-faint);
}
.dot-muted {
  background: var(--color-faint);
  box-shadow: 0 0 10px rgba(255, 255, 255, 0.2);
}

/* ── Animación del drawer ── */
.drawer-enter-active,
.drawer-leave-active {
  transition: opacity 0.22s ease;
}
.drawer-enter-active .drawer,
.drawer-leave-active .drawer {
  transition: transform 0.26s cubic-bezier(0.22, 0.61, 0.36, 1);
}
.drawer-enter-from,
.drawer-leave-to {
  opacity: 0;
}
.drawer-enter-from .drawer,
.drawer-leave-to .drawer {
  transform: translateX(100%);
}
/* ══════════════ RESPONSIVE ══════════════ */
@media (max-width: 860px) {
  .hero {
    grid-template-columns: 1fr;
    padding: 1.75rem;
  }
  .hero-orbit-wrap {
    display: none;
  }
  .stats-grid {
    grid-template-columns: 1fr;
  }
  .hero-role {
    margin-left: 0;
  }
}
@media (max-width: 640px) {
  .crumb-sep,
  .crumb-project,
  .hide-sm {
    display: none;
  }
  .timeline-tools {
    width: 100%;
  }
  .search-box {
    flex: 1;
  }
}
@media (prefers-reduced-motion: reduce) {
  .aurora-blob,
  .orbit-ring {
    animation: none !important;
  }
}
</style>
