import { useState, useCallback, useRef, useEffect } from 'react'
import { 
  Mic, 
  Upload, 
  FileAudio, 
  Copy, 
  Download, 
  Settings, 
  Loader2,
  CheckCircle,
  AlertCircle,
  X,
  ChevronDown,
  Zap,
  Clock,
  HardDrive
} from 'lucide-react'

// Model configurations
const MODELS = {
  tiny: { name: 'Tiny', size: '75 MB', speed: 'Fastest', accuracy: 'Basic', vram: '~1 GB' },
  base: { name: 'Base', size: '142 MB', speed: 'Fast', accuracy: 'Good', vram: '~1 GB' },
  small: { name: 'Small', size: '466 MB', speed: 'Medium', accuracy: 'Better', vram: '~2 GB' },
  medium: { name: 'Medium', size: '1.5 GB', speed: 'Slow', accuracy: 'Great', vram: '~5 GB' },
  large: { name: 'Large', size: '2.9 GB', speed: 'Slowest', accuracy: 'Best', vram: '~10 GB' },
}

// Waveform visualization component
function Waveform({ isActive }) {
  return (
    <div className="flex items-center justify-center gap-1 h-8">
      {[...Array(5)].map((_, i) => (
        <div
          key={i}
          className={`w-1 bg-accent rounded-full transition-all duration-300 ${
            isActive ? 'waveform-bar h-full' : 'h-2'
          }`}
        />
      ))}
    </div>
  )
}

// Dropzone component
function DropZone({ onFileDrop, isProcessing }) {
  const [isDragging, setIsDragging] = useState(false)
  const inputRef = useRef(null)

  const handleDrag = useCallback((e) => {
    e.preventDefault()
    e.stopPropagation()
  }, [])

  const handleDragIn = useCallback((e) => {
    e.preventDefault()
    e.stopPropagation()
    if (e.dataTransfer.items && e.dataTransfer.items.length > 0) {
      setIsDragging(true)
    }
  }, [])

  const handleDragOut = useCallback((e) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragging(false)
  }, [])

  const handleDrop = useCallback((e) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragging(false)
    
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      onFileDrop(e.dataTransfer.files[0])
    }
  }, [onFileDrop])

  const handleClick = () => {
    inputRef.current?.click()
  }

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files.length > 0) {
      onFileDrop(e.target.files[0])
    }
  }

  return (
    <div
      onClick={handleClick}
      onDragEnter={handleDragIn}
      onDragLeave={handleDragOut}
      onDragOver={handleDrag}
      onDrop={handleDrop}
      className={`
        relative cursor-pointer rounded-2xl border-2 border-dashed 
        transition-all duration-300 p-12
        ${isDragging 
          ? 'border-accent bg-accent/10 scale-[1.02]' 
          : 'border-surface-light hover:border-accent/50 hover:bg-surface-light/50'
        }
        ${isProcessing ? 'pointer-events-none opacity-50' : ''}
      `}
    >
      <input
        ref={inputRef}
        type="file"
        accept="audio/*,video/*"
        onChange={handleFileChange}
        className="hidden"
      />
      
      <div className="flex flex-col items-center gap-4">
        <div className={`
          p-4 rounded-xl transition-all duration-300
          ${isDragging ? 'bg-accent/20' : 'bg-surface-light'}
        `}>
          {isDragging ? (
            <FileAudio className="w-8 h-8 text-accent" />
          ) : (
            <Upload className="w-8 h-8 text-gray-400" />
          )}
        </div>
        
        <div className="text-center">
          <p className="text-lg font-medium text-gray-200">
            {isDragging ? 'Drop your file here' : 'Drop audio or video file'}
          </p>
          <p className="text-sm text-gray-500 mt-1">
            or click to browse • MP3, WAV, MP4, M4A, WebM
          </p>
        </div>
      </div>
    </div>
  )
}

