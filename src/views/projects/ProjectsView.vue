<script setup>
import { computed, onMounted, ref } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { projectService } from '@/services/projectService'
import ConfirmModal from '@/components/common/ConfirmModal.vue'

const router = useRouter()
const authStore = useAuthStore()

const projects = ref([])
const errorMessage = ref('')
const isLoading = ref(true)
const showProfile = ref(false)

const showDeleteModal = ref(false)
const projectToDelete = ref(null)
const isDeleting = ref(false)

const userInitials = computed(() => {
  const name = authStore.user?.name || authStore.user?.email || 'U'

  return name
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()
})

const userName = computed(() => authStore.user?.name || 'Usuario')
const userEmail = computed(() => authStore.user?.email || 'Sesion activa')

async function loadProjects() {
  isLoading.value = true
  errorMessage.value = ''

  try {
    const { data } = await projectService.getProjects()
    projects.value = data
  } catch (error) {
    errorMessage.value =
      error.response?.data?.error ||
      'No se pudieron cargar los proyectos.'
  } finally {
    isLoading.value = false
  }
}

function logout() {
  authStore.logout()
  router.push({ name: 'login' })
}

function handleDelete(project) {
  projectToDelete.value = project
  showDeleteModal.value = true
}

async function confirmDelete() {
  if (!projectToDelete.value) return

  isDeleting.value = true

  try {
    await projectService.deleteProject(projectToDelete.value.id)

    projects.value = projects.value.filter(
      (project) => project.id !== projectToDelete.value.id,
    )

    showDeleteModal.value = false
    projectToDelete.value = null
  } catch (error) {
    errorMessage.value =
      error.response?.data?.error ||
      'No se pudo eliminar el proyecto.'
  } finally {
    isDeleting.value = false
  }
}

onMounted(loadProjects)
</script>

