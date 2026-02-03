import { useState, useCallback, useEffect } from 'react'

// Check if running in Tauri
const isTauri = () => {
  return typeof window !== 'undefined' && window.__TAURI__ !== undefined
}

// Lazy load Tauri APIs
let invoke = null
let listen = null
let open = null
let save = null
let appDataDir = null
let join = null

const loadTauriApis = async () => {
  if (!isTauri()) return false
  
  try {
    const tauri = await import('@tauri-apps/api/tauri')
    const event = await import('@tauri-apps/api/event')
    const dialog = await import('@tauri-apps/api/dialog')
    const path = await import('@tauri-apps/api/path')
    
    invoke = tauri.invoke
    listen = event.listen
    open = dialog.open
    save = dialog.save
    appDataDir = path.appDataDir
    join = path.join
    
    return true
  } catch (e) {
    console.warn('Tauri APIs not available:', e)
    return false
  }
}

export function useWhisper() {
  const [isReady, setIsReady] = useState(false)
  const [isProcessing, setIsProcessing] = useState(false)
  const [status, setStatus] = useState('')
  const [progress, setProgress] = useState(0)
  const [transcript, setTranscript] = useState('')
  const [error, setError] = useState(null)
  const [availableModels, setAvailableModels] = useState([])

  // Initialize Tauri APIs
  useEffect(() => {
    loadTauriApis().then((loaded) => {
      setIsReady(loaded)
      if (loaded) {
        refreshModels()
      }
    })
  }, [])

  // Listen for progress events from backend
  useEffect(() => {
    if (!isReady || !listen) return

    const unlistenProgress = listen('transcription-progress', (event) => {
      const { status: newStatus, progress: newProgress, segment } = event.payload
      setStatus(newStatus)
      setProgress(newProgress)
    })

    return () => {
      unlistenProgress.then((unlisten) => unlisten())
    }
  }, [isReady])

  // Refresh available models list
  const refreshModels = useCallback(async () => {
    if (!invoke) return []
    
    try {
      const models = await invoke('list_models')
      setAvailableModels(models)
      return models
    } catch (e) {
      console.error('Failed to list models:', e)
      return []
    }
  }, [])

  // Check if a specific model is downloaded
  const checkModel = useCallback(async (model) => {
    if (!invoke) return false
    
    try {
      return await invoke('check_model', { model })
    } catch (e) {
      console.error('Failed to check model:', e)
      return false
    }
  }, [])

  // Download a model
  const downloadModel = useCallback(async (model) => {
    if (!invoke) {
      setError('Tauri not available')
      return false
    }

    setIsProcessing(true)
    setError(null)
    setStatus(`Downloading ${model} model...`)
    setProgress(0)

    try {
      await invoke('download_model', { model })
      await refreshModels()
      setStatus('Download complete!')
      setProgress(100)
      return true
    } catch (e) {
      setError(`Download failed: ${e}`)
      return false
    } finally {
      setIsProcessing(false)
    }
  }, [refreshModels])

  // Open file dialog
  const openFile = useCallback(async () => {
    if (!open) return null

    try {
      const selected = await open({
        multiple: false,
        filters: [
          {
            name: 'Audio/Video',
            extensions: ['mp3', 'wav', 'm4a', 'mp4', 'webm', 'ogg', 'flac', 'mkv', 'avi'],
          },
        ],
      })
      return selected
    } catch (e) {
      console.error('Failed to open file dialog:', e)
      return null
    }
  }, [])

  // Save transcript to file
  const saveTranscript = useCallback(async (text, suggestedName = 'transcript') => {
    if (!save) {
      // Fallback for web: download as blob
      const blob = new Blob([text], { type: 'text/plain' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `${suggestedName}.txt`
      a.click()
      URL.revokeObjectURL(url)
      return true
    }

    try {
      const filePath = await save({
        filters: [
          { name: 'Text', extensions: ['txt'] },
          { name: 'SRT Subtitles', extensions: ['srt'] },
          { name: 'VTT Subtitles', extensions: ['vtt'] },
        ],
        defaultPath: `${suggestedName}.txt`,
      })

      if (filePath) {
        await invoke('write_file', { path: filePath, contents: text })
        return true
      }
      return false
    } catch (e) {
      console.error('Failed to save transcript:', e)
      return false
    }
  }, [])

  // Main transcription function
  const transcribe = useCallback(async (filePath, options = {}) => {
    if (!invoke) {
      // Demo mode for web preview
      setIsProcessing(true)
      setError(null)
      setTranscript('')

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
        await new Promise((r) => setTimeout(r, 600))
      }

      setProgress(100)
      setStatus('Complete!')
      setTranscript(
        `[Demo Mode - Tauri not detected]\n\nThis is a preview of the transcription UI. ` +
        `In the actual desktop app, your audio would be processed locally using whisper.cpp.\n\n` +
        `Features:\n- 100% offline processing\n- No API keys required\n- Multiple model sizes\n- Fast GPU acceleration`
      )
      setIsProcessing(false)
      return
    }

    setIsProcessing(true)
    setError(null)
    setTranscript('')
    setStatus('Starting...')
    setProgress(0)

    const transcribeOptions = {
      model: options.model || 'base',
      language: options.language || null,
      translate: options.translate || false,
      timestamps: options.timestamps || false,
    }

    try {
      // Check if model is available
      const hasModel = await checkModel(transcribeOptions.model)
      if (!hasModel) {
        setError(`Model '${transcribeOptions.model}' not found. Please download it first.`)
        setIsProcessing(false)
        return
      }

      // Convert to WAV if needed
      let wavPath = filePath
      if (!filePath.toLowerCase().endsWith('.wav')) {
        setStatus('Converting audio format...')
        const dataDir = await appDataDir()
        const tempWav = await join(dataDir, 'temp_audio.wav')
        wavPath = await invoke('convert_to_wav', {
          inputPath: filePath,
          outputPath: tempWav,
        })
      }

      // Run transcription
      const result = await invoke('transcribe', {
        filePath: wavPath,
        options: transcribeOptions,
      })

      if (result.success) {
        setTranscript(result.text)
        setStatus('Complete!')
        setProgress(100)
      } else {
        setError(result.error || 'Transcription failed')
      }
    } catch (e) {
      setError(`Transcription error: ${e}`)
    } finally {
      setIsProcessing(false)
    }
  }, [checkModel])

  // Reset state
  const reset = useCallback(() => {
    setTranscript('')
    setError(null)
    setStatus('')
    setProgress(0)
  }, [])

  return {
    // State
    isReady,
    isProcessing,
    status,
    progress,
    transcript,
    error,
    availableModels,

    // Actions
    transcribe,
    openFile,
    saveTranscript,
    downloadModel,
    checkModel,
    refreshModels,
    reset,
  }
}

export default useWhisper
