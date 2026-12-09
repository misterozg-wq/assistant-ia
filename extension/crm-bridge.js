// Pont entre la page CRM GPC et l'extension. Tout reste dans le navigateur (aucun envoi réseau).
// 1) CRM -> extension : bouton « Copier la fiche » (message GPC_FICHE), la fiche est rangée dans chrome.storage.local.
window.addEventListener('message', (e) => {
  if (e.source !== window || !e.data) return;
  if (e.data.type === 'GPC_FICHE' && e.data.fiche) {
    const fiche = e.data.fiche;
    chrome.storage.local.set({ fiche, ficheDate: Date.now() }, () => {
      window.postMessage({ type: 'GPC_FICHE_OK', nom: fiche.nomComplet || fiche.nom || '' }, '*');
    });
  }
  // 2) Extranet -> CRM : bouton « ⇩ Depuis l'extranet » du CRM (GPC_CAPTURE_DEMANDE) ; on remet la dernière capture.
  if (e.data.type === 'GPC_CAPTURE_DEMANDE') {
    chrome.storage.local.get(['capture', 'captureHost', 'captureDate'], (st) => {
      window.postMessage({ type: 'GPC_CAPTURE', capture: st.capture || null, host: st.captureHost || '', date: st.captureDate || 0 }, '*');
    });
  }
});