<template>
  <main class="dashboard-page min-h-screen bg-void text-text">
    <div class="dashboard-bg"></div>
    <div class="dashboard-grid"></div>

    <!-- HEADER -->
    <header class="main-header">
      <nav class="header-content">
        <RouterLink to="/dashboard" class="brand">
          <span class="logo-wrapper">
            <span class="logo-node"></span>
          </span>

          <span class="font-display text-lg font-bold">
            DevBrain
          </span>
        </RouterLink>

        <div class="header-actions">
          <RouterLink
            class="new-project-header"
            to="/projects/new"
          >
            <span class="button-plus">+</span>
            <span>Nuevo proyecto</span>
          </RouterLink>

          <div class="relative">
            <button
              class="profile-trigger"
              type="button"
              @click="showProfile = !showProfile"
            >
              <span class="avatar">{{ userInitials }}</span>

              <span class="hidden min-w-0 text-left sm:block">
                <span class="block truncate text-sm font-semibold">
                  {{ userName }}
                </span>

                <span class="block text-xs text-muted">
                  Ver perfil
                </span>
              </span>

              <span
                class="profile-arrow"
                :class="{ 'profile-arrow-open': showProfile }"
              >
                ⌄
              </span>
            </button>

            <div v-if="showProfile" class="profile-popover">
              <div class="profile-header">
                <span class="avatar avatar-lg">
                  {{ userInitials }}
                </span>

                <div class="min-w-0">
                  <p class="truncate font-display text-lg font-semibold">
                    {{ userName }}
                  </p>

                  <p class="truncate text-sm text-muted">
                    {{ userEmail }}
                  </p>
                </div>
              </div>

              <div class="profile-information">
                <div class="profile-row">
                  <span>Estado</span>

                  <span class="status-value">
                    <span class="status-dot"></span>
                    Sesión activa
                  </span>
                </div>

                <div class="profile-row">
                  <span>Proyectos</span>
                  <strong>{{ projects.length }}</strong>
                </div>
              </div>

              <button
                class="logout-btn"
                type="button"
                @click="logout"
              >
                Cerrar sesión
              </button>
            </div>
          </div>
        </div>
      </nav>
    </header>

    <!-- CONTENIDO -->
    <section class="dashboard-content">
      <!-- HERO -->
      <div class="hero-panel">
        <div class="hero-decoration hero-decoration-one"></div>
        <div class="hero-decoration hero-decoration-two"></div>

        <div class="hero-content">
          <div class="hero-label">
            <span class="hero-label-dot"></span>
            Dashboard
          </div>

          <h1 class="hero-title">
            Hola,
            <span>{{ userName }}</span>
          </h1>

          <p class="hero-description">
            Organiza tus proyectos, registra decisiones importantes y conserva
            toda la memoria técnica de tu equipo en un solo lugar.
          </p>

          <div class="hero-summary">
            <div class="summary-icon">
              {{ projects.length }}
            </div>

            <div>
              <strong>
                {{ projects.length === 1
                  ? '1 proyecto disponible'
                  : `${projects.length} proyectos disponibles`
                }}
              </strong>

              <span>
                Espacios de trabajo asociados a tu cuenta
              </span>
            </div>
          </div>
        </div>

        <div class="hero-action">
          <RouterLink class="primary-btn" to="/projects/new">
            <span class="primary-btn-icon">+</span>

            <span>
              <small>Comenzar ahora</small>
              Crear proyecto
            </span>

          </RouterLink>
        </div>
      </div>

      <!-- ENCABEZADO DE PROYECTOS -->
      <div class="projects-header">
        <div>
          <div class="section-label">
            <span></span>
            Workspace
          </div>

          <div class="projects-title-row">
            <h2 class="projects-title">
              Tus proyectos
            </h2>

            <span
              v-if="!isLoading && projects.length"
              class="projects-counter"
            >
              {{ projects.length }}
            </span>
          </div>

          <p class="projects-subtitle">
            Selecciona un proyecto para consultar su línea de tiempo,
            decisiones y contexto técnico.
          </p>
        </div>

        <button
          class="refresh-btn"
          type="button"
          :disabled="isLoading"
          @click="loadProjects"
        >
          <span
            class="refresh-icon"
            :class="{ 'refresh-icon-loading': isLoading }"
          >
            ↻
          </span>

          {{ isLoading ? 'Actualizando' : 'Actualizar' }}
        </button>
      </div>

      <!-- ERROR -->
      <p v-if="errorMessage" class="alert-error">
        <span class="alert-error-icon">!</span>
        {{ errorMessage }}
      </p>

      <!-- LOADING -->
      <div
        v-else-if="isLoading"
        class="projects-grid"
      >
        <div
          v-for="item in 3"
          :key="item"
          class="skeleton-card"
        >
          <div class="skeleton-top">
            <span></span>
            <span></span>
          </div>

          <div class="skeleton-line skeleton-line-title"></div>
          <div class="skeleton-line"></div>
          <div class="skeleton-line skeleton-line-small"></div>
          <div class="skeleton-footer"></div>
        </div>
      </div>

      <!-- PROYECTOS -->
      <div
        v-else-if="projects.length"
        class="projects-grid"
      >
        <article
          v-for="project in projects"
          :key="project.id"
          class="project-card"
          role="button"
          tabindex="0"
          @click="
            router.push({
              name: 'project-timeline',
              params: { projectId: project.id },
            })
          "
          @keydown.enter="
            router.push({
              name: 'project-timeline',
              params: { projectId: project.id },
            })
          "
        >
          <div class="project-glow"></div>

          <div class="project-card-header">
            <div class="project-identity">
              <span class="project-icon">
                {{
                  String(project.name || 'P')
                    .slice(0, 1)
                    .toUpperCase()
                }}
              </span>

              <div class="project-type">
                <span>Proyecto</span>
                <strong>Workspace</strong>
              </div>
            </div>

            <span class="project-chip">
              <span></span>
              Activo
            </span>
          </div>

          <div class="project-card-content">
            <h3 class="project-name">
              {{ project.name }}
            </h3>

            <p class="project-description">
              {{
                project.description ||
                'Sin descripción. Agrega contexto para que este proyecto sea más fácil de entender.'
              }}
            </p>
          </div>

          <div class="project-card-footer">
            <RouterLink
              class="project-action project-action-ai"
              :to="{
                name: 'project-ai',
                params: { projectId: project.id },
              }"
              @click.stop
            >
              <span class="action-icon">✦</span>
              Consultar IA
            </RouterLink>

            <RouterLink
              v-if="project.role === 'administrador'"
              class="project-action project-action-edit"
              :to="{
                name: 'project-edit',
                params: { projectId: project.id },
              }"
              @click.stop
            >
              <span class="action-icon">✎</span>
              Editar
            </RouterLink>

            <button
              v-if="project.role === 'administrador'"
              class="project-action project-action-delete"
              type="button"
              @click.stop="handleDelete(project)"
            >
              <span class="action-icon">×</span>
              Eliminar
            </button>

            <span class="open-project-arrow">→</span>
          </div>
        </article>
      </div>

      <!-- SIN PROYECTOS -->
      <div v-else class="empty-state">
        <div class="empty-visual">
          <div class="empty-orbit empty-orbit-one"></div>
          <div class="empty-orbit empty-orbit-two"></div>

          <span class="empty-center">+</span>
        </div>

        <div class="empty-label">
          Workspace vacío
        </div>

        <h2 class="empty-title">
          Aún no tienes proyectos
        </h2>

        <p class="empty-description">
          Crea tu primer proyecto y empieza a guardar el contexto técnico,
          las decisiones y el conocimiento de tu equipo.
        </p>

        <RouterLink class="primary-btn empty-button" to="/projects/new">
          <span class="primary-btn-icon">+</span>

          <span>
            <small>Primer espacio</small>
            Crear proyecto
          </span>
        </RouterLink>
      </div>
    </section>
  </main>

  <!-- MODAL DE ELIMINACIÓN -->
  <ConfirmModal
    :open="showDeleteModal"
    title="Eliminar proyecto"
    :message="`¿Seguro que deseas eliminar el proyecto '${projectToDelete?.name ?? ''}'? Esta acción no se puede deshacer.`"
    confirm-text="Eliminar"
    cancel-text="Cancelar"
    :is-loading="isDeleting"
    @confirm="confirmDelete"
    @cancel="
      showDeleteModal = false;
      projectToDelete = null;
    "
  />
