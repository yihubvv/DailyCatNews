import { nextTick, ref } from 'vue'
import { useRouter } from 'vue-router'

function panelMotion(panels) {
  return panels
    .flatMap((panel) => panel.getAnimations?.() ?? [])
    .filter(
      (animation) =>
        animation.playState === 'running' &&
        animation.effect.getTiming().iterations === 1
    )
    .map((animation) => animation.finished)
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
      // A quick submit can arrive during the entrance. Give the browser a
      // frame to paint the resting styles before starting a fresh transition.
      const entrance = panelMotion(panels)
      if (entrance.length) {
        await Promise.allSettled(entrance)
        await new Promise(requestAnimationFrame)
      }
      leaving.value = true
      await nextTick()
      // Changing reduced motion can cancel transitions while they are running.
      await Promise.allSettled(panelMotion(panels))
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
