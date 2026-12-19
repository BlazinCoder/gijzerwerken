'use client';

import ErrorView from '@/components/sections/ErrorView';

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return <ErrorView lang="en" error={error} reset={reset} />;
}
