import { nextTick, ref } from 'vue'
import { useRouter } from 'vue-router'

function waitForPanels(panels) {
  const motion = panels
    .flatMap((panel) => panel.getAnimations?.() ?? [])
    .filter(
      (animation) =>
        animation.playState === 'running' &&
        animation.effect.getTiming().iterations === 1
    )
  // Changing the reduced-motion setting can cancel a running transition.
  return Promise.allSettled(motion.map((animation) => animation.finished))
}

export function usePanelExit(selector) {
  const router = useRouter()
  const page = ref()
  const navigating = ref(false)
  const leaving = ref(false)

  async function replaceAfterExit(destination) {
    const origin = router.currentRoute.value
    navigating.value = true

    // Keep the current screen visible until the next route has loaded.
    const removeGuard = router.beforeResolve(async (to, from) => {
      if (from !== origin || !page.value) return
      removeGuard()
      const root = page.value.$el ?? page.value
      const panels = Array.from(root.querySelectorAll(selector))
      // A quick submit can arrive during the entrance. Let it settle before
      // starting a fresh exit instead of reversing a finished CSS animation.
      await waitForPanels(panels)
      leaving.value = true
      await nextTick()
      await waitForPanels(panels)
    })

    try {
      return await router.replace(destination)
    } finally {
      removeGuard()
      leaving.value = false
      navigating.value = false
    }
  }

  return { page, navigating, leaving, replaceAfterExit }
}
