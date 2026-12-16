import test from 'node:test';import assert from 'node:assert/strict';
import {freshState,reduce,decide,newQuote,snapshot,emailEligibility,priceFor,resumeURL,watchURL,STATE_KEY,TRANSFER_PRICE} from '../src/demo/model.js';
import {emailHTML,textFor} from '../src/demo/content.js';
import { eligibleBodrumTransfer } from '../src/demo/model.js';
const hotel={id:'test',name:'Test',price:100000,board:'Kahvaltı Dahil',image:'x.webp'};
function ready(){return {...freshState(),email_permission:true,experiment:'treatment'}}
test('quote recovery respects time, expiry, purchase and cancellation',()=>{let s=ready();const q=newQuote(hotel,{adults:2,children:0,start:'2027-10-20'},s);s=reduce(s,'checkout',{quote:q});assert.equal(decide(s).key,'waiting');s=reduce(s,'advance',{hours:1});assert.equal(decide(s).key,'recovery');s=reduce(s,'advance',{hours:48});assert.equal(decide(s).key,'expired');s=reduce(s,'purchase',{booking:{...q,id:'booking'}});assert.equal(decide(s).key,'service');s=reduce(s,'cancel');assert.equal(decide(s).key,'cancelled');assert.equal(snapshot(s).net_value,0)});
test('marketing consent and control arm suppress marketing, not care',()=>{let s={...ready(),history_count:6};assert.equal(decide(s).key,'vip');assert.equal(decide({...s,email_permission:false}).key,'generic');assert.equal(decide({...s,experiment:'control'}).key,'control');assert.equal(decide({...s,complaint:true,experiment:'control'}).key,'care')});
test('price watch requires active explicit permission and unexpired offer',()=>{const s={...ready(),email_permission:false,watch:{active:true,permission:true,current_price:90000,threshold:100000,expires_at:'2099-01-01'}};assert.equal(decide(s).key,'price');assert.equal(decide({...s,watch:{...s.watch,permission:false}}).key,'generic');assert.equal(decide({...s,watch:{...s.watch,expires_at:'2020-01-01'}}).key,'generic')});
test('owned extra suppresses upsell; service case has priority',()=>{let s=ready();s.booking={id:'book',start:new Date(new Date(s.clock).getTime()+7*86400000).toISOString()};s.stage='booked';assert.equal(decide(s).key,'pretrip');s=reduce(s,'extra',{extra:'transfer'});assert.equal(decide(s).key,'service');assert.equal(decide({...s,complaint:true}).key,'care');assert.equal(snapshot(s).ancillary_value,TRANSFER_PRICE)});
test('preview frequency cap and step deduplication',()=>{let s={...ready(),history_count:6};const d=decide(s),elig=emailEligibility(s,d);assert.equal(elig.allowed,true);s=reduce(s,'contact',{key:elig.key,marketing:true});assert.equal(emailEligibility(s,d).allowed,false);assert.equal(emailEligibility(s,{key:'winback',marketing:true}).allowed,false);s=reduce(s,'advance',{hours:24});assert.equal(emailEligibility(s,{key:'winback',marketing:true}).allowed,true)});
test('stay price includes board, room, party, nights and transport',()=>{assert.equal(priceFor(hotel,{}),100000);assert.equal(priceFor(hotel,{board:'Her Şey Dahil',room:'Suit',adults:2,children:1,travelType:'Uçak + Otel'}),258188);assert.equal(priceFor(hotel,{start:'2026-10-20',end:'2026-10-23'}),42857)});
test('ETS snapshot contract: namespace, currency and marketing consent flag',()=>{const s=ready();const snap=snapshot(s);assert.equal(STATE_KEY,'ets-lifecycle-v1');assert.equal(snap.demo_site,'ets');assert.equal(snap.currency,'TRY');assert.equal(snap.destination,'Bodrum');assert.equal(snap.efilli_consent_marketing,'true');assert.equal(snapshot({...s,email_permission:false}).efilli_consent_marketing,'false')});
test('Turkish routes and email preview',()=>{const s=ready();const q=newQuote(hotel,{destination:'Bodrum',adults:2,children:0,start:'2026-10-20',end:'2026-10-27',board:'Kahvaltı Dahil',room:'Standart Oda',travelType:'Sadece Otel'},s);assert.match(resumeURL(q),/^\/rezervasyon\/test\?/);assert.match(watchURL({hotel_id:'test',trip:{}}),/^\/otel\/test\?/);const html=emailHTML('recovery',{...s,quote:q},hotel,'https://etsdemo.netlify.app');assert.match(html,/lang="tr"/);assert.match(html,/Tatiline sadece bir adım kaldı/);assert.match(html,/100\.000 TL/);assert.match(html,/https:\/\/etsdemo\.netlify\.app\/rezervasyon\/test/);assert.equal(textFor('research','Kapadokya').title,'Kapadokya tatilin seni bekliyor')});

test('Bodrum transfer requires an eligible trip without an included transfer', () => {
  const dateInDays = (days) => new Date(Date.now() + days * 86400000).toISOString().slice(0, 10);
  const booking = { id: 'booking', destination: 'Bodrum', start: dateInDays(7), travelType: 'Sadece Otel' };
  const state = { ...ready(), stage: 'booked', booking };
  assert.equal(eligibleBodrumTransfer(state), true);
  assert.equal(eligibleBodrumTransfer({ ...state, booking: { ...booking, travelType: 'Uçak + Otel' } }), true);
  for (const override of [
    { booking: { ...booking, destination: 'Antalya' } },
    { booking: { ...booking, travelType: 'Otobüs + Otel' } },
    { booking: { ...booking, start: dateInDays(15) } },
    { booking: { ...booking, start: dateInDays(-1) } },
    { booking: { ...booking, transfer_included: true } },
    { extras: ['transfer'] },
    { stage: 'cancelled' },
    { complaint: true },
    { email_permission: false },
    { experiment: 'control' },
  ]) assert.equal(eligibleBodrumTransfer({ ...state, ...override }), false);
  assert.equal(snapshot({ ...state, booking: { ...booking, transfer_included: true } }).transfer_owned, true);
  assert.equal(eligibleBodrumTransfer(reduce({ ...state, extras: ['transfer'] }, 'purchase', { booking: { ...booking, id: 'next-booking' } })), true);
});

test('feedback rating is recorded as a number and clears with a replacement booking', () => {
  const completed = { ...ready(), stage: 'completed', booking: { id: 'agaya-stay' } };
  assert.equal(snapshot(completed).feedback_rating, null);
  const rated = reduce(completed, 'feedback', { rating: 4 });
  assert.equal(snapshot(rated).feedback_rating, 4);
  assert.equal(snapshot(rated).feedback_received, true);
  const replacement = reduce(rated, 'purchase', { booking: { id: 'next-stay' } });
  assert.equal(snapshot(replacement).feedback_rating, null);
  assert.equal(snapshot(replacement).feedback_received, false);
});
