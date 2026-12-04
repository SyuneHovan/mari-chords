// Writing a song and its words. Used by the site's save and by the Telegram bot.

// Saves inside a transaction the caller opened. Returns the song's id,
// or null when an id was given and no such song exists.
export async function writeSong(client, { id, name, author, category, lyrics }) {
  const lineIdx = [];
  const wordIdx = [];
  const words = [];
  const chords = [];
  lyrics.forEach((line, l) => {
    if (!Array.isArray(line)) return;
    line.forEach((w, i) => {
      lineIdx.push(l);
      wordIdx.push(i);
      words.push(String(w?.word ?? ''));
      // Postgres arrays of arrays must be rectangular, so chords travel as JSON.
      chords.push(JSON.stringify((w?.chords || []).map(String).filter(Boolean)));
    });
  });

  let songId = Number.isInteger(id) ? id : null;
  if (songId) {
    const updated = await client.query(
      'UPDATE songs SET name = $1, author = $2, category = $3 WHERE id = $4',
      [name, author, category, songId]
    );
    if (updated.rowCount === 0) return null;
    await client.query('DELETE FROM lyrics WHERE song_id = $1', [songId]);
  } else {
    const inserted = await client.query(
      'INSERT INTO songs (name, author, category) VALUES ($1, $2, $3) RETURNING id',
      [name, author, category]
    );
    songId = inserted.rows[0].id;
  }

  if (words.length) {
    await client.query(
      `INSERT INTO lyrics (song_id, line_index, word_index, word, chords)
       SELECT $1, l, w, t, ARRAY(SELECT jsonb_array_elements_text(c::jsonb))
       FROM unnest($2::int[], $3::int[], $4::text[], $5::text[]) AS u(l, w, t, c)`,
      [songId, lineIdx, wordIdx, words, chords]
    );
  }
  return songId;
}

export function cleanSong(body = {}) {
  return {
    id: body.id == null ? null : Number.parseInt(body.id, 10),
    name: String(body.name || '').trim(),
    author: String(body.author || '').trim() || null,
    category: String(body.category || '').trim() || null,
    lyrics: body.lyrics,
  };
}
