/**
 * Takes a file as it is written, a piece at a time, and keeps it as Blobs. A
 * browser may put those on disk, so a large file does not have to fit in memory
 * twice. Some formats go back to fill in a length, which is why a piece has a place.
 */
type Chunk = { data: Uint8Array<ArrayBuffer>; position: number };

export function blobWriter() {
  let parts: Blob[] = [];
  let size = 0;

  function patch(position: number, data: Blob) {
    const kept: Blob[] = [];
    let at = 0;
    let isPlaced = false;
    for (const part of parts) {
      const end = at + part.size;
      if (end <= position || at >= position + data.size) kept.push(part);
      else {
        if (at < position) kept.push(part.slice(0, position - at));
        if (!isPlaced) kept.push(data);
        isPlaced = true;
        if (end > position + data.size) kept.push(part.slice(position + data.size - at));
      }
      at = end;
    }
    parts = kept;
  }

  const writable = new WritableStream<Chunk>({
    write({ data, position }) {
      const piece = new Blob([data]);
      if (position < size) patch(position, piece);
      else {
        if (position > size) parts.push(new Blob([new Uint8Array(position - size)]));
        parts.push(piece);
      }
      // A patch that runs past what was written leaves the rest of itself at the end, already in place.
      size = Math.max(size, position + piece.size);
    },
  });

  return { writable, file: (name: string, type: string) => new File(parts, name, { type }) };
}
