import { useCallback, useEffect, useRef, useState } from 'react'

// Keep the camera stream near 5 MP. Asking for 4K made preview start and track badly on phones,
// while ~2560x1920 still leaves enough source pixels for the 2x/5x crop. The caps also stop
// phones that leap from 1080p to a 4K mode from picking 4K again.
const VIDEO_CONSTRAINTS = {
  width: { ideal: 2560, max: 2688 },
  height: { ideal: 1920, max: 2016 },
}

function describeError(err) {
  if (!window.isSecureContext) {
    return 'The camera needs a secure connection. Open Polaris over HTTPS and try again.'
  }
  switch (err?.name) {
    case 'NotAllowedError':
    case 'SecurityError':
      return 'Camera access is blocked. Allow camera permission for this site in your browser settings, then try again.'
    case 'NotFoundError':
    case 'OverconstrainedError':
      return 'No usable camera was found on this device.'
    case 'NotReadableError':
      return 'The camera is busy in another app. Close it and try again.'
    default:
      return 'The camera could not be started. Please try again.'
  }
}

export function useCamera() {
  const videoRef = useRef(null)
  const streamRef = useRef(null)
  const [facing, setFacing] = useState('user')
  const [mirror, setMirror] = useState(true)
  const [attempt, setAttempt] = useState(0)
  const [ready, setReady] = useState(false)
  const [error, setError] = useState(null)
  const [torchAvailable, setTorchAvailable] = useState(false)
  const [torchOn, setTorchOn] = useState(false)

  useEffect(() => {
    let cancelled = false
    const video = videoRef.current

    async function start() {
      if (!navigator.mediaDevices?.getUserMedia) {
        setError('This browser does not support camera capture.')
        return
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: false,
          video: {
            facingMode: { ideal: facing },
            ...VIDEO_CONSTRAINTS,
          },
        })
        if (cancelled) {
          stream.getTracks().forEach((track) => track.stop())
          return
        }
        streamRef.current = stream
        const track = stream.getVideoTracks()[0]
        const caps = track?.getCapabilities?.()
        setTorchAvailable(Boolean(caps?.torch))
        if (video) {
          video.srcObject = stream
          try {
            await video.play()
          } catch {
            // Autoplay can reject before metadata arrives; the stream still renders once ready.
          }
        }
        if (!cancelled) setReady(true)
      } catch (err) {
        if (!cancelled) setError(describeError(err))
      }
    }

    start()

    return () => {
      cancelled = true
      streamRef.current?.getTracks().forEach((track) => track.stop())
      streamRef.current = null
      if (video) video.srcObject = null
    }
  }, [facing, attempt])

  const resetCamera = useCallback(() => {
    setReady(false)
    setError(null)
    setTorchAvailable(false)
    setTorchOn(false)
  }, [])

  const flip = useCallback(() => {
    const next = facing === 'user' ? 'environment' : 'user'
    resetCamera()
    setFacing(next)
    setMirror(next === 'user')
  }, [facing, resetCamera])

  const retry = useCallback(() => {
    resetCamera()
    setAttempt((n) => n + 1)
  }, [resetCamera])

  const toggleMirror = useCallback(() => setMirror((m) => !m), [])

  const toggleTorch = useCallback(async () => {
    const track = streamRef.current?.getVideoTracks()[0]
    if (!track) return
    const next = !torchOn
    try {
      await track.applyConstraints({ advanced: [{ torch: next }] })
      setTorchOn(next)
    } catch {
      setTorchAvailable(false)
    }
  }, [torchOn])

  return {
    videoRef,
    facing,
    mirror,
    toggleMirror,
    flip,
    ready,
    error,
    retry,
    torchAvailable,
    torchOn,
    toggleTorch,
  }
}
