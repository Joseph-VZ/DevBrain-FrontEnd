<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { kanbanService } from '@/services/kanbanService'
import { projectService } from '@/services/projectService'
import draggable from 'vuedraggable'
import {
  ArrowLeft,
  Plus,
  GripVertical,
  Pencil,
  Clock,
  AlertCircle,
  RotateCw,
  ListTodo,
  CheckCircle2,
  TrendingUp,
} from 'lucide-vue-next'


const route = useRoute()
const router = useRouter()

const projectId = Number(route.params.projectId)

const board = ref(null)
const projectMembers = ref([])
const selectedAssigneeId = ref('')
const isLoading = ref(true)
const errorMessage = ref('')

const isTaskModalOpen = ref(false)
const isSavingTask = ref(false)
const taskErrorMessage = ref('')

const taskTitle = ref('')
const taskDescription = ref('')
const taskPriority = ref('media')
const taskColumnId = ref('')
const taskDueDate = ref('')

const selectedTask = ref(null)
const isEditModalOpen = ref(false)
const isUpdatingTask = ref(false)
const editTaskError = ref('')

const editTaskTitle = ref('')
const editTaskDescription = ref('')
const editTaskPriority = ref('media')
const editTaskColumnId = ref('')
const editTaskAssigneeId = ref('')
const editTaskDueDate = ref('')

const isMovingTask = ref(false)
const draggingTaskId = ref(null)
const dragErrorMessage = ref('')

const isDeleteConfirmOpen = ref(false)
const isDeletingTask = ref(false)
const deleteTaskError = ref('')

const totalTasks = computed(() => {
  if (!board.value) return 0

  return board.value.columns.reduce(
    (total, column) => total + column.tasks.length,
    0,
  )
})

const completedTasks = computed(() => {
  if (!board.value) return 0

  const completedColumn = board.value.columns.find(
    (column) => column.name.toLowerCase() === 'completado',
  )

  return completedColumn?.tasks.length || 0
})

const progressPercentage = computed(() => {
  if (!totalTasks.value) return 0

  return Math.round(
    (completedTasks.value / totalTasks.value) * 100,
  )
})
async function loadProjectMembers() {
  try {
    const { data } = await projectService.getMembers(projectId)

    projectMembers.value = Array.isArray(data)
      ? data
      : data.members || []
  } catch (error) {
    console.error('No se pudieron cargar los participantes:', error)
    projectMembers.value = []
  }
}

function openDeleteConfirmation() {
  deleteTaskError.value = ''
  isDeleteConfirmOpen.value = true
}

function closeDeleteConfirmation() {
  if (isDeletingTask.value) return

  isDeleteConfirmOpen.value = false
  deleteTaskError.value = ''
}

async function deleteTask() {
  if (!selectedTask.value) {
    deleteTaskError.value = 'No se encontró la tarea seleccionada.'
    return
  }

  isDeletingTask.value = true
  deleteTaskError.value = ''

  try {
    await kanbanService.deleteTask(
      projectId,
      selectedTask.value.id,
    )

    isDeleteConfirmOpen.value = false
    isEditModalOpen.value = false
    selectedTask.value = null

    await loadBoard()
  } catch (error) {
    console.error('Error al eliminar la tarea:', error)

    deleteTaskError.value =
      error.response?.data?.error ||
      'No se pudo eliminar la tarea.'
  } finally {
    isDeletingTask.value = false
  }
}

async function loadBoard() {
  isLoading.value = true
  errorMessage.value = ''

  try {
    const { data } = await kanbanService.getBoard(projectId)
    board.value = data
  } catch (error) {
    errorMessage.value =
      error.response?.data?.error ||
      'No se pudo cargar el tablero Kanban.'
  } finally {
    isLoading.value = false
  }
}
function openTaskModal(columnId = null) {
  taskErrorMessage.value = ''
  taskTitle.value = ''
  taskDescription.value = ''
  taskPriority.value = 'media'
  taskDueDate.value = ''
  selectedAssigneeId.value = ''

  taskColumnId.value =
    columnId ||
    board.value?.columns?.[0]?.id ||
    ''

  isTaskModalOpen.value = true
}

function closeTaskModal() {
  if (isSavingTask.value) return

  isTaskModalOpen.value = false
  taskErrorMessage.value = ''
}

function openEditTaskModal(task) {
  selectedTask.value = task
  editTaskError.value = ''

  editTaskTitle.value = task.title || ''
  editTaskDescription.value = task.description || ''
  editTaskPriority.value = task.priority || 'media'
  editTaskColumnId.value = task.columnId
  editTaskAssigneeId.value = task.assigneeId || ''
  editTaskDueDate.value = toDateTimeLocalValue(task.dueDate)

  isEditModalOpen.value = true
}

function closeEditTaskModal() {
  if (isUpdatingTask.value) return

  isEditModalOpen.value = false
  selectedTask.value = null
  editTaskError.value = ''
}

async function updateTask() {
  editTaskError.value = ''

  if (!selectedTask.value) {
    editTaskError.value = 'No se encontró la tarea seleccionada.'
    return
  }

  if (!editTaskTitle.value.trim()) {
    editTaskError.value = 'El título de la tarea es obligatorio.'
    return
  }

  if (!editTaskColumnId.value) {
    editTaskError.value = 'Selecciona una columna.'
    return
  }

  isUpdatingTask.value = true

  try {
    const taskId = selectedTask.value.id
    const previousColumnId = Number(selectedTask.value.columnId)
    const newColumnId = Number(editTaskColumnId.value)

    await kanbanService.updateTask(projectId, taskId, {
      title: editTaskTitle.value.trim(),
      description: editTaskDescription.value.trim(),
      priority: editTaskPriority.value,
      assigneeId: editTaskAssigneeId.value
        ? Number(editTaskAssigneeId.value)
        : null,
      dueDate: editTaskDueDate.value
        ? new Date(editTaskDueDate.value).toISOString()
        : null,
    })

    if (previousColumnId !== newColumnId) {
      const destinationColumn = board.value.columns.find(
        (column) => Number(column.id) === newColumnId,
      )

      const newPosition =
        (destinationColumn?.tasks.length || 0) + 1

      await kanbanService.moveTask(
        projectId,
        taskId,
        {
          columnId: newColumnId,
          position: newPosition,
        },
      )
    }

    isEditModalOpen.value = false
    selectedTask.value = null

    await loadBoard()
  } catch (error) {
    console.error('Error al actualizar la tarea:', error)

    editTaskError.value =
      error.response?.data?.error ||
      'No se pudo actualizar la tarea.'
  } finally {
    isUpdatingTask.value = false
  }
}

