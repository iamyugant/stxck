/** Hand something to the phone's share sheet; where there is none, copy it. */
export async function share({ title, text, url }, notify) {
  if (navigator.share) {
    try {
      await navigator.share({ title, text, url })
    } catch (err) {
      if (err?.name !== 'AbortError') notify('Share failed')
    }
    return
  }
  try {
    await navigator.clipboard.writeText([text, url].filter(Boolean).join('\n'))
    notify('Copied to clipboard')
  } catch {
    notify('Copy failed')
  }
}
