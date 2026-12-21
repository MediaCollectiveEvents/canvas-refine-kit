// The approved questionnaire markup and answer order from 33de67e7, scoped to a standalone shadow root.
export function mountApprovedQuestionnaire(app,{onComplete,onReturning,onContent,logo,offAirLogo}){
const iconPaths={
 ticket:'<path d="M4 9a3 3 0 0 0 0 6v3h16v-3a3 3 0 0 0 0-6V6H4z"/><path d="M13 7v2m0 2v2m0 2v2"/>',
 calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18m-12 6 2 2 4-4"/>',
 users:'<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2m20 0v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/><circle cx="9" cy="7" r="4"/>',
 lock:'<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 1 1 8 0v4m-4 4v2"/>',
 right:'<path d="M5 12h14m-7-7 7 7-7 7"/>',
 left:'<path d="M19 12H5m7 7-7-7 7-7"/>',
};
function icon(name){
 return `<svg class="survey-icon" aria-hidden="true" focusable="false" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${iconPaths[name]}</svg>`;
}
const agree=['Strongly agree','Agree','Neutral','Disagree','Strongly disagree'];
const unable='I was unable to attend';
const values=["Networking and reconnecting with industry colleagues","Panel discussions and expert perspectives","Industry insights and market trends","Practical learning and knowledge sharing","Connecting with customers, business partners and decision-makers","A welcoming, inclusive and diverse community","An environment that encourages open conversations","Relaxed and informal social experiences"];
const topics=["Advertising, monetisation and measurement","Streaming profitability and operational efficiency","Live sport and premium content delivery","Audience engagement, personalisation and viewer experience","AI, automation and workflow transformation","Cybersecurity, AI security and content protection","Product innovation and the future of broadcasting","Other"];
const formats=["Panel discussions and networking","Informal networking breakfasts, coffee mornings and evenings","Specialist discussion groups and roundtables","Interactive workshops and online learning","Technology demonstrations, studio and facility visits","Trade show receptions and networking","Social and entertainment events, including dinners, screenings and quizzes","Other"];
const channels=['Email','LinkedIn posts','LinkedIn newsletter','WhatsApp','Eventbrite','The Media Collective website'];
const roles=['Speaking on a panel','Hosting or moderating discussions','Sharing industry knowledge or case studies','Demonstrating products or technologies','Helping organise or host events','Supporting diversity and inclusion','Exploring sponsorship and partnership opportunities','Simply attending future events'];
const benefits=[
 ['Early access','Tickets for our next OFF AIR event before general release.'],
 ['A guaranteed place','Register before the pre-release deadline.'],
 ['Bring a guest','Share the experience with a guest.'],
];
const headings=['Help shape our next events','Your OFF AIR experience','What matters to you','Areas of interest','Future Media Collective events','Staying connected','Your next OFF AIR starts here.','Thank you.'];
const subtitles=['','Tell us how we did.','Help us understand what you value most.','Help shape our future industry discussions.','What would you like us to organise?','Choose how you would like to hear from us.','Complete your details to receive your early-access invitation.',''];

const answers={};
let completed=false;
let correcting=false;
let page=0;
function question(id,title,items,{multiple=false,max=0,required=false}={}){
 const hint=max?'Select up to '+max:multiple?'Select all that apply':'Select one';
 return `<fieldset class="question" data-question="${id}" ${max?'data-max="'+max+'"':''}><legend>${title}</legend>
 <p class="instruction">${hint}${max?`<span class="counter" role="status">0 of ${max} selected</span>`:''}</p>
 <div class="answers">${items.map((item,i)=>`<label class="answer"><input type="${multiple?'checkbox':'radio'}" name="${id}" value="${i}" ${required?'required':''}><span>${item}</span></label>`).join('')}</div>
 ${items.includes('Other')?`<div class="other" hidden><label for="${id}-other">Please specify (optional)</label><input id="${id}-other" class="response" type="text" maxlength="240"></div>`:''}</fieldset>`;
}
function benefitCards(list=benefits){
 return '<ul class="benefits">'+list.map(([title,copy],index)=>`<li>${icon(['ticket','calendar','users'][index])}<strong>${title}</strong><span>${copy}</span></li>`).join('')+'</ul>';
}
function content(i){
 switch(i){
 case 0:return `<div class="copy"><p>Thank you for attending OFF AIR and being part of The Media Collective community.</p><p>We want to create welcoming, inclusive events that bring together diverse people and perspectives, encouraging open conversations, new ideas and connections.</p><p>Please take two minutes to complete this questionnaire and tell us what you would like to see at our future events.</p></div><div class="actions welcome-actions"><button type="submit" class="primary">Start questionnaire ${icon('right')}</button><span class="quiet">Approximately two minutes</span></div><h2 class="subhead">Two minutes. Three benefits.</h2>${benefitCards()}`;
 case 1:return `${question('overall','How would you rate your overall experience?',['Excellent','Very good','Good','Fair','Poor',unable],{required:true})}<div class="questions" data-attendee-only>${question('welcome','I felt welcome and included among a diverse range of people and perspectives.',agree,{required:true})}${question('safe','OFF AIR encouraged open and honest conversations.',agree,{required:true})}<div class="feedback-pair"><label class="question"><strong>Is there anything we could improve?</strong><span class="instruction" style="display:block">Optional</span><textarea class="response" name="feedback" placeholder="Your feedback…" rows="1" maxlength="1200"></textarea></label><label class="question"><strong>If you were telling a friend what it was like to attend OFF AIR, what would you say in one sentence?</strong><span class="instruction" style="display:block">Optional</span><textarea class="response" name="friendSummary" placeholder="Your one-sentence answer…" rows="1" maxlength="500"></textarea></label></div></div>`;
 case 2:return question('values','Which three things do you value most about Media Collective events?',values,{multiple:true,max:3});
 case 3:return question('topics','Which discussion topics would you most like us to explore?',topics,{multiple:true,max:3});
 case 4:return question('formats','Which event formats interest you?',formats,{multiple:true});
 case 5:return question('channels','How would you like to be kept informed about future events?',channels,{multiple:true})+question('roles','Would you be interested in getting more involved with The Media Collective?',roles,{multiple:true});
 case 6:return `<div class="contact"><label>Full name <span aria-hidden="true">*</span><input name="fullName" required placeholder="Full name" autocomplete="off" maxlength="160"></label><label>Email address <span aria-hidden="true">*</span><input name="email" type="email" required placeholder="Email address" autocomplete="email" maxlength="254" aria-describedby="registered-email-hint"></label></div><p class="quiet" id="registered-email-hint">Use the email address you registered with for OFF AIR.</p>
 <div class="privacy"><h2>${icon('lock')} Data usage &amp; privacy</h2><p>We use your responses to improve our events, understand audience interests and manage access to exclusive event content.</p><p>Your individual responses remain confidential. Anonymised, aggregated findings may be shared with event partners and sponsors.</p><p>For details about how we use, protect and retain your personal information, and your data protection rights, please read our <a href="/privacy-policy#event-questionnaires" target="_blank" rel="noopener noreferrer">Privacy Policy</a>. Please avoid sharing sensitive personal details in written feedback.</p>
 <label class="check"><input type="checkbox" name="ack" required><span>I acknowledge that I have read the privacy information. <strong>(Required)</strong></span></label>
 <label class="check"><input type="checkbox" name="marketing"><span>I would like to receive emails about future events, industry insights and community initiatives from The Media Collective. (Optional)</span></label>
 <p class="quiet">You can unsubscribe at any time. Access to exclusive event content is not conditional on marketing consent.</p></div><p class="quiet">We will email an access link to your registered address. Your pending feedback expires after 24 hours and is confirmed when you open the link.</p>`;
 case 7:return `<h2 class="subhead">Check your email.</h2><p class="quiet">If your email matches our attendee records, you will receive a personal link to confirm your feedback and access the recordings.</p><p class="quiet">No email received? Check your junk folder and make sure you used the address you registered with for OFF AIR. You can correct the address or resend the link without answering the questions again, as long as you keep this page open.</p><p class="copy">Your feedback will help shape our future events, discussions and experiences.</p><section class="end-panel"><h2 class="subhead">Your next OFF AIR</h2>${benefitCards([['Early access','Access to tickets before general release.'],['A guaranteed place','A guaranteed place when you register before the pre-release deadline.'],['Bring a guest','Bring a guest.']])}<p class="copy">Together, we're building a more connected, diverse and inclusive media industry community.</p><p class="copy">We look forward to seeing you again.</p></section><p class="copy">Bringing the media industry together.</p>`;
 }
}
function screen(i){
 const section=i>0&&i<7;
 const progress=Math.round((i-1)/6*100);
 const step=section?`<div class="progress"><div class="progress-info"><span>Section ${i} of 6</span><span>${i===6?'Final step':progress+'% complete'}</span></div><div class="rail" role="progressbar" aria-label="Questionnaire progress" aria-valuemin="0" aria-valuemax="6" aria-valuenow="${i-1}" style="--progress:${progress}%"><span></span></div></div>`:'';
 const actions=i===0?`<p class="quiet"><a href="/off-air-survey/content/" data-returning>Already completed the questionnaire? Access the recordings</a></p>`:i===7?`<div class="actions"><button type="button" data-correct class="primary">Correct email or resend link ${icon('right')}</button><button type="button" data-content class="secondary">Access recordings</button></div>`:`<div class="actions"><button type="button" data-back class="secondary">${icon('left')} Back</button><button type="submit" class="primary">${i===6?(correcting?'Send access link':'Complete questionnaire'):'Continue'} ${icon('right')}</button></div>`;
 return `<div class="page ${i===0?'welcome-page':''}"><header class="mast"><div class="shell"><div class="brands"><a class="site-logo" href="/" aria-label="The Media Collective home"><picture><source srcset="/uploads/optimised/header-logo-320.webp" type="image/webp"><img src="${logo}" alt="The Media Collective"></picture></a><svg class="off-air-logo" role="img" aria-label="OFF AIR" viewBox="24 60 439 200" width="439" height="200"><image href="${offAirLogo}" width="487" height="325"/></svg></div><div class="strap">Inspire. Connect. Thrive.</div></div></header>
 <div class="canvas"><main class="shell sheet"><div class="${i===0||i===7?'hero':''}">${step}<div class="intro ${i===0?'welcome':''}"><h1 tabindex="-1">${headings[i]}</h1>${subtitles[i]?'<p>'+subtitles[i]+'</p>':''}</div><form autocomplete="off"><div class="${i>0&&i<7?'questions':''}">${content(i)}</div>${actions}</form></div></main>
 <footer class="foot"><div class="shell"><strong>Inspire. Connect. Thrive.</strong><span>OFF AIR · Feedback questionnaire</span></div></footer></div></div>`;
}
function save(form){
 for(const input of form.querySelectorAll('input,textarea')){
  if(!input.name&&!input.id)continue;
  const key=input.id||input.name+(['radio','checkbox'].includes(input.type)?':'+input.value:'');
  answers[key]=['radio','checkbox'].includes(input.type)?input.checked:input.value;
 }
}
function refresh(form){
 const participant=form.querySelector('[data-attendee-only]');
 if(participant){
  const selected=form.querySelector('input[name="overall"]:checked');
  participant.hidden=selected?.value==='5';
  participant.querySelectorAll('input,textarea').forEach(input=>{input.disabled=participant.hidden;});
 }
 for(const fieldset of form.querySelectorAll('[data-question]')){
  const inputs=[...fieldset.querySelectorAll('.answers input')];
  const max=Number(fieldset.dataset.max);
  if(max){
   const count=inputs.filter(input=>input.checked).length;
   fieldset.querySelector('.counter').textContent=count+' of '+max+' selected';
   inputs.forEach(input=>{input.disabled=count>=max&&!input.checked;});
  }
  const other=fieldset.querySelector('.other');
  if(other)other.hidden=!inputs.at(-1).checked;
 }
}
function render(focus=false){
 app.innerHTML=screen(page);
 const form=app.querySelector('form');
 for(const input of form.querySelectorAll('input,textarea')){
  const toggle=['radio','checkbox'].includes(input.type);
  const key=input.id||input.name+(toggle?':'+input.value:'');
  if(key in answers){if(toggle)input.checked=answers[key];else input.value=answers[key];}
 }
 refresh(form);
 form.addEventListener('change',()=>refresh(form));
 form.addEventListener('submit',event=>{
  event.preventDefault();
  if(page>=7)return;
  save(form);
  if(page===1&&answers['overall:5']){
   const existing=form.querySelector('[data-unable-message]');if(!existing){const msg=document.createElement('p');msg.className='error';msg.dataset.unableMessage='true';msg.setAttribute('role','status');msg.textContent='This questionnaire currently saves responses from verified OFF AIR attendees. If you were unable to attend, please contact The Media Collective to share your feedback.';form.querySelector('.actions').before(msg);}
   return;
  }
  if(page===6){
   const selected=(id,items)=>items.map((_,i)=>i).filter(i=>answers[id+':'+i]===true);
   const ratings=(id)=>selected(id,agree)[0]??-1;
   const payload={fullName:String(answers.fullName||'').trim(),ack:answers['ack:on']===true,marketing:answers['marketing:on']===true,overall:ratings('overall'),welcome:ratings('welcome'),safe:ratings('safe'),feedback:String(answers.feedback||''),friendSummary:String(answers.friendSummary||''),values:selected('values',values),topics:selected('topics',topics),formats:selected('formats',formats),channels:selected('channels',channels),roles:selected('roles',roles),topicsOther:answers['topics:7']?String(answers['topics-other']||''):'',formatsOther:answers['formats:7']?String(answers['formats-other']||''):''};
   onComplete(payload,String(answers.email||'').trim());return;
  }
  page++;render(true);
 });
 form.querySelector('[data-back]')?.addEventListener('click',()=>{save(form);page--;render(true);});
 form.querySelector('[data-returning]')?.addEventListener('click',e=>{e.preventDefault();onReturning();});
 form.querySelector('[data-correct]')?.addEventListener('click',()=>{completed=false;correcting=true;page=6;render(true);app.querySelector('input[name="email"]').focus();});
 form.querySelector('[data-content]')?.addEventListener('click',()=>onContent());
 if(focus){window.scrollTo(0,0);app.querySelector('h1').focus({preventScroll:true});}
}

render();
// Answers remain only in the current page's in-memory form until it is closed or reset, allowing an address correction without collecting feedback twice.
return {complete(){if(completed)return;completed=true;page=7;render(true);},reset(){completed=false;correcting=false;for(const key of Object.keys(answers))delete answers[key];page=0;render(true);}};
}
