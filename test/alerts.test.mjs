import test from 'node:test';import assert from 'node:assert/strict';
import { emptyState, applyResults } from '../lib/state.mjs';
import { planAlerts, markSent, emailBody } from '../lib/alerts.mjs';
import { createProbes } from '../lib/probes.mjs';
const start=Date.parse('2026-12-15T12:00:00Z');
const obs=(outcome,id='audio')=>({id,outcome,durationMs:40,reason:outcome==='pass'?'verified':'http_503'});
test('one urgent email when services go down, one when they recover, never repeated',()=>{
 let state=applyResults(emptyState(),[obs('fail'),obs('fail','downloads')],start);
 assert.equal(planAlerts(state).length,0,'a single failure does not email');
 state=applyResults(state,[obs('fail'),obs('fail','downloads')],start+300000);
 let alerts=planAlerts(state);assert.equal(alerts.length,1);assert.match(alerts[0].subject,/^URGENT: ShiurBank Audio downloads, Audio playback & seeking are down$/);
 assert.match(emailBody(alerts[0],'https://example.test/run'),/status\.shiurbank\.org/);
 markSent(alerts[0],start+300000);
 state=applyResults(state,[obs('fail'),obs('fail','downloads')],start+600000);assert.equal(planAlerts(state).length,0,'still down: no repeat');
 state=applyResults(state,[obs('pass'),obs('pass','downloads')],start+900000);state=applyResults(state,[obs('pass'),obs('pass','downloads')],start+1200000);
 alerts=planAlerts(state);assert.equal(alerts.length,1);assert.equal(alerts[0].kind,'recovered');assert.match(alerts[0].subject,/^Resolved:/);
 markSent(alerts[0],start+1200000);assert.equal(planAlerts(state).length,0);
});
test('an unsent alert is retried next round, and old incidents are never emailed',()=>{
 let state=applyResults(emptyState(),[obs('fail')],start);state=applyResults(state,[obs('fail')],start+300000);
 assert.equal(planAlerts(state).length,1);state=applyResults(state,[obs('fail')],start+600000);assert.equal(planAlerts(state).length,1);
 const old=applyResults(applyResults(emptyState(),[obs('fail')],Date.parse('2026-11-18T12:00:00Z')),[obs('fail')],Date.parse('2026-11-18T12:05:00Z'));
 assert.equal(planAlerts(old).length,0);
});
const hc=checks=>createProbes({HEALTHCHECKS_READ_KEY:'k'},{jsonRequest:async()=>({checks})}).probes.backups();
const fresh=new Date().toISOString();
test('backups pass only when both backup jobs recently reported success',async()=>{
 await hc([{name:'DB backup',status:'up',last_ping:fresh},{name:'Media backup',status:'up',last_ping:fresh},{name:'Status monitor',status:'down',last_ping:fresh}]);
 await assert.rejects(hc([{name:'DB backup',status:'up',last_ping:fresh}]),{code:'backup_checks_missing'});
 await assert.rejects(hc([{name:'DB backup',status:'down',last_ping:fresh},{name:'Media backup',status:'up',last_ping:fresh}]),{code:'backup_failed_or_overdue'});
 await assert.rejects(hc([{name:'DB backup',status:'up',last_ping:'2026-01-01T00:00:00Z'},{name:'Media backup',status:'up',last_ping:fresh}]),{code:'backup_failed_or_overdue'});
 await assert.rejects(createProbes({}).probes.backups(),{code:'not_configured'});
});
