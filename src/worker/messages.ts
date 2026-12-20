export const errors = {
  tooLarge: {
    ru: 'Лог слишком большой. Лимит после распаковки — 32 МиБ для файла или 33 554 432 единицы UTF-16 для текста.',
    en: 'Log too large. The limit is 32 MiB after decompression or 33,554,432 UTF-16 code units for pasted text.',
  },
  tooManyLines: {
    ru: 'В логе больше 250 000 строк. Выберите меньший фрагмент.',
    en: 'The log exceeds 250,000 lines. Select a smaller section.',
  },
  unsupported: {
    ru: 'Браузер не поддерживает распаковку gzip. Распакуйте файл вручную.',
    en: 'This browser cannot decompress gzip. Unpack the file manually.',
  },
  gzip: {
    ru: 'Не удалось прочитать gzip. Проверьте целостность архива.',
    en: 'Could not read gzip data. Check whether the archive is damaged.',
  },
  read: { ru: 'Не удалось прочитать файл лога.', en: 'Could not read the log file.' },
  processing: { ru: 'Ошибка обработки лога.', en: 'Log processing failed.' },
}

export function localizeWorkerError(message: string, language: 'ru' | 'en') {
  return Object.values(errors).find(entry => entry.ru === message)?.[language] ?? message
}
