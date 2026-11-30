'use strict';

const storageKey = 'zen-path-missao-v1';
const report = document.querySelector('#report');
const form = document.querySelector('#report-form');
const openReport = document.querySelector('#open-report');
const feedback = document.querySelector('#saved');
const errorMessage = document.querySelector('#error');
const levelBar = document.querySelector('#level-progress');
const levelLabel = document.querySelector('#level-label');
const levelPoints = document.querySelector('#level-points');
const pointsPerDay = 20;
const outcomes = {
  pratiquei: 'Praticou',
  'nao-pratiquei': 'Teve oportunidade, mas não praticou',
  'sem-oportunidade': 'Sem oportunidade'
};
const localDate = new Intl.DateTimeFormat('sv-SE', {year: 'numeric', month: '2-digit', day: '2-digit'});
let reportDate;

function readReports() {
  return JSON.parse(localStorage.getItem(storageKey) || '{}');
}

function renderToday() {
  try {
    const reports = readReports();
    const practicedDays = Object.values(reports).filter(entry => entry?.outcome === 'pratiquei').length;
    const points = Math.min(practicedDays * pointsPerDay, levelBar.max);
    levelBar.value = points;
    levelLabel.textContent = points === levelBar.max ? 'Nível 1 alcançado' : 'Rumo ao nível 1';
    levelPoints.textContent = points + ' / ' + levelBar.max + ' pontos';
    const entry = reports[localDate.format(new Date())];
    openReport.textContent = entry ? 'Editar registro de hoje' : 'Registrar como foi';
    feedback.textContent = entry ? outcomes[entry.outcome] + ' · Registro salvo neste navegador.' : '';
  } catch {
    feedback.textContent = 'O registro local está indisponível.';
  }
}

openReport.addEventListener('click', () => {
  reportDate = localDate.format(new Date());
  form.reset();
  errorMessage.textContent = '';
  try {
    const entry = readReports()[reportDate];
    if (entry) {
      form.elements.outcome.value = entry.outcome;
      form.elements.note.value = entry.note;
    }
  } catch {
    errorMessage.textContent = 'O registro local está indisponível.';
  }
  report.showModal();
});

document.querySelector('#cancel').addEventListener('click', () => report.close());

form.addEventListener('submit', event => {
  event.preventDefault();
  const outcome = form.elements.outcome.value;
  if (!Object.hasOwn(outcomes, outcome)) return;
  try {
    const reports = readReports();
    reports[reportDate] = {outcome, note: form.elements.note.value.trim()};
    localStorage.setItem(storageKey, JSON.stringify(reports));
  } catch {
    errorMessage.textContent = 'Não foi possível salvar. Sua resposta continua aberta para você copiar.';
    return;
  }
  report.close();
  renderToday();
});

window.addEventListener('focus', renderToday);
renderToday();
