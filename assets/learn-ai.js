(() => {
  'use strict';
  const prompts = [
    {
      label: 'Explain Simply',
      instructions: 'Explain what this question is testing in plain English. Define the important terms, explain the best answer step by step, and give one short example.'
    },
    {
      label: 'Compare the Options',
      instructions: 'Identify the best answer or answers and explain why each option fits or fails the requirements. For questions with multiple answer groups, discuss each group separately.'
    },
    {
      label: 'Apply It at Work',
      instructions: 'Create a short fictional workplace scenario about the defensive security concept in this question. Ask what I would do and wait for my answer before providing feedback.'
    }
  ];
  const panel = document.createElement('section');
  panel.className = 'ld-ai';
  panel.hidden = true;
  panel.setAttribute('aria-labelledby', 'ld-ai-heading');

  const heading = document.createElement('strong');
  heading.id = 'ld-ai-heading';
  heading.textContent = 'Study this question with AI';
  const controls = document.createElement('div');
  controls.className = 'ld-ai-controls';
  const status = document.createElement('output');
  status.setAttribute('aria-live', 'polite');
  const manual = document.createElement('textarea');
  manual.readOnly = true;
  manual.hidden = true;
  manual.setAttribute('aria-label', 'Prompt ready for manual copy');
  panel.append(heading, controls, status, manual);

  const notice = document.createElement('div');
  notice.className = 'ld-copy-toast';
  notice.hidden = true;
  notice.setAttribute('role', 'status');
  notice.setAttribute('aria-live', 'polite');
  const styles = document.createElement('style');
  styles.textContent = `
    .ld-copy-toast{position:fixed;inset:auto 1rem 1rem auto;z-index:1000;
      max-width:min(24rem,calc(100vw - 2rem));padding:.85rem 1rem;color:#fffbed;
      background:#173d35;border:1px solid #e8cc85;border-radius:.75rem;
      box-shadow:0 12px 30px #102e4050;font:600 .94rem/1.45 system-ui,sans-serif}
    .ld-copy-toast[hidden]{display:none}
    .ld-copy-toast strong{display:block;color:#f2d794;margin-bottom:.2rem}
  `;
  document.head.append(styles);
  document.body.append(notice);
  let current = '';
  let toastTimer;
  let copyRequest = 0;

  function showNotice(title, detail) {
    clearTimeout(toastTimer);
    const heading = document.createElement('strong');
    heading.textContent = title;
    notice.hidden = false;
    notice.replaceChildren(heading, detail);
    toastTimer = setTimeout(() => { notice.hidden = true; }, 4500);
  }

  for (const {label, instructions} of prompts) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = label;
    button.addEventListener('click', async () => {
      const question = current;
      if (!question) return;
      const request = ++copyRequest;

      const text = [
        instructions,
        'Use the supplied source answer and explanation as your reference. If you see a discrepancy, describe it explicitly and explain why. State assumptions and ask for any missing exhibit.',
        'Current question and supplied context:\n' + question
      ].join('\n\n');

      manual.hidden = true;
      manual.value = '';
      try {
        await navigator.clipboard.writeText(text);
        if (request !== copyRequest || question !== current) return;
        status.textContent = '';
        showNotice('Copied to clipboard', 'The prompt and source material are ready to paste into your AI tool.');
      } catch {
        if (request !== copyRequest || question !== current) return;
        manual.value = text;
        manual.hidden = false;
        manual.focus();
        manual.select();
        status.textContent = '';
        showNotice('Copy manually', 'Press Ctrl+C to copy the selected text.');
      }
    });
    controls.append(button);
  }

  const link = document.createElement('a');
  link.href = 'https://chatgpt.com/';
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  link.textContent = 'Open ChatGPT ↗';
  controls.append(link);

  window.DetlengPrompt = function(anchor, question) {
    if (!panel.isConnected) {
      const answers = document.getElementById('fields') || document.getElementById('options');
      (answers || anchor).after(panel);
    }
    const next = question || '';
    if (current !== next) {
      ++copyRequest;
      clearTimeout(toastTimer);
      notice.hidden = true;
      manual.hidden = true;
      manual.value = '';
      status.textContent = '';
    }
    current = next;
    panel.hidden = !current;
  };
})();
