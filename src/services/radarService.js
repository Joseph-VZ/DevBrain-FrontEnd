import api from './api'

export const radarService = {
  // Radar de riesgos: contradicciones, obsolescencia y huecos de conocimiento.
  getRadar(projectId) {
    return api.get(`/projects/${projectId}/radar`)
  },
}
