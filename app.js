const root = document.documentElement;
const theme = document.querySelector('#theme');
theme.addEventListener('click', () => {
  const light = root.dataset.theme === 'dark';
  root.dataset.theme = light ? 'light' : 'dark';
  theme.querySelector('use').setAttribute('href', light ? '#moon' : '#sun');
  theme.setAttribute('aria-label', light ? 'Включить тёмную тему' : 'Включить светлую тему');
  document.querySelector('meta[name=theme-color]').content = light ? '#ffffff' : '#101113';
});

const menu = document.querySelector('#menu');
const nav = document.querySelector('#nav');
function setMenu(open) {
  nav.classList.toggle('open', open);
  menu.setAttribute('aria-expanded', open);
}
menu.addEventListener('click', () => {
  setMenu(!nav.classList.contains('open'));
  if (nav.classList.contains('open')) nav.querySelector('a').focus({preventScroll:true});
});
document.addEventListener('click', event => {
  if (!menu.contains(event.target)) setMenu(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && nav.classList.contains('open')) {
    setMenu(false);
    menu.focus();
  }
});
document.querySelector('header').addEventListener('focusout', event => {
  if (!event.currentTarget.contains(event.relatedTarget)) setMenu(false);
});

const rates = {
  change: {
    prices: [2400, 2600, 3000, 3400, 3800, 4400, 5000, 5600, 6200, 6800],
    suv: 600, unit: 'за комплект из 4 колёс',
    note: 'Снятие и установка колёс, демонтаж старых шин, монтаж новых и балансировка.'
  },
  balance: {
    prices: [400, 400, 450, 500, 550, 650, 700, 800, 900, 1000],
    suv: 100, unit: 'за 1 колесо',
    note: 'Проверка на стенде и установка балансировочных грузиков. Цена для снятого колеса.'
  },
  repair: {
    prices: [800, 800, 900, 1000, 1100, 1200, 1300, 1400, 1500, 1600],
    suv: 150, unit: 'за 1 колесо',
    note: 'Поиск прокола в протекторе, установка заплаты и проверка герметичности. Цена для снятого колеса.'
  },
  store: {
    prices: [3000, 3000, 3000, 3400, 3600, 4000, 4200, 4400, 4800, 5000],
    suv: 0, unit: 'за 4 шины на 6 месяцев',
    note: 'Осмотр, маркировка и хранение на стеллажах. Цена для комплекта без дисков.'
  }
};

const form = document.querySelector('.calculator');
const service = form.querySelector('#service');
const size = form.querySelector('#size');
rates.change.prices.forEach((_, index) => {
  const label = document.createElement('label');
  const input = document.createElement('input');
  input.type = 'radio';
  input.name = 'radius';
  input.value = 13 + index;
  input.checked = index === 3;
  label.append(input, 'R' + input.value);
  size.append(label);
});

function calculate() {
  const rate = rates[service.value];
  const diameter = Number(form.elements.radius.value);
  const isSuv = form.elements.vehicle.value === 'suv';
  const sum = rate.prices[diameter - 13] + (isSuv ? rate.suv : 0);
  form.querySelector('#vehicle').hidden = !rate.suv;
  form.querySelector('#summary').textContent = service.selectedOptions[0].text + ' · R' + diameter;
  form.querySelector('#total').value = sum.toLocaleString('ru-RU') + ' ₽';
  form.querySelector('#unit').textContent = rate.unit;
  form.querySelector('#description').textContent = rate.note;
}
form.addEventListener('change', calculate);
form.addEventListener('submit', event => event.preventDefault());
document.querySelectorAll('[data-service]').forEach(card => {
  card.addEventListener('click', () => {
    service.value = card.dataset.service;
    calculate();
  });
});
calculate();
