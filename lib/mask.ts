export function mask(text: string) {
  let e = 0,
    p = 0;
  return text
    .replace(/[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}/g, () => `[EMAIL_${++e}]`)
    .replace(/(?:\+91[\s-]?)?[6-9]\d{9}\b/g, () => `[PHONE_${++p}]`);
}
