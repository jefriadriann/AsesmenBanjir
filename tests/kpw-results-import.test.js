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

test('rejects duplicate KPw responses before applying import', () => {
  assert.throws(() => readSurveyRows([[label(2), label(81)], ['Sibolga','Sudah'], ['Sibolga','Belum']], questions, offices), /beberapa respons/);
});
