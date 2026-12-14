import test from 'node:test';import assert from 'node:assert/strict';
import { createProbes } from '../lib/probes.mjs';
const hc=checks=>createProbes({HEALTHCHECKS_READ_KEY:'k'},{jsonRequest:async()=>({checks})}).probes.backups();
const fresh=new Date().toISOString();
test('backups pass only when both backup jobs recently reported success',async()=>{
 await hc([{name:'ShiurBank nightly DB backup',status:'up',last_ping:fresh},{name:'ShiurBank nightly media copy',status:'up',last_ping:fresh},{name:'URGENT ShiurBank',status:'down',last_ping:fresh},{name:'My First Check',status:'new',last_ping:null}]);
 await assert.rejects(hc([{name:'ShiurBank nightly DB backup',status:'up',last_ping:fresh}]),{code:'backup_checks_missing'});
 await assert.rejects(hc([{name:'ShiurBank nightly DB backup',status:'down',last_ping:fresh},{name:'ShiurBank nightly media copy',status:'up',last_ping:fresh}]),{code:'backup_failed_or_overdue'});
 await assert.rejects(hc([{name:'ShiurBank nightly DB backup',status:'up',last_ping:'2026-01-01T00:00:00Z'},{name:'ShiurBank nightly media copy',status:'up',last_ping:fresh}]),{code:'backup_failed_or_overdue'});
 await assert.rejects(createProbes({}).probes.backups(),{code:'not_configured'});
});
