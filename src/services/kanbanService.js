import api from './api'

export const kanbanService = {
  getBoard(projectId) {
    return api.get(`/projects/${projectId}/kanban`)
  },

  createColumn(projectId, columnData) {
    return api.post(`/projects/${projectId}/kanban/columns`, columnData)
  },

  createTask(projectId, taskData) {
    return api.post(`/projects/${projectId}/tasks`, taskData)
  },

  updateTask(projectId, taskId, taskData) {
    return api.put(`/projects/${projectId}/tasks/${taskId}`, taskData)
  },

  moveTask(projectId, taskId, movementData) {
    return api.patch(
      `/projects/${projectId}/tasks/${taskId}/move`,
      movementData,
    )
  },

  deleteTask(projectId, taskId) {
    return api.delete(`/projects/${projectId}/tasks/${taskId}`)
  },
}