import { useState, useRef, useEffect } from 'react'
import { Download, FileSpreadsheet, FileJson, FileText } from 'lucide-react'
import Button from '../ui/Button'
import { cn } from '../../utils/helpers'
import { toCSV, downloadFile } from '../../utils/helpers'

const ExportButton = ({
  data,
  filename = 'export',
  columns, // [{ key, label }]
  className,
}) => {
  const [isOpen, setIsOpen] = useState(false)
  const dropdownRef = useRef(null)

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setIsOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const exportFormats = [
    {
      id: 'csv',
      label: 'Export as CSV',
      icon: FileSpreadsheet,
      handler: () => {
        const headers = columns.map((c) => c.key)
        const csv = toCSV(data, headers)
        downloadFile(csv, `${filename}.csv`, 'text/csv')
      },
    },
    {
      id: 'json',
      label: 'Export as JSON',
      icon: FileJson,
      handler: () => {
        const json = JSON.stringify(data, null, 2)
        downloadFile(json, `${filename}.json`, 'application/json')
      },
    },
    {
      id: 'txt',
      label: 'Export as TXT',
      icon: FileText,
      handler: () => {
        const headers = columns.map((c) => c.label).join('\t')
        const rows = data.map((row) =>
          columns.map((c) => row[c.key] || '').join('\t')
        )
        const txt = [headers, ...rows].join('\n')
        downloadFile(txt, `${filename}.txt`, 'text/plain')
      },
    },
  ]

  const handleExport = (format) => {
    format.handler()
    setIsOpen(false)
  }

  return (
    <div className={cn('relative', className)} ref={dropdownRef}>
      <Button
        variant="outline"
        icon={Download}
        onClick={() => setIsOpen(!isOpen)}
      >
        Export
      </Button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-48 bg-dark-700 border border-white/10 rounded-xl shadow-xl overflow-hidden z-50 animate-fade-in">
          {exportFormats.map((format) => (
            <button
              key={format.id}
              onClick={() => handleExport(format)}
              className="w-full flex items-center gap-3 px-4 py-3 text-sm text-white hover:bg-white/5 transition-colors"
            >
              <format.icon className="w-4 h-4 text-gray-400" />
              {format.label}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

export default ExportButton
