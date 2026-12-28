export function label({ name, street, city, code }) {
  return [name, street, city].map((line) => line.trim().slice(0, 35)).concat(`* ${code} *`).join('\n')
}
