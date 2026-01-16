import { useState } from 'react'
import { useParams } from 'react-router-dom'
import './Planner.css'
import CanvasEditor from '../components/CanvasEditor'

export default function Planner() {
  const { projectId } = useParams()
  const [mode, setMode] = useState<'2d' | '3d'>('2d')

  return (
    <div className="planner">
      <div className="planner-toolbar">
        <div className="mode-switch">
          <button
            className={mode === '2d' ? 'active' : ''}
            onClick={() => setMode('2d')}
          >
            2D
          </button>
          <button
            className={mode === '3d' ? 'active' : ''}
            onClick={() => setMode('3d')}
          >
            3D
          </button>
        </div>
      </div>
      <div className="planner-canvas">
        <CanvasEditor mode={mode} projectId={projectId} />
      </div>
    </div>
  )
}
