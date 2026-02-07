import type { PropsWithChildren } from 'react'

function BottomSheet({ children }: PropsWithChildren) {
  return <section className="bottom-sheet">{children}</section>
}

export default BottomSheet
