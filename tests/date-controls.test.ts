import test from 'node:test';
import assert from 'node:assert/strict';
import {periodEnd,periodControl,dateTimeField} from '../src/date-controls';
test('operational periods cross midnight, month and year boundaries',()=>{
 assert.equal(periodEnd('2026-12-31T20:30',8),'2027-01-01T04:30');
 assert.equal(periodEnd('2028-02-28T18:00',12),'2028-02-29T06:00');
 assert.equal(periodEnd('',12),'');
});
test('existing custom periods remain custom and date controls always offer 24-hour time',()=>{
 assert.match(periodControl('',''),/value="12" selected/);
 assert.match(periodControl('2026-12-09T08:00','2026-12-09T16:00'),/value="8" selected/);
 assert.match(periodControl('2026-12-09T08:00','2026-12-09T17:00'),/value="custom" selected/);
 assert.match(dateTimeField('Start','start','2026-12-09T23:45'),/type="date"/);
 assert.match(dateTimeField('Start','start','2026-12-09T23:45'),/<option selected>23/);
});
