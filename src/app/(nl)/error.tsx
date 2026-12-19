'use client';

import ErrorView from '@/components/sections/ErrorView';

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return <ErrorView lang="nl" error={error} reset={reset} />;
}
