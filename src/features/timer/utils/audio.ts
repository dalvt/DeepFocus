// Web Audio API chime synthesizer for focus timer events

class SoundEffects {
  private ctx: AudioContext | null = null

  private getContext(): AudioContext | null {
    if (typeof window === 'undefined') return null
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
      if (AudioCtx) {
        this.ctx = new AudioCtx()
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {
        // Ignored if user hasn't interacted yet
      })
    }
    return this.ctx
  }

  /**
   * Warm, celebratory chime for completed focus session
   */
  playSessionComplete() {
    const ctx = this.getContext()
    if (!ctx) return

    try {
      const now = ctx.currentTime
      const notes = [
        { freq: 523.25, time: 0, duration: 0.8 }, // C5
        { freq: 659.25, time: 0.15, duration: 0.9 }, // E5
        { freq: 783.99, time: 0.3, duration: 1.2 }, // G5
        { freq: 1046.5, time: 0.45, duration: 1.5 }, // C6
      ]

      notes.forEach(({ freq, time, duration }) => {
        const osc = ctx.createOscillator()
        const gain = ctx.createGain()

        osc.type = 'sine'
        osc.frequency.setValueAtTime(freq, now + time)

        gain.gain.setValueAtTime(0, now + time)
        gain.gain.linearRampToValueAtTime(0.18, now + time + 0.03)
        gain.gain.exponentialRampToValueAtTime(0.0001, now + time + duration)

        osc.connect(gain)
        gain.connect(ctx.destination)

        osc.start(now + time)
        osc.stop(now + time + duration)
      })
    } catch {
      // AudioContext playback error silenced
    }
  }

  /**
   * Energetic chime for break finished / ready to focus
   */
  playBreakComplete() {
    const ctx = this.getContext()
    if (!ctx) return

    try {
      const now = ctx.currentTime
      const notes = [
        { freq: 440.0, time: 0, duration: 0.5 }, // A4
        { freq: 554.37, time: 0.12, duration: 0.6 }, // C#5
        { freq: 659.25, time: 0.24, duration: 0.9 }, // E5
      ]

      notes.forEach(({ freq, time, duration }) => {
        const osc = ctx.createOscillator()
        const gain = ctx.createGain()

        osc.type = 'sine'
        osc.frequency.setValueAtTime(freq, now + time)

        gain.gain.setValueAtTime(0, now + time)
        gain.gain.linearRampToValueAtTime(0.15, now + time + 0.02)
        gain.gain.exponentialRampToValueAtTime(0.0001, now + time + duration)

        osc.connect(gain)
        gain.connect(ctx.destination)

        osc.start(now + time)
        osc.stop(now + time + duration)
      })
    } catch {
      // AudioContext playback error silenced
    }
  }

  /**
   * Subtle click when timer starts/pauses
   */
  playTick() {
    const ctx = this.getContext()
    if (!ctx) return

    try {
      const now = ctx.currentTime
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()

      osc.type = 'triangle'
      osc.frequency.setValueAtTime(800, now)

      gain.gain.setValueAtTime(0.05, now)
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.05)

      osc.connect(gain)
      gain.connect(ctx.destination)

      osc.start(now)
      osc.stop(now + 0.05)
    } catch {
      // AudioContext playback error silenced
    }
  }
}

export const soundEffects = new SoundEffects()
