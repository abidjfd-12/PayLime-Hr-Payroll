import {describe,it,expect} from 'vitest';
import {clearLoginFailures,isLoginLocked,recordLoginFailure} from './pipeline';

describe('per-account demo login lockout',()=>{
 it('locks an account after five failed password attempts',()=>{
  const email='phase1-lockout-test@paylime.pk';
  clearLoginFailures(email);
  for(let attempt=1;attempt<=4;attempt++){
   recordLoginFailure(email);
   expect(isLoginLocked(email)).toBe(false);
  }
  recordLoginFailure(email);
  expect(isLoginLocked(email)).toBe(true);
 });
 it('normalizes account email and clears failures after successful login',()=>{
  const email='Phase1-Clear-Test@PayLime.pk';
  clearLoginFailures(email);
  for(let attempt=0;attempt<5;attempt++)recordLoginFailure(email);
  expect(isLoginLocked('phase1-clear-test@paylime.pk')).toBe(true);
  clearLoginFailures(email);
  expect(isLoginLocked(email)).toBe(false);
 });
});
