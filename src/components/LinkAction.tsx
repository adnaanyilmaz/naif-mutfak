'use client';

import { useActionState } from 'react';

interface Props {
  submit: () => Promise<boolean>;
  body: string;
  label: string;
  success: string;
  invalid: string;
}

export function LinkAction({ submit, body, label, success, invalid }: Props) {
  const [result, action, pending] = useActionState<boolean | null>(submit, null);
  return (
    <form action={action} className="mt-5">
      <p role="status" className="text-dek text-stone">{result === null ? body : result ? success : invalid}</p>
      {result === null && (
        <button disabled={pending} className="mt-7 min-h-12 rounded-pill bg-terracotta px-6 font-semibold text-on-accent hover:bg-terracotta-deep disabled:opacity-60">
          {label}
        </button>
      )}
    </form>
  );
}
