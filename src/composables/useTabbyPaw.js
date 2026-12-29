import { onBeforeUnmount, onMounted } from 'vue'

// Capture entry on the button itself, including controls in teleported dialogs.
export function useTabbyPaw() {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
  const paw = document.createElement('i')
  paw.setAttribute('aria-hidden', 'true')
  let tracking

  function stop() {
    tracking?.abort()
    paw.remove()
  }

  function enter(event) {
    const button = event.target
    if (
      !event.isPrimary ||
      reducedMotion.matches ||
      !button.matches?.('button, .el-pager li') ||
      button.matches(
        ':disabled, .is-disabled, .is-loading, [aria-disabled=true]'
      )
    )
      return

    // Only the controls that paint stripes declare a paw size.
    const size = parseFloat(
      getComputedStyle(button).getPropertyValue('--paw-size')
    )
    if (!size) return

    // Element Plus wraps labels in a span. Smaller controls just have an icon.
    const labelWidth =
      button.querySelector(':scope > span')?.offsetWidth ?? size
    stop()
    tracking = new AbortController()
    const { signal } = tracking
    paw.className = 'tabby-paw arriving'
    button.append(paw)

    function move({ clientX, clientY }) {
      const rect = button.getBoundingClientRect()
      const x = Math.min(
        rect.width - size,
        Math.max(0, clientX - rect.left - size / 2)
      )
      const height = rect.height - size
      const y = height * (0.3 + (0.7 * (clientY - rect.top)) / rect.height)
      paw.style.translate = `${x}px ${y}px`
      const distance = Math.abs(x + size / 2 - rect.width / 2)
      paw.classList.toggle('under-label', distance < (labelWidth + size) / 2)
    }

    function highFive(event) {
      if (event.button !== 0 || !event.isPrimary) return
      move(event)
      paw.classList.remove('arriving')
      paw.classList.add('high-five')
      // Restart on rapid presses without delaying the button's own action.
      for (const animation of paw.getAnimations({ subtree: true })) {
        animation.currentTime = 0
      }
    }

    move(event)
    button.addEventListener('pointermove', move, { signal })
    button.addEventListener('pointerdown', highFive, { signal })
    button.addEventListener(
      'pointerleave',
      () => {
        tracking.abort()
        // A tap or a submit can end hover before the paw lands.
        if (!paw.classList.contains('high-five')) paw.remove()
      },
      { signal }
    )
    paw.onanimationend = (event) => {
      if (event.animationName !== 'paw-high-five') return
      paw.classList.remove('high-five')
      if (signal.aborted) paw.remove()
    }
  }

  onMounted(() => {
    document.addEventListener('pointerenter', enter, true)
    reducedMotion.addEventListener('change', stop)
  })
  onBeforeUnmount(() => {
    stop()
    document.removeEventListener('pointerenter', enter, true)
    reducedMotion.removeEventListener('change', stop)
  })
}