async function createTask() {
  taskErrorMessage.value = ''

  if (!taskTitle.value.trim()) {
    taskErrorMessage.value =
      'El título de la tarea es obligatorio.'
    return
  }

  if (!taskColumnId.value) {
    taskErrorMessage.value =
      'Selecciona una columna.'
    return
  }

  isSavingTask.value = true

  try {
    await kanbanService.createTask(projectId, {
      columnId: Number(taskColumnId.value),
      title: taskTitle.value.trim(),
      description: taskDescription.value.trim(),
      priority: taskPriority.value,
      assigneeId: selectedAssigneeId.value
        ? Number(selectedAssigneeId.value)
        : null,
      dueDate: taskDueDate.value
        ? new Date(taskDueDate.value).toISOString()
        : null,
    })

    isTaskModalOpen.value = false
    await loadBoard()
  } catch (error) {
    taskErrorMessage.value =
      error.response?.data?.error ||
      'No se pudo crear la tarea.'
  } finally {
    isSavingTask.value = false
  }
}

function getPriorityClass(priority) {
  return {
    baja: 'priority-low',
    media: 'priority-medium',
    alta: 'priority-high',
    critica: 'priority-critical',
  }[priority] || 'priority-medium'
}

function getPriorityLabel(priority) {
  return {
    baja: 'Baja',
    media: 'Media',
    alta: 'Alta',
    critica: 'Crítica',
  }[priority] || priority
}
function toDateTimeLocalValue(date) {
  if (!date) return ''

  const value = new Date(date)

  if (Number.isNaN(value.getTime())) {
    return ''
  }

  const year = value.getFullYear()
  const month = String(value.getMonth() + 1).padStart(2, '0')
  const day = String(value.getDate()).padStart(2, '0')
  const hours = String(value.getHours()).padStart(2, '0')
  const minutes = String(value.getMinutes()).padStart(2, '0')

  return `${year}-${month}-${day}T${hours}:${minutes}`
}

function formatDueDate(date) {
  if (!date) return null

  return new Intl.DateTimeFormat('es-MX', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(new Date(date))
}

function handleDragStart(event) {
  draggingTaskId.value =
    event.item?._underlying_vm_?.id ||
    event.item?.dataset?.taskId ||
    null

  dragErrorMessage.value = ''
}

function handleDragEnd() {
  draggingTaskId.value = null
}

/*
 El evento change ocurre después de que el arreglo ya fue modificado
 por vuedraggable.

 column representa la columna destino.
*/
async function handleTaskChange(column, event) {
  const change = event.added || event.moved

  if (!change) return

  const task = change.element
  const destinationColumnId = Number(column.id)
  const newPosition = change.newIndex + 1

  if (!task?.id) return

  dragErrorMessage.value = ''

  task.columnId = destinationColumnId
  task.position = newPosition

  try {
    await kanbanService.moveTask(projectId, task.id, {
      columnId: destinationColumnId,
      position: newPosition,
    })
  } catch (error) {
    dragErrorMessage.value =
      error.response?.data?.error ||
      'No se pudo mover la tarea.'

    await loadBoard()
  }
}
onMounted(async () => {
  await Promise.all([
    loadBoard(),
    loadProjectMembers(),
  ])
})
</script>

<template>
  <main class="kanban-page">
    <div class="page-glow page-glow-one"></div>
    <div class="page-glow page-glow-two"></div>
    <div class="page-grid"></div>

    <header class="cmd-header">
      <nav class="mx-auto flex max-w-[1500px] items-center justify-between gap-4 px-5 py-4 sm:px-8">
        <div class="flex min-w-0 items-center gap-3">
          <RouterLink to="/dashboard" class="flex items-center gap-2.5">
            <span class="logo-node"></span>
            <span class="font-display text-lg font-bold">DevBrain</span>
          </RouterLink>
          <span class="crumb-sep">/</span>
          <span class="crumb">Tablero Kanban</span>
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

    <section class="relative mx-auto max-w-[1500px] px-5 py-8 sm:px-8">

      <header class="hero-panel">
        <div>
          <div class="hero-label">
            <span class="hero-label-dot"></span>
            Gestión visual de tareas
          </div>

          <h1>Tablero Kanban</h1>

          <p>
            Organiza el trabajo del proyecto, visualiza el avance y
            mantén cada tarea dentro de su flujo correspondiente.
          </p>
        </div>

        <button
          class="new-task-button"
          type="button"
          :disabled="isLoading || !board"
          @click="openTaskModal()"
        >
          <span class="new-task-icon"><Plus :size="18" :stroke-width="2.6" /></span>

          <span>
            <small>Agregar al tablero</small>
            Nueva tarea
          </span>
        </button>
      </header>

      <section
        v-if="board"
        class="metrics-grid"
      >
        <article class="metric-card">
          <span class="metric-label"><ListTodo :size="14" :stroke-width="2" /> Tareas totales</span>
          <strong>{{ totalTasks }}</strong>
          <p>Registradas en el tablero</p>
        </article>

        <article class="metric-card">
          <span class="metric-label"><CheckCircle2 :size="14" :stroke-width="2" /> Completadas</span>
          <strong>{{ completedTasks }}</strong>
          <p>Tareas finalizadas</p>
        </article>

        <article class="metric-card progress-card">
          <div class="metric-heading">
            <div>
              <span class="metric-label"><TrendingUp :size="14" :stroke-width="2" /> Progreso</span>
              <strong>{{ progressPercentage }}%</strong>
            </div>

            <span class="progress-value">
              {{ completedTasks }}/{{ totalTasks }}
            </span>
          </div>

          <div class="progress-track">
            <span
              :style="{ width: `${progressPercentage}%` }"
            ></span>
          </div>
        </article>
      </section>

      <section
        v-if="isLoading"
        class="loading-state"
      >
        <div class="loading-spinner"></div>

        <div>
          <strong>Cargando tablero</strong>
          <p>Estamos preparando las tareas del proyecto.</p>
        </div>
      </section>

      <section
        v-else-if="errorMessage"
        class="error-state"
      >
        <AlertCircle :size="24" :stroke-width="2" />

        <div>
          <strong>No se pudo cargar el tablero</strong>
          <p>{{ errorMessage }}</p>
        </div>

        <button
          type="button"
          @click="loadBoard"
        >
          <RotateCw :size="15" :stroke-width="2.2" />
          Reintentar
        </button>
      </section>

      <section
        v-else-if="board"
        class="board-wrapper"
      >

      <p
        v-if="dragErrorMessage"
        class="drag-error"
        >
        {{ dragErrorMessage }}
        </p>
        <div class="board-toolbar">
          <div>
            <h2>Flujo de trabajo</h2>
            <p>
              {{ board.columns.length }}
              {{ board.columns.length === 1 ? 'columna' : 'columnas' }}
              configuradas
            </p>
          </div>

          <div class="role-badge">
            <span></span>
            Rol: {{ board.role }}
          </div>
        </div>

        <div class="kanban-board">
          <article
            v-for="column in board.columns"
            :key="column.id"
            class="kanban-column"
          >
            <header class="column-header">
              <div class="column-identity">
                <span
                  class="column-dot"
                  :style="{
                    backgroundColor: column.color,
                    boxShadow: `0 0 12px ${column.color}`,
                  }"
                ></span>

                <div>
                  <h3>{{ column.name }}</h3>
                  <p>
                    {{ column.tasks.length }}
                    {{ column.tasks.length === 1 ? 'tarea' : 'tareas' }}
                  </p>
                </div>
              </div>

              <button
                class="column-add-button"
                type="button"
                title="Crear tarea en esta columna"
                @click="openTaskModal(column.id)"
              >
                <Plus :size="16" :stroke-width="2.6" />
              </button>
            </header>

            <div class="column-divider">
              <span
                :style="{ backgroundColor: column.color }"
              ></span>
            </div>
