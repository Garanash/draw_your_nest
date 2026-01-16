import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { projectService } from '../services/projectService'
import { Project, FloorPlan } from '../types'
import { generateFloorPlanPreview } from '../utils/floorPlanPreview'
import './Projects.css'

export default function Projects() {
  const [projects, setProjects] = useState<Project[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [previews, setPreviews] = useState<Record<string, string>>({})

  useEffect(() => {
    loadProjects()
  }, [])

  const loadProjects = async () => {
    try {
      setLoading(true)
      const data = await projectService.listProjects()
      setProjects(data)
      
      // Загружаем превью для каждого проекта
      const previewMap: Record<string, string> = {}
      for (const project of data) {
        try {
          const floorPlan = await projectService.getFloorPlan(project.id)
          if (floorPlan && (floorPlan.walls?.length > 0 || floorPlan.rooms?.length > 0)) {
            previewMap[project.id] = generateFloorPlanPreview(floorPlan)
          }
        } catch (err) {
          // Игнорируем ошибки загрузки превью
          console.warn(`Не удалось загрузить превью для проекта ${project.id}`)
        }
      }
      setPreviews(previewMap)
    } catch (err: any) {
      // Если 401 - просто показываем пустой список (не авторизован)
      if (err.response?.status === 401) {
        setProjects([])
        setError('')
      } else {
        setError(err.response?.data?.error?.message || 'Ошибка загрузки проектов')
      }
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async (projectId: string) => {
    if (!confirm('Удалить проект?')) return
    try {
      await projectService.deleteProject(projectId)
      setProjects(projects.filter((p) => p.id !== projectId))
    } catch (err) {
      setError('Ошибка удаления проекта')
    }
  }

  if (loading) {
    return <div className="projects-page">Загрузка...</div>
  }

  return (
    <div className="projects-page">
      <div className="projects-header">
        <h1>Мои проекты</h1>
        <Link to="/planner" className="new-project-button">
          + Новый проект
        </Link>
      </div>

      {error && <div className="error">{error}</div>}

      {projects.length === 0 ? (
        <div className="empty-state">
          <p>У вас пока нет проектов</p>
          <Link to="/planner" className="new-project-button">
            Создать первый проект
          </Link>
        </div>
      ) : (
        <div className="projects-list">
          {projects.map((project) => (
            <div key={project.id} className="project-card">
              <Link to={`/planner/${project.id}`} className="project-link">
                <div className="project-preview">
                  {previews[project.id] ? (
                    <img 
                      src={previews[project.id]} 
                      alt={`План ${project.name}`}
                      className="preview-image"
                    />
                  ) : (
                    <div className="preview-placeholder">
                      <span>Нет плана</span>
                    </div>
                  )}
                </div>
                <div className="project-info">
                  <h3>{project.name}</h3>
                  {project.description && <p className="project-description">{project.description}</p>}
                  <div className="project-meta">
                    <span>Статус: {project.status}</span>
                    <span>
                      {new Date(project.created_at).toLocaleDateString('ru-RU')}
                    </span>
                  </div>
                </div>
              </Link>
              <button
                className="delete-button"
                onClick={() => handleDelete(project.id)}
              >
                Удалить
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
