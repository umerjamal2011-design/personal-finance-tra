import React from 'react'
import { Question } from '@phosphor-icons/react'

interface HelpTooltipProps {
  content: React.ReactNode
}

/**
 * A reusable tooltip component that displays helpful information when hovered.
 * Shows a question mark icon that reveals contextual help content.
 */
const HelpTooltip: React.FC<HelpTooltipProps> = ({ content }) => {
  return (
    <div className="relative flex items-center group">
      <Question size={16} className="text-slate-400 hover:text-slate-600 cursor-help transition-colors" />
      <div className="absolute left-full ml-2 w-64 p-3 bg-slate-800 text-white text-xs rounded-md shadow-lg opacity-0 group-hover:opacity-100 transition-opacity z-50 invisible group-hover:visible pointer-events-none">
        <div className="absolute -left-1 top-2 w-2 h-2 bg-slate-800 rotate-45"></div>
        {content}
      </div>
    </div>
  )
}

export default HelpTooltip