// Optional email-link authentication. Local-only mode works without configuration.
(async function(){
 const config=window.CARD_COMPASS_CONFIG||{},el=id=>document.getElementById(id),app=window.CardCompassApp;
 const status=text=>{el('account-status').textContent=text;};
 let client,user=null,epoch=0,ready=false,pending=null,saving=null;
 function lock(value){['wallet','form','country','home','more','explore','benefits','india-directory'].forEach(id=>{if(el(id))el(id).inert=value;});}
 function signedIn(value){el('signed-out').classList.toggle('hidden',value);el('signed-in').classList.toggle('hidden',!value);}
 async function flush(){
  if(saving)return saving;
  saving=(async()=>{while(pending){const job=pending;pending=null;if(!ready||user?.id!==job.userId)continue;
    const {error}=await client.from('wallet_profiles').upsert({user_id:job.userId,settings:job.state,updated_at:new Date().toISOString()});
    if(user?.id!==job.userId)continue;
    status(error?'Cloud save failed. Your browser copy is saved; use Retry sync.':'Wallet saved to your account.');
  }})().catch(()=>status('Cloud save failed. Your browser copy is saved; use Retry sync.')).finally(()=>{saving=null;});
  return saving;
 }
 async function useSession(session,force=false){
  const next=session?.user||null;
  if(!force&&next?.id===user?.id)return;
  const guestState=!user&&next?app.getState():null;
  const request=++epoch;ready=false;pending=null;user=next;signedIn(!!user);
  app.setProfile(user?.id||'guest');el('account-email-label').textContent=user?.email||'';
  if(!user){lock(false);status('Signed out. Your guest wallet stays on this browser.');return;}
  lock(true);status('Loading your saved wallet…');
  try{
   const {data,error}=await client.from('wallet_profiles').select('settings').eq('user_id',user.id).maybeSingle();
   if(request!==epoch)return;
   if(error)throw error;
   if(data)app.setProfile(user.id,data.settings);
   else if(guestState)app.setProfile(user.id,guestState);
   ready=true;
   if(!data){pending={userId:user.id,state:app.getState()};await flush();}
   else status('Your saved wallet is ready.');
  }catch{if(request===epoch)status('Could not load your cloud wallet. Local copy shown; press Reload cloud before syncing.');}
  finally{if(request===epoch)lock(false);}
 }
 if(!config.supabaseUrl||!config.supabasePublishableKey){
  el('login-form').classList.add('hidden');status('Local mode: your wallet is saved on this browser. Login becomes available after the project owner configures Supabase.');return;
 }
 try{
  if(!/^https:\/\//.test(config.supabaseUrl))throw Error('Use an HTTPS Supabase URL.');
  const {createClient}=await import('https://esm.sh/@supabase/supabase-js@2');
  client=createClient(config.supabaseUrl,config.supabasePublishableKey);
  client.auth.onAuthStateChange((_event,session)=>setTimeout(()=>useSession(session),0));
  const {data,error}=await client.auth.getSession();if(error)throw error;await useSession(data.session,true);
 }catch{status('Login could not initialize. Check the Supabase setup and your connection.');el('login-submit').disabled=true;return;}
 el('login-submit').disabled=false;
 el('login-form').onsubmit=async e=>{
  e.preventDefault();const button=el('login-submit');button.disabled=true;status('Sending your sign-in link…');
  try{const {error}=await client.auth.signInWithOtp({email:el('login-email').value.trim(),options:{emailRedirectTo:location.origin+location.pathname,shouldCreateUser:true}});
   status(error?'Could not send link. Email login currently supports project team members only; other addresses need the owner to configure an email sender.':'Check your inbox for a sign-in link, then open it on this device.');
  }catch{status('Could not send link. Check your connection and try again.');}finally{button.disabled=false;}
 };
 el('sign-out').onclick=async()=>{await flush();const {error}=await client.auth.signOut();if(error){status('Sign-out failed. Please retry.');return;}await useSession(null,true);};
 el('reload-cloud').onclick=()=>useSession({user},true);
 el('sync-now').onclick=()=>{if(!ready){status('Reload your cloud wallet before syncing.');return;}pending={userId:user.id,state:app.getState()};flush();};
 window.addEventListener('compass:change',e=>{if(user&&ready){pending={userId:user.id,state:e.detail};flush();}});
})();