<draggable
  v-model="column.tasks"
  item-key="id"
  class="task-list"
  group="kanban-tasks"
  handle=".task-drag-handle"
  ghost-class="task-ghost"
  chosen-class="task-chosen"
  drag-class="task-dragging"
  :animation="220"
  @start="handleDragStart"
  @end="handleDragEnd"
  @change="handleTaskChange(column, $event)"
>
  <template #item="{ element: task }">
    <article
      class="task-card"
      :data-task-id="task.id"
      role="button"
      tabindex="0"
      @click="openEditTaskModal(task)"
      @keydown.enter="openEditTaskModal(task)"
    >
      <div class="task-card-top">
        <span
          class="priority-badge"
          :class="getPriorityClass(task.priority)"
        >
          <span></span>
          {{ getPriorityLabel(task.priority) }}
        </span>

        <div class="task-card-actions">
          <button
            class="task-drag-handle"
            type="button"
            title="Arrastrar tarea"
            aria-label="Arrastrar tarea"
            @click.stop
          >
            <GripVertical :size="15" :stroke-width="2" />
          </button>

          <button
            class="task-menu-button"
            type="button"
            title="Editar tarea"
            @click.stop="openEditTaskModal(task)"
          >
            <Pencil :size="13" :stroke-width="2" />
          </button>
        </div>
      </div>

      <h4>{{ task.title }}</h4>

      <RouterLink
        v-if="task.decisionId"
        class="task-decision-link"
        :to="{ name: 'decision-detail', params: { projectId, decisionId: task.decisionId } }"
        title="Ver la decisión que originó esta tarea"
        @click.stop
      >
        <span class="task-decision-dot"></span>
        Decisión #{{ task.decisionId }}
      </RouterLink>

      <p class="task-description">
        {{ task.description || 'Sin descripción.' }}
      </p>

      <footer class="task-footer">
        <div
          v-if="task.dueDate"
          class="task-meta"
        >
          <Clock :size="12" :stroke-width="2" />
          {{ formatDueDate(task.dueDate) }}
        </div>

        <div
          v-if="task.assignee"
          class="task-assignee"
          :title="task.assignee.name"
        >
          {{
            task.assignee.name
              ?.slice(0, 2)
              .toUpperCase()
          }}
        </div>

        <div
          v-else
          class="task-unassigned"
        >
          Sin responsable
        </div>
      </footer>
    </article>
  </template>

  <template #footer>
    <button
      v-if="column.tasks.length === 0"
      class="empty-column"
      type="button"
      @click="openTaskModal(column.id)"
    >
      <span class="empty-column-icon"><Plus :size="18" :stroke-width="2.6" /></span>

      <strong>No hay tareas</strong>

      <small>
        Crea la primera tarea en
        {{ column.name.toLowerCase() }}
      </small>
    </button>
  </template>
