(() => {
  const form = document.getElementById('meet-form');
  if (!(form instanceof HTMLFormElement)) return;

  const isTr = document.documentElement.lang === 'tr';
  const copy = isTr
    ? {
        opening:
          'E-posta uygulamanız açılıyor. Açılmazsa “Mesajı kopyala”ya tıklayıp information@2earl.com adresine gönderin.',
        copied: 'Panoya kopyalandı. Mesajı information@2earl.com adresine gönderebilirsiniz.',
        fallback: 'Lütfen doğrudan information@2earl.com adresine e-posta gönderin.',
        subjectPrefix: '[2earl] Önce tanışalım',
        introFallback: 'Tanışma',
        to: 'Kime',
        subject: 'Konu',
        name: 'Ad',
        email: 'E-posta',
        location: 'Konum',
        topic: 'Konu',
        about: 'Hakkımda',
      }
    : {
        opening:
          'Opening your email app. If nothing opens, click “Copy message” and send it to information@2earl.com.',
        copied: 'Copied to clipboard. Send it to information@2earl.com.',
        fallback: 'Please email information@2earl.com directly.',
        subjectPrefix: '[2earl] Meet first',
        introFallback: 'Introduction',
        to: 'To',
        subject: 'Subject',
        name: 'Name',
        email: 'Email',
        location: 'Location',
        topic: 'Topic',
        about: 'About me',
      };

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

    const subject = `${copy.subjectPrefix} — ${name || copy.introFallback}`;
    const body = [
      `${copy.name}: ${name}`,
      `${copy.email}: ${email}`,
      location ? `${copy.location}: ${location}` : null,
      `${copy.topic}: ${topic}`,
      '',
      `${copy.about}:`,
      intro,
    ]
      .filter((line) => line !== null)
      .join('\n');

    return { subject, body };
  };

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const { subject, body } = buildDraft();
    lastDraft = `${copy.to}: information@2earl.com\n${copy.subject}: ${subject}\n\n${body}`;
    if (copyBtn instanceof HTMLButtonElement) copyBtn.hidden = false;
    if (statusEl) statusEl.textContent = copy.opening;
    window.location.href = `mailto:information@2earl.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  });

  if (copyBtn instanceof HTMLButtonElement) {
    copyBtn.addEventListener('click', async () => {
      if (!lastDraft) {
        const { subject, body } = buildDraft();
        lastDraft = `${copy.to}: information@2earl.com\n${copy.subject}: ${subject}\n\n${body}`;
      }
      try {
        await navigator.clipboard.writeText(lastDraft);
        if (statusEl) statusEl.textContent = copy.copied;
      } catch {
        if (statusEl) statusEl.textContent = copy.fallback;
      }
    });
  }
})();
