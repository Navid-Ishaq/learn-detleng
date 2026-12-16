(() => {
  'use strict';
  const prompts = [
    ['Explain Simply', 'Explain what this question is testing in plain English. Define the important terms, explain the best answer step by step, and give a short example.'],
    ['Compare the Options', 'Identify the best answer or answers. Explain why each option fits or fails the requirements. Discuss multiple answer groups separately.'],
    ['Apply It at Work', 'Create a short fictional workplace scenario about the defensive security concept. Ask what I would do and wait for my answer before providing feedback.']
  ];
  const make = tag => document.createElement(tag);
  const panel = make('section'), heading = make('strong'), controls = make('div');
  const status = make('output'), manual = make('textarea');
  let current = '';

  panel.className = 'ld-ai';
  panel.hidden = true;
  heading.textContent = 'Study this question with AI';
  heading.id = 'ld-ai-heading';
  panel.setAttribute('aria-labelledby', heading.id);
  controls.className = 'ld-ai-controls';
  status.setAttribute('aria-live', 'polite');
  manual.readOnly = true;
  manual.hidden = true;
  manual.setAttribute('aria-label', 'Prompt ready for manual copy');
  panel.append(heading, controls, status, manual);

  for (const [label, instructions] of prompts) {
    const button = make('button');
    button.type = 'button';
    button.textContent = label;
    button.onclick = async () => {
      const question = current;
      if (!question) return;
      const text = instructions +
        '\n\nUse the supplied context. State relevant assumptions and ask for any missing exhibit.' +
        '\n\nCurrent question and supplied context:\n' + question;
      manual.hidden = true;
      manual.value = '';
      try {
        await navigator.clipboard.writeText(text);
        if (question === current) status.textContent = 'Copied. Paste into your preferred AI tool.';
      } catch {
        if (question !== current) return;
        manual.value = text;
        manual.hidden = false;
        manual.focus();
        manual.select();
        status.textContent = 'Press Ctrl+C to copy, then paste into your AI tool.';
      }
    };
    controls.append(button);
  }

  const link = make('a');
  link.href = 'https://chatgpt.com/';
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  link.textContent = 'Open ChatGPT';
  controls.append(link);

  window.DetlengPrompt = (anchor, question) => {
    if (!panel.isConnected) {
      const answers = document.getElementById('fields') || document.getElementById('options');
      (answers || anchor).after(panel);
    }
    const next = question || '';
    if (current !== next) {
      manual.hidden = true;
      manual.value = '';
      status.textContent = '';
    }
    current = next;
    panel.hidden = !current;
  };
})();