</draggable>
          </article>
        </div>
      </section>
    </section>

   <Teleport to="body">
  <!-- ==================================
       MODAL: CREAR TAREA
  =================================== -->
  <div
    v-if="isTaskModalOpen"
    class="modal-backdrop"
    @click.self="closeTaskModal"
  >
    <section
      class="task-modal"
      role="dialog"
      aria-modal="true"
      aria-labelledby="new-task-title"
    >
      <header class="modal-header">
        <div>
          <span class="modal-label">
            Nueva tarea
          </span>

          <h2 id="new-task-title">
            Agregar tarea al tablero
          </h2>

          <p>
            Define la información inicial. Después podrás editarla
            o moverla entre columnas.
          </p>
        </div>

        <button
          class="modal-close-button"
          type="button"
          :disabled="isSavingTask"
          @click="closeTaskModal"
        >
          ×
        </button>
      </header>

      <form
        class="task-form"
        @submit.prevent="createTask"
      >
        <label class="form-field">
          <span>Título de la tarea</span>

          <input
            v-model="taskTitle"
            type="text"
            maxlength="180"
            placeholder="Ej. Implementar autenticación"
            autofocus
          />

          <small>
            {{ taskTitle.length }}/180 caracteres
          </small>
        </label>

        <label class="form-field">
          <span>Descripción</span>

          <textarea
            v-model="taskDescription"
            rows="4"
            placeholder="Describe el objetivo, alcance o resultado esperado..."
          ></textarea>
        </label>

        <div class="form-grid">
          <label class="form-field">
            <span>Columna</span>

            <select v-model="taskColumnId">
              <option
                v-for="column in board?.columns || []"
                :key="column.id"
                :value="column.id"
              >
                {{ column.name }}
              </option>
            </select>
          </label>

          <label class="form-field">
            <span>Prioridad</span>

            <select v-model="taskPriority">
              <option value="baja">Baja</option>
              <option value="media">Media</option>
              <option value="alta">Alta</option>
              <option value="critica">Crítica</option>
            </select>
          </label>
        </div>

        <div class="form-grid">
          <label class="form-field">
            <span>Responsable</span>

            <select v-model="selectedAssigneeId">
              <option value="">
                Sin responsable
              </option>

              <option
                v-for="member in projectMembers"
                :key="member.usuario_id || member.userId || member.id"
                :value="member.usuario_id || member.userId || member.id"
              >
                {{
                  member.nombre ||
                  member.name ||
                  member.usuario_nombre ||
                  member.email ||
                  'Participante'
                }}
                ·
                {{
                  member.rol ||
                  member.role ||
                  'miembro'
                }}
              </option>
            </select>
          </label>

          <label class="form-field">
            <span>Fecha límite</span>

            <input
              v-model="taskDueDate"
              type="datetime-local"
            />

            <small>
              Este campo es opcional.
            </small>
          </label>
        </div>

        <p
          v-if="taskErrorMessage"
          class="modal-error"
        >
          {{ taskErrorMessage }}
        </p>

        <footer class="modal-actions">
          <button
            class="cancel-button"
            type="button"
            :disabled="isSavingTask"
            @click="closeTaskModal"
          >
            Cancelar
          </button>

          <button
            class="save-button"
            type="submit"
            :disabled="isSavingTask"
          >
            <span
              v-if="isSavingTask"
              class="button-spinner"
            ></span>

            {{
              isSavingTask
                ? 'Creando tarea...'
                : 'Crear tarea'
            }}
          </button>
        </footer>
      </form>
    </section>
  </div>

  <!-- ==================================
       MODAL: EDITAR TAREA
  =================================== -->
  <div
    v-if="isEditModalOpen"
    class="modal-backdrop"
    @click.self="closeEditTaskModal"
  >
    <section
      class="task-modal"
      role="dialog"
      aria-modal="true"
      aria-labelledby="edit-task-title"
    >
      <header class="modal-header">
        <div>
          <span class="modal-label">
            Editar tarea
          </span>

          <h2 id="edit-task-title">
            Actualizar información
          </h2>

          <p>
            Modifica los datos de la tarea, cambia su responsable
            o muévela a otra columna.
          </p>
        </div>

        <button
          class="modal-close-button"
          type="button"
          :disabled="isUpdatingTask || isDeletingTask"
          @click="closeEditTaskModal"
        >
          ×
        </button>
      </header>

      <form
        class="task-form"
        @submit.prevent="updateTask"
      >
        <label class="form-field">
          <span>Título de la tarea</span>

          <input
            v-model="editTaskTitle"
            type="text"
            maxlength="180"
            placeholder="Título de la tarea"
          />

          <small>
            {{ editTaskTitle.length }}/180 caracteres
          </small>
        </label>

        <label class="form-field">
          <span>Descripción</span>

          <textarea
            v-model="editTaskDescription"
            rows="4"
            placeholder="Describe el objetivo o resultado esperado..."
          ></textarea>
        </label>

        <div class="form-grid">
          <label class="form-field">
            <span>Columna</span>

            <select v-model="editTaskColumnId">
              <option
                v-for="column in board?.columns || []"
                :key="column.id"
                :value="column.id"
              >
                {{ column.name }}
              </option>
            </select>
          </label>

          <label class="form-field">
            <span>Prioridad</span>

            <select v-model="editTaskPriority">
              <option value="baja">Baja</option>
              <option value="media">Media</option>
              <option value="alta">Alta</option>
              <option value="critica">Crítica</option>
            </select>
          </label>
        </div>

        <div class="form-grid">
          <label class="form-field">
            <span>Responsable</span>

            <select v-model="editTaskAssigneeId">
              <option value="">
                Sin responsable
              </option>

              <option
                v-for="member in projectMembers"
                :key="member.usuario_id || member.userId || member.id"
                :value="member.usuario_id || member.userId || member.id"
              >
                {{
                  member.nombre ||
                  member.name ||
                  member.usuario_nombre ||
                  member.email ||
                  'Participante'
                }}
                ·
                {{
                  member.rol ||
                  member.role ||
                  'miembro'
                }}
              </option>
            </select>
          </label>

          <label class="form-field">
            <span>Fecha límite</span>

            <input
              v-model="editTaskDueDate"
              type="datetime-local"
            />

            <small>
              Este campo es opcional.
            </small>
          </label>
        </div>

        <p
          v-if="editTaskError"
          class="modal-error"
        >
          {{ editTaskError }}
        </p>

        <footer class="modal-actions modal-actions-edit">
          <button
            class="delete-button"
            type="button"
            :disabled="isUpdatingTask || isDeletingTask"
            @click="openDeleteConfirmation"
          >
            Eliminar tarea
          </button>

          <div class="modal-actions-right">
            <button
              class="cancel-button"
              type="button"
              :disabled="isUpdatingTask || isDeletingTask"
              @click="closeEditTaskModal"
            >
              Cancelar
            </button>

            <button
              class="save-button"
              type="submit"
              :disabled="isUpdatingTask || isDeletingTask"
            >
              <span
                v-if="isUpdatingTask"
                class="button-spinner"
              ></span>

              {{
                isUpdatingTask
                  ? 'Guardando cambios...'
                  : 'Guardar cambios'
              }}
            </button>
          </div>
        </footer>
      </form>
    </section>
  </div>

  <!-- ==================================
       MODAL: CONFIRMAR ELIMINACIÓN
  =================================== -->
  <div
    v-if="isDeleteConfirmOpen"
    class="modal-backdrop delete-backdrop"
    @click.self="closeDeleteConfirmation"
  >
    <section
      class="delete-modal"
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-task-title"
    >
      <div class="delete-icon">
        !
      </div>

      <h2 id="delete-task-title">
        ¿Eliminar esta tarea?
      </h2>

      <p>
        Vas a eliminar
        <strong>
          “{{ selectedTask?.title }}”
        </strong>.
        Esta acción no se puede deshacer.
      </p>

      <p
        v-if="deleteTaskError"
        class="modal-error"
      >
        {{ deleteTaskError }}
      </p>

      <footer class="delete-actions">
        <button
          class="cancel-button"
          type="button"
          :disabled="isDeletingTask"
          @click="closeDeleteConfirmation"
        >
          Cancelar
        </button>

        <button
          class="confirm-delete-button"
          type="button"
          :disabled="isDeletingTask"
          @click="deleteTask"
        >
          <span
            v-if="isDeletingTask"
            class="button-spinner delete-spinner"
          ></span>

          {{
            isDeletingTask
              ? 'Eliminando...'
              : 'Eliminar definitivamente'
          }}
        </button>
      </footer>
    </section>
  </div>
</Teleport>
  </main>
</template>

<style scoped>
.kanban-page {
  position: relative;
  min-height: 100vh;
  overflow-x: hidden;
  background: var(--color-void);
  color: var(--color-text);
}

.page-glow {
  position: fixed;
  border-radius: 9999px;
  pointer-events: none;
  filter: blur(100px);
}

.page-glow-one {
  top: -15rem;
  right: -10rem;
  width: 36rem;
  height: 36rem;
  background: rgba(123, 123, 255, 0.18);
}

.page-glow-two {
  bottom: -18rem;
  left: -12rem;
  width: 36rem;
  height: 36rem;
  background: rgba(47, 230, 200, 0.09);
}

