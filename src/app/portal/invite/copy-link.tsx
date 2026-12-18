'use client';
import { useState, useSyncExternalStore } from 'react';
import { Button, Input } from '@omelora/sunrise';

const noSubscribe = () => () => {};

/** Give a `path` on this site, or a full `url`. */
export function CopyLink({ path = '', url: fullUrl, label = 'Invite link' }: { path?: string; url?: string; label?: string }) {
  // The site address is only known in the browser.
  const origin = useSyncExternalStore(noSubscribe, () => window.location.origin, () => '');
  const url = fullUrl ?? origin + path;
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch { /* The link can still be selected by hand. */ }
  }

  return (
    <div className="flex items-end gap-3">
      <Input label={label} name="link" readOnly value={url} onFocus={e => e.target.select()} />
      <Button onClick={() => void copy()} className="h-11 shrink-0">{copied ? 'Copied' : 'Copy'}</Button>
    </div>
  );
}
