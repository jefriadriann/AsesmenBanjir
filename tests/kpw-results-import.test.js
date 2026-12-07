import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {readSurveyRows, simulationStatus} from '../src/kpw-results-import.js';

const questions = JSON.parse(readFileSync(new URL('../src/kpw-survey.json', import.meta.url)));
const offices = [{id:'KPW-04', type:'kpw', name:'Sibolga', city:'Sibolga'}];
const label = id => questions.find(question => question.id === id).label;

test('maps survey results by office and header, preserving zero and distinguishing unknown simulation', () => {
  const result = readSurveyRows([
    ['Ekspor respons'],
    ['ID', label(2), label(81) + ' *', label(6), 'Jumlah Fasilitas Penampungan Sementara (Shelter)', label(16), 'Kolom baru', label(3)],
    ...Array.from({length:6},()=>[]),
    [1, 'SBG', null, 0, 2, 'Jalan Contoh', 'periksa', 'Ya, saya PAM organik'],
  ], questions, offices);
  assert.deepEqual(result.data, {'KPW-04': {3:'Ya, saya PAM organik', 6:0, 16:'Jalan Contoh'}});
  assert.deepEqual(result.unmatched, ['Kolom baru']);
  assert.equal(simulationStatus(result.data['KPW-04']), '');
  assert.equal(simulationStatus({81:'Belum.'}), 'Belum');
});

test('keeps the latest valid Kepala MI response ahead of newer submissions by other roles', () => {
  const row = (office, status, role, name, completed) =>
    [office, status, name, completed, null, null, null, role];
  const result = readSurveyRows([
    row(label(2),label(81),label(3),label(1),'Completion time'),
    ...Array.from({length:6},()=>[]),
    row('Sibolga','Belum','Ya, saya Kepala MI','Contoh awal','2026-12-05T10:00:00Z'),
    row('Kantor tak dikenal','Belum','Bukan','Contoh tidak valid','2026-12-01T10:00:00Z'),
    row('Sibolga','Belum','Ya, saya Kepala MI','Contoh A','2026-12-01T10:00:00Z'),
    row('Sibolga','Sudah','Ya, saya Kepala MI','Contoh B','2026-12-02T10:00:00Z'),
    row('Sibolga','Belum','Ya, saya PAM organik','Contoh C','2026-12-03T10:00:00Z'),
    row('Sibolga','Belum','Ya, saya Kepala MI','test','2026-12-04T10:00:00Z'),
    row('Sibolga','Belum',null,'Contoh tanpa peran','2026-12-04T10:00:00Z'),
  ], questions, offices);
  assert.equal(result.data['KPW-04'][81],'Sudah');
  assert.deepEqual(result.selectedRows,[11]);
  assert.equal(result.ignored,6);
});

test('prioritizes Aset Logistik over PAM and breaks same-role ties by completion time', () => {
  const row = (name, role, time) => ['Sibolga', 'Sudah', name, new Date(time), null, null, null, role];
  const result = readSurveyRows([
    [label(2), label(81), label(1), 'Completion time', null, null, null, label(3)],
    ...Array.from({length:7},()=>[]),
    row('Aset terbaru', 'Ya, saya pegawai yang menangani aset dan logistik MI', '2026-12-04T10:00:00.900Z'),
    row('Aset lama', 'Ya, saya pegawai yang menangani aset dan logistik MI', '2026-12-04T10:00:00.100Z'),
    row('PAM terbaru', 'Ya, saya PAM organik', '2026-12-06T10:00:00Z'),
  ], questions, offices);
  assert.deepEqual(result.selectedRows, [9]);
});
