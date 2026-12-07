import {officeCode} from './landmarks.js';

const normalize = value => String(value ?? '').normalize('NFKD').toLowerCase()
  .replace(/^\s*\d+[.)]\s*/, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

function officeKey(value) {
  return normalize(value)
    .replace(/^(?:(?:kantor perwakilan|kpw(?:dn)?|kPw)\s+|bank indonesia\s+|bi\s+|provinsi\s+|prov\s+)+/i, '');
}

export function readSurveyRows(rows, questions, offices) {
  const labels = new Map(questions.map(({id, label}) => [normalize(label), id]));
  labels.set('kantor perwakilan', 2);
  labels.set('kantor perwakilan bank indonesia', 2);
  const excluded = /^jumlah (?:fasilitas penampungan sementara )?(?:shelter|fasilitas penampungan sementara)$/;
  const mapped = row => row.map((cell, index) => ({id: labels.get(normalize(cell)), index}));
  const headerIndex = rows.findIndex(row => {
    const ids = mapped(row);
    return ids.some(column => column.id === 2) && ids.some(column => column.id >= 3);
  });
  if (headerIndex < 0) throw Error('Kolom KPwDN dan judul butir survei tidak ditemukan.');
  const columns = mapped(rows[headerIndex]).filter(column => column.id);
  // Forms can include both its account name and the survey’s respondent name.
  const nameColumns = columns.filter(column => column.id === 1);
  if (nameColumns.length > 1) columns.splice(columns.indexOf(nameColumns[0]), 1);
  if (new Set(columns.map(c => c.id)).size !== columns.length) throw Error('Ada judul butir survei yang muncul lebih dari sekali.');
  const eligibilityColumn = 7;
  if (!columns.some(column => column.id === 3 && column.index === eligibilityColumn)) {
    throw Error('Kolom H harus memuat pertanyaan peran responden.');
  }
  const officeColumn = columns.find(column => column.id === 2).index;
  const officeByName = new Map(offices.flatMap(office => [office.id, office.name, office.city, officeCode(office)].filter(Boolean).map(name => [officeKey(name), office.id])));
  const completedIndex = rows[headerIndex].findIndex(cell => /^(?:completion time|waktu penyelesaian|waktu selesai)$/.test(normalize(cell)));
  const selected = new Map();
  let ignored = 0;
  for (const [index, row] of rows.entries()) {
    if (index <= headerIndex || row.every(cell => cell == null || cell === '')) continue;
    const role = normalize(row[eligibilityColumn]);
    if (index < 8 || !/^ya(?: |$)/.test(role)) { ignored++; continue; }
    const office = String(row[officeColumn] ?? '').trim();
    const id = officeByName.get(officeKey(office));
    if (!id) throw Error(`Baris ${index + 1}. KPwDN tidak dikenali (${office || 'kosong'}).`);
    const answers = {};
    for (const column of columns) {
      if (column.id === 2) continue;
      const value = row[column.index];
      if (value != null && String(value).trim() !== '') answers[column.id] = value instanceof Date
        ? new Intl.DateTimeFormat('id-ID', {dateStyle:'medium', timeZone:'UTC'}).format(value) : value;
    }
    const testName = /^(?:test|tes|dummy|uji coba)$/.test(normalize(answers[1]));
    if (testName || !Object.keys(answers).some(key => Number(key) >= 4)) { ignored++; continue; }
    const completion = row[completedIndex];
    const candidate = {
      answers, row: index + 1,
      priority: /\bkepala(?: unit)? mi\b/.test(role) ? 3
        : /\baset (?:dan )?logistik\b/.test(role) ? 2 : /\bpam\b/.test(role) ? 1 : 0,
      completed: (completion instanceof Date ? completion.getTime() : Date.parse(completion)) || 0,
    };
    const previous = selected.get(id);
    if (previous) ignored++;
    if (!previous || candidate.priority > previous.priority
      || candidate.priority === previous.priority && candidate.completed >= previous.completed) selected.set(id, candidate);
  }
  const data = Object.fromEntries([...selected].map(([id, record]) => [id, record.answers]));
  if (!Object.keys(data).length) throw Error('Belum ada jawaban KPw di berkas ini.');
  const used = new Set(columns.map(column => column.index));
  const metadata = /^(?:id|waktu mulai|waktu penyelesaian|waktu selesai|email|nama|start time|completion time|name|last modified time|waktu modifikasi terakhir)$/;
  const unmatched = rows[headerIndex].filter((cell, i) => cell && !used.has(i) && !excluded.test(normalize(cell)) && !metadata.test(normalize(cell)));
  return {data, columns: columns.length, unmatched, ignored, selectedRows: [...selected.values()].map(record => record.row)};
}

export function simulationStatus(answers) {
  const answer = normalize(answers?.[81]);
  if (/^(?:sudah|ya)(?: |$)/.test(answer)) return 'Sudah';
  if (/^(?:belum|tidak)(?: |$)/.test(answer)) return 'Belum';
  return '';
}
