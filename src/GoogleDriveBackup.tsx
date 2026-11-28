import { useEffect, useState, type Dispatch, type SetStateAction } from 'react';
import { restoreAppBackup } from './app-backup';
import { listDriveBackups, downloadDriveBackup, type DriveBackup } from './drive-backup';
import { backupToDrive, forgetDriveToken, loadGoogle, requestDriveToken } from './drive-auth';
import type { Plan } from './plan-model';
import type { Task } from './task-model';

type Props={plans:Plan[];setPlans:Dispatch<SetStateAction<Plan[]>>;setTasks:Dispatch<SetStateAction<Task[]>>};
export default function GoogleDriveBackup({plans,setPlans,setTasks}:Props){
 const [token,setToken]=useState('');const [backups,setBackups]=useState<DriveBackup[]|null>(null);const [busy,setBusy]=useState(false);const [message,setMessage]=useState('');
 useEffect(()=>{void loadGoogle().catch(()=>undefined)},[]);
 async function connect(){
  setBusy(true);setMessage('');setBackups(null);
  try{const value=await requestDriveToken();setToken(value);setBackups(await listDriveBackups(value));setMessage('تم الاتصال. يمكنك حفظ نسخة أو اختيار نسخة لاستعادتها.');}
  catch(error){forgetDriveToken();setMessage(error instanceof Error?error.message:'تعذر الاتصال بحساب Google.');}
  finally{setBusy(false)}
 }
 async function upload(){if(!token)return;setBusy(true);setMessage('');try{await backupToDrive(plans);try{setBackups(await listDriveBackups(token));setMessage('حُفظت نسخة جديدة في Google Drive.');}catch{setBackups(null);setMessage('حُفظت النسخة، لكن تعذر تحديث قائمة النسخ. أعد الاتصال لعرضها.');}}catch(error){setMessage(error instanceof Error?error.message:'تعذر حفظ النسخة.');}finally{setBusy(false)}}
 async function restore(item:DriveBackup){
  if(!token||!window.confirm('ستستبدل النسخة المختارة بيانات هذا المتصفح وشواهده. نزّل نسخة محلية أولًا إذا كانت لديك تغييرات مهمة. هل تتابع؟'))return;
  setBusy(true);setMessage('');try{const file=await downloadDriveBackup(token,item);const restored=await restoreAppBackup(file);setTasks(restored.tasks);setPlans(restored.plans);setMessage('استُعيدت النسخة المختارة. أعد فتح الأقسام للاطلاع على البيانات.');}catch(error){setMessage(error instanceof Error?error.message:'تعذرت استعادة النسخة.');}finally{setBusy(false)}
 }
 return <details className="drive-backup"><summary>نسخ Google Drive</summary>
  <p>احفظ نسخة كاملة في مساحة التطبيق الخاصة بحسابك في Google، ثم استعدها من أي جهاز آخر بالاتصال بالحساب نفسه. بعد الربط يذكّرك موجز اليوم كل أسبوع ويحفظ النسخة بضغطة واحدة.</p>
  <button type="button" onClick={()=>void connect()} disabled={busy}>{busy?'جارٍ التنفيذ…':token?'إعادة الاتصال بـ Google':'الاتصال بـ Google'}</button>
  {token&&<><button type="button" disabled={busy} onClick={()=>void upload()}>حفظ نسخة جديدة على Google Drive</button><p>النسخ المحفوظة في مساحة التطبيق:</p>{backups===null?<p>لم تُحمّل قائمة النسخ.</p>:backups.length?<ul>{backups.map(item=><li key={item.id}><span dir="ltr">{item.modifiedTime.slice(0,10)} {item.modifiedTime.slice(11,16)} UTC</span> <button type="button" disabled={busy} onClick={()=>void restore(item)}>استعادة هذه النسخة</button></li>)}</ul>:<p>لا توجد نسخ محفوظة لهذا التطبيق في الحساب المتصل.</p>}</>}
  <small>تُحفظ كل عملية كنسخة جديدة، ولا تُدمج التغييرات بين الأجهزة تلقائيًا.</small>
  {message&&<p role="status">{message}</p>}
 </details>;
}
