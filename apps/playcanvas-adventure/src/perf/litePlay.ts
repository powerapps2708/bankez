/** Shared mobile/WebView lite gate — keep PlayCanvas Wonderland from thermal-throttling. */
export function isLitePlay(): boolean {
  if (typeof document === 'undefined') return false;
  return (
    document.body.classList.contains('touch-play') ||
    document.body.classList.contains('embedded')
  );
}
