const configuredBase = () => (import.meta.env.R2_IMAGE_BASE_URL as string | undefined) ?? '';
const isBundledImage = (path: string) =>
  /^\/(?:assets\/[^?#]+\.(?:webp|png|jpe?g|svg|gif|avif|ico)|favicon[^/]*|apple-touch-icon\.png)$/i.test(
    path,
  );

export function imageUrl(path: string, base = configuredBase()) {
  return base && isBundledImage(path) ? `${base.replace(/\/+$/, '')}${path}` : path;
}
