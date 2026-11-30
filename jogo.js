'use strict';

const storageKey = 'zen-path-missao-v1';
const element = id => document.getElementById(id);
const report = element('report');
const form = element('report-form');
const openReport = element('open-report');
const editCompleted = element('edit-completed');
const feedback = element('saved');
const errorMessage = element('error');
const levelBar = element('level-progress');
const pointsPerDay = 20;
const outcomes = {
  pratiquei: 'Praticou',
  'nao-pratiquei': 'Teve oportunidade, mas não praticou',
  'sem-oportunidade': 'Sem oportunidade'
};
const missions = [
  {
    title: 'Comece uma pendência em dois minutos',
    task: 'Escolha uma pendência pequena que você vem adiando. Depois de um hábito que você já tem, dê o primeiro passo por até dois minutos.',
    lesson: 'Um plano se–então liga um momento reconhecível a uma ação.',
    tip: 'Quando terminar o café, abra o documento que está adiando e escreva a primeira linha.'
  },
  {
    title: 'Deixe o próximo passo pronto',
    task: 'Escolha uma tarefa que você pretende fazer e deixe à mão o que precisa para começar.',
    lesson: 'Preparar o ambiente reduz o esforço necessário para começar.',
    tip: 'Deixe aberto o documento da próxima tarefa e anote o primeiro passo no topo.'
  },
  {
    title: 'Perceba a vontade de desviar',
    task: 'Durante uma tarefa, note se surge vontade de trocar para outra coisa. Faça uma breve pausa e decida o que fazer em seguida.',
    lesson: 'Observar um impulso ajuda a perceber o momento em que surge uma escolha.',
    tip: 'Se der vontade de abrir outra aba, escolha se vai abrir agora ou depois de terminar o passo atual.'
  },
  {
    title: 'Retome depois de uma interrupção',
    task: 'Se uma tarefa for interrompida, faça um pequeno passo para retomá-la quando for possível.',
    lesson: 'Pensar na próxima ação ao seu alcance ajuda a retomar.',
    tip: 'Ao voltar para a mesa, releia a última linha escrita e continue dali.'
  },
  {
    title: 'Revise uma tentativa do dia',
    task: 'Escolha uma tentativa de hoje e identifique uma mudança pequena para a próxima vez.',
    lesson: 'Comparar a intenção com o que aconteceu ajuda a decidir o que ajustar.',
    tip: 'Complete: “Eu queria fazer ___. Aconteceu ___. Na próxima vou mudar ___.”'
  }
];
const localDate = new Intl.DateTimeFormat('sv-SE', {year: 'numeric', month: '2-digit', day: '2-digit'});
const today = () => localDate.format(new Date());
const missionAt = index => missions[index % missions.length];
let reportDate;
let reportIndex;
let editingCompletion;

function readReports() {
  return JSON.parse(localStorage.getItem(storageKey) || '{}');
}

function entriesFor(day) {
  // A primeira versão guardava um único registro por data.
  return Array.isArray(day) ? day : day ? [day] : [];
}

function activeIndex(entries) {
  const pending = entries.findIndex(entry => entry.outcome !== 'pratiquei');
  return pending === -1 ? entries.length : pending;
}

function renderToday() {
  try {
    const reports = readReports();
    const practicedDays = Object.values(reports).filter(day =>
      entriesFor(day).some(entry => entry.outcome === 'pratiquei')
    ).length;
    const earnedPoints = practicedDays * pointsPerDay;
    const currentLevel = Math.floor(earnedPoints / levelBar.max);
    const levelProgress = earnedPoints % levelBar.max;
    element('wallet-points').textContent = earnedPoints + ' pontos';
    levelBar.value = levelProgress;
    element('level-label').textContent = currentLevel === 0
      ? 'Rumo ao nível 1'
      : 'Nível ' + currentLevel + ' → ' + (currentLevel + 1);
    element('level-points').textContent = levelProgress + ' / ' + levelBar.max + ' pontos';

    const entries = entriesFor(reports[today()]);
    const completed = entries.filter(entry => entry.outcome === 'pratiquei').length;
    const index = activeIndex(entries);
    const mission = missionAt(index);
    element('mission-count').textContent = completed === 1
      ? '1 missão concluída hoje'
      : completed + ' missões concluídas hoje';
    element('mission-label').textContent = completed ? 'Próxima missão sugerida' : 'Missão do dia';
    element('mission').textContent = mission.title;
    element('mission-task').textContent = mission.task;
    element('mission-lesson').textContent = mission.lesson;
    element('mission-tip').textContent = 'Dica: ' + mission.tip;
    editCompleted.hidden = completed === 0;
    const entry = entries[index];
    openReport.textContent = entry ? 'Editar registro desta missão' : 'Registrar como foi';
    feedback.textContent = entry ? outcomes[entry.outcome] + ' · Registro salvo.' : '';
  } catch {
    feedback.textContent = 'O registro local está indisponível.';
  }
}

function openMissionReport(edit) {
  reportDate = today();
  editingCompletion = edit;
  form.reset();
  errorMessage.textContent = '';
  try {
    const entries = entriesFor(readReports()[reportDate]);
    reportIndex = edit ? entries.findLastIndex(entry => entry.outcome === 'pratiquei') : activeIndex(entries);
    if (reportIndex < 0) return;
    element('report-mission').textContent = missionAt(reportIndex).title;
    const entry = entries[reportIndex];
    if (entry) {
      form.elements.outcome.value = entry.outcome;
      form.elements.note.value = entry.note;
    }
    report.showModal();
  } catch {
    feedback.textContent = 'O registro local está indisponível.';
  }
}

openReport.addEventListener('click', () => openMissionReport(false));
editCompleted.addEventListener('click', () => openMissionReport(true));
element('cancel').addEventListener('click', () => report.close());

form.addEventListener('submit', event => {
  event.preventDefault();
  const outcome = form.elements.outcome.value;
  if (!Object.hasOwn(outcomes, outcome)) return;
  try {
    const reports = readReports();
    const entries = entriesFor(reports[reportDate]);
    if (!editingCompletion && activeIndex(entries) !== reportIndex) {
      errorMessage.textContent = 'Esta missão já foi atualizada. Feche o registro para ver a missão atual.';
      renderToday();
      return;
    }
    entries[reportIndex] = {outcome, note: form.elements.note.value.trim()};
    reports[reportDate] = entries;
    localStorage.setItem(storageKey, JSON.stringify(reports));
  } catch {
    errorMessage.textContent = 'Não foi possível salvar. Sua resposta continua aberta para você copiar.';
    return;
  }
  report.close();
  renderToday();
});

window.addEventListener('focus', renderToday);
window.addEventListener('storage', event => {
  if (event.key === storageKey) renderToday();
});
renderToday();