// Model selector dropdown
function ModelSelector({ selectedModel, onSelect, disabled }) {
  const [isOpen, setIsOpen] = useState(false)
  const model = MODELS[selectedModel]

  return (
    <div className="relative">
      <button
        onClick={() => !disabled && setIsOpen(!isOpen)}
        disabled={disabled}
        className={`
          flex items-center justify-between gap-3 px-4 py-3 rounded-xl
          bg-surface-light border border-surface-light w-full
          transition-all duration-200
          ${disabled ? 'opacity-50 cursor-not-allowed' : 'hover:border-accent/50'}
        `}
      >
        <div className="flex items-center gap-3">
          <Zap className="w-4 h-4 text-accent" />
          <span className="font-medium">{model.name}</span>
          <span className="text-xs text-gray-500 bg-surface px-2 py-0.5 rounded">
            {model.size}
          </span>
        </div>
        <ChevronDown className={`w-4 h-4 text-gray-400 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {isOpen && (
        <>
          <div 
            className="fixed inset-0 z-10" 
            onClick={() => setIsOpen(false)}
          />
          <div className="absolute top-full left-0 right-0 mt-2 z-20 bg-surface border border-surface-light rounded-xl overflow-hidden shadow-xl">
            {Object.entries(MODELS).map(([key, m]) => (
              <button
                key={key}
                onClick={() => {
                  onSelect(key)
                  setIsOpen(false)
                }}
                className={`
                  w-full px-4 py-3 flex items-center justify-between
                  transition-colors duration-150
                  ${key === selectedModel ? 'bg-accent/10' : 'hover:bg-surface-light'}
                `}
              >
                <div className="flex items-center gap-3">
                  <span className="font-medium">{m.name}</span>
                  <span className="text-xs text-gray-500">{m.size}</span>
                </div>
                <div className="flex items-center gap-4 text-xs text-gray-400">
                  <span className="flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    {m.speed}
                  </span>
                  <span className="flex items-center gap-1">
                    <HardDrive className="w-3 h-3" />
                    {m.vram}
                  </span>
                </div>
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  )
}

// Transcript display with copy/download
function TranscriptView({ transcript, onClear }) {
  const [copied, setCopied] = useState(false)

  const handleCopy = async () => {
    await navigator.clipboard.writeText(transcript)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const handleDownload = () => {
    const blob = new Blob([transcript], { type: 'text/plain' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `transcript-${Date.now()}.txt`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="bg-surface rounded-2xl border border-surface-light overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-surface-light">
        <div className="flex items-center gap-2">
          <CheckCircle className="w-4 h-4 text-success" />
          <span className="text-sm font-medium text-gray-300">Transcript Ready</span>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={handleCopy}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface-light hover:bg-accent/20 transition-colors text-sm"
          >
            {copied ? (
              <>
                <CheckCircle className="w-3.5 h-3.5 text-success" />
                <span className="text-success">Copied!</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                <span>Copy</span>
              </>
            )}
          </button>
          <button
            onClick={handleDownload}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface-light hover:bg-accent/20 transition-colors text-sm"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Save</span>
          </button>
          <button
            onClick={onClear}
            className="p-1.5 rounded-lg hover:bg-surface-light transition-colors text-gray-400 hover:text-gray-200"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Transcript content */}
      <div className="p-4 max-h-80 overflow-y-auto">
        <p className="text-gray-200 leading-relaxed font-mono text-sm whitespace-pre-wrap select-text">
          {transcript}
        </p>
      </div>
    </div>
  )
}

// Processing status display
function ProcessingStatus({ status, progress, fileName }) {
  return (
    <div className="bg-surface rounded-2xl border border-accent/30 p-6 glow-accent">
      <div className="flex items-center gap-4">
        <div className="relative">
          <div className="w-12 h-12 rounded-xl bg-accent/20 flex items-center justify-center">
            <Loader2 className="w-6 h-6 text-accent animate-spin" />
          </div>
        </div>
        
        <div className="flex-1">
          <p className="font-medium text-gray-200">{status}</p>
          <p className="text-sm text-gray-500 mt-0.5 truncate">{fileName}</p>
        </div>

        <Waveform isActive={true} />
      </div>

      {/* Progress bar */}
      <div className="mt-4 h-1.5 bg-surface-light rounded-full overflow-hidden">
        <div 
          className="h-full bg-gradient-to-r from-accent to-accent-bright rounded-full transition-all duration-300"
          style={{ width: `${progress}%` }}
        />
      </div>
    </div>
  )
}

// Main App
export default function App() {
  const [selectedModel, setSelectedModel] = useState('base')
  const [isProcessing, setIsProcessing] = useState(false)
  const [status, setStatus] = useState('')
  const [progress, setProgress] = useState(0)
  const [transcript, setTranscript] = useState('')
  const [currentFile, setCurrentFile] = useState(null)
  const [error, setError] = useState('')

  // Simulated transcription (replace with actual whisper.cpp integration)
  const processFile = async (file) => {
    setCurrentFile(file)
    setIsProcessing(true)
    setError('')
    setTranscript('')
    
    // Simulate processing stages
    const stages = [
      { status: 'Loading model...', progress: 10 },
      { status: 'Converting audio...', progress: 25 },
      { status: 'Transcribing...', progress: 50 },
      { status: 'Processing segments...', progress: 75 },
      { status: 'Finalizing...', progress: 90 },
    ]

    for (const stage of stages) {
      setStatus(stage.status)
      setProgress(stage.progress)
      await new Promise(r => setTimeout(r, 800))
    }

    setProgress(100)
    
    // Demo transcript - replace with actual whisper output
    setTranscript(`[Transcribed from: ${file.name}]

This is a demo transcript. In the actual application, this would be the output from whisper.cpp processing your audio file.

The transcription would include:
- Full text of spoken content
- Timestamps (optional, based on settings)
- Speaker identification (if enabled)

To get real transcription working:
1. Install whisper.cpp locally
2. Download your preferred model (${MODELS[selectedModel].name} - ${MODELS[selectedModel].size})
3. The app will call whisper.cpp via Tauri's command system

Supported formats: MP3, WAV, M4A, MP4, WebM, OGG, FLAC`)

    setIsProcessing(false)
    setStatus('')
    setProgress(0)
  }

  const handleFileDrop = (file) => {
    // Validate file type
    const validTypes = ['audio/', 'video/']
    if (!validTypes.some(t => file.type.startsWith(t))) {
      setError('Please drop an audio or video file')
      return
    }
    processFile(file)
  }

  const handleClear = () => {
    setTranscript('')
    setCurrentFile(null)
  }

  return (
    <div className="min-h-screen bg-void text-gray-100">
      {/* Noise overlay for texture */}
      <div className="noise-overlay" />

      {/* Title bar / drag region */}
      <div className="drag-region h-8 flex items-center justify-center border-b border-surface-light/50">
        <span className="text-xs text-gray-500 font-medium tracking-wide">
          WHISPER LOCAL
        </span>
      </div>

      {/* Main content */}
      <div className="p-6 max-w-2xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-2xl font-bold tracking-tight">
            Local Transcription
          </h1>
          <p className="text-gray-500 mt-1">
            Powered by Whisper • 100% Offline • No API Keys
          </p>
        </div>

        {/* Model selector */}
        <div className="mb-6">
          <label className="text-sm text-gray-400 mb-2 block">Model</label>
          <ModelSelector 
            selectedModel={selectedModel}
            onSelect={setSelectedModel}
            disabled={isProcessing}
          />
        </div>

        {/* Error display */}
        {error && (
          <div className="mb-6 flex items-center gap-3 px-4 py-3 rounded-xl bg-red-500/10 border border-red-500/30">
            <AlertCircle className="w-5 h-5 text-red-400 flex-shrink-0" />
            <p className="text-red-400 text-sm">{error}</p>
            <button 
              onClick={() => setError('')}
              className="ml-auto text-red-400 hover:text-red-300"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Main interaction area */}
        {isProcessing ? (
          <ProcessingStatus 
            status={status}
            progress={progress}
            fileName={currentFile?.name}
          />
        ) : transcript ? (
          <TranscriptView 
            transcript={transcript}
            onClear={handleClear}
          />
        ) : (
          <DropZone 
            onFileDrop={handleFileDrop}
            isProcessing={isProcessing}
          />
        )}

        {/* Quick tips */}
        {!isProcessing && !transcript && (
          <div className="mt-8 grid grid-cols-3 gap-4">
            {[
              { icon: Zap, label: 'Fast', desc: 'GPU accelerated' },
              { icon: HardDrive, label: 'Local', desc: 'Data stays private' },
              { icon: Mic, label: 'Accurate', desc: 'OpenAI Whisper' },
            ].map(({ icon: Icon, label, desc }) => (
              <div key={label} className="text-center p-4 rounded-xl bg-surface-light/50">
                <Icon className="w-5 h-5 text-accent mx-auto mb-2" />
                <p className="text-sm font-medium">{label}</p>
                <p className="text-xs text-gray-500">{desc}</p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="fixed bottom-0 left-0 right-0 p-4 text-center border-t border-surface-light/50 bg-void/80 backdrop-blur">
        <p className="text-xs text-gray-600">
          Made for creators • v1.0.0
        </p>
      </div>
    </div>
  )
}
