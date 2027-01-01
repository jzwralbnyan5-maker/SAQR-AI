'use client';

import { useEffect, useRef, useState } from 'react';

type Task = { id: string; text: string; done: boolean };
type ChatMessage = { role: 'user' | 'assistant'; content: string };
const starterTasks: Task[] = [
  { id: 'command-center', text: 'تجهيز مركز قيادة صقر', done: false },
  { id: 'github', text: 'ربط المشروع بمستودع GitHub', done: true },
  { id: 'memory', text: 'بناء أساس المحادثة والذاكرة', done: false },
];
const MODEL_ID = 'Qwen2.5-0.5B-Instruct-q4f16_1-MLC';
const SYSTEM_PROMPT = 'أنت صقر، مساعد شخصي عربي عملي وواضح. شعارك: صقر واحد، عقل شامل، وإنت صاحب القرار. أجب بالعربية ما لم يطلب المستخدم غير ذلك. كن صريحاً بشأن حدود معرفتك ولا تختلق معلومات أو مصادر. لا تدّع تنفيذ أفعال خارجية. لا تتخذ قرارات مهمة نيابة عن المستخدم ولا ترسل رسائل أو تنفذ معاملات أو حجوزات أو مشتريات دون موافقة صريحة. هذا نموذج محلي صغير وقد تكون قدراته محدودة.';