</template>

<style scoped>
.dashboard-page {
  position: relative;
  overflow-x: hidden;
}

.dashboard-bg {
  position: fixed;
  inset: 0;
  pointer-events: none;
  background:
    radial-gradient(
      circle at 85% 5%,
      rgba(123, 123, 255, 0.2),
      transparent 28%
    ),
    radial-gradient(
      circle at 5% 45%,
      rgba(47, 230, 200, 0.1),
      transparent 28%
    ),
    linear-gradient(
      180deg,
      rgba(12, 14, 35, 0.2),
      rgba(8, 9, 26, 0)
    );
}

.dashboard-grid {
  position: fixed;
  inset: 0;
  pointer-events: none;
  opacity: 0.12;
  background-image:
    linear-gradient(
      rgba(255, 255, 255, 0.025) 1px,
      transparent 1px
    ),
    linear-gradient(
      90deg,
      rgba(255, 255, 255, 0.025) 1px,
      transparent 1px
    );
  background-size: 48px 48px;
  mask-image:
    linear-gradient(
      to bottom,
      transparent,
      black 18%,
      transparent 80%
    );
}

.main-header {
  position: sticky;
  top: 0;
  z-index: 30;
  border-bottom: 1px solid rgba(255, 255, 255, 0.08);
  background: rgba(8, 9, 26, 0.82);
  backdrop-filter: blur(22px);
}