.page-grid {
  position: fixed;
  inset: 0;
  pointer-events: none;
  opacity: 0.12;
  background-image:
    linear-gradient(
      rgba(255, 255, 255, 0.04) 1px,
      transparent 1px
    ),
    linear-gradient(
      90deg,
      rgba(255, 255, 255, 0.04) 1px,
      transparent 1px
    );
  background-size: 52px 52px;
  mask-image: radial-gradient(
    circle at center,
    black,
    transparent 78%
  );

  .task-card-actions {
  display: flex;
  align-items: center;
  gap: 0.25rem;
}

.task-drag-handle {
  display: grid;
  width: 1.9rem;
  height: 1.9rem;
  place-items: center;
  border-radius: 0.55rem;
  color: rgba(169, 171, 205, 0.5);
  font-size: 0.85rem;
  line-height: 1;
  cursor: grab;
  transition:
    color 0.2s ease,
    background 0.2s ease,
    transform 0.2s ease;
}

.task-drag-handle:hover {
  background: rgba(123, 123, 255, 0.1);
  color: var(--color-text);
}

.task-drag-handle:active {
  cursor: grabbing;
  transform: scale(0.94);
}

/*
 Espacio mínimo para que una columna vacía acepte tarjetas.
*/
.task-list {
  display: grid;
  min-height: 170px;
  align-content: start;
  gap: 0.7rem;
}

/*
 Copia visual que queda en el lugar de origen.
*/
.task-ghost {
  border: 1px dashed rgba(123, 123, 255, 0.55) !important;
  background: rgba(123, 123, 255, 0.08) !important;
  opacity: 0.45;
}

/*
 Tarjeta seleccionada antes de comenzar el desplazamiento.
*/
.task-chosen {
  border-color: rgba(47, 230, 200, 0.35) !important;
  box-shadow:
    0 0 0 3px rgba(47, 230, 200, 0.08),
    0 20px 45px rgba(0, 0, 0, 0.24) !important;
}

/*
 Tarjeta que se está desplazando.
*/
.task-dragging {
  transform: rotate(1.5deg) scale(1.025);
  border-color: rgba(123, 123, 255, 0.5) !important;
  box-shadow:
    0 28px 60px rgba(0, 0, 0, 0.4),
    0 0 30px rgba(123, 123, 255, 0.16) !important;
  cursor: grabbing;
}

.drag-error {
  margin-top: 1rem;
  border-radius: 0.8rem;
  border: 1px solid rgba(255, 110, 138, 0.26);
  background: rgba(255, 110, 138, 0.08);
  padding: 0.8rem 1rem;
  color: var(--color-rose);
  font-size: 0.72rem;
}

/*
 Resalta una columna cuando se coloca una tarjeta sobre ella.
 La clase la agrega SortableJS internamente.
*/
.sortable-drag {
  cursor: grabbing;
}

.sortable-fallback {
  opacity: 0.95;
}
}

.back-button {
  display: inline-flex;
  align-items: center;
  gap: 0.55rem;
  border-radius: 0.75rem;
  border: 1px solid transparent;
  padding: 0.55rem 0.75rem;
  color: var(--color-muted);
  font-size: 0.78rem;
  font-weight: 700;
  transition:
    color 0.2s ease,
    background 0.2s ease,
    transform 0.2s ease;
}

.back-button:hover {
  transform: translateX(-3px);
  background: rgba(255, 255, 255, 0.035);
  color: var(--color-text);
}

.back-button span {
  color: var(--color-iris);
  font-size: 1rem;
}

.hero-panel {
  position: relative;
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 2rem;
  overflow: hidden;
  margin-top: 1.5rem;
  border-radius: 1.4rem;
  border: 1px solid rgba(123, 123, 255, 0.16);
  background:
    linear-gradient(
      130deg,
      rgba(23, 26, 56, 0.96),
      rgba(9, 10, 29, 0.9)
    );
  padding: 2rem;
  box-shadow:
    0 30px 80px rgba(0, 0, 0, 0.28),
    inset 0 1px 0 rgba(255, 255, 255, 0.035);
}

.hero-panel::after {
  position: absolute;
  top: -11rem;
  right: -7rem;
  width: 25rem;
  height: 25rem;
  border-radius: 9999px;
  border: 1px solid rgba(123, 123, 255, 0.15);
  box-shadow:
    inset 0 0 80px rgba(123, 123, 255, 0.08);
  content: "";
  pointer-events: none;
}

.hero-label {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  color: var(--color-teal);
  font-family: var(--font-mono);
  font-size: 0.68rem;
  font-weight: 700;
  letter-spacing: 0.18em;
  text-transform: uppercase;
}

.hero-label-dot {
  width: 0.42rem;
  height: 0.42rem;
  border-radius: 9999px;
  background: var(--color-teal);
  box-shadow: 0 0 9px var(--color-teal);
}

.hero-panel h1 {
  margin-top: 0.75rem;
  font-family: var(--font-display);
  font-size: clamp(2.2rem, 5vw, 3.7rem);
  font-weight: 900;
  letter-spacing: -0.045em;
  line-height: 1;
}

.hero-panel p {
  max-width: 680px;
  margin-top: 1rem;
  color: var(--color-muted);
  font-size: 0.88rem;
  line-height: 1.7;
}

.new-task-button {
  position: relative;
  z-index: 2;
  display: inline-flex;
  min-width: 190px;
  align-items: center;
  justify-content: center;
  gap: 0.7rem;
  border-radius: 0.9rem;
  background:
    linear-gradient(
      135deg,
      var(--color-iris),
      #6fdfff
    );
  padding: 0.85rem 1rem;
  color: #08091a;
  font-family: var(--font-display);
  font-weight: 900;
  box-shadow:
    0 18px 40px rgba(123, 123, 255, 0.24),
    0 0 30px rgba(111, 223, 255, 0.07);
  transition:
    transform 0.2s ease,
    box-shadow 0.2s ease,
    opacity 0.2s ease;
}

.new-task-button:hover:not(:disabled) {
  transform: translateY(-3px);
  box-shadow:
    0 25px 50px rgba(123, 123, 255, 0.32),
    0 0 35px rgba(111, 223, 255, 0.12);
}

.new-task-button:disabled {
  cursor: not-allowed;
  opacity: 0.5;
}

.new-task-icon {
  display: grid;
  width: 2rem;
  height: 2rem;
  place-items: center;
  border-radius: 0.6rem;
  background: rgba(8, 9, 26, 0.12);
  font-size: 1.3rem;
}

.new-task-button > span:last-child {
  text-align: left;
  line-height: 1.05;
}

.new-task-button small {
  display: block;
  margin-bottom: 0.25rem;
  font-size: 0.56rem;
  font-weight: 700;
  opacity: 0.62;
}

.metrics-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 1rem;
  margin-top: 1rem;
}

.metric-card {
  border-radius: 1rem;
  border: 1px solid rgba(255, 255, 255, 0.075);
  background: rgba(17, 19, 43, 0.68);
  padding: 1rem 1.15rem;
  backdrop-filter: blur(14px);
}

.metric-label {
  color: var(--color-muted);
  font-size: 0.65rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.07em;
}

.metric-card strong {
  display: block;
  margin-top: 0.4rem;
  font-family: var(--font-display);
  font-size: 1.7rem;
  font-weight: 900;
}

.metric-card p {
  margin-top: 0.2rem;
  color: rgba(169, 171, 205, 0.62);
  font-size: 0.68rem;
}

.metric-heading {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
}