export default function Home() {
  const [tasks, setTasks] = useState<Task[]>(starterTasks);
  const [task, setTask] = useState('');
  const [notes, setNotes] = useState('');
  const [listening, setListening] = useState(false);
  const [speech, setSpeech] = useState('');
  const [saved, setSaved] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [modelStatus, setModelStatus] = useState<'idle' | 'loading' | 'ready' | 'error'>('idle');
  const [modelProgress, setModelProgress] = useState('');
  const [chatBusy, setChatBusy] = useState(false);
  const [webGpu, setWebGpu] = useState<boolean | null>(null);
  const engineRef = useRef<any>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setWebGpu(Boolean((navigator as any).gpu));
    try {
      const storedTasks = localStorage.getItem('saqr.tasks');
      const storedNotes = localStorage.getItem('saqr.notes');
      const storedChat = localStorage.getItem('saqr.chat');
      if (storedTasks) {
        const parsed = JSON.parse(storedTasks);
        if (Array.isArray(parsed)) setTasks(parsed.filter((item): item is Task =>
          item && typeof item.id === 'string' && typeof item.text === 'string' && typeof item.done === 'boolean'
        ));
      }
      if (storedNotes !== null) setNotes(storedNotes);
      if (storedChat) {
        const parsed = JSON.parse(storedChat);
        if (Array.isArray(parsed)) setMessages(parsed.filter((m): m is ChatMessage =>
          m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string'
        ));
      }
    } catch { /* Keep safe in-memory defaults if local storage is unavailable. */ }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem('saqr.tasks', JSON.stringify(tasks));
      localStorage.setItem('saqr.notes', notes);
      localStorage.setItem('saqr.chat', JSON.stringify(messages));
      setSaved(true);
      const timeout = window.setTimeout(() => setSaved(false), 1600);
      return () => window.clearTimeout(timeout);
    } catch { setSaved(false); }
  }, [tasks, notes, messages, hydrated]);

  useEffect(() => { chatEndRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages]);

  async function loadModel() {
    if (engineRef.current || modelStatus === 'loading') return;
    if (!(navigator as any).gpu) {
      setModelStatus('error');
      setModelProgress('هذا المتصفح لا يعلن دعم WebGPU. جرّب Chrome محدّثاً أو جهازاً يدعم WebGPU.');
      return;
    }
    setModelStatus('loading');
    setModelProgress('جارٍ تجهيز محرك الذكاء الاصطناعي المحلي...');
    try {
      const webllm = await import('@mlc-ai/web-llm');
      const engine = await webllm.CreateMLCEngine(MODEL_ID, {
        initProgressCallback: (report: any) => setModelProgress(report.text || 'جارٍ تنزيل وتجهيز النموذج...')
      });
      engineRef.current = engine;
      setModelStatus('ready');
      setModelProgress('النموذج جاهز. المحادثة تعمل محلياً على جهازك.');
    } catch (error) {
      setModelStatus('error');
      setModelProgress(error instanceof Error ? error.message : 'تعذر تشغيل النموذج على هذا الجهاز.');
    }
  }

  async function sendMessage(e: React.FormEvent) {
    e.preventDefault();
    const prompt = chatInput.trim();
    if (!prompt || !engineRef.current || chatBusy) return;
    const nextMessages: ChatMessage[] = [...messages, { role: 'user', content: prompt }, { role: 'assistant', content: '' }];
    setMessages(nextMessages);
    setChatInput('');
    setChatBusy(true);
    try {
      const history = nextMessages.slice(0, -1).slice(-12).map((m) => ({ role: m.role, content: m.content }));
      const stream = await engineRef.current.chat.completions.create({
        messages: [{ role: 'system', content: SYSTEM_PROMPT }, ...history],
        temperature: 0.7,
        max_tokens: 512,
        stream: true,
      });
      let answer = '';
      for await (const chunk of stream) {
        answer += chunk.choices?.[0]?.delta?.content || '';
        setMessages((old) => old.map((m, i) => i === old.length - 1 ? { ...m, content: answer } : m));
      }
    } catch (error) {
      const reason = error instanceof Error ? error.message : 'حدث خطأ غير معروف.';
      if (/disposed|device lost|device was lost|gpu device/i.test(reason)) {
        engineRef.current = null;
        setModelStatus('error');
        setModelProgress('انقطع محرك WebGPU أثناء المحادثة. أعد تجهيز صقر محلياً ثم حاول مرة أخرى. لن تحتاج إلى مفتاح API.');
      }
      setMessages((old) => old.map((m, i) => i === old.length - 1 ? { ...m, content: 'تعذر إكمال الرد: ' + reason } : m));
    } finally { setChatBusy(false); }
  }

  function addTask(e: React.FormEvent) {
    e.preventDefault();
    if (!task.trim()) return;
    setTasks((old) => [...old, { id: crypto.randomUUID(), text: task.trim(), done: false }]);
    setTask('');
  }
  function speak() {
    if (!('speechSynthesis' in window)) { alert('النطق الصوتي غير مدعوم في هذا المتصفح.'); return; }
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
    <section className="hero"><div><div className="eyebrow">COMMAND CENTER</div><h2>أهلاً بك في مركز قيادة صقر</h2><p>مساحة واحدة لتنظيم أهدافك ومشاريعك وملاحظاتك. بيانات هذه المرحلة تُحفظ على جهازك فقط.</p></div><div className="orb">ص</div></section>
    <section className="panel chat-panel">
      <div className="panelhead"><h3>محادثة صقر الذكية</h3><span>{modelStatus === 'ready' ? 'يعمل محلياً' : 'يتطلب تجهيز النموذج'}</span></div>
      <div className="model-setup">
        <div><strong>{modelStatus === 'ready' ? 'صقر جاهز للمحادثة' : 'تشغيل نموذج الذكاء الاصطناعي على جهازك'}</strong><p className="hint">تنزيل أولي للنموذج (قد يكون حجمه مئات الميجابايت). لا يحتاج مفتاح API أو اشتراكاً مدفوعاً، وتتم المعالجة داخل المتصفح.</p></div>
        {modelStatus !== 'ready' && <button onClick={loadModel} disabled={modelStatus === 'loading'}>{modelStatus === 'loading' ? 'جارٍ التجهيز...' : modelStatus === 'error' ? 'إعادة تجهيز صقر محلياً' : 'تجهيز صقر محلياً'}</button>}
      </div>
      {modelProgress && <p className="model-progress" role="status">{modelProgress}</p>}
      {webGpu === false && <p className="warning">المتصفح الحالي لا يدعم WebGPU حسب فحص المتصفح؛ لن تعمل المحادثة المحلية هنا.</p>}
      <div className="chat-log" aria-live="polite">
        {messages.length === 0 && <div className="empty-chat">ابدأ بتجهيز النموذج، ثم اسأل صقر. المحادثة محفوظة محلياً على هذا الجهاز.</div>}
        {messages.map((m, i) => <div key={i} className={'bubble ' + m.role}><b>{m.role === 'user' ? 'أنت' : 'صقر'}</b><p>{m.content || (chatBusy && i === messages.length - 1 ? 'يفكر...' : '')}</p></div>)}
        <div ref={chatEndRef} />
      </div>
      <form className="chat-form" onSubmit={sendMessage}><textarea value={chatInput} onChange={e => setChatInput(e.target.value)} placeholder="اكتب رسالتك إلى صقر..." disabled={modelStatus !== 'ready' || chatBusy} rows={2}/><button type="submit" disabled={modelStatus !== 'ready' || chatBusy || !chatInput.trim()}>إرسال</button></form>
      <p className="hint">مهم: النموذج المحلي صغير وقد تكون إجاباته محدودة، ولا يتصل بالإنترنت للبحث عن معلومات حديثة.</p>
    </section>
    <section className="grid">
      <article className="panel"><div className="panelhead"><h3>المهام والأهداف</h3><span>{completed} من {tasks.length} مكتملة</span></div><form onSubmit={addTask} className="taskform"><input value={task} onChange={e=>setTask(e.target.value)} placeholder="أضف مهمة جديدة..."/><button type="submit">إضافة</button></form><ul>{tasks.map((item)=><li key={item.id}><input aria-label={'إنجاز: ' + item.text} type="checkbox" checked={item.done} onChange={() => setTasks(old=>old.map(t=>t.id===item.id?{...t,done:!t.done}:t))}/><span className={item.done ? 'task-done' : ''}>{item.text}</span><button className="remove" aria-label={'حذف: ' + item.text} onClick={()=>setTasks(old=>old.filter(t=>t.id!==item.id))}>×</button></li>)}</ul><p className="hint">{saved ? 'تم الحفظ على هذا الجهاز.' : 'تُحفظ المهام تلقائياً على هذا الجهاز.'}</p></article>
      <article className="panel"><div className="panelhead"><h3>ملاحظات صقر</h3><span>حفظ تلقائي محلي</span></div><textarea value={notes} onChange={e=>setNotes(e.target.value)} placeholder="اكتب ملاحظاتك أو أفكارك هنا..."/><p className="hint">الملاحظات محفوظة محلياً في متصفح هذا الجهاز، ولا تتم مزامنتها مع أجهزة أخرى.</p></article>
      <article className="panel"><div className="panelhead"><h3>الصوت المحلي</h3><span>حسب دعم المتصفح</span></div><textarea value={speech} onChange={e=>setSpeech(e.target.value)} placeholder="اكتب ما تريد أن ينطقه صقر أو استخدم الميكروفون..."/><div className="actions"><button onClick={listen} disabled={listening}>{listening?'جارٍ الاستماع...':'🎙️ تحدث'}</button><button className="secondary" onClick={speak}>🔊 استمع</button></div><p className="hint">الميكروفون يعمل عند الضغط على زر التحدث فقط. لا يوجد استماع دائم أو إرسال تلقائي للصوت.</p></article>
      <article className="panel"><div className="panelhead"><h3>حالة البناء</h3><span>المرحلة الحالية</span></div><div className="check"><b>✓</b><div><strong>المستودع مرتبط</strong><small>GitHub — SAQR-AI</small></div></div><div className="check"><b>✓</b><div><strong>واجهة القيادة الأساسية</strong><small>تم نشر الواجهة الأولية</small></div></div><div className="check"><b>{modelStatus === 'ready' ? '✓' : '○'}</b><div><strong>نموذج محادثة محلي</strong><small>{modelStatus === 'ready' ? 'جاهز على هذا الجهاز' : 'يتطلب WebGPU وتجهيز النموذج'}</small></div></div><div className="check"><b>○</b><div><strong>قاعدة بيانات ومزامنة</strong><small>الحفظ الحالي محلي على الجهاز فقط</small></div></div></article>
    </section>
    <footer>SAQR AI · الخصوصية أولاً · لا ينفذ صقر أي إجراء خارجي دون موافقتك الصريحة.</footer>
  </main>;
}
