import { useState, type ImgHTMLAttributes } from 'react';
import { imageUrl } from '../lib/image-url';

export function LocalImage({
  alt,
  src = '',
  onError,
  ...props
}: ImgHTMLAttributes<HTMLImageElement>) {
  const remote = imageUrl(src);
  const [failures, setFailures] = useState<string[]>([]);
  return failures.includes(remote) ? (
    <svg className={props.className} role="img" aria-label={alt} viewBox="0 0 400 500">
      <title>{alt}</title>
      <path fill="#e4e2d6" d="M0 0h400v500H0z" />
      <path fill="#7d8873" d="M100 140l60-40q40 30 80 0l60 40-25 70-30-20v160h-90V190l-30 20z" />
    </svg>
  ) : (
    <img
      {...props}
      src={remote}
      alt={alt}
      onError={(event) => {
        setFailures((previous) => [...previous, remote]);
        onError?.(event);
      }}
    />
  );
}
