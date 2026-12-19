export async function shareReview(card: HTMLElement, year: number, letter: boolean) {
  const { default: html2canvas } = await import('html2canvas');
  const clone = card.cloneNode(true) as HTMLElement;
  Object.assign(clone.style, {
    position: 'fixed',
    left: '-10000px',
    top: '0',
    width: card.getBoundingClientRect().width + 'px',
    height: 'auto',
    maxHeight: 'none',
    overflow: 'visible',
    zIndex: '-1',
  });
  document.body.appendChild(clone);
  try {
    const canvas = await html2canvas(clone, {
      backgroundColor: null,
      scale: 2,
      useCORS: true,
      logging: false,
      width: clone.scrollWidth,
      height: clone.scrollHeight,
    });
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
    if (!blob) throw new Error('PNG export failed');
    const file = new File([blob], `monthley-${letter ? 'ai-' : ''}${year}.png`, {
      type: 'image/png',
    });
    if (navigator.share && navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({ title: `Monthley ${year}`, files: [file] });
        return;
      } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') return;
      }
    }
    const url = URL.createObjectURL(file);
    const link = document.createElement('a');
    link.href = url;
    link.download = file.name;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  } finally {
    clone.remove();
  }
}
