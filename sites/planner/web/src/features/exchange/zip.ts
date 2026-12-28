/** Google отдаёт календари архивом. Достаём из него файлы .ics, чтобы не распаковывать руками, особенно с телефона. */
const LIMIT = 60 * 1024 * 1024

export const isZip = (b: Uint8Array) => b[0] === 0x50 && b[1] === 0x4b && b[2] === 3 && b[3] === 4

export async function icsFromZip(bytes: Uint8Array): Promise<string[]> {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  const broken = () => new Error('Архив повреждён. Распакуйте его и выберите файл .ics.')
  // Оглавление архива — в конце, за ним может идти комментарий.
  let end = bytes.length - 22
  while (end >= 0 && view.getUint32(end, true) !== 0x06054b50) end--
  if (end < 0) throw broken()
  const out: string[] = []
  let total = 0
  try {
    let at = view.getUint32(end + 16, true)
    for (let i = view.getUint16(end + 10, true); i > 0; i--) {
      if (view.getUint32(at, true) !== 0x02014b50) throw broken()
      const method = view.getUint16(at + 10, true)
      const size = view.getUint32(at + 20, true)
      const [nameLen, extraLen, noteLen] = [28, 30, 32].map((o) => view.getUint16(at + o, true)) as [number, number, number]
      const local = view.getUint32(at + 42, true)
      const name = new TextDecoder().decode(bytes.subarray(at + 46, at + 46 + nameLen))
      at += 46 + nameLen + extraLen + noteLen
      if (!/\.ics$/i.test(name) || name.startsWith('__MACOSX')) continue
      const from = local + 30 + view.getUint16(local + 26, true) + view.getUint16(local + 28, true)
      const packed = bytes.slice(from, from + size)
      if (method !== 0 && method !== 8) throw broken()
      const stream = new Blob([packed]).stream()
      const reader = (method ? stream.pipeThrough(new DecompressionStream('deflate-raw')) : stream).getReader()
      const decoder = new TextDecoder()
      let text = ''
      for (let part = await reader.read(); !part.done; part = await reader.read()) {
        total += part.value.length
        if (total > LIMIT) throw new Error('Календарь в архиве слишком большой.')
        text += decoder.decode(part.value, { stream: true })
      }
      out.push(text + decoder.decode())
    }
  } catch (e) {
    throw e instanceof Error && e.message.startsWith('Календарь') ? e : broken()
  }
  if (!out.length) throw new Error('В архиве нет файлов календаря .ics.')
  return out
}
