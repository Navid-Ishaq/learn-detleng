(() => {
  const blockSelector = 'h1,h2,h3,h4,h5,h6,p,.para,li,blockquote,figcaption,td,th,dt,dd';
  window.DetlengReader = {
    show(title, roots, id) {
      let chapter = title;
      const lines = [{ text: title, heading: true, chapter }];
      for (const root of roots) {
        const nodes = [root, ...root.querySelectorAll(blockSelector)];
        for (const node of nodes) {
          if (!node.matches(blockSelector) || node.querySelector(blockSelector) ||
              node.closest('[hidden],button,nav,script,style')) continue;
          const text = node.textContent.trim().replace(/\s+/gu, ' ');
          if (!text || text === title) continue;
          const heading = node.matches('h1,h2,h3,h4,h5,h6,[role=heading]');
          if (heading) chapter = text;
          lines.push({ text, heading, chapter });
        }
      }
      window.HDListening?.setStory({ title, id, language: 'en', lines });
    }
  };
})();
