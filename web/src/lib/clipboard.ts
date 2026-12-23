export async function copyText(text: string): Promise<boolean> {
  // navigator.clipboard finns bara på https och localhost. På hemnätverket körs sidan
  // över http, så där behövs det gamla sättet.
  if (navigator.clipboard) {
    try {
      await navigator.clipboard.writeText(text)
      return true
    } catch {
      // Webbläsaren sa nej. Prova det gamla sättet i stället.
    }
  }

  return copyWithTextarea(text)
}

function copyWithTextarea(text: string): boolean {
  const previousFocus = document.activeElement
  const textarea = document.createElement('textarea')
  textarea.value = text
  textarea.style.position = 'fixed'
  textarea.style.opacity = '0'
  document.body.append(textarea)
  textarea.select()

  try {
    return document.execCommand('copy')
  } catch {
    return false
  } finally {
    textarea.remove()
    if (previousFocus instanceof HTMLElement) previousFocus.focus()
  }
}