.header-content {
  width: 100%;
  max-width: 1280px;
  min-height: 76px;
  margin: 0 auto;
  padding: 0 1.5rem;
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.brand {
  display: inline-flex;
  align-items: center;
  gap: 0.7rem;
  color: var(--color-text);
  text-decoration: none;
}

.logo-wrapper {
  display: grid;
  width: 1.75rem;
  height: 1.75rem;
  place-items: center;
  border-radius: 0.55rem;
  border: 1px solid rgba(123, 123, 255, 0.28);
  background: rgba(123, 123, 255, 0.08);
}

.logo-node {
  width: 0.55rem;
  height: 0.55rem;
  border-radius: 9999px;
  background: var(--color-iris);
  box-shadow:
    0 0 12px var(--color-iris),
    0 0 26px rgba(123, 123, 255, 0.7);
}

.header-actions {
  display: flex;
  align-items: center;
  gap: 0.75rem;
}

.new-project-header {
  display: inline-flex;
  align-items: center;
  gap: 0.45rem;
  min-height: 44px;
  border-radius: 0.75rem;
  border: 1px solid rgba(255, 255, 255, 0.1);
  background: rgba(255, 255, 255, 0.025);
  padding: 0 1rem;
  color: var(--color-muted);
  font-size: 0.82rem;
  font-weight: 700;
  transition:
    border-color 0.2s ease,
    background 0.2s ease,
    color 0.2s ease,
    transform 0.2s ease;
}

.new-project-header:hover {
  border-color: rgba(123, 123, 255, 0.4);
  background: rgba(123, 123, 255, 0.08);
  color: var(--color-text);
  transform: translateY(-1px);
}

.button-plus {
  font-size: 1.1rem;
  color: var(--color-iris);
}

.profile-trigger {
  display: inline-flex;
  min-height: 48px;
  align-items: center;
  gap: 0.75rem;
  border-radius: 0.85rem;
  border: 1px solid rgba(255, 255, 255, 0.1);
  background: rgba(255, 255, 255, 0.035);
  padding: 0.4rem 0.75rem 0.4rem 0.4rem;
  transition:
    border-color 0.2s ease,
    background 0.2s ease;
}

.profile-trigger:hover {
  border-color: rgba(123, 123, 255, 0.35);
  background: rgba(123, 123, 255, 0.06);
}

.avatar {
  display: inline-grid;
  width: 2.35rem;
  height: 2.35rem;
  flex-shrink: 0;
  place-items: center;
  border-radius: 0.72rem;
  background:
    linear-gradient(
      135deg,
      var(--color-iris),
      var(--color-teal)
    );
  color: #08091a;
  font-family: var(--font-display);
  font-size: 0.82rem;
  font-weight: 900;
  box-shadow: 0 8px 24px rgba(47, 230, 200, 0.13);
}

.avatar-lg {
  width: 3.2rem;
  height: 3.2rem;
  font-size: 1rem;
}

.profile-arrow {
  margin-left: 0.25rem;
  color: var(--color-muted);
  font-size: 0.8rem;
  transition: transform 0.2s ease;
}

.profile-arrow-open {
  transform: rotate(180deg);
}

.profile-popover {
  position: absolute;
  right: 0;
  top: calc(100% + 0.75rem);
  width: min(21rem, calc(100vw - 2rem));
  overflow: hidden;
  border-radius: 1rem;
  border: 1px solid rgba(255, 255, 255, 0.12);
  background:
    linear-gradient(
      145deg,
      rgba(23, 26, 56, 0.98),
      rgba(10, 11, 31, 0.98)
    );
  padding: 1rem;
  box-shadow:
    0 30px 80px rgba(0, 0, 0, 0.5),
    0 0 0 1px rgba(123, 123, 255, 0.05);
  backdrop-filter: blur(20px);
}

.profile-header {
  display: flex;
  align-items: center;
  gap: 0.85rem;
  border-bottom: 1px solid rgba(255, 255, 255, 0.08);
  padding-bottom: 1rem;
}

.profile-information {
  margin-top: 0.8rem;
  display: grid;
  gap: 0.3rem;
}

.profile-row {
  display: flex;
  min-height: 40px;
  align-items: center;
  justify-content: space-between;
  border-radius: 0.6rem;
  padding: 0 0.7rem;
  color: var(--color-muted);
  font-size: 0.82rem;
}

.profile-row:hover {
  background: rgba(255, 255, 255, 0.025);
}

.status-value {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  color: var(--color-teal);
}

.status-dot {
  width: 0.4rem;
  height: 0.4rem;
  border-radius: 9999px;
  background: var(--color-teal);
  box-shadow: 0 0 8px var(--color-teal);
}

.logout-btn {
  width: 100%;
  margin-top: 0.9rem;
  border-radius: 0.7rem;
  border: 1px solid rgba(255, 110, 138, 0.28);
  background: rgba(255, 110, 138, 0.08);
  padding: 0.75rem 1rem;
  color: var(--color-rose);
  font-size: 0.84rem;
  font-weight: 800;
  transition:
    background 0.2s ease,
    border-color 0.2s ease;
}

.logout-btn:hover {
  border-color: rgba(255, 110, 138, 0.5);
  background: rgba(255, 110, 138, 0.14);
}

.dashboard-content {
  position: relative;
  width: 100%;
  max-width: 1280px;
  margin: 0 auto;
  padding: 2.25rem 1.5rem 5rem;
}

.hero-panel {
  position: relative;
  display: flex;
  min-height: 285px;
  align-items: center;
  justify-content: space-between;
  gap: 3rem;
  overflow: hidden;
  border-radius: 1.35rem;
  border: 1px solid rgba(123, 123, 255, 0.2);
  background:
    linear-gradient(
      125deg,
      rgba(23, 26, 56, 0.96),
      rgba(11, 12, 35, 0.88)
    );
  padding: 2.7rem;
  box-shadow:
    0 28px 90px rgba(0, 0, 0, 0.28),
    inset 0 1px 0 rgba(255, 255, 255, 0.035);
}

.hero-panel::before {
  position: absolute;
  inset: 0;
  content: "";
  pointer-events: none;
  background:
    linear-gradient(
      90deg,
      rgba(123, 123, 255, 0.055) 1px,
      transparent 1px
    ),
    linear-gradient(
      rgba(123, 123, 255, 0.055) 1px,
      transparent 1px
    );
  background-size: 38px 38px;
  mask-image:
    linear-gradient(
      90deg,
      black,
      transparent 70%
    );
}

.hero-decoration {
  position: absolute;
  border-radius: 9999px;
  filter: blur(1px);
  pointer-events: none;
}

.hero-decoration-one {
  right: -7rem;
  top: -8rem;
  width: 23rem;
  height: 23rem;
  border: 1px solid rgba(123, 123, 255, 0.22);
  box-shadow:
    inset 0 0 80px rgba(123, 123, 255, 0.12),
    0 0 80px rgba(123, 123, 255, 0.08);
}

.hero-decoration-two {
  right: 7rem;
  bottom: -11rem;
  width: 18rem;
  height: 18rem;
  background: rgba(47, 230, 200, 0.055);
  filter: blur(45px);
}

.hero-content {
  position: relative;
  z-index: 2;
  max-width: 750px;
}

.hero-label,
.section-label {
  display: inline-flex;
  align-items: center;
  gap: 0.55rem;
  font-family: var(--font-mono);
  font-size: 0.7rem;
  font-weight: 700;
  letter-spacing: 0.2em;
  text-transform: uppercase;
}

.hero-label {
  color: var(--color-iris);
}

.hero-label-dot {
  width: 0.4rem;
  height: 0.4rem;
  border-radius: 9999px;
  background: var(--color-iris);
  box-shadow: 0 0 12px var(--color-iris);
}

.hero-title {
  margin-top: 1.1rem;
  font-family: var(--font-display);
  font-size: clamp(2.25rem, 5vw, 3.75rem);
  font-weight: 800;
  line-height: 1.05;
  letter-spacing: -0.045em;
}

.hero-title span {
  background:
    linear-gradient(
      120deg,
      #ffffff,
      #b6b7ff 50%,
      #74e6f1
    );
  background-clip: text;
  color: transparent;
}

.hero-description {
  max-width: 670px;
  margin-top: 1.25rem;
  color: var(--color-muted);
  font-size: 1rem;
  line-height: 1.75;
}

.hero-summary {
  display: inline-flex;
  align-items: center;
  gap: 0.8rem;
  margin-top: 1.8rem;
  border-radius: 0.9rem;
  border: 1px solid rgba(255, 255, 255, 0.075);
  background: rgba(255, 255, 255, 0.035);
  padding: 0.65rem 0.9rem 0.65rem 0.65rem;
}

.summary-icon {
  display: grid;
  width: 2.6rem;
  height: 2.6rem;
  place-items: center;
  border-radius: 0.7rem;
  background: rgba(123, 123, 255, 0.14);
  color: var(--color-iris);
  font-family: var(--font-display);
  font-weight: 900;
}

.hero-summary strong,
.hero-summary span {
  display: block;
}

.hero-summary strong {
  color: var(--color-text);
  font-size: 0.84rem;
}

.hero-summary span {
  margin-top: 0.1rem;
  color: var(--color-muted);
  font-size: 0.7rem;
}

.hero-action {
  position: relative;
  z-index: 2;
  flex-shrink: 0;
}

.primary-btn {
  display: inline-flex;
  min-width: 205px;
  align-items: center;
  justify-content: space-between;
  gap: 0.8rem;
  border-radius: 0.95rem;
  background:
    linear-gradient(
      135deg,
      var(--color-iris),
      #65dcf4
    );
  padding: 0.9rem 1rem;
  color: #08091a;
  font-family: var(--font-display);
  font-weight: 900;
  box-shadow:
    0 18px 44px rgba(123, 123, 255, 0.3),
    0 0 34px rgba(101, 220, 244, 0.08);
  transition:
    transform 0.2s ease,
    box-shadow 0.2s ease;
}

.primary-btn:hover {
  transform: translateY(-3px);
  box-shadow:
    0 25px 55px rgba(123, 123, 255, 0.38),
    0 0 40px rgba(101, 220, 244, 0.15);
}

.primary-btn-icon {
  display: grid;
  width: 2rem;
  height: 2rem;
  place-items: center;
  border-radius: 0.6rem;
  background: rgba(8, 9, 26, 0.12);
  font-size: 1.25rem;
}

.primary-btn span:nth-child(2) {
  display: block;
  flex: 1;
  text-align: left;
  line-height: 1.05;
}

.primary-btn small {
  display: block;
  margin-bottom: 0.25rem;
  font-family: inherit;
  font-size: 0.62rem;
  font-weight: 700;
  opacity: 0.65;
}

.primary-btn-arrow {
  font-size: 1.25rem;
  transition: transform 0.2s ease;
}

.primary-btn:hover .primary-btn-arrow {
  transform: translateX(4px);
}

.projects-header {
  display: flex;
  align-items: end;
  justify-content: space-between;
  gap: 2rem;
  margin-top: 3.5rem;
}

.section-label {
  color: var(--color-teal);
}

.section-label span {
  width: 1.4rem;
  height: 1px;
  background: var(--color-teal);
  box-shadow: 0 0 8px var(--color-teal);
}

.projects-title-row {
  display: flex;
  align-items: center;
  gap: 0.7rem;
  margin-top: 0.6rem;
}

.projects-title {
  font-family: var(--font-display);
  font-size: clamp(1.8rem, 4vw, 2.4rem);
  font-weight: 800;
  letter-spacing: -0.035em;
}

.projects-counter {
  display: grid;
  min-width: 1.8rem;
  height: 1.8rem;
  place-items: center;
  border-radius: 9999px;
  background: rgba(123, 123, 255, 0.12);
  padding: 0 0.5rem;
  color: var(--color-iris);
  font-size: 0.72rem;
  font-weight: 900;
}

.projects-subtitle {
  max-width: 640px;
  margin-top: 0.55rem;
  color: var(--color-muted);
  font-size: 0.86rem;
  line-height: 1.55;
}

.refresh-btn {
  display: inline-flex;
  min-height: 44px;
  align-items: center;
  gap: 0.55rem;
  border-radius: 0.75rem;
  border: 1px solid rgba(255, 255, 255, 0.11);
  background: rgba(255, 255, 255, 0.025);
  padding: 0 1rem;
  color: var(--color-muted);
  font-size: 0.8rem;
  font-weight: 700;
  transition:
    border-color 0.2s ease,
    color 0.2s ease,
    background 0.2s ease;
}

.refresh-btn:hover:not(:disabled) {
  border-color: rgba(47, 230, 200, 0.3);
  background: rgba(47, 230, 200, 0.055);
  color: var(--color-teal);
}

.refresh-btn:disabled {
  cursor: not-allowed;
  opacity: 0.65;
}

.refresh-icon {
  font-size: 1.1rem;
}

.refresh-icon-loading {
  animation: rotate 0.9s linear infinite;
}

.projects-grid {
  display: grid;
  grid-template-columns:
    repeat(
      auto-fill,
      minmax(min(100%, 350px), 1fr)
    );
  gap: 1.2rem;
  margin-top: 1.7rem;
}

.project-card,
.skeleton-card {
  position: relative;
  min-height: 265px;
  overflow: hidden;
  border-radius: 1.1rem;
  border: 1px solid rgba(255, 255, 255, 0.09);
  background:
    linear-gradient(
      145deg,
      rgba(20, 23, 51, 0.9),
      rgba(12, 13, 35, 0.76)
    );
}

.project-card {
  display: flex;
  cursor: pointer;
  flex-direction: column;
  padding: 1.25rem;
  box-shadow:
    0 18px 45px rgba(0, 0, 0, 0.15),
    inset 0 1px 0 rgba(255, 255, 255, 0.025);
  transition:
    transform 0.22s ease,
    border-color 0.22s ease,
    box-shadow 0.22s ease,
    background 0.22s ease;
}

.project-card:hover {
  transform: translateY(-6px);
  border-color: rgba(123, 123, 255, 0.4);
  background:
    linear-gradient(
      145deg,
      rgba(24, 27, 61, 0.98),
      rgba(14, 15, 39, 0.92)
    );
  box-shadow:
    0 28px 65px rgba(0, 0, 0, 0.26),
    0 0 0 1px rgba(123, 123, 255, 0.05);
}

.project-card:focus-visible {
  outline: 2px solid var(--color-iris);
  outline-offset: 3px;
}

.project-glow {
  position: absolute;
  right: -5rem;
  top: -6rem;
  width: 12rem;
  height: 12rem;
  border-radius: 9999px;
  background: rgba(123, 123, 255, 0.08);
  filter: blur(32px);
  transition:
    transform 0.3s ease,
    background 0.3s ease;
}

.project-card:hover .project-glow {
  transform: scale(1.4);
  background: rgba(123, 123, 255, 0.14);
}

.project-card-header {
  position: relative;
  z-index: 2;
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 1rem;
}

.project-identity {
  display: flex;
  align-items: center;
  gap: 0.75rem;
}

.project-icon {
  display: grid;
  width: 3.15rem;
  height: 3.15rem;
  flex-shrink: 0;
  place-items: center;
  border-radius: 0.9rem;
  border: 1px solid rgba(123, 123, 255, 0.18);
  background:
    linear-gradient(
      145deg,
      rgba(123, 123, 255, 0.18),
      rgba(123, 123, 255, 0.07)
    );
  color: var(--color-iris);
  font-family: var(--font-display);
  font-size: 1.25rem;
  font-weight: 900;
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.04),
    0 10px 25px rgba(0, 0, 0, 0.12);
}