.progress-value {
  color: var(--color-teal);
  font-family: var(--font-mono);
  font-size: 0.68rem;
}

.progress-track {
  height: 0.35rem;
  overflow: hidden;
  margin-top: 0.85rem;
  border-radius: 9999px;
  background: rgba(255, 255, 255, 0.055);
}

.progress-track span {
  display: block;
  height: 100%;
  border-radius: inherit;
  background:
    linear-gradient(
      90deg,
      var(--color-iris),
      var(--color-teal)
    );
  box-shadow: 0 0 12px rgba(47, 230, 200, 0.25);
  transition: width 0.35s ease;
}

.loading-state,
.error-state {
  display: flex;
  align-items: center;
  gap: 1rem;
  margin-top: 1.5rem;
  border-radius: 1rem;
  border: 1px solid rgba(255, 255, 255, 0.08);
  background: rgba(17, 19, 43, 0.7);
  padding: 1.2rem;
}

.loading-spinner {
  width: 2rem;
  height: 2rem;
  border: 2px solid rgba(123, 123, 255, 0.18);
  border-top-color: var(--color-iris);
  border-radius: 9999px;
  animation: spin 0.8s linear infinite;
}

.loading-state strong,
.error-state strong {
  font-family: var(--font-display);
}

.loading-state p,
.error-state p {
  margin-top: 0.2rem;
  color: var(--color-muted);
  font-size: 0.75rem;
}

.error-state {
  border-color: rgba(255, 110, 138, 0.22);
}

.error-state > span {
  display: grid;
  width: 2rem;
  height: 2rem;
  flex-shrink: 0;
  place-items: center;
  border-radius: 9999px;
  background: rgba(255, 110, 138, 0.12);
  color: var(--color-rose);
  font-weight: 900;
}

.error-state button {
  margin-left: auto;
  border-radius: 0.65rem;
  border: 1px solid rgba(255, 255, 255, 0.1);
  padding: 0.55rem 0.8rem;
  color: var(--color-text);
  font-size: 0.72rem;
  font-weight: 700;
}

.board-wrapper {
  margin-top: 1.5rem;
}

.board-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  margin-bottom: 0.9rem;
}

.board-toolbar h2 {
  font-family: var(--font-display);
  font-size: 1rem;
  font-weight: 800;
}

.board-toolbar p {
  margin-top: 0.18rem;
  color: var(--color-muted);
  font-size: 0.68rem;
}

.role-badge {
  display: inline-flex;
  align-items: center;
  gap: 0.45rem;
  border-radius: 9999px;
  border: 1px solid rgba(47, 230, 200, 0.14);
  background: rgba(47, 230, 200, 0.055);
  padding: 0.45rem 0.7rem;
  color: var(--color-teal);
  font-family: var(--font-mono);
  font-size: 0.62rem;
  text-transform: capitalize;
}

.role-badge span {
  width: 0.38rem;
  height: 0.38rem;
  border-radius: 9999px;
  background: var(--color-teal);
  box-shadow: 0 0 7px var(--color-teal);
}

.kanban-board {
  display: grid;
  grid-auto-columns: minmax(285px, 1fr);
  grid-auto-flow: column;
  gap: 1rem;
  overflow-x: auto;
  padding-bottom: 1rem;
  scroll-snap-type: x proximity;
}

.kanban-board::-webkit-scrollbar {
  height: 8px;
}

.kanban-board::-webkit-scrollbar-track {
  background: transparent;
}

.kanban-board::-webkit-scrollbar-thumb {
  border-radius: 9999px;
  background: rgba(123, 123, 255, 0.3);
}

.kanban-column {
  min-height: 520px;
  scroll-snap-align: start;
  border-radius: 1.1rem;
  border: 1px solid rgba(255, 255, 255, 0.075);
  background:
    linear-gradient(
      165deg,
      rgba(17, 19, 43, 0.82),
      rgba(10, 11, 31, 0.7)
    );
  padding: 0.9rem;
  box-shadow:
    0 20px 50px rgba(0, 0, 0, 0.14),
    inset 0 1px 0 rgba(255, 255, 255, 0.025);
  backdrop-filter: blur(14px);
}

.column-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.8rem;
}

.column-identity {
  display: flex;
  align-items: center;
  gap: 0.65rem;
}

.column-dot {
  width: 0.52rem;
  height: 0.52rem;
  flex-shrink: 0;
  border-radius: 9999px;
}

.column-header h3 {
  font-family: var(--font-display);
  font-size: 0.88rem;
  font-weight: 800;
}

.column-header p {
  margin-top: 0.1rem;
  color: var(--color-muted);
  font-size: 0.58rem;
}

.column-add-button {
  display: grid;
  width: 2rem;
  height: 2rem;
  place-items: center;
  border-radius: 0.6rem;
  border: 1px solid rgba(255, 255, 255, 0.075);
  background: rgba(255, 255, 255, 0.025);
  color: var(--color-muted);
  font-size: 1.05rem;
  transition:
    transform 0.2s ease,
    background 0.2s ease,
    color 0.2s ease;
}

.column-add-button:hover {
  transform: translateY(-2px);
  background: rgba(123, 123, 255, 0.1);
  color: var(--color-text);
}

.column-divider {
  height: 2px;
  overflow: hidden;
  margin: 0.8rem 0;
  border-radius: 9999px;
  background: rgba(255, 255, 255, 0.04);
}

.column-divider span {
  display: block;
  width: 38%;
  height: 100%;
  opacity: 0.8;
}

.task-list {
  display: grid;
  gap: 0.7rem;
}

.task-card {
  border-radius: 0.9rem;
  border: 1px solid rgba(255, 255, 255, 0.075);
  background:
    linear-gradient(
      145deg,
      rgba(27, 30, 65, 0.9),
      rgba(17, 19, 43, 0.82)
    );
  padding: 0.9rem;
  box-shadow: 0 12px 28px rgba(0, 0, 0, 0.12);
  transition:
    transform 0.2s ease,
    border-color 0.2s ease,
    box-shadow 0.2s ease;
    cursor: pointer;
}
.task-menu-button {
  display: grid;
  width: 1.9rem;
  height: 1.9rem;
  place-items: center;
  border-radius: 0.55rem;
  color: rgba(169, 171, 205, 0.55);
  font-size: 0.8rem;
  letter-spacing: 0.08em;
  transition:
    color 0.2s ease,
    background 0.2s ease;
}

.task-menu-button:hover {
  background: rgba(123, 123, 255, 0.1);
  color: var(--color-text);
}
.task-card:hover {
  transform: translateY(-3px);
  border-color: rgba(123, 123, 255, 0.25);
  box-shadow: 0 18px 35px rgba(0, 0, 0, 0.18);
}

