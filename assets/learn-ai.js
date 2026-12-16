(() => {
  const prompts = [
    ['Explain Simply', 'Explain what this question is testing in plain English. Define the important terms and give a short example. Explain your reasoning.'],
    ['Compare the Options', 'Compare every option or answer group. Explain why each fits or does not fit the requirements. Where more than one choice is required, discuss how the choices work together.'],
    ['Apply It at Work', 'Make a new fictional workplace scenario about the defensive security concept in this question. Ask me to make a decision first and wait for my answer before providing feedback.']
  ];
  let current;
  const panel = document.createElement('details');
  panel.className = 'ld-ai';
  const heading = document.createElement('summary');
  heading.textContent = 'AI explanation prompts';
  const controls = document.createElement('div');
  controls.className = 'ld-ai-controls';
  const status = document.createElement('output');
  status.setAttribute('aria-live', 'polite');
  const manual = document.createElement('textarea');
  manual.readOnly = true;
  manual.hidden = true;
  manual.setAttribute('aria-label', 'Prompt ready for manual copy');
  panel.hidden = true;
  panel.append(heading, controls, status, manual);
  for (const [label, instructions] of prompts) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = label;
    button.addEventListener('click', async () => {
      if (!current) return;
      const text = [
        instructions,
        'Use the supplied context. State any assumptions about product versions. Ask for the exhibit if you need it.',
        current
      ].join('\n\n');
      try {
        await navigator.clipboard.writeText(text);
        if (panel.hidden || !current) return;
        manual.hidden = true;
        status.textContent = 'Copied. Paste into your AI tool.';
      } catch {
        if (panel.hidden || !current) return;
        manual.hidden = false;
        manual.value = text;
        manual.focus();
        manual.select();
        status.textContent = 'Press Ctrl+C to copy, then paste into your AI tool.';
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
    if (!panel.isConnected) anchor.after(panel);
    current = question || '';
    panel.hidden = !current;
    if (!current) panel.open = false;
    manual.hidden = true;
    manual.value = '';
    status.textContent = '';
  };
})();
