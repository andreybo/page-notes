const en = {
  notes: 'Notes', settings: 'Settings', preview: 'All notes as text',
  copy: 'Copy', copied: 'Copied', export: 'Export', place: 'Keep the notes', files: 'in the project folder', browser: 'only in this browser', mark: 'Mark', add: 'Add a note', save: 'Save', cancel: 'Cancel', remove: 'Delete',
  what: 'What should change here?', yourName: 'Your name', noText: 'A place without text',
  empty: 'No notes yet. Select text, or press “Mark” and click an element or draw a box.',
  hint: 'Click an element or draw a box. Esc to stop.',
  lost: 'The place of this note is no longer on the page:',
  unsaved: 'Not saved. Is the dev server running? Your text is still here.',
};
const ru = {
  notes: 'Заметки', settings: 'Настройки', preview: 'Все заметки текстом',
  copy: 'Скопировать', copied: 'Скопировано', export: 'Экспорт', place: 'Хранить заметки', files: 'в папке проекта', browser: 'только в этом браузере', mark: 'Отметить', add: 'Заметка', save: 'Сохранить', cancel: 'Отмена', remove: 'Удалить',
  what: 'Что здесь изменить?', yourName: 'Ваше имя', noText: 'Место без текста',
  empty: 'Заметок пока нет. Выделите текст или нажмите «Отметить» и щёлкните по элементу либо обведите место.',
  hint: 'Щёлкните по элементу или обведите место. Esc для выхода.',
  lost: 'Места этой заметки больше нет на странице:',
  unsaved: 'Не сохранилось. Dev-сервер запущен? Текст заметки на месте.',
};
export default navigator.language.startsWith('ru') ? ru : en;
