/**
 * Сервис для работы с проектами.
 */
import api from './api'
import { Project, FloorPlan, ElectricalScheme, UtilitiesPlan } from '../types'

export const projectService = {
  /**
   * Получить список проектов.
   */
  async listProjects(skip = 0, limit = 20): Promise<Project[]> {
    const response = await api.get('/projects', { params: { skip, limit } })
    return response.data
  },

  /**
   * Создать новый проект.
   */
  async createProject(name: string, description?: string): Promise<Project> {
    const response = await api.post('/projects', { name, description })
    return response.data
  },

  /**
   * Получить проект по ID.
   */
  async getProject(projectId: string): Promise<Project> {
    const response = await api.get(`/projects/${projectId}`)
    return response.data
  },

  /**
   * Обновить проект.
   */
  async updateProject(projectId: string, data: Partial<Project>): Promise<Project> {
    const response = await api.put(`/projects/${projectId}`, data)
    return response.data
  },

  /**
   * Удалить проект.
   */
  async deleteProject(projectId: string): Promise<void> {
    await api.delete(`/projects/${projectId}`)
  },

  /**
   * Сохранить план помещения.
   */
  async saveFloorPlan(projectId: string, planData: FloorPlan): Promise<void> {
    await api.post(`/floor-plans/${projectId}`, planData)
  },

  /**
   * Получить план помещения.
   */
  async getFloorPlan(projectId: string): Promise<FloorPlan> {
    const response = await api.get(`/floor-plans/${projectId}`)
    // API возвращает {project_id, plan}, нужно извлечь plan
    return response.data.plan || response.data
  },

  /**
   * Сохранить электрическую схему.
   */
  async saveElectricalScheme(projectId: string, scheme: ElectricalScheme): Promise<void> {
    await api.post(`/electrical/${projectId}`, scheme)
  },

  /**
   * Получить электрическую схему.
   */
  async getElectricalScheme(projectId: string): Promise<ElectricalScheme> {
    const response = await api.get(`/electrical/${projectId}`)
    return response.data
  },

  /**
   * Сохранить план коммуникаций.
   */
  async saveUtilitiesPlan(projectId: string, plan: UtilitiesPlan): Promise<void> {
    await api.post(`/utilities/${projectId}`, plan)
  },

  /**
   * Получить план коммуникаций.
   */
  async getUtilitiesPlan(projectId: string): Promise<UtilitiesPlan> {
    const response = await api.get(`/utilities/${projectId}`)
    return response.data
  },

  /**
   * Загрузить изображение плана.
   */
  async uploadFloorPlanImage(projectId: string, file: File): Promise<any> {
    const formData = new FormData()
    formData.append('file', file)
    const response = await api.post(`/projects/${projectId}/upload-image`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    })
    return response.data
  },
}