.task-card-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.priority-badge {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  border-radius: 9999px;
  padding: 0.3rem 0.5rem;
  font-size: 0.55rem;
  font-weight: 800;
  text-transform: uppercase;
}

.priority-badge span {
  width: 0.32rem;
  height: 0.32rem;
  border-radius: 9999px;
}

.priority-low {
  background: rgba(47, 230, 200, 0.08);
  color: #6fe9d4;
}

.priority-low span {
  background: #6fe9d4;
}

.priority-medium {
  background: rgba(250, 204, 21, 0.09);
  color: #facc15;
}

.priority-medium span {
  background: #facc15;
}

.priority-high {
  background: rgba(251, 146, 60, 0.09);
  color: #fb923c;
}

.priority-high span {
  background: #fb923c;
}

.priority-critical {
  background: rgba(255, 110, 138, 0.1);
  color: var(--color-rose);
}

.priority-critical span {
  background: var(--color-rose);
}

.task-menu-button {
  color: rgba(169, 171, 205, 0.55);
  font-size: 0.8rem;
  letter-spacing: 0.08em;
}

.task-card h4 {
  margin-top: 0.8rem;
  font-family: var(--font-display);
  font-size: 0.9rem;
  font-weight: 800;
  line-height: 1.35;
}

.task-decision-link {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  margin-top: 0.55rem;
  border-radius: 9999px;
  border: 1px solid rgba(123, 123, 255, 0.3);
  background: rgba(123, 123, 255, 0.1);
  padding: 0.2rem 0.6rem;
  font-family: var(--font-mono);
  font-size: 0.64rem;
  font-weight: 600;
  color: #b8b9ff;
  transition: background 0.16s ease, border-color 0.16s ease;
}
.task-decision-link:hover {
  background: rgba(123, 123, 255, 0.2);
  border-color: rgba(123, 123, 255, 0.5);
}
.task-decision-dot {
  width: 0.4rem;
  height: 0.4rem;
  border-radius: 9999px;
  background: var(--color-iris);
  box-shadow: 0 0 8px var(--color-iris);
}

/* ══════════════ Header glass (estilo premium) ══════════════ */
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

/* Alineación de los iconos lucide dentro de labels y botones */
.metric-label {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
}
.task-meta {
  display: inline-flex;
  align-items: center;
  gap: 0.3rem;
}
.error-state button {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
}
.cmd-header svg,
.metric-label svg,
.task-meta svg,
.new-task-icon svg,
.column-add-button svg,
.task-drag-handle svg,
.task-menu-button svg,
.empty-column-icon svg,
.error-state svg {
  display: block;
}
@media (max-width: 640px) {
  .crumb-sep,
  .crumb,
  .hide-sm {
    display: none;
  }
}

.task-description {
  display: -webkit-box;
  overflow: hidden;
  margin-top: 0.45rem;
  color: var(--color-muted);
  font-size: 0.7rem;
  line-height: 1.55;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 3;
}

.task-footer {
  display: flex;
  min-height: 1.8rem;
  align-items: center;
  justify-content: space-between;
  gap: 0.6rem;
  margin-top: 0.85rem;
  border-top: 1px solid rgba(255, 255, 255, 0.055);
  padding-top: 0.7rem;
}

.task-meta {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  color: rgba(169, 171, 205, 0.66);
  font-size: 0.58rem;
}

.task-assignee {
  display: grid;
  width: 1.8rem;
  height: 1.8rem;
  place-items: center;
  border-radius: 0.55rem;
  background:
    linear-gradient(
      135deg,
      var(--color-iris),
      var(--color-teal)
    );
  color: #08091a;
  font-size: 0.52rem;
  font-weight: 900;
}

.task-unassigned {
  margin-left: auto;
  color: rgba(169, 171, 205, 0.42);
  font-size: 0.55rem;
}

.empty-column {
  display: flex;
  min-height: 170px;
  align-items: center;
  justify-content: center;
  flex-direction: column;
  border-radius: 0.9rem;
  border: 1px dashed rgba(123, 123, 255, 0.14);
  background: rgba(123, 123, 255, 0.025);
  padding: 1rem;
  color: var(--color-muted);
  text-align: center;
  transition:
    border-color 0.2s ease,
    background 0.2s ease,
    transform 0.2s ease;
}

.empty-column:hover {
  transform: translateY(-2px);
  border-color: rgba(123, 123, 255, 0.32);
  background: rgba(123, 123, 255, 0.055);
}

.empty-column-icon {
  display: grid;
  width: 2.3rem;
  height: 2.3rem;
  place-items: center;
  border-radius: 0.7rem;
  background: rgba(123, 123, 255, 0.09);
  color: var(--color-iris);
  font-size: 1.15rem;
}

.empty-column strong {
  margin-top: 0.65rem;
  color: var(--color-text);
  font-family: var(--font-display);
  font-size: 0.75rem;
}

.empty-column small {
  max-width: 180px;
  margin-top: 0.3rem;
  font-size: 0.58rem;
  line-height: 1.45;
}

.modal-backdrop {
  position: fixed;
  inset: 0;
  z-index: 2000;
  display: grid;
  place-items: center;
  overflow-y: auto;
  padding: 1.5rem;
  background: rgba(5, 6, 20, 0.78);
  backdrop-filter: blur(12px);
}

.task-modal {
  width: 100%;
  max-width: 590px;
  overflow: hidden;
  border-radius: 1.25rem;
  border: 1px solid rgba(123, 123, 255, 0.2);
  background:
    linear-gradient(
      155deg,
      rgba(23, 26, 56, 0.99),
      rgba(8, 9, 26, 0.98)
    );
  box-shadow:
    0 40px 120px rgba(0, 0, 0, 0.52),
    inset 0 1px 0 rgba(255, 255, 255, 0.035);
  animation: modal-in 0.22s ease-out;
}

.modal-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 1rem;
  border-bottom: 1px solid rgba(255, 255, 255, 0.075);
  padding: 1.5rem;
}

.modal-label {
  color: var(--color-teal);
  font-family: var(--font-mono);
  font-size: 0.62rem;
  font-weight: 700;
  letter-spacing: 0.15em;
  text-transform: uppercase;
}

.modal-header h2 {
  margin-top: 0.5rem;
  font-family: var(--font-display);
  font-size: 1.55rem;
  font-weight: 900;
}

.modal-header p {
  max-width: 470px;
  margin-top: 0.5rem;
  color: var(--color-muted);
  font-size: 0.72rem;
  line-height: 1.55;
}

.modal-close-button {
  display: grid;
  width: 2.2rem;
  height: 2.2rem;
  flex-shrink: 0;
  place-items: center;
  border-radius: 0.65rem;
  border: 1px solid rgba(255, 255, 255, 0.08);
  color: var(--color-muted);
  font-size: 1.25rem;
}

.task-form {
  display: grid;
  gap: 1rem;
  padding: 1.5rem;
}

