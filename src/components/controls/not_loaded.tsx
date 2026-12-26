import { cn } from '@/lib/utils'
import { Spinner } from './pending'

interface NotLoadedProps {
  // What did not load, as a sentence begins with it
  what: string
  // It failed again: the page itself may be out of date (the site was built anew under an open tab), and only the page
  // loaded again brings it
  again: boolean
  // It is being tried again
  trying?: boolean
  onTry: () => void
  // The look of the words and of the button in the place they stand in
  wordsClass: string
  buttonClass: string
}

/** What did not load and what to do about it, a line and its button: try again, and once that has failed too, reload the page */
function NotLoaded ({ what, again, trying = false, onTry, wordsClass, buttonClass }: NotLoadedProps) {
  return (
    <>
      <p role="alert" className={cn('min-w-0', wordsClass)}>
        {again ? `${what} did not load again. The page may have been updated since you opened it` : `${what} did not load. Check your connection`}
      </p>
      <button
        type="button"
        aria-busy={trying || undefined}
        onClick={() => {
          if (trying) return
          if (again) window.location.reload()
          else onTry()
        }}
        className={cn('flex shrink-0 items-center gap-1.5 whitespace-nowrap border border-rule-strong px-2 font-medium transition-colors duration-100 hover:border-ink-2 hover:text-ink', buttonClass)}
      >
        {trying && <Spinner />}
        {again ? 'Reload the page' : 'Try again'}
      </button>
    </>
  )
}

export default NotLoaded
