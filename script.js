const modalContent = {
  delivery: `<h2>🚚 ДОСТАВКА</h2>
    <p>Ми дбаємо, щоб твоє замовлення якомога швидше потрапило до тебе! 🩷</p>
    <p>📦 Відправлення замовлень здійснюється по Україні — Новою поштою у відділення або поштомат.</p>
    <p>🤎 Після підтвердження ми узгодимо з тобою деталі доставки та повідомимо її вартість.</p>
    <p>🎀 Кожне замовлення ми дбайливо пакуємо та додаємо маленький подарунок — наліпку!</p>
    <p>Зверни увагу: вартість доставки оплачує покупець ♡</p>`,
  payment: `<h2>💳 ОПЛАТА</h2>
    <p>Оплата замовлення здійснюється за реквізитами ФОП. 🩷</p>
    <p>🤎 Після підтвердження замовлення ми надішлемо тобі необхідні платіжні реквізити.</p>
    <p>📦 Після надходження оплати твоє замовлення буде підготовлене до відправлення.</p>
    <p>Якщо виникнуть запитання щодо оплати, ти завжди можеш звернутися до нас у повідомленнях! 💌</p>`,
  about: `<h2>🐹 ПРО НАС</h2>
    <p>Привіт! Ми — tinori ♡</p>
    <p>Tinori — це магазин цікавих знахідок, милих дрібничок та різних речей 🎀</p>
    <p>Ми постійно працюємо над асортиментом, щоб ти могла знаходити у нас щось цікаве для себе. 🩷</p>`,
  contacts: `<h2>💌 КОНТАКТИ</h2>
    <p>Маєш запитання щодо товарів, замовлення або доставки? Ми завжди раді поспілкуватися! ♡</p>
    <p>📸 Instagram<br><a href="https://instagram.com/tinori_store" target="_blank" rel="noreferrer">@tinori_store</a></p>
    <p>💬 Telegram<br><a href="https://t.me/tinori_store" target="_blank" rel="noreferrer">@tinori_store</a></p>`
};

const backdrop = document.querySelector('#modal-backdrop');
const content = document.querySelector('#modal-content');
const closeButton = document.querySelector('.modal-close');
let previousFocus = null;

function closeModal() {
  backdrop.hidden = true;
  document.body.style.overflow = '';
  if (previousFocus) previousFocus.focus();
}

document.querySelectorAll('[data-modal]').forEach((button) => {
  button.addEventListener('click', () => {
    previousFocus = button;
    content.innerHTML = modalContent[button.dataset.modal];
    backdrop.hidden = false;
    document.body.style.overflow = 'hidden';
    closeButton.focus();
  });
});
closeButton.addEventListener('click', closeModal);
backdrop.addEventListener('click', (event) => {
  if (event.target === backdrop) closeModal();
});
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && !backdrop.hidden) closeModal();
});
