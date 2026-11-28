import { test, expect } from '@playwright/test';

test('النسخ السحابي يتطلب اتصالًا وينشئ نسخة جديدة دون استعادة تلقائية', async ({page}) => {
 await page.addInitScript(() => {
  Object.defineProperty(window,'google',{value:{accounts:{oauth2:{initTokenClient:({callback}:{callback:(value:{access_token:string})=>void})=>({requestAccessToken:()=>callback({access_token:'test-token'})})}}},configurable:true});
 });
 let uploads=0;
 await page.route('https://www.googleapis.com/**',async route=>{
  const request=route.request();
  if(request.method()==='POST') { uploads++; await route.fulfill({status:200,json:{id:'snapshot'}}); }
  else await route.fulfill({status:200,json:{files:uploads?[{id:'snapshot',name:'nabd-backup-test.json',modifiedTime:'2026-11-21T12:00:00Z'}]:[]}});
 });
 await page.goto('/');
 const backup=page.locator('.app-backup-tools');await backup.locator('summary').first().click();
 const drive=page.locator('.drive-backup');await drive.locator('summary').click();
 await drive.getByRole('button',{name:'الاتصال بـ Google',exact:true}).click();
 await expect(drive.getByRole('status')).toContainText('تم الاتصال');
 await drive.getByRole('button',{name:'حفظ نسخة جديدة على Google Drive'}).click();
 await expect(drive.getByRole('status')).toContainText('حُفظت نسخة جديدة');
 await expect(drive.getByRole('button',{name:'استعادة هذه النسخة'})).toBeVisible();
 expect(uploads).toBe(1);
});

test('استعادة نسخة سحابية تجريبية تسترجع سجلًا محفوظًا بعد التأكيد', async ({page}) => {
 await page.addInitScript(() => {
  Object.defineProperty(window,'google',{value:{accounts:{oauth2:{initTokenClient:({callback}:{callback:(v:{access_token:string})=>void})=>({requestAccessToken:()=>callback({access_token:'test-token'})})}}},configurable:true});
  if(!sessionStorage.getItem('drive-seeded')) {
   sessionStorage.setItem('drive-seeded','1');
   localStorage.setItem('nabd-al-injaz:tasks:v1',JSON.stringify([{id:'cloud-task',title:'مهمة محفوظة',dueDate:'',priority:'عادية',done:false,createdAt:'2026-01-01T00:00:00Z',category:'أخرى',assignedTo:'',progress:'لم تبدأ',notes:''}]));
  }
 });
 let snapshot='';
 await page.route('https://www.googleapis.com/**',async route=>{
  const request=route.request();const url=request.url();
  if(request.method()==='POST') {
   const text=request.postData()||'';const marker='Content-Type: application/json\r\n\r\n';const begin=text.indexOf(marker)+marker.length;const end=text.lastIndexOf('\r\n--');snapshot=text.slice(begin,end);
   await route.fulfill({status:200,json:{id:'snapshot'}});
  } else if(url.includes('alt=media')) await route.fulfill({status:200,contentType:'application/json',body:snapshot});
  else await route.fulfill({status:200,json:{files:snapshot?[{id:'snapshot',name:'nabd-backup-test.json',modifiedTime:'2026-11-21T12:00:00Z',size:String(snapshot.length)}]:[]}});
 });
 await page.goto('/');let drive=page.locator('.drive-backup');await drive.locator('summary').click();
await drive.getByRole('button',{name:'الاتصال بـ Google',exact:true}).click();
 await drive.getByRole('button',{name:'حفظ نسخة جديدة على Google Drive'}).click();await expect(drive.getByRole('status')).toContainText('حُفظت نسخة جديدة');
 await page.evaluate(()=>localStorage.setItem('nabd-al-injaz:tasks:v1','[]'));await page.reload();drive=page.locator('.drive-backup');await drive.locator('summary').click();await drive.getByRole('button',{name:'الاتصال بـ Google',exact:true}).click();
 await expect(drive.getByRole('button',{name:'استعادة هذه النسخة'})).toBeVisible();page.once('dialog',dialog=>dialog.accept());await drive.getByRole('button',{name:'استعادة هذه النسخة'}).click();
 await expect(drive.getByRole('status')).toContainText('استُعيدت النسخة المختارة');
 await expect.poll(async()=>page.evaluate(()=>localStorage.getItem('nabd-al-injaz:tasks:v1'))).toContain('مهمة محفوظة');
});

test('الاتصال يستخدم معرّف التطبيق الثابت دون إدخال يدوي', async ({page}) => {
 await page.addInitScript(() => {
  Object.defineProperty(window,'google',{value:{accounts:{oauth2:{initTokenClient:({client_id,callback}:{client_id:string;callback:(v:{access_token:string})=>void})=>({requestAccessToken:(o:{prompt?:string})=>{(window as unknown as {seen:string[]}).seen=[...((window as unknown as {seen?:string[]}).seen??[]),client_id+'|'+(o?.prompt??'')];callback({access_token:'t'})}})}}},configurable:true});
 });
 await page.route('https://www.googleapis.com/**',route=>route.fulfill({status:200,json:{files:[]}}));
 await page.goto('/');
 await page.locator('.app-backup-tools').locator('summary').first().click();
 const drive=page.locator('.drive-backup');await drive.locator('summary').click();
 await expect(drive.getByRole('textbox')).toHaveCount(0);
 await drive.getByRole('button',{name:'الاتصال بـ Google',exact:true}).click();
 await expect(drive.getByRole('status')).toContainText('تم الاتصال');
 const seen=await page.evaluate(()=>(window as unknown as {seen:string[]}).seen);
 expect(seen).toEqual(['292284163143-9kah7op1ltvuno3rb0ptshdohp3qcgfn.apps.googleusercontent.com|consent']);
 expect(await page.evaluate(()=>localStorage.getItem('nabd-al-injaz:ui:drive-linked'))).toBe('1');
});

test('موجز اليوم يحفظ على Drive بضغطة واحدة عند حلول موعد النسخة', async ({page}) => {
 await page.addInitScript(() => {
  Object.defineProperty(window,'google',{value:{accounts:{oauth2:{initTokenClient:({callback}:{callback:(v:{access_token:string})=>void})=>({requestAccessToken:(o:{prompt?:string})=>{(window as unknown as {prompt:string}).prompt=o?.prompt??'';callback({access_token:'t'})}})}}},configurable:true});
  localStorage.setItem('nabd-al-injaz:ui:drive-linked','1');
  localStorage.setItem('nabd-al-injaz:ui:last-backup','2020-01-01T00:00:00Z');
  localStorage.setItem('nabd-al-injaz:tasks:v1',JSON.stringify([{id:'a',title:'مهمة',dueDate:'',priority:'عادية',done:false,createdAt:'2026-01-01T00:00:00Z',category:'أخرى',assignedTo:'',progress:'لم تبدأ',notes:''}]));
 });
 let uploads=0;
 await page.route('https://www.googleapis.com/**',async route=>{uploads++;await route.fulfill({status:200,json:{id:'x'}});});
 await page.goto('/');
 const brief=page.getByRole('region',{name:'موجز اليوم'});
 await brief.getByRole('button',{name:'احفظ على Drive الآن'}).click();
 await expect(brief.getByText('حُفظت نسخة على Google Drive.')).toBeVisible();
 expect(uploads).toBe(1);
 expect(await page.evaluate(()=>(window as unknown as {prompt:string}).prompt)).toBe('');
 await expect(brief.getByRole('button',{name:'احفظ على Drive الآن'})).toHaveCount(0);
});