.project-type span,
.project-type strong {
  display: block;
}

.project-type span {
  color: var(--color-muted);
  font-family: var(--font-mono);
  font-size: 0.6rem;
  letter-spacing: 0.12em;
  text-transform: uppercase;
}

.project-type strong {
  margin-top: 0.15rem;
  color: var(--color-text);
  font-size: 0.8rem;
}

.project-chip {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  border-radius: 9999px;
  border: 1px solid rgba(47, 230, 200, 0.22);
  background: rgba(47, 230, 200, 0.07);
  padding: 0.35rem 0.65rem;
  color: var(--color-teal);
  font-size: 0.68rem;
  font-weight: 700;
}

.project-chip span {
  width: 0.4rem;
  height: 0.4rem;
  border-radius: 9999px;
  background: var(--color-teal);
  box-shadow: 0 0 8px var(--color-teal);
}

.project-card-content {
  position: relative;
  z-index: 2;
  flex: 1;
  padding: 1.4rem 0 1.3rem;
}

.project-name {
  overflow: hidden;
  color: var(--color-text);
  font-family: var(--font-display);
  font-size: 1.45rem;
  font-weight: 800;
  letter-spacing: -0.025em;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.project-description {
  display: -webkit-box;
  overflow: hidden;
  margin-top: 0.65rem;
  color: var(--color-muted);
  font-size: 0.84rem;
  line-height: 1.65;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 3;
}

.project-card-footer {
  position: relative;
  z-index: 2;
  display: flex;
  min-height: 48px;
  align-items: center;
  gap: 0.35rem;
  border-top: 1px solid rgba(255, 255, 255, 0.075);
  padding-top: 0.9rem;
}

.project-action {
  display: inline-flex;
  min-height: 34px;
  align-items: center;
  gap: 0.32rem;
  border-radius: 0.55rem;
  padding: 0 0.55rem;
  font-size: 0.7rem;
  font-weight: 800;
  transition:
    background 0.2s ease,
    transform 0.2s ease;
}

.project-action:hover {
  transform: translateY(-1px);
}

.action-icon {
  display: inline-grid;
  width: 1rem;
  place-items: center;
  font-size: 0.86rem;
}

.project-action-ai {
  background: rgba(47, 230, 200, 0.07);
  color: var(--color-teal);
}

.project-action-ai:hover {
  background: rgba(47, 230, 200, 0.13);
}

.project-action-edit {
  background: rgba(251, 191, 36, 0.07);
  color: #fcd36b;
}

.project-action-edit:hover {
  background: rgba(251, 191, 36, 0.13);
}

.project-action-delete {
  background: rgba(255, 110, 138, 0.06);
  color: var(--color-rose);
}

.project-action-delete:hover {
  background: rgba(255, 110, 138, 0.13);
}

.open-project-arrow {
  margin-left: auto;
  color: rgba(255, 255, 255, 0.25);
  font-size: 1.15rem;
  transition:
    color 0.2s ease,
    transform 0.2s ease;
}

.project-card:hover .open-project-arrow {
  color: var(--color-iris);
  transform: translateX(4px);
}

.skeleton-card {
  padding: 1.25rem;
}

.skeleton-card::after {
  position: absolute;
  inset: 0;
  content: "";
  transform: translateX(-100%);
  animation: shimmer 1.45s infinite;
  background:
    linear-gradient(
      90deg,
      transparent,
      rgba(255, 255, 255, 0.055),
      transparent
    );
}

.skeleton-top {
  display: flex;
  justify-content: space-between;
}

.skeleton-top span:first-child {
  width: 3.2rem;
  height: 3.2rem;
  border-radius: 0.9rem;
  background: rgba(255, 255, 255, 0.055);
}

.skeleton-top span:last-child {
  width: 4rem;
  height: 1.5rem;
  border-radius: 9999px;
  background: rgba(255, 255, 255, 0.045);
}

.skeleton-line {
  width: 100%;
  height: 0.7rem;
  margin-top: 0.65rem;
  border-radius: 9999px;
  background: rgba(255, 255, 255, 0.045);
}

.skeleton-line-title {
  width: 52%;
  height: 1.15rem;
  margin-top: 1.6rem;
}

.skeleton-line-small {
  width: 72%;
}

.skeleton-footer {
  position: absolute;
  right: 1.25rem;
  bottom: 1.25rem;
  left: 1.25rem;
  height: 2.6rem;
  border-top: 1px solid rgba(255, 255, 255, 0.055);
}

.alert-error {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  margin-top: 1.7rem;
  border-radius: 0.85rem;
  border: 1px solid rgba(255, 110, 138, 0.27);
  background: rgba(255, 110, 138, 0.075);
  padding: 0.9rem 1rem;
  color: var(--color-rose);
  font-size: 0.85rem;
}

.alert-error-icon {
  display: grid;
  width: 1.6rem;
  height: 1.6rem;
  flex-shrink: 0;
  place-items: center;
  border-radius: 9999px;
  background: rgba(255, 110, 138, 0.13);
  font-weight: 900;
}

.empty-state {
  position: relative;
  margin-top: 1.7rem;
  overflow: hidden;
  border-radius: 1.2rem;
  border: 1px dashed rgba(123, 123, 255, 0.25);
  background:
    linear-gradient(
      145deg,
      rgba(20, 23, 51, 0.65),
      rgba(11, 12, 34, 0.5)
    );
  padding: 4rem 1.5rem;
  text-align: center;
}

.empty-visual {
  position: relative;
  display: grid;
  width: 7rem;
  height: 7rem;
  margin: 0 auto;
  place-items: center;
}

.empty-orbit {
  position: absolute;
  border-radius: 9999px;
  border: 1px solid rgba(123, 123, 255, 0.25);
}

.empty-orbit-one {
  inset: 0;
  animation: rotate 12s linear infinite;
}

.empty-orbit-one::after {
  position: absolute;
  left: 50%;
  top: -0.25rem;
  width: 0.5rem;
  height: 0.5rem;
  border-radius: 9999px;
  background: var(--color-iris);
  box-shadow: 0 0 12px var(--color-iris);
  content: "";
}

.empty-orbit-two {
  inset: 1.2rem;
  border-color: rgba(47, 230, 200, 0.2);
  animation: rotate-reverse 8s linear infinite;
}

.empty-center {
  display: grid;
  width: 2.7rem;
  height: 2.7rem;
  place-items: center;
  border-radius: 0.8rem;
  background:
    linear-gradient(
      135deg,
      var(--color-iris),
      var(--color-teal)
    );
  color: #08091a;
  font-size: 1.4rem;
  font-weight: 900;
  box-shadow: 0 12px 35px rgba(123, 123, 255, 0.28);
}

.empty-label {
  margin-top: 1.1rem;
  color: var(--color-teal);
  font-family: var(--font-mono);
  font-size: 0.68rem;
  font-weight: 700;
  letter-spacing: 0.18em;
  text-transform: uppercase;
}

.empty-title {
  margin-top: 0.7rem;
  font-family: var(--font-display);
  font-size: 2rem;
  font-weight: 800;
  letter-spacing: -0.035em;
}

.empty-description {
  max-width: 520px;
  margin: 0.75rem auto 0;
  color: var(--color-muted);
  font-size: 0.88rem;
  line-height: 1.7;
}

.empty-button {
  margin-top: 1.6rem;
}

@keyframes shimmer {
  100% {
    transform: translateX(100%);
  }
}

@keyframes rotate {
  to {
    transform: rotate(360deg);
  }
}

@keyframes rotate-reverse {
  to {
    transform: rotate(-360deg);
  }
}

@media (max-width: 850px) {
  .hero-panel {
    min-height: auto;
    align-items: stretch;
    flex-direction: column;
    gap: 2rem;
    padding: 2rem;
  }

  .hero-action {
    align-self: flex-start;
  }

  .projects-header {
    align-items: flex-start;
    flex-direction: column;
    gap: 1.2rem;
  }
}

@media (max-width: 640px) {
  .header-content {
    min-height: 68px;
    padding: 0 1rem;
  }

  .dashboard-content {
    padding: 1.25rem 1rem 4rem;
  }

  .new-project-header {
    display: none;
  }

  .profile-trigger {
    padding-right: 0.45rem;
  }

  .profile-arrow {
    display: none;
  }

  .hero-panel {
    border-radius: 1rem;
    padding: 1.5rem;
  }

  .hero-description {
    font-size: 0.9rem;
  }

  .hero-summary {
    width: 100%;
  }

  .hero-action,
  .primary-btn {
    width: 100%;
  }

  .projects-grid {
    grid-template-columns: 1fr;
  }

  .project-card {
    min-height: 250px;
  }

  .project-card-footer {
    flex-wrap: wrap;
  }

  .open-project-arrow {
    display: none;
  }

  .refresh-btn {
    width: 100%;
    justify-content: center;
  }
}
</style>