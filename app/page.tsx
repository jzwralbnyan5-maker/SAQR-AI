'use client';

import { useEffect, useState } from 'react';

type Task = { id: string; text: string; done: boolean };
const starterTasks: Task[] = [
  { id: 'command-center', text: 'تجهيز مركز قيادة صقر', done: false },
  { id: 'github', text: 'ربط المشروع بمستودع GitHub', done: true },
  { id: 'memory', text: 'بناء أساس المحادثة والذاكرة', done: false },
];

export default function Home() {
  const [tasks, setTasks] = useState<Task[]>(starterTasks);
  const [task, setTask] = useState('');
  const [notes, setNotes] = useState('');
  const [listening, setListening] = useState(false);
  const [speech, setSpeech] = useState('');
  const [saved, setSaved] = useState(false);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const storedTasks = localStorage.getItem('saqr.tasks');
      const storedNotes = localStorage.getItem('saqr.notes');
      if (storedTasks) {
        const parsed = JSON.parse(storedTasks);
        if (Array.isArray(parsed)) setTasks(parsed.filter((item): item is Task =>
          item && typeof item.id === 'string' && typeof item.text === 'string' && typeof item.done === 'boolean'
        ));
      }
      if (storedNotes !== null) setNotes(storedNotes);
    } catch {
      // Keep the in-memory defaults if local storage is unavailable or corrupted.
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem('saqr.tasks', JSON.stringify(tasks));
      localStorage.setItem('saqr.notes', notes);
      setSaved(true);
      const timeout = window.setTimeout(() => setSaved(false), 1600);
      return () => window.clearTimeout(timeout);
    } catch {
      setSaved(false);
    }
  }, [tasks, notes, hydrated]);

  function addTask(e: React.FormEvent) {
    e.preventDefault();
    if (!task.trim()) return;
    setTasks((old) => [...old, { id: crypto.randomUUID(), text: task.trim(), done: false }]);
    setTask('');
  }
  function speak() {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      alert('النطق الصوتي غير مدعوم في هذا المتصفح.');
      return;
    }
    const utterance = new SpeechSynthesisUtterance(speech || 'أهلاً، أنا صقر.');
    utterance.lang = 'ar-SA';
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(utterance);
  }
  function listen() {
    const w = window as Window & { SpeechRecognition?: new () => any; webkitSpeechRecognition?: new () => any };
    const Recognition = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!Recognition) { alert('التعرف على الصوت غير مدعوم في هذا المتصفح.'); return; }
    const recognition = new Recognition();
    recognition.lang = 'ar-SA';
    recognition.interimResults = false;
    recognition.onstart = () => setListening(true);
    recognition.onend = () => setListening(false);
    recognition.onerror = () => setListening(false);
    recognition.onresult = (event: any) => setSpeech(event.results[0][0].transcript);
    recognition.start();
  }

  const completed = tasks.filter((item) => item.done).length;

  return <main className="shell">
    <header className="top"><div><div className="eyebrow">SAQR PERSONAL INTELLIGENCE</div><h1>صقر <span>AI</span></h1><p>صقر واحد، عقل شامل، وإنت صاحب القرار.</p></div><div className="status"><i /> {hydrated ? 'حفظ محلي مفعّل' : 'جارٍ التحميل'}</div></header>
    <section className="hero"><div><div className="eyebrow">COMMAND CENTER</div><h2>أهلاً بك في مركز قيادة صقر</h2><p>مساحة واحدة لتنظيم أهدافك ومشاريعك وملاحظاتك. بيانات هذه المرحلة تُحفظ على جهازك فقط، وسنضيف القدرات تدريجياً مع الحفاظ على تحكمك الكامل.</p></div><div className="orb">ص</div></section>
    <section className="grid">
      <article className="panel"><div className="panelhead"><h3>المهام والأهداف</h3><span>{completed} من {tasks.length} مكتملة</span></div><form onSubmit={addTask} className="taskform"><input value={task} onChange={e=>setTask(e.target.value)} placeholder="أضف مهمة جديدة..."/><button type="submit">إضافة</button></form><ul>{tasks.map((item)=><li key={item.id}><input aria-label={'إنجاز: ' + item.text} type="checkbox" checked={item.done} onChange={() => setTasks(old=>old.map(t=>t.id===item.id?{...t,done:!t.done}:t))}/><span className={item.done ? 'task-done' : ''}>{item.text}</span><button className="remove" aria-label={'حذف: ' + item.text} onClick={()=>setTasks(old=>old.filter(t=>t.id!==item.id))}>×</button></li>)}</ul><p className="hint">{saved ? 'تم الحفظ على هذا الجهاز.' : 'تُحفظ المهام تلقائياً على هذا الجهاز.'}</p></article>
      <article className="panel"><div className="panelhead"><h3>ملاحظات صقر</h3><span>حفظ تلقائي محلي</span></div><textarea value={notes} onChange={e=>setNotes(e.target.value)} placeholder="اكتب ملاحظاتك أو أفكارك هنا..."/><p className="hint">الملاحظات محفوظة محلياً في متصفح هذا الجهاز، ولا تتم مزامنتها مع أجهزة أخرى.</p></article>
      <article className="panel"><div className="panelhead"><h3>الصوت المحلي</h3><span>حسب دعم المتصفح</span></div><textarea value={speech} onChange={e=>setSpeech(e.target.value)} placeholder="اكتب ما تريد أن ينطقه صقر أو استخدم الميكروفون..."/><div className="actions"><button onClick={listen} disabled={listening}>{listening?'جارٍ الاستماع...':'🎙️ تحدث'}</button><button className="secondary" onClick={speak}>🔊 استمع</button></div><p className="hint">الميكروفون يعمل عند الضغط على زر التحدث فقط. لا يوجد استماع دائم أو إرسال تلقائي للصوت.</p></article>
      <article className="panel"><div className="panelhead"><h3>حالة البناء</h3><span>المرحلة الأولى</span></div><div className="check"><b>✓</b><div><strong>المستودع مرتبط</strong><small>GitHub — SAQR-AI</small></div></div><div className="check"><b>✓</b><div><strong>واجهة القيادة الأساسية</strong><small>تم نشر الواجهة الأولية</small></div></div><div className="check"><b>○</b><div><strong>ربط الذكاء الاصطناعي</strong><small>لم يتم ربط نموذج محادثة بعد</small></div></div><div className="check"><b>○</b><div><strong>قاعدة بيانات آمنة</strong><small>الحفظ الحالي محلي على الجهاز فقط</small></div></div></article>
    </section>
    <footer>SAQR AI · الخصوصية أولاً · لا ينفذ صقر أي إجراء خارجي دون موافقتك الصريحة.</footer>
  </main>;
}
