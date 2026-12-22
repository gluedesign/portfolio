(() => {
  const dialog = document.getElementById('fee-dialog');
  const resume = 'glue-contact-resume';
  if (dialog) {
    const links = [...document.querySelectorAll('a[href]')].filter(link =>
      new URL(link.href).pathname === new URL('guide.html', location.href).pathname);
    let frame = dialog.querySelector('iframe');
    let opener;
    let closing = false;

    function syncDialog() {
      closing = false;
      const index = history.state?.feeGuideLink;
      if (!Number.isInteger(index) || !links[index]) {
        if (dialog.open) dialog.close();
        return;
      }
      if (dialog.open) return;
      opener = links[index];
      // A fresh frame loads the guide without adding a nested navigation entry.
      const next = frame.cloneNode(false);
      next.src = opener.href;
      frame.replaceWith(next);
      frame = next;
      dialog.showModal();
    }
    function closeGuide() {
      if (!closing && dialog.open) {
        closing = true;
        history.back();
      }
    }
    links.forEach((link, index) => {
      link.addEventListener('click', event => {
        if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        history.pushState({feeGuideLink:index}, '');
        syncDialog();
      });
    });
    window.addEventListener('popstate', syncDialog);
    window.addEventListener('pageshow', syncDialog);
    dialog.querySelector('button').addEventListener('click', closeGuide);
    dialog.addEventListener('cancel', event => {
      event.preventDefault();
      closeGuide();
    });
    window.addEventListener('message', event => {
      if (dialog.open && event.source === frame.contentWindow &&
          (event.origin === location.origin || (location.protocol === 'file:' && event.origin === 'null')) && event.data === resume) closeGuide();
    });
    dialog.addEventListener('close', () => {
      if (dialog.open) return;
      opener?.focus();
    });
  } else if (window.parent !== window) {
    const requestResume = () => window.parent.postMessage(resume, location.protocol === 'file:' ? '*' : location.origin);
    window.addEventListener('keydown', event => {
      if (event.key === 'Escape' && !event.isComposing) {
        event.preventDefault();
        requestResume();
      }
    });
    for (const link of document.querySelectorAll('a[href]')) {
      const url = new URL(link.href);
      if (url.pathname !== new URL('contact.html', location.href).pathname || url.origin !== location.origin) {
        link.target = '_blank';
        link.relList.add('noopener');
        continue;
      }
      link.addEventListener('click', event => {
        event.preventDefault();
        requestResume();
      });
    }
  }
})();
