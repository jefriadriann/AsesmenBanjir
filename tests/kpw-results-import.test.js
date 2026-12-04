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
    ['ID', label(2), label(81) + ' *', label(6), 'Jumlah Fasilitas Penampungan Sementara (Shelter)', label(16), 'Kolom baru'],
    [1, 'SBG', null, 0, 2, 'Jalan Contoh', 'periksa'],
  ], questions, offices);
  assert.deepEqual(result.data, {'KPW-04': {6:0, 16:'Jalan Contoh'}});
  assert.deepEqual(result.unmatched, ['Kolom baru']);
  assert.equal(simulationStatus(result.data['KPW-04']), '');
  assert.equal(simulationStatus({81:'Belum.'}), 'Belum');
});

test('keeps the latest valid Kepala MI response ahead of newer submissions by other roles', () => {
  const result = readSurveyRows([
    [label(2),label(81),label(3),label(1),'Completion time'],
    ['Sibolga','Belum','Ya, saya Kepala MI','Contoh A','2026-12-01T10:00:00Z'],
    ['Sibolga','Sudah','Ya, saya Kepala MI','Contoh B','2026-12-02T10:00:00Z'],
    ['Sibolga','Belum','Ya, saya PAM organik','Contoh C','2026-12-03T10:00:00Z'],
    ['Sibolga','Belum','Ya, saya Kepala MI','test','2026-12-04T10:00:00Z'],
  ], questions, offices);
  assert.equal(result.data['KPW-04'][81],'Sudah');
  assert.deepEqual(result.selectedRows,[3]);
  assert.equal(result.ignored,3);
});
