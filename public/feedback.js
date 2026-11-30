(function(){
 const form=document.getElementById('feedback-form'),button=form.querySelector('button[type=submit]'),status=document.getElementById('feedback-status'),config=window.CARD_COMPASS_CONFIG||{};
 const endpoint=config.feedbackApiUrl||'';
 button.disabled=false;
 if(!endpoint&&(config.feedbackMode||'formsubmit')==='formsubmit'){
  form.action='https://formsubmit.co/masumvali03@gmail.com';form.method='POST';
  button.textContent='Send feedback';
  document.getElementById('feedback-privacy').textContent='Your message and contact email are shared with FormSubmit and Shaik Masumvali so we can respond. Do not include card numbers, PINs, CVVs or OTPs. The provider opens a verification/confirmation page.';
  const subject=document.createElement('input');subject.type='hidden';subject.name='_subject';subject.value='Card Compass feedback';form.appendChild(subject);
  form.querySelector('[name=website]').name='_honey';
  return;
 }

 button.textContent=endpoint?'Send feedback':'Open email draft';
 document.getElementById('feedback-privacy').textContent=endpoint?'Your message and email are sent to Card Compass so Shaik Masumvali can respond. Do not include card numbers, PINs, CVVs or OTPs.':'This opens a draft in your email app addressed to Shaik Masumvali. Review it and press Send there. No form-processing service is used.';
 form.onsubmit=async e=>{
  e.preventDefault();
  if(!form.reportValidity())return;
  const data=Object.fromEntries(new FormData(form));
  if(!endpoint){
   const body='Name: '+(data.name||'')+'\nReply email: '+data.email+'\n\n'+data.message;
   location.href='mailto:masumvali03@gmail.com?subject='+encodeURIComponent('Card Compass: '+data.topic)+'&body='+encodeURIComponent(body);
   status.textContent='Email draft requested. Feedback is sent only after you press Send in your email app.';
   return;
  }
  button.disabled=true;status.textContent='Submitting…';
  try{
   if(!endpoint.startsWith('https://')&&!endpoint.startsWith('http://localhost:'))throw Error('Secure feedback endpoint required.');
   const response=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data),signal:AbortSignal.timeout(20000)});
   const result=await response.json();
   if(!response.ok)throw Error(result.error||'Submission failed.');
   status.textContent=result.status==='accepted_by_mail_server'?'Your feedback was submitted to the mail server. Thank you.':'Your feedback was received and queued for email delivery. Thank you.';
   form.reset();
  }catch(error){status.textContent='Could not confirm submission: '+error.message+' Your message is still in the form. You can also email masumvali03@gmail.com.';}
  finally{button.disabled=false;}
 };
})();