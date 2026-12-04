import React, { useRef } from 'react';

// Spam protection for the public forms, without a captcha and without a third-party service.
// Two signs of a bot: it fills in a field people cannot see, or it sends the form faster than
// anyone could type. A form that looks like spam shows its normal "sent" message and sends
// nothing, so the bot gets no hint. This stops bots that fill in the page; it does not stop
// someone who writes to the database directly.

const MIN_FILL_MS = 2500;

export function useSpamGuard() {
  const field = useRef(null);
  const shownAt = useRef(Date.now());

  /** Goes anywhere inside the <form> */
  const trap = (
    <div aria-hidden="true" style={{ position: 'absolute', left: '-9999px', width: 1, height: 1, overflow: 'hidden' }}>
      <label>
        Website
        <input ref={field} type="text" name="company_website" tabIndex={-1} autoComplete="off" defaultValue="" />
      </label>
    </div>
  );

  const isSpam = () => Boolean(field.current?.value) || Date.now() - shownAt.current < MIN_FILL_MS;

  return { trap, isSpam };
}
