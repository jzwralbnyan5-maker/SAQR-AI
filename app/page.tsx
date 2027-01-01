'use client';

import { useState } from 'react';

export default function Home() {
  const [tasks, setTasks] = useState<string[]>(['تجهيز مركز قيادة صقر', 'ربط المشروع بمستودع GitHub', 'بناء أساس المحادثة والذاكرة']);
  const [task, setTask] = useState('');
  const [notes, setNotes] = useState('');
  const [listening, setListening] = useState(false);
  const [speech, setSpeech] = useState('');

  function addTask(e: React.FormEvent) {
    e.preventDefault();
    if (!task.trim()) return;
    setTasks((old) => [...old, task.trim()]); setTask('');
  }
  function speak() {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const utterance = new SpeechSynthesisUtterance(speech || 'أهلاً، أنا صقر.');
    utterance.lang = 'ar-SA'; window.speechSynthesis.cancel(); window.speechSynthesis.speak(utterance);
  }
  function listen() {
    const w = window as any;
    const Recognition = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!Recognition) { alert('التعرف على الصوت غير مدعوم في هذا المتصفح.'); return; }
    const recognition = new Recognition(); recognition.lang = 'ar-SA'; recognition.interimResults = false;
    recognition.onstart = () => setListening(true); recognition.onend = () => setListening(false);
    recognition.onresult = (event: any) => setSpeech(event.results[0][0].transcript); recognition.start();
  }

  return <main className="shell">
    <header className="top"><div><div className="eyebrow">SAQR PERSONAL INTELLIGENCE</div><h1>صقر <span>AI</span></h1><p>صقر واحد، عقل شامل، وإنت صاحب القرار.</p></div><div className="status"><i /> وضع محلي تجريبي</div></header>
    <section className="hero"><div><div className="eyebrow">COMMAND CENTER</div><h2>أهلاً بك في مركز قيادة صقر</h2><p>مساحة واحدة لتنظيم أهدافك ومشاريعك وملاحظاتك. سنبني القدرات تدريجياً مع الحفاظ على تحكمك الكامل.</p></div><div className="orb">ص</div></section>
    <section className="grid">
      <article className="panel"><div className="panelhead"><h3>المهام والأهداف</h3><span>{tasks.length} مهام</span></div><form onSubmit={addTask} className="taskform"><input value={task} onChange={e=>setTask(e.target.value)} placeholder="أضف مهمة جديدة..."/><button>إضافة</button></form><ul>{tasks.map((t,i)=><li key={i}><span className="dot"/>{t}<button className="remove" onClick={()=>setTasks(old=>old.filter((_,n)=>n!==i))}>×</button></li>)}</ul></article>
      <article className="panel"><div className="panelhead"><h3>ملاحظات صقر</h3><span>محلياً في الصفحة</span></div><textarea value={notes} onChange={e=>setNotes(e.target.value)} placeholder="اكتب ملاحظاتك أو أفكارك هنا..."/><p className="hint">هذه النسخة لا تحفظ الملاحظات بعد تحديث الصفحة.</p></article>
      <article className="panel"><div className="panelhead"><h3>الصوت المحلي</h3><span>حسب دعم المتصفح</span></div><textarea value={speech} onChange={e=>setSpeech(e.target.value)} placeholder="اكتب ما تريد أن ينطقه صقر أو استخدم الميكروفون..."/><div className="actions"><button onClick={listen}>{listening?'جارٍ الاستماع...':'🎙️ تحدث'}</button><button className="secondary" onClick={speak}>🔊 استمع</button></div><p className="hint">الصوت يستخدم إمكانات الجهاز والمتصفح فقط، ولا يوجد استماع دائم.</p></article>
      <article className="panel"><div className="panelhead"><h3>حالة البناء</h3><span>المرحلة الأولى</span></div><div className="check"><b>✓</b><div><strong>المستودع مرتبط</strong><small>GitHub — SAQR-AI</small></div></div><div className="check"><b>○</b><div><strong>واجهة القيادة الأساسية</strong><small>قيد التأسيس</small></div></div><div className="check"><b>○</b><div><strong>ربط الذكاء الاصطناعي</strong><small>لم يتم ربط نموذج محادثة بعد</small></div></div><div className="check"><b>○</b><div><strong>قاعدة بيانات آمنة</strong><small>لم يتم إعدادها بعد</small></div></div></article>
    </section>
    <footer>SAQR AI · الخصوصية أولاً · لا ينفذ صقر أي إجراء خارجي دون موافقتك الصريحة.</footer>
  </main>;
}
