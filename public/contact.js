(() => {
  const form = document.getElementById('meet-form');
  if (!(form instanceof HTMLFormElement)) return;

  const topicEl = document.getElementById('contact-topic');
  const params = new URLSearchParams(window.location.search);
  const topicParam = params.get('topic');
  if (topicParam && topicEl instanceof HTMLSelectElement) {
    if ([...topicEl.options].some((o) => o.value === topicParam)) {
      topicEl.value = topicParam;
    }
  }

  const copyBtn = document.getElementById('copy-intro');
  const statusEl = document.getElementById('form-status');
  let lastDraft = '';

  const buildDraft = () => {
    const data = new FormData(form);
    const name = String(data.get('name') ?? '').trim();
    const email = String(data.get('email') ?? '').trim();
    const location = String(data.get('location') ?? '').trim();
    const topic =
      topicEl instanceof HTMLSelectElement
        ? (topicEl.options[topicEl.selectedIndex]?.text ?? topicEl.value)
        : String(data.get('topic') ?? '');
    const intro = String(data.get('intro') ?? '').trim();

    const subject = `[2earl] Meet first — ${name || 'Introduction'}`;
    const body = [
      `Name: ${name}`,
      `Email: ${email}`,
      location ? `Location: ${location}` : null,
      `Topic: ${topic}`,
      '',
      'About me:',
      intro,
    ]
      .filter((line) => line !== null)
      .join('\n');

    return { subject, body };
  };

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const { subject, body } = buildDraft();
    lastDraft = `To: hello@2earl.com\nSubject: ${subject}\n\n${body}`;
    if (copyBtn instanceof HTMLButtonElement) copyBtn.hidden = false;
    if (statusEl) {
      statusEl.textContent =
        'Opening your email app. If nothing opens, click “Copy message” and send it to hello@2earl.com.';
    }
    window.location.href = `mailto:hello@2earl.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  });

  if (copyBtn instanceof HTMLButtonElement) {
    copyBtn.addEventListener('click', async () => {
      if (!lastDraft) {
        const { subject, body } = buildDraft();
        lastDraft = `To: hello@2earl.com\nSubject: ${subject}\n\n${body}`;
      }
      try {
        await navigator.clipboard.writeText(lastDraft);
        if (statusEl) statusEl.textContent = 'Copied to clipboard. Send it to hello@2earl.com.';
      } catch {
        if (statusEl) statusEl.textContent = 'Please email hello@2earl.com directly.';
      }
    });
  }
})();