.form-field {
  display: block;
}

.form-field > span {
  display: block;
  color: var(--color-muted);
  font-size: 0.7rem;
  font-weight: 800;
}

.form-field input,
.form-field textarea,
.form-field select {
  width: 100%;
  margin-top: 0.45rem;
  border-radius: 0.75rem;
  border: 1px solid rgba(255, 255, 255, 0.095);
  background: rgba(8, 9, 26, 0.7);
  padding: 0.85rem 0.9rem;
  color: var(--color-text);
  font-size: 0.8rem;
  outline: none;
  transition:
    border-color 0.2s ease,
    box-shadow 0.2s ease;
}

.form-field textarea {
  resize: vertical;
  line-height: 1.5;
}

.form-field input:focus,
.form-field textarea:focus,
.form-field select:focus {
  border-color: rgba(123, 123, 255, 0.62);
  box-shadow: 0 0 0 4px rgba(123, 123, 255, 0.1);
}

.form-field select option {
  background: #11132b;
}

.form-field small {
  display: block;
  margin-top: 0.35rem;
  color: rgba(169, 171, 205, 0.45);
  font-size: 0.58rem;
  text-align: right;
}

.form-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 0.9rem;
}

.modal-error {
  border-radius: 0.75rem;
  border: 1px solid rgba(255, 110, 138, 0.25);
  background: rgba(255, 110, 138, 0.09);
  padding: 0.75rem 0.85rem;
  color: var(--color-rose);
  font-size: 0.72rem;
}

.modal-actions {
  display: flex;
  justify-content: flex-end;
  gap: 0.7rem;
  margin-top: 0.25rem;
  border-top: 1px solid rgba(255, 255, 255, 0.07);
  padding-top: 1rem;
}

.cancel-button,
.save-button {
  min-width: 120px;
  border-radius: 0.75rem;
  padding: 0.75rem 1rem;
  font-family: var(--font-display);
  font-size: 0.76rem;
  font-weight: 900;
}

.cancel-button {
  border: 1px solid rgba(255, 255, 255, 0.09);
  color: var(--color-muted);
}

.save-button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  background:
    linear-gradient(
      135deg,
      var(--color-iris),
      #6fdfff
    );
  color: #08091a;
}

.cancel-button:disabled,
.save-button:disabled {
  cursor: not-allowed;
  opacity: 0.55;
}

.button-spinner {
  width: 0.9rem;
  height: 0.9rem;
  border: 2px solid rgba(8, 9, 26, 0.22);
  border-top-color: #08091a;
  border-radius: 9999px;
  animation: spin 0.75s linear infinite;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

@keyframes modal-in {
  from {
    transform: translateY(16px) scale(0.985);
    opacity: 0;
  }

  to {
    transform: translateY(0) scale(1);
    opacity: 1;
  }
}

@media (max-width: 820px) {
  .hero-panel {
    align-items: stretch;
    flex-direction: column;
  }

  .new-task-button {
    width: 100%;
  }

  .metrics-grid {
    grid-template-columns: 1fr;
  }

  .kanban-column {
    min-height: 430px;
  }
}

@media (max-width: 640px) {
  .hero-panel {
    padding: 1.4rem;
  }

  .board-toolbar {
    align-items: flex-start;
    flex-direction: column;
  }

  .kanban-board {
    grid-auto-columns: minmax(270px, 88vw);
  }

  .form-grid {
    grid-template-columns: 1fr;
  }

  .modal-actions {
    flex-direction: column-reverse;
  }

  .cancel-button,
  .save-button {
    width: 100%;
  }

  
}
.modal-actions-edit {
  align-items: center;
  justify-content: space-between;
}

.modal-actions-right {
  display: flex;
  gap: 0.7rem;
}

.delete-button {
  min-width: 130px;
  border-radius: 0.75rem;
  border: 1px solid rgba(255, 110, 138, 0.25);
  background: rgba(255, 110, 138, 0.08);
  padding: 0.75rem 1rem;
  color: var(--color-rose);
  font-family: var(--font-display);
  font-size: 0.76rem;
  font-weight: 900;
  transition:
    transform 0.2s ease,
    border-color 0.2s ease,
    background 0.2s ease;
}

.delete-button:hover:not(:disabled) {
  transform: translateY(-2px);
  border-color: rgba(255, 110, 138, 0.5);
  background: rgba(255, 110, 138, 0.14);
}

.delete-backdrop {
  z-index: 2100;
}

.delete-modal {
  width: 100%;
  max-width: 440px;
  border-radius: 1.2rem;
  border: 1px solid rgba(255, 110, 138, 0.23);
  background:
    linear-gradient(
      155deg,
      rgba(34, 21, 43, 0.99),
      rgba(8, 9, 26, 0.99)
    );
  padding: 1.6rem;
  text-align: center;
  box-shadow:
    0 40px 120px rgba(0, 0, 0, 0.55),
    inset 0 1px 0 rgba(255, 255, 255, 0.04);
  animation: modal-in 0.22s ease-out;
}

.delete-icon {
  display: grid;
  width: 3rem;
  height: 3rem;
  margin: 0 auto;
  place-items: center;
  border-radius: 0.9rem;
  background: rgba(255, 110, 138, 0.13);
  color: var(--color-rose);
  font-family: var(--font-display);
  font-size: 1.35rem;
  font-weight: 900;
}

.delete-modal h2 {
  margin-top: 1rem;
  font-family: var(--font-display);
  font-size: 1.35rem;
  font-weight: 900;
}

.delete-modal > p {
  margin-top: 0.65rem;
  color: var(--color-muted);
  font-size: 0.76rem;
  line-height: 1.65;
}

.delete-modal strong {
  color: var(--color-text);
}

.delete-actions {
  display: flex;
  justify-content: center;
  gap: 0.7rem;
  margin-top: 1.4rem;
}

.confirm-delete-button {
  display: inline-flex;
  min-width: 180px;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  border-radius: 0.75rem;
  background:
    linear-gradient(
      135deg,
      #ff6e8a,
      #ff4568
    );
  padding: 0.75rem 1rem;
  color: white;
  font-family: var(--font-display);
  font-size: 0.76rem;
  font-weight: 900;
  box-shadow: 0 15px 30px rgba(255, 69, 104, 0.18);
}

.delete-button:disabled,
.confirm-delete-button:disabled {
  cursor: not-allowed;
  opacity: 0.55;
}

.delete-spinner {
  border-color: rgba(255, 255, 255, 0.3);
  border-top-color: white;
}

@media (max-width: 640px) {
  .modal-actions-edit {
    align-items: stretch;
    flex-direction: column;
  }

  .modal-actions-right,
  .delete-actions {
    flex-direction: column;
  }

  .delete-button,
  .modal-actions-right button,
  .confirm-delete-button,
  .delete-actions button {
    width: 100%;
  }
}
</style>