/* =========================
   عناصر أساسية
   ========================= */
const qaCard        = document.getElementById('qaCard');         // صندوق الأسئلة
const questionsEl   = document.getElementById('questions');      // الحاوية التي نحقن فيها الأسئلة
const requiredEl    = document.getElementById('summary');        // المربع الأصفر (المطلوب)
const miniSummaryEl = document.getElementById('miniSummary');    // المربع الأزرق (الخلاصة)

/* عناصر Drafts (قد لا تكون موجودة في الـHTML — لذلك كل الاستخدامات محمية) */
const draftsSidebar = document.getElementById('draftsSidebar');
const draftsToggle  = document.getElementById('draftsToggle');
const draftsSearch  = document.getElementById('draftsSearch');
const draftsListEl  = document.getElementById('draftsList');

/* أزرار الخلاصة */
const btnCopy = document.getElementById('copyMiniBtn');
const btnSave = document.getElementById('saveDraftBtn');
const btnEnd  = document.getElementById('endBtn');

/* حقل اسم المنتج من على OTA (جديد) */
const otaEl   = document.getElementById('otaProductName');


/* مفاتيح التخزين */
const DRAFTS_KEY = 'seoudi_drafts_v1';

/* =========================
   “بيانات الشكوى” أتلغت — نحتفظ فقط بالملاحظات + (اسم المنتج من OTA)
   ========================= */
const FIELDS = {
  otaName:   () => otaEl?.value?.trim() || '',
  otherNotes: () => document.getElementById('otherNotes')?.value?.trim() || '',
};

/* ======= Validation (تعطيل التحقق القديم للحقول المحذوفة) ======= */
function getMissingFields(){ return { missing:[], missingKeys:[] }; }
function markInvalidFields(){ /* لم يعد مطلوبًا */ }
function markInvalidEl(el, on=true){ if(el) el.classList.toggle('invalid', on); }

/* ======= Toast ======= */
let toastTimer=null;
function showToast(msg, type='error'){
  if(toastTimer){ clearTimeout(toastTimer); toastTimer=null; }
  document.querySelectorAll('.toast').forEach(t=>t.remove());
  const t = document.createElement('div');
  t.className = `toast ${type==='error'?'toast-error':'toast-success'}`;
  t.textContent = msg;
  t.setAttribute('role', type === 'error' ? 'alert' : 'status');
  document.body.appendChild(t);
  toastTimer = setTimeout(()=>{ t.remove(); }, 3200);
}

/* ======= Utilities ======= */
function show(el, on) { if(!el) return; el.style.display = on ? '' : 'none'; }
function clear(el) { if(!el) return; el.innerHTML = ''; }
function esc(s=''){ return s.replace(/[&<>"']/g, m=>({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[m])); }

/* ========== تنسيق خاص لسطر الاعتذار + ملاحظة المنتجات المبردة/المجمدة ========== */
(function injectApologyStyle(){
  try{
    const st = document.createElement('style');
    st.textContent = `
      .result-apology .apology-main{ font-weight:700; color:#0d47a1; }
      .note-cold { 
        background-color:#eaf3ff;
        color:#0d47a1;
        border:2px solid #0d47a1;
        border-radius:10px;
        padding:12px 14px;
        margin-top:12px;
        line-height:1.7;
      }
      /* نسخة العنوان العلوية قبل الأسئلة */
      .note-cold.note-top{ margin-bottom:12px; }
      .note-cold b { color:#0b3c91; }
      .replacement-explainer{
        background:#eff6ff;
        border:1px solid #bfdbfe;
        border-radius:14px;
        padding:14px;
        margin:12px 0;
        color:#1e3a8a;
        line-height:1.8;
        font-weight:700;
      }
      .replacement-explainer b{ color:#1d4ed8; }
    `;
    document.head.appendChild(st);
  }catch{}
})();

/* ========= ملحوظة المنتجات المبردة/المجمدة — تظهر تحت "المطلوب" فقط عند WT + Chef ========= */
function ensureColdNote(){
  try{
    if(!requiredEl) return;

    const hasChef = [...(requiredEl.querySelectorAll('.result')||[])]
      .some(el => /Chef|chef/.test((el.textContent||'').trim()));

    const shouldShow = (state.type === 'wt' && hasChef);

    const existing = requiredEl.querySelector('.note-cold');
    if (!shouldShow){
      if(existing) existing.remove();
      return;
    }

    if (existing){
      requiredEl.appendChild(existing);
      return;
    }

    const note = document.createElement('div');
    note.className = 'note-cold';
    note.innerHTML = `
      <b>ملحوظة هامة:</b><br>
      في حالة <b>المنتجات المبردة أو المجمدة</b>، يتم إبلاغ العميل بضرورة الاحتفاظ بالمنتج على حالته.<br>
      <b>لو المنتج مبرد</b>، يتم حفظه في <b>الثلاجة</b>، ولو المنتج <b>مجمد</b> يُحفظ في <b>الفريزر</b>.<br>
      في حالة أن المنتج <b>مبرد وتم الاحتفاظ به مجمد</b> أو <b>العكس</b> يتم عمل <b>شكوى فقط</b> ولا يتم عمل طلب جديد للعميل.
    `;
    requiredEl.appendChild(note);
  }catch{}
}

/* ========= إظهار/إخفاء ملحوظة قبل الأسئلة عند اختيار PQ ========= */
function renderColdNoteTopForPQ(showTop=true){
  try{
    const card = document.getElementById('qaCard');
    if(!card) return;

    let note = card.querySelector('.note-cold.note-top');
    if(!showTop){
      if(note) note.remove();
      return;
    }

    if(!note){
      note = document.createElement('div');
      note.className = 'note-cold note-top';
      note.innerHTML = `
        <b>ملحوظة هامة:</b><br>
        في حالة <b>المنتجات المبردة أو المجمدة</b>، يتم إبلاغ العميل بضرورة الاحتفاظ بالمنتج على حالته.<br>
        <b>لو المنتج مبرد</b>، يتم حفظه في <b>الثلاجة</b>، ولو المنتج <b>مجمد</b> يُحفظ في <b>الفريزر</b>.<br>
        في حالة أن المنتج <b>مبرد وتم الاحتفاظ به مجمد</b> أو <b>العكس</b> يتم عمل <b>شكوى فقط</b> ولا يتم عمل طلب جديد للعميل.
      `;
      const title = card.querySelector('.card-title');
      if(title && title.nextSibling){
        title.parentNode.insertBefore(note, title.nextSibling.nextSibling ?? card.firstChild);
      }else{
        card.prepend(note);
      }
    }else{
      const questions = document.getElementById('questions');
      if(questions && note.nextElementSibling !== questions){
        questions.parentNode.insertBefore(note, questions);
      }
    }
  }catch{}
}

/* دالة فحص: نضيف رسالة الاعتذار فقط عندما يكون المطلوب "عمل طلب جديد" فعليًا (وليس "عرض") */
function shouldInjectApology(line=''){
  const t = (line||'').trim();
  if(/^\s*عرض\s+طلب\s+جديد/i.test(t)) return false;
  if(/^\s*يتم\s+عرض\s+طلب\s+جديد/i.test(t)) return false;
  return (
    /^\s*عمل\s+طلب\s+جديد\b/.test(t)
    || /طلب\s+جديد\s+بالمفقود/.test(t)
    || /عمل\s+طلب\s+جديد\s+بباقي\s+الكمية/.test(t)
    || /عمل\s+طلب\s+جديد\s+بنفس\s+الكمية/.test(t)
    || /عمل\s+طلب\s+جديد\s+بالمنتج/.test(t)
    || /إنشاء\s+طلب\s+جديد/.test(t)
  );
}

/* نضيف نتيجة + (رسالة الاعتذار أوتوماتيكياً تحت أي "عمل طلب جديد") */
function addResult(text, opts={}){
  show(qaCard, true);
  show(document.getElementById('summaryCard'), true);

  const d = document.createElement('div');
  d.className = 'result' + (opts.className ? ` ${opts.className}` : '');
  if(opts.html) d.innerHTML = text; else d.textContent = text;
  requiredEl.appendChild(d);

  if (shouldInjectApology(text)) {
  const ap = document.createElement('div');
  ap.className = 'result result-apology';

  if(state.type === "replacement"){
ap.innerHTML = `
تم عمل طلب جديد لحضرتك بالمنتجات البديلة<br>
<span style="color:#d97706;font-weight:bold;">
مش هنوضح للعميل ان في اي حد من الشكاوي هيتواصل معاه
</span><br>
وفي حالة إن العميل أصر على التواصل معاه من خلال قسم الشكاوى:<br>
يتم توضيح ده في الـ Ticket بشكل واضح علشان يتم المتابعة من الفريق المختص
`;
  }

  requiredEl.appendChild(ap);
}

  renderMiniSummary();
}

function resetRequired() { clear(requiredEl); renderMiniSummary(); }
function pruneNextSiblings(node, className) {
  let n = node?.nextElementSibling;
  while (n) { const nxt = n.nextElementSibling; if (!className || n.classList?.contains(className)) n.remove(); n = nxt; }
}
function radioQuestion({title, name, options}) {
  const wrap = document.createElement('div');
  wrap.className = 'q-block';
  wrap.innerHTML = `
    <div class="q-title" id="${name}-title">${title}</div>
    <div class="inline-options" role="radiogroup" aria-labelledby="${name}-title">
      ${options.map(o=>`<label><input type="radio" name="${name}" value="${o.value}"> ${o.label}</label>`).join('')}
    </div>`;
  return wrap;
}
function inputQuestion({title, name, placeholder}){
  const wrap = document.createElement('div');
  wrap.className='q-block';
  wrap.innerHTML = `
    <div class="q-title">${title}</div>
    <input type="text" name="${name}" id="${name}" placeholder="${placeholder||''}" />
    <p class="hint mt8">هذا الحقل مطلوب.</p>
  `;
  return wrap;
}
const wipe = (obj, keys)=> keys.forEach(k=> obj[k]=null);

/* ======= Build copy text ======= */
function buildCopyText(){
  const SEP = '----------------------------------------';

  const data = [];
  const ota = FIELDS.otaName();
  if (ota) data.push(['اسم المنتج (OTA)', ota]);
  const notes = FIELDS.otherNotes();
  if (notes) data.push(['الملاحظات', notes]);

  const steps = [];
  if(state.type==='pq'){
    steps.push('نوع الشكوى: جودة منتج');
    if(state.pq.caseLabel) steps.push(`الحالة: ${state.pq.caseLabel}`);
    if(state.pq.client)     steps.push(`نوع العميل: ${state.pq.client}`);
    if(state.pq.pay)        steps.push(`طريقة الدفع: ${state.pq.pay}`);
    if(state.pq.product)    steps.push(`نوع المنتج: ${state.pq.product}`);
    if(state.pq.withClient) steps.push(`المنتج مع العميل؟ → ${state.pq.withClient}`);
    if(state.pq.rr)         steps.push(`اختيار العميل: ${state.pq.rr}`);
  }else if(state.type==='missing'){
    steps.push('نوع الشكوى: عناصر مفقودة');
    if(state.mi.client) steps.push(`نوع العميل: ${state.mi.client}`);
    if(state.mi.inv)    steps.push(`هل متحاسب في الفاتورة؟ → ${state.mi.inv}`);
    if(state.mi.pay)    steps.push(`طريقة الدفع: ${state.mi.pay}`);
    if(state.mi.fish)   steps.push(`نوع المنتج: ${state.mi.fish}`);
    if(state.mi.source) steps.push(`مصدر الطلب: ${state.mi.source}`);
    if(state.mi.abd)    steps.push(`مراجعة الماجينتو/ABD → ${state.mi.abd}`);
  }else if(state.type==='wt'){
    steps.push('نوع الشكوى: خطأ فردي');
    if(state.wt.scenario) steps.push(`اختر الحالة: ${state.wt.scenario}`);
    if(state.wt.client)   steps.push(`نوع العميل: ${state.wt.client}`);
    if(state.wt.pay)      steps.push(`طريقة الدفع: ${state.wt.pay}`);
    if(state.wt.kind)     steps.push(`هل منتج: ${state.wt.kind}`);
    if(state.wt.invoiced) steps.push(`هل تمت المحاسبة كاملة؟ → ${state.wt.invoiced}`);
    if(state.wt.abd)      steps.push(`مراجعة الماجينتو/ABD → ${state.wt.abd}`);
    if(state.wt.rr)       steps.push(`اختيار العميل: ${state.wt.rr}`);
  }else if(state.type==='replacement'){
    steps.push('نوع الشكوى: استبدال المنتجات');
    if(state.replacement.note)         steps.push(`هل يوجد Note؟ → ${state.replacement.note}`);
    if(state.replacement.clientAccept) steps.push(`قرار العميل: ${state.replacement.clientAccept}`);
  }

  const reqs = [...(requiredEl?.querySelectorAll('.result')||[])]
    .filter(el=>!el.classList.contains('result-apology'))
    .map(el=>el.textContent.trim())
    .filter(Boolean);

  const lines = [];
  lines.push('الخلاصة');

  if(data.length){
    lines.push('');
    data.forEach(([k,v])=> lines.push(`${k}: ${v}`));
  }
  if(steps.length){
    lines.push('');
    lines.push(SEP);
    lines.push('');
    lines.push('الخطوات المتبعه:');
    steps.forEach(s=> lines.push(s));
  }
  if(reqs.length){
    lines.push('');
    lines.push(SEP);
    lines.push('');
    lines.push('المطلوب:');
    reqs.forEach(r=> lines.push(r));
  }
  return lines.join('\n');
}

/* =========================
   الحالة العامة (State)
   ========================= */
const state = {
  type: null,
  pq: { caseId:null,caseLabel:null,client:null,pay:null,product:null,withClient:null,rr:null },
  mi: { client:null,pay:null,fish:null,inv:null,abd:null, source:null },
  wt: { scenario:null,client:null,pay:null,kind:null,invoiced:null,abd:null,rr:null },
  replacement: { note:null, clientAccept:null }
};
function resetStatePart(key){
  if(key==='pq') state.pq = {caseId:null,caseLabel:null,client:null,pay:null,product:null,withClient:null,rr:null};
  if(key==='mi') state.mi = {client:null,pay:null,fish:null,inv:null,abd:null, source:null};
  if(key==='wt') state.wt = {scenario:null,client:null,pay:null,kind:null,invoiced:null,abd:null,rr:null};
  if(key==='replacement') state.replacement = { note:null, clientAccept:null };
}

/* =========================
   بناء "الخلاصة" (الأزرق)
   ========================= */
function renderMiniSummary(){
  if(!miniSummaryEl) return;
  let html = '';

  const data = [];
  const ota = FIELDS.otaName();
  if (ota) data.push(['اسم المنتج (OTA)', ota]);
  const notes = FIELDS.otherNotes();
  if (notes) data.push(['الملاحظات', notes]);

  if(data.length){
    html += '<div class="mini-section is-data"><ul>';
    data.forEach(([k,v])=> html += `<li><strong>${k}:</strong> ${esc(v)}</li>`); html += '</ul></div>';
  }

  const steps = [];
  if(state.type==='pq'){
    steps.push('نوع الشكوى: جودة منتج');
    if(state.pq.caseLabel) steps.push(`الحالة: ${state.pq.caseLabel}`);
    if(state.pq.client)     steps.push(`نوع العميل: ${state.pq.client}`);
    if(state.pq.pay)        steps.push(`طريقة الدفع: ${state.pq.pay}`);
    if(state.pq.product)    steps.push(`نوع المنتج: ${state.pq.product}`);
    if(state.pq.withClient) steps.push(`المنتج مع العميل؟ → ${state.pq.withClient}`);
    if(state.pq.rr)         steps.push(`اختيار العميل: ${state.pq.rr}`);
  }else if(state.type==='missing'){
    steps.push('نوع الشكوى: عناصر مفقودة');
    if(state.mi.client) steps.push(`نوع العميل: ${state.mi.client}`);
    if(state.mi.inv)    steps.push(`هل متحاسب في الفاتورة؟ → ${state.mi.inv}`);
    if(state.mi.pay)    steps.push(`طريقة الدفع: ${state.mi.pay}`);
    if(state.mi.fish)   steps.push(`نوع المنتج: ${state.mi.fish}`);
    if(state.mi.source) steps.push(`مصدر الطلب: ${state.mi.source}`);
    if(state.mi.abd)    steps.push(`مراجعة الماجينتو/ABD → ${state.mi.abd}`);
  }else if(state.type==='wt'){
    steps.push('نوع الشكوى: خطأ فردي');
    if(state.wt.scenario) steps.push(`اختر الحالة: ${state.wt.scenario}`);
    if(state.wt.client)   steps.push(`نوع العميل: ${state.wt.client}`);
    if(state.wt.pay)      steps.push(`طريقة الدفع: ${state.wt.pay}`);
    if(state.wt.kind)     steps.push(`هل منتج: ${state.wt.kind}`);
    if(state.wt.invoiced) steps.push(`هل تمت المحاسبة كاملة؟ → ${state.wt.invoiced}`);
    if(state.wt.abd)      steps.push(`مراجعة الماجينتو/ABD → ${state.wt.abd}`);
    if(state.wt.rr)       steps.push(`اختيار العميل: ${state.wt.rr}`);
  }else if(state.type==='replacement'){
    steps.push('نوع الشكوى: استبدال المنتجات');
    if(state.replacement.note)         steps.push(`هل يوجد Note؟ → ${state.replacement.note}`);
    if(state.replacement.clientAccept) steps.push(`قرار العميل: ${state.replacement.clientAccept}`);
  }

  if(steps.length){
    html += '<div class="mini-section is-steps"><strong>الخطوات المتّبعة</strong><ul>';
    steps.forEach(s=> html += `<li>${esc(s)}</li>`); html += '</ul></div>';
  }

  const reqs = [...(requiredEl?.querySelectorAll('.result')||[])]
    .filter(el=>!el.classList.contains('result-apology'))
    .map(el=>el.textContent.trim())
    .filter(Boolean);

  if(reqs.length){
    html += '<div class="mini-section is-req"><strong>الإجراءات المطلوبة</strong><ul>';
    reqs.forEach(r=> html += `<li>${esc(r)}</li>`); html += '</ul></div>';
  }
  miniSummaryEl.innerHTML = html;
  updateFlowStage(reqs.length ? 'ready' : state.type ? 'answer' : 'choose');
  updateCopyState();
}

/* =========================
   جودة المنتج / المفقود / خطأ فردي
   ========================= */
/* تعريف الحالات */
const PQ_CASES = [
  {id:'mold',       label:'عفن',         mode:'flow',    sub:'عفن'},
  {id:'hyg',        label:'هايجين"نظافة عامة"', mode:'flow', sub:'هايجين"نظافة عامة"'},
  {id:'impurities', label:'شوائب بالمنتج',mode:'flow',    sub:'شوائب بالمنتج'},
  {id:'taste',      label:'رائحة و طعم و لون', mode:'flow', sub:'رائحة و طعم و لون'},
  {id:'taswiya',    label:'تسوية',       mode:'flow',    sub:'تسوية',                    fishGate:true},
  {id:'fat',        label:'دهون زائده',  mode:'flow',    sub:'دهون زائدة'},
  {id:'spoiled',    label:'فاسد',        mode:'flow',    sub:'فاسد'},
  {id:'melted',     label:'سايح',        mode:'flow',    sub:'سايح'},
  {id:'notfresh',   label:'غير طازج او فريش', mode:'flow',sub:'غير طازج غير فريش'},
  {id:'appliances', label:'أجهزة منزلية', mode:'instant', sub:'أجهزة منزلية'},
  {id:'hotfood',    label:'هوت فوود',    mode:'hotfood'},
  {id:'broken',     label:'مكسور/مدهوس/مفتوح', mode:'flow', sub:'مكسور/ مدهوس / مفتوح'},
  {id:'salty',      label:'ملح زائد',    mode:'flow',    sub:'ملح زائد',                  fishGate:true},
  {id:'expired',    label:'منتهي الصلاحية', mode:'flow',  sub:'منتهي الصلاحية'},
  {id:'wrongBagging', label:'تكييس خطأ',  mode:'flow',    sub:'تكييس خطأ'}
];
function pqTicket(c){
  if(c.mode==='hotfood') return 'Complaint–HotFood - Product Quality';
  return `Complaint – Product Quality – ${c.sub}`;
}
function replacementOrderLine(){ return 'عمل طلب جديد بنفس الكمية في الطلب الاساسي.'; }

function buildPQ(){
  state.type = 'pq';
  resetStatePart('pq');
  clear(questionsEl); resetRequired(); show(qaCard,true);

  renderColdNoteTopForPQ(true);

  const wrap = document.createElement('div');
  wrap.className='case-grid';
  PQ_CASES.forEach(c=>{
    const d = document.createElement('button');
    d.type = 'button';
    d.className = 'case';
    d.setAttribute('aria-pressed', 'false');
    d.textContent = c.label;
    d.onclick=()=>selectPQCase(c, d);
    wrap.appendChild(d);
  });
  questionsEl.appendChild(wrap);
  renderMiniSummary();
}

function selectPQCase(c, node){
  document.querySelectorAll('.case').forEach(button => {
    button.classList.toggle('active', button === node);
    button.setAttribute('aria-pressed', String(button === node));
  });
  const old = document.querySelector('.q-after-grid'); if(old) old.remove();
  resetRequired();
  ensureColdNote();
  wipe(state.pq, ['client','pay','product','withClient','rr']);
  state.pq.caseId    = c.id;
  state.pq.caseLabel = c.label;
  renderMiniSummary();

  const holder = document.createElement('div');
  holder.className='q-after-grid';
  questionsEl.appendChild(holder);

  if(c.mode==='instant'){ addResult(pqTicket(c)); return; }
  if(c.mode==='hotfood'){ addResult(pqTicket(c)); return; }

  const qClient = radioQuestion({
    title:'نوع العميل :',
    name:'pqClient',
    options:[ {value:'branch',label:'عميل فرع'}, {value:'delivery',label:'عميل ديليفري'} ]
  });
  holder.appendChild(qClient);

  qClient.querySelectorAll('input[name="pqClient"]').forEach(r=>{
    r.onchange=()=>{
      pruneNextSiblings(qClient,'q-block'); resetRequired();
      wipe(state.pq,['pay','product','withClient','rr']);
      state.pq.client = (r.value==='branch')?'عميل فرع':'عميل ديليفري';
      renderMiniSummary();

      if(r.value==='branch'){ addResult(pqTicket(c)); return; }

      const qPay = radioQuestion({
        title:'هل طريقة الدفع',
        name:'pqPay',
        options:[ {value:'prepaid',label:'دفع مسبق "Online Payment "'}, {value:'cash',label:'كاش - فيزا'} ]
      });
      holder.appendChild(qPay);

      qPay.querySelectorAll('input[name="pqPay"]').forEach(pp=>{
        pp.onchange=()=>{
          pruneNextSiblings(qPay,'q-block'); resetRequired();
          wipe(state.pq,['product','withClient','rr']);
          state.pq.pay = (pp.value==='prepaid')?'دفع مسبق "Online Payment"':'كاش - فيزا';
          renderMiniSummary();

          if(c.fishGate){
            const qKind = radioQuestion({
              title:'هل المنتج:',
              name:'pqKind',
              options:[ {value:'fish',label:'سمك'}, {value:'other',label:'أي منتج آخر'} ]
            });
            holder.appendChild(qKind);

            qKind.querySelectorAll('input[name="pqKind"]').forEach(k=>{
              k.onchange=()=>{
                pruneNextSiblings(qKind,'q-block'); resetRequired();
                wipe(state.pq,['withClient','rr']);
                state.pq.product = (k.value==='fish')?'سمك':'أي منتج آخر';
                renderMiniSummary();

                if(k.value==='fish'){ addResult(pqTicket(c)); }
                else { withClientReturnReplacePQ(c, holder); }
              };
            });
          }else{
            withClientReturnReplacePQ(c, holder);
          }
        };
      });
    };
  });
}

function withClientReturnReplacePQ(caseObj, mount){
  const qWith = radioQuestion({
    title:'هل المنتج متواجد مع العميل؟',
    name:'pqWith',
    options:[ {value:'no',label:'لا'}, {value:'yes',label:'نعم'} ]
  });
  mount.appendChild(qWith);

  qWith.querySelectorAll('input[name="pqWith"]').forEach(w=>{
    w.onchange=()=>{
      pruneNextSiblings(qWith,'q-block'); resetRequired();
      wipe(state.pq,['rr']);
      state.pq.withClient = (w.value==='yes')?'نعم':'لا';
      renderMiniSummary();

      if(w.value==='no'){ addResult(pqTicket(caseObj)); return; }

      const qRR = radioQuestion({
        title:'هل العميل يؤيد أسترجاع ام استبدال؟',
        name:'pqRR',
        options:[ {value:'return',label:'أسترجاع'}, {value:'replace',label:'أستبدال'} ]
      });
      mount.appendChild(qRR);

      qRR.querySelectorAll('input[name="pqRR"]').forEach(rr=>{
        rr.onchange=()=>{
          pruneNextSiblings(qRR,'q-block'); resetRequired();
          state.pq.rr = rr.value==='return'?'أسترجاع':'أستبدال';
          renderMiniSummary();

          if(rr.value==='return'){
            addResult(pqTicket(caseObj));
          }else{
            addResult(replacementOrderLine());
            addResult('ترحيل موعد التوصيل فترة واحدة.');
            addResult('إضافة تعليق "Related to Complaint".');
            addResult(`عمل تيكت شكوي  بالتصنيف ويتم أضافة PDF بالشكوي
${pqTicket(caseObj)}`);
          }
        };
      });
    };
  });
}

/* =========================
   عناصر مفقودة (Missing Items)
   ========================= */
function buildMissing() {
  state.type = "missing";
  resetStatePart("mi");
  clear(questionsEl);
  resetRequired();
  show(qaCard, true);

  renderColdNoteTopForPQ(false);

  const q1 = radioQuestion({
    title: "نوع العميل :",
    name: "miClient",
    options: [
      { value: "branch", label: "عميل فرع" },
      { value: "delivery", label: "عميل ديليفري" },
    ],
  });
  questionsEl.appendChild(q1);

  q1.querySelectorAll('input[name="miClient"]').forEach((r) => {
    r.onchange = () => {
      pruneNextSiblings(q1, "q-block");
      resetRequired();
      wipe(state.mi, ["pay", "fish", "inv", "abd", "source"]);
      state.mi.client = r.value === "branch" ? "عميل فرع" : "عميل ديليفري";
      renderMiniSummary();

      if (r.value === "branch") {
        addResult("يتم عمل شكوى Complaint - Missing Item - Retail فقط.");
        return;
      }

      const qInv = radioQuestion({
        title: "هل المنتج متحاسب عليه في الفاتورة؟",
        name: "miInv",
        options: [
          { value: "yes", label: "نعم" },
          { value: "no", label: "لا" },
        ],
      });
      questionsEl.appendChild(qInv);

      qInv.querySelectorAll('input[name="miInv"]').forEach((inv) => {
        inv.onchange = () => {
          pruneNextSiblings(qInv, "q-block");
          resetRequired();
          wipe(state.mi, ["pay", "fish", "abd", "source"]);
          state.mi.inv = inv.value === "yes" ? "نعم" : "لا";
          renderMiniSummary();

          if (inv.value === "yes") {
            buildMissingInvYes();
          } else {
            buildMissingInvNo();
          }
        };
      });
    };
  });

  renderMiniSummary();

  function buildMissingInvYes() {
    const qPay = radioQuestion({
      title: "هل طريقة الدفع",
      name: "miPayYes",
      options: [
        { value: "prepaid", label: 'دفع مسبق "Online Payment"' },
        { value: "cash", label: "كاش - فيزا" },
      ],
    });
    questionsEl.appendChild(qPay);

    qPay.querySelectorAll('input[name="miPayYes"]').forEach((pp) => {
      pp.onchange = () => {
        pruneNextSiblings(qPay, "q-block");
        resetRequired();
        wipe(state.mi, ["fish", "abd", "source"]);
        state.mi.pay =
          pp.value === "prepaid"
            ? 'دفع مسبق "Online Payment"'
            : "كاش - فيزا";
        renderMiniSummary();

        if (pp.value === "prepaid") {
          const qFishPre = radioQuestion({
            title: "هل المنتج سمك؟",
            name: "miFishYesPre",
            options: [
              { value: "yes", label: "نعم" },
              { value: "no", label: "لا" },
            ],
          });
          questionsEl.appendChild(qFishPre);

          qFishPre
            .querySelectorAll('input[name="miFishYesPre"]')
            .forEach((ff) => {
              ff.onchange = () => {
                pruneNextSiblings(qFishPre, "q-block");
                resetRequired();
                state.mi.fish = ff.value === "yes" ? "سمك" : "ليس سمك";
                renderMiniSummary();

                if (ff.value === "yes") {
                  addResult("شكوى Delivery – Complaint - Missing Item فقط.");
                  addResult("يتم عمل (تولى مستولية - Own the Case)");
                } else {
                  buildSameProductQuestion();
                }
              };
            });
        } else {
          const qFishCash = radioQuestion({
            title: "هل المنتج سمك؟",
            name: "miFishYesCash",
            options: [
              { value: "yes", label: "نعم" },
              { value: "no", label: "لا" },
            ],
          });
          questionsEl.appendChild(qFishCash);

          qFishCash
            .querySelectorAll('input[name="miFishYesCash"]')
            .forEach((ff) => {
              ff.onchange = () => {
                pruneNextSiblings(qFishCash, "q-block");
                resetRequired();
                state.mi.fish = ff.value === "yes" ? "سمك" : "ليس سمك";
                renderMiniSummary();

                if (ff.value === "yes") {
                  addResult("شكوى Delivery – Complaint - Missing Item فقط.");
                  addResult("يتم عمل (تولى مستولية - Own the Case)");
                } else {
                  addResult("طلب جديد بالمفقود.");
                  addResult("ترحيل فترة واحدة.");
                  addResult("تعليق 'خاص بشكوى'.");
                  addResult(
                    "تيكت: Complaint Missing Item - Delivery + PDF."
                  );
                }
              };
            });
        }
      };
    });
  }

  function buildMissingInvNo() {
    const qFish = radioQuestion({
      title: "هل المنتج سمك؟",
      name: "miFishNo",
      options: [
        { value: "yes", label: "نعم" },
        { value: "no", label: "لا" },
      ],
    });
    questionsEl.appendChild(qFish);

    qFish.querySelectorAll('input[name="miFishNo"]').forEach((ff) => {
      ff.onchange = () => {
        pruneNextSiblings(qFish, "q-block");
        resetRequired();
        state.mi.fish = ff.value === "yes" ? "سمك" : "ليس سمك";
        renderMiniSummary();

        if (ff.value === "yes") {
          addResult("شكوى Delivery – Complaint - Missing Item فقط.");
          addResult("يتم عمل (تولى مستولية - Own the Case)");
        } else {
          buildInvNoRest();
        }
      };
    });
  }

  function buildInvNoRest() {
    const qPay2 = radioQuestion({
      title: "هل طريقة الدفع",
      name: "miPayNo",
      options: [
        { value: "prepaid", label: 'دفع مسبق "Online Payment"' },
        { value: "cash", label: "كاش - فيزا" },
      ],
    });
    questionsEl.appendChild(qPay2);

    qPay2.querySelectorAll('input[name="miPayNo"]').forEach((pp2) => {
      pp2.onchange = () => {
        pruneNextSiblings(qPay2, "q-block");
        resetRequired();
        wipe(state.mi, ["abd", "source"]);
        state.mi.pay =
          pp2.value === "prepaid"
            ? 'دفع مسبق "Online Payment"'
            : "كاش - فيزا";
        renderMiniSummary();

        if (pp2.value === "prepaid") {
          const qABD1 = radioQuestion({
            title: "مراجعة الماجينتو وتيكت الأدمن داش بورد:",
            name: "miABD1",
            options: [
              {
                value: "deleted",
                label: "تم الحذف من خلال قسم الأدمن داش بورد",
              },
              {
                value: "notordered",
                label: "لم يكن المنتج مطلوب في الطلب الأصلي",
              },
            ],
          });
          questionsEl.appendChild(qABD1);

          qABD1.querySelectorAll('input[name="miABD1"]').forEach((ab) => {
            ab.onchange = () => {
              pruneNextSiblings(qABD1, "q-block");
              resetRequired();
              state.mi.abd =
                ab.value === "deleted" ? "تم الحذف من الأدمن" : "لم يكن مطلوبًا";
              renderMiniSummary();

              if (ab.value === "deleted") {
                addResult("يتم عرض طلب جديد ببديل مناسب (New Order).");
                addResult("وإذا رُفِض أو لا يوجد بديل: Follow Up Order.");
              } else {
                addResult(
                  "يتم التوضيح للعميل أن المنتج غير مطلوب بالطلب من الأساس (من التطبيق)."
                );
                addResult(
                  "يتم عرض طلب جديد بالمنتج الذي يريده (New Order)."
                );
                addResult("وإذا رُفِض أو لا يوجد بديل: Follow Up Order.");
              }
            };
          });
        } else {
          const qSrc = radioQuestion({
            title: "الطلب من:",
            name: "miSrc",
            options: [
              { value: "app", label: "Application" },
              { value: "ota", label: "OTA" },
            ],
          });
          questionsEl.appendChild(qSrc);

          qSrc.querySelectorAll('input[name="miSrc"]').forEach((ss) => {
            ss.onchange = () => {
              pruneNextSiblings(qSrc, "q-block");
              resetRequired();
              wipe(state.mi, ["abd"]);
              state.mi.source = ss.value === "app" ? "Application" : "OTA";
              renderMiniSummary();

              const qABD2 = radioQuestion({
                title: "مراجعة الماجينتو وتيكت الأدمن داش بورد:",
                name: "miABD2",
                options: [
                  {
                    value: "deleted",
                    label: "تم الحذف من خلال قسم الأدمن داش بورد",
                  },
                  {
                    value: "notordered",
                    label: "لم يكن المنتج مطلوب في الطلب الأصلي",
                  },
                ],
              });
              questionsEl.appendChild(qABD2);

              qABD2
                .querySelectorAll('input[name="miABD2"]')
                .forEach((ab2) => {
                  ab2.onchange = () => {
                    pruneNextSiblings(qABD2, "q-block");
                    resetRequired();
                    state.mi.abd =
                      ab2.value === "deleted"
                        ? "تم الحذف من الأدمن"
                        : "لم يكن مطلوبًا";
                    renderMiniSummary();

                    if (ss.value === "ota") {
                      if (ab2.value === "deleted") {
                        addResult(
                          "عرض طلب جديد ببديل مناسب (New Order). وإذا رُفِض أو لا يوجد بديل: Follow Up Order."
                        );
                      } else {
                        addResult("طلب جديد بالمفقود.");
                        addResult("ترحيل فترة واحدة.");
                        addResult("تعليق 'خاص بشكوى'.");
                        addResult(
                          "تيكت: Complaint Missing Item - CC + PDF."
                        );
                      }
                    } else {
                      if (ab2.value === "deleted") {
                        addResult(
                          "يتم عرض طلب جديد ببديل مناسب (New Order)."
                        );
                        addResult(
                          "وإذا رُفِض أو لا يوجد بديل: Follow Up Order."
                        );
                      } else {
                        addResult(
                          "يتم التوضيح للعميل أن المنتج غير مطلوب بالطلب من الأساس (من التطبيق)."
                        );
                        addResult(
                          "يتم عرض طلب جديد بالمنتج الذي يريده (New Order)."
                        );
                        addResult(
                          "وإذا رُفِض أو لا يوجد بديل: Follow Up Order."
                        );
                      }
                    }
                  };
                });
            };
          });
        }
      };
    });
  }

  function buildSameProductQuestion() {
    const qSame = radioQuestion({
      title: "هل العميل يريد نفس المنتج اللي في الطلب الاساسي أم منتج آخر؟",
      name: "miSameProd",
      options: [
        { value: "same", label: "نفس المنتج في الطلب الأساسي" },
        { value: "other", label: "منتج آخر" },
      ],
    });
    questionsEl.appendChild(qSame);

    qSame.querySelectorAll('input[name="miSameProd"]').forEach((sp) => {
      sp.onchange = () => {
        pruneNextSiblings(qSame, "q-block");
        resetRequired();

        if (sp.value === "same") {
          addResult("طلب جديد بالمفقود.");
          addResult(
            "لو نفس المنتج يتم اختيار نفس الوزن او الكميه بظبط في الكومنت"
          );
          addResult("ترحيل فترة واحدة.");
          addResult("تعليق 'خاص بشكوى'.");
          addResult("تيكت: Complaint Missing Item - Delivery + PDF.");
        } else {
          addResult("شكوى Delivery – Complaint - Missing Item فقط.");
        }
      };
    });
  }
}

/* =========================
   شكوى استبدال المنتجات
   ========================= */
function buildReplacement(){
  state.type = 'replacement';
  resetStatePart('replacement');
  clear(questionsEl);
  resetRequired();
  show(qaCard, true);

  renderColdNoteTopForPQ(false);

  const intro = document.createElement('div');
  intro.className = 'result';
  intro.textContent = 'في حالة شكوى العميل أنه تم استبدال منتج دون التواصل معه يتم الآتي:';
  questionsEl.appendChild(intro);

  const NOTE_EXPLAINER_TEXT = 'يتم توضيح الأمر للعميل: "أحب أوضح لحضرتك إن الاستبدال تم لأن المنتج الأساسي كان غير متوفر وقت تحضير الطلب، لذلك تم اختيار أقرب بديل متاح حتى يتم استكمال الطلب بدون تأخير."';

  function appendReplacementExplainer(){
    const box = document.createElement('div');
    box.className = 'q-block replacement-explainer';
    box.textContent = NOTE_EXPLAINER_TEXT;
    questionsEl.appendChild(box);
    return box;
  }

  function askClientAcceptance({ explanationMode = 'required' } = {}){
    if(explanationMode === 'question') appendReplacementExplainer();

    const qAccept = radioQuestion({
      title:'هل العميل موافق على المنتج البديل؟',
      name:'repAccept',
      options:[
        {value:'yes', label:'نعم'},
        {value:'replace', label:'لا ويريد استبدال المنتج'},
        {value:'return', label:'لا ويريد إرجاع المنتج'}
      ]
    });
    questionsEl.appendChild(qAccept);

    qAccept.querySelectorAll('input[name="repAccept"]').forEach(a=>{
      a.onchange = ()=>{
        pruneNextSiblings(qAccept,'q-block');
        resetRequired();

        if(a.value === 'yes'){
          state.replacement.clientAccept = 'نعم';
          renderMiniSummary();

         addResult('إنشاء تيكت FCR Complaint – Process – استبدال المنتجات');
          return;
        }

        if(a.value === 'replace'){
  state.replacement.clientAccept = 'لا ويريد استبدال المنتج';
  renderMiniSummary();

  if(explanationMode === 'question'){
    addResult('إنشاء طلب جديد للمنتج البديل + أضافة تعليق خاص بشكوي + ترحيل فترة التوصيل وفق الإجراءات المتبعة');
    addResult('إنشاء شكوى Complaint – Process – استبدال المنتجات + إرفاق ملف الطلب داخل تيكت الشكوى');
    addResult('اختيار Follow Up = No');
    addResult('عمل تيكت فلاير لتصفير الخدمة');
    return;
  }

  addResult('إنشاء طلب جديد للمنتج البديل + أضافة تعليق خاص بشكوي + ترحيل فترة التوصيل وفق الإجراءات المتبعة');
  addResult('إنشاء شكوى Complaint – Process – استبدال المنتجات + إرفاق ملف الطلب داخل تيكت الشكوى');
  addResult('اختيار Follow Up = No');
  addResult('عمل تيكت فلاير لتصفير الخدمة');
  return;
}

        if(a.value === 'return'){
          state.replacement.clientAccept = 'لا ويريد إرجاع المنتج';
          renderMiniSummary();

          if(explanationMode === 'question'){
            addResult('إنشاء شكوى Complaint – Process – استبدال المنتجات');
            addResult('يتم أختيار Follow Up = No لا يتم إبلاغ العميل أن قسم الشكاوى سيتواصل معه.');
            addResult('يتم توضيح فترة المرتجع للعميل طبقا للأتي: مثال: "تم أتصال العميل لعمل المرتجع الساعة 4 مساءً، وسيتم عمل المرتجع خلال الفترة من 6 إلى 8 مساءً."');
            return;
          }

          addResult('إنشاء شكوى Complaint – Process – استبدال المنتجات');
          addResult('يتم أختيار Follow Up = No لا يتم إبلاغ العميل أن قسم الشكاوى سيتواصل معه.');
          addResult('يتم توضيح فترة المرتجع للعميل طبقا للأتي: مثال: "تم أتصال العميل لعمل المرتجع الساعة 4 مساءً، وسيتم عمل المرتجع خلال الفترة من 6 إلى 8 مساءً."');
return;
        }
      };
    });
  }

  const qNote = radioQuestion({
    title:'هل يوجد ملاحظة (Note) في الطلب توضح أنه تم استبدال المنتج؟',
    name:'repNote',
    options:[
      {value:'yes', label:'نعم يوجد Note'},
      {value:'no',  label:'لا يوجد Note'}
    ]
  });
  questionsEl.appendChild(qNote);

  qNote.querySelectorAll('input[name="repNote"]').forEach(r=>{
    r.onchange = ()=>{
      pruneNextSiblings(qNote,'q-block');
      resetRequired();
      wipe(state.replacement, ['clientAccept']);
      state.replacement.note = (r.value === 'yes') ? 'نعم يوجد Note' : 'لا يوجد Note';
      renderMiniSummary();

      if(r.value === 'yes'){
        askClientAcceptance({ explanationMode:'question' });
        return;
      }

      const qAdmin = radioQuestion({
        title:'بعد مراجعة الأدمن داش بورد، هل تم تغيير المنتج من خلالنا؟',
        name:'repAdminCheck',
        options:[
          {value:'yes', label:'نعم تم التغيير من خلالنا'},
          {value:'no', label:'لا'}
        ]
      });
      questionsEl.appendChild(qAdmin);

      qAdmin.querySelectorAll('input[name="repAdminCheck"]').forEach(ad=>{
        ad.onchange = ()=>{
          pruneNextSiblings(qAdmin,'q-block');
          resetRequired();
          renderMiniSummary();
	    const oldMsg = questionsEl.querySelector('.rep-note-msg');
	    if(oldMsg) oldMsg.remove();

          if(ad.value === 'yes'){
            const msg = document.createElement('div');
	        msg.className = 'note-cold note-top rep-note-msg';
                  msg.textContent = 'يتم توضيح الأمر للعميل: "أحب أوضح لحضرتك إن الاستبدال تم لأن المنتج الأساسي كان غير متوفر وقت تحضير الطلب، لذلك تم اختيار أقرب بديل متاح حتى يتم استكمال الطلب بدون تأخير."';
             questionsEl.appendChild(msg);

	        askClientAcceptance(false);
            return;
          }

          addResult('يتم عمل شكوى Complaint - Wrong Item - Delivery');
        };
      });
    };
  });

  renderMiniSummary();
}

/* =========================
   خطأ فردي (WT)
   ========================= */
function buildWT(){
  state.type='wt';
  resetStatePart('wt');
  clear(questionsEl); resetRequired(); show(qaCard,true);

  renderColdNoteTopForPQ(true);

  const step = radioQuestion({
    title:'اختر الحالة:',
    name:'wtScenario',
    options:[
      {value:'less',   label:'الحالة الأولى (وصول منتج بكميات اقل من المطلوب)'},
      {value:'comment',label:'الحالة الثانية (عدم الالتزام بكومنت في الطلب)'},
    ]
  });
  questionsEl.appendChild(step);

  step.querySelectorAll('input[name="wtScenario"]').forEach(r=>{
    r.onchange=()=>{
      pruneNextSiblings(step,'q-block'); resetRequired();
      wipe(state.wt,['client','pay','kind','invoiced','abd','rr']);
      state.wt.scenario = (r.value==='less')?'الحالة الأولى (وصول منتج بكميات اقل من المطلوب)':'الحالة الثانية (عدم الالتزام بكومنت في الطلب)';
      renderMiniSummary();

      if(r.value==='less'){
        const qClient = radioQuestion({
          title:'نوع العميل :',
          name:'wtClient',
          options:[ {value:'branch',label:'عميل فرع'}, {value:'delivery',label:'عميل ديليفري'} ]
        });
        questionsEl.appendChild(qClient);

        qClient.querySelectorAll('input[name="wtClient"]').forEach(c=>{
          c.onchange=()=>{
            pruneNextSiblings(qClient,'q-block'); resetRequired();
            wipe(state.wt,['pay','kind','invoiced','abd','rr']);
            state.wt.client = (c.value==='branch')?'عميل فرع':'عميل ديليفري'; renderMiniSummary();

            if(c.value==='branch'){ addResult('Complaint Wrong Transaction – chef – less quantity يتم عمل شكوي'); return; }

            const qPay = radioQuestion({
              title:'هل طريقة الدفع',
              name:'wtPay',
              options:[ {value:'prepaid',label:'دفع مسبق "Online Payment "'}, {value:'cash',label:'كاش - فيزا'} ]
            });
            questionsEl.appendChild(qPay);

            qPay.querySelectorAll('input[name="wtPay"]').forEach(pp=>{
              pp.onchange=()=>{
                pruneNextSiblings(qPay,'q-block'); resetRequired();
                wipe(state.wt,['kind','invoiced','abd','rr']);
                state.wt.pay = (pp.value==='prepaid')?'دفع مسبق "Online Payment"':'كاش - فيزا'; renderMiniSummary();

                if(pp.value==='prepaid'){
                  const qKindP = radioQuestion({
                    title:'هل المنتج',
                    name:'wtKindP',
                    options:[
                      {value:'fish', label:'سمك'},
                      {value:'meat', label:'لحوم – جبن  بالوزن - دواجن'},
                      {value:'other',label:'منتجات أخري'}
                    ]
                  });
                  questionsEl.appendChild(qKindP);

                  qKindP.querySelectorAll('input[name="wtKindP"]').forEach(k=>{
                    k.onchange=()=>{
                      pruneNextSiblings(qKindP,'q-block'); resetRequired();
                      wipe(state.wt,['invoiced','abd','rr']);
                      state.wt.kind = (k.value==='fish')?'سمك':(k.value==='meat'?'لحوم – جبن  بالوزن - دواجن':'منتجات أخرى'); renderMiniSummary();

                      if(k.value==='fish'){
                        const qInvFish = radioQuestion({
                          title:'هل تم المحاسبة في الفاتورة على الكمية كاملة؟',
                          name:'wtInvFishP',
                          options:[ {value:'yes',label:'نعم'}, {value:'no',label:'لا'} ]
                        });
                        questionsEl.appendChild(qInvFish);
                        qInvFish.querySelectorAll('input[name="wtInvFishP"]').forEach(inv=>{
                          inv.onchange=()=>{
                            pruneNextSiblings(qInvFish,'q-block'); resetRequired();
                            state.wt.invoiced = inv.value==='yes'?'نعم':'لا'; renderMiniSummary();
                            addResult('Complaint Wrong Transaction – chef – less quantity يتم عمل شكوي');
                          };
                        });
                      }else if(k.value==='meat'){
                        addResult('Complaint Wrong Transaction – chef – less quantity يتم عمل شكوي');
                      }else{
                        addResult('Complaint Wrong Transaction – Picker –Less Quantity يتم عمل شكوي');
                      }
                    };
                  });
                  return;
                }

                const qKindC = radioQuestion({
                  title:'هل منتج:',
                  name:'wtKindC',
                  options:[
                    {value:'fish', label:'سمك'},
                    {value:'meat', label:'لحوم / دواجن – جبن بالوزن'},
                    {value:'other',label:'منتجات أخري'}
                  ]
                });
                questionsEl.appendChild(qKindC);

                qKindC.querySelectorAll('input[name="wtKindC"]').forEach(k=>{
                  k.onchange=()=>{
                    pruneNextSiblings(qKindC,'q-block'); resetRequired();
                    wipe(state.wt,['invoiced','abd','rr']);
                    state.wt.kind = (k.value==='fish')?'سمك':(k.value==='meat'?'لحوم / دواجن – جبن بالوزن':'منتجات أخرى'); renderMiniSummary();

                    if(k.value==='fish'){
                      const qInvFishC = radioQuestion({
                        title:'هل تم المحاسبة في الفاتورة على الكمية كاملة؟',
                        name:'wtInvFishC',
                        options:[ {value:'yes',label:'نعم'}, {value:'no',label:'لا'} ]
                      });
                      questionsEl.appendChild(qInvFishC);
                      qInvFishC.querySelectorAll('input[name="wtInvFishC"]').forEach(inv=>{
                        inv.onchange=()=>{
                          pruneNextSiblings(qInvFishC,'q-block'); resetRequired();
                          state.wt.invoiced = inv.value==='yes'?'نعم':'لا'; renderMiniSummary();
                          addResult('Complaint Wrong Transaction – chef – less quantity يتم عمل شكوي');
                        };
                      });
                      return;
                    }

                    if(k.value==='meat'){
                      const qInvMeat = radioQuestion({
                        title:'هل تم المحاسبة في الفاتورة على الكمية كاملة؟',
                        name:'wtInvMeat',
                        options:[ {value:'yes',label:'نعم'}, {value:'no',label:'لا'} ]
                      });
                      questionsEl.appendChild(qInvMeat);

                      qInvMeat.querySelectorAll('input[name="wtInvMeat"]').forEach(inv=>{
                        inv.onchange=()=>{
                          pruneNextSiblings(qInvMeat,'q-block'); resetRequired();
                          wipe(state.wt,['abd','rr']);
                          state.wt.invoiced = inv.value==='yes'?'نعم':'لا'; renderMiniSummary();

                          if(inv.value==='yes'){
                            addResult('عمل طلب جديد بباقي الكمية.');
                            addResult('ترحيل موعد التوصيل فترة واحدة.');
                            addResult('إضافة تعليق "خاص بشكوى".');
                            addResult('Complaint Wrong Transaction – Chef – عدم الالتزام بالوزنة');
                            addResult('يتم إضافة PDF بالشكوى.');
                          }else{
                            const qABDMeat = radioQuestion({
                              title:'اختر الحالة:',
                              name:'wtABDMeat',
                              options:[
                                {value:'partial',  label:'الحالة الاولي : يتم مراجعة الماجينتو وتيكت الأدمن داش بورد للتأكد من ما اذا كان تم أرسال الكمية المتاحة لعدم توافر كامل الكمية'},
                                {value:'nochange', label:'الحالة الثانية : لا يوجد اي تعديل علي المنتج و الكمية من خلال الABD'}
                              ]
                            });
                            questionsEl.appendChild(qABDMeat);

                            qABDMeat.querySelectorAll('input[name="wtABDMeat"]').forEach(a=>{
                              a.onchange=()=>{
                                pruneNextSiblings(qABDMeat,'q-block'); resetRequired();
                                state.wt.abd = a.value==='partial'?'تم إرسال الكمية المتاحة':'لا يوجد تعديل من ABD'; renderMiniSummary();

                                if(a.value==='partial'){
                                  addResult('عرض طلب جديد ببديل مناسب (New Order).');
                                }else{
                                  addResult('عمل طلب جديد بباقي الكمية.');
                                  addResult('ترحيل موعد التوصيل فترة واحدة.');
                                  addResult('إضافة تعليق "خاص بشكوى".');
                                  addResult('Complaint Wrong Transaction – Chef –عدم الالتزام بالوزن');
                                  addResult('يتم إضافة PDF بالشكوى.');
                                }
                              };
                            });
                          }
                        };
                      });
                      return;
                    }

                    const qInvOther = radioQuestion({
                      title:'هل تم المحاسبة في الفاتورة على الكمية كاملة؟',
                      name:'wtInvOther',
                      options:[ {value:'yes',label:'نعم'}, {value:'no',label:'لا'} ]
                    });
                    questionsEl.appendChild(qInvOther);

                    qInvOther.querySelectorAll('input[name="wtInvOther"]').forEach(inv=>{
                      inv.onchange=()=>{
                        pruneNextSiblings(qInvOther,'q-block'); resetRequired();
                        wipe(state.wt,['abd','rr']);
                        state.wt.invoiced = inv.value==='yes'?'نعم':'لا'; renderMiniSummary();

                        if(inv.value==='yes'){
                          addResult('عمل طلب جديد بباقي الكمية.');
                          addResult('ترحيل موعد التوصيل فترة واحدة.');
                          addResult('إضافة تعليق "خاص بشكوى".');
                          addResult('Complaint Wrong Transaction – Picker –Less Quantity');
                          addResult('يتم إضافة PDF بالشكوى.');
                        }else{
                          const qABDOther = radioQuestion({
                            title:'اختر الحالة:',
                            name:'wtABDOther',
                            options:[
                              {value:'partial',  label:'الحالة الاولي : يتم مراجعة الماجينتو وتيكت الأدمن داش بورد للتأكد من ما اذا كان تم أرسال الكمية المتاحة لعدم توافر كامل الكمية'},
                              {value:'nochange', label:'الحالة الثانية : لا يوجد اي تعديل علي المنتج و الكمية من خلال الABD'}
                            ]
                          });
                          questionsEl.appendChild(qABDOther);

                          qABDOther.querySelectorAll('input[name="wtABDOther"]').forEach(a=>{
                            a.onchange=()=>{
                              pruneNextSiblings(qABDOther,'q-block'); resetRequired();
                              state.wt.abd = a.value==='partial'?'تم إرسال الكمية المتاحة':'لا يوجد تعديل من ABD'; renderMiniSummary();

                              if(a.value==='partial'){
                                addResult('عرض طلب جديد ببديل مناسب (New Order).');
                              }else{
                                addResult('عمل طلب جديد بباقي الكمية.');
                                addResult('ترحيل موعد التوصيل فترة واحدة.');
                                addResult("إضافة تعليق 'خاص بشكوى'.");
                                addResult('Complaint Wrong Transaction – Picker –Less Quantity');
                                addResult('يتم إضافة PDF بالشكوى.');
                              }
                            };
                          });
                        }
                      };
                    });
                  };
                });
              };
            });
          };
        });
        return;
      }

      const qClient2 = radioQuestion({
        title:'نوع العميل :',
        name:'wtCClient',
        options:[ {value:'branch',label:'عميل فرع'}, {value:'delivery',label:'عميل ديليفري'} ]
      });
      questionsEl.appendChild(qClient2);

      qClient2.querySelectorAll('input[name="wtCClient"]').forEach(c=>{
        c.onchange=()=>{
          pruneNextSiblings(qClient2,'q-block'); resetRequired();
          wipe(state.wt,['pay','kind','invoiced','abd','rr']);
          state.wt.client = (c.value==='branch')?'عميل فرع':'عميل ديليفري'; renderMiniSummary();

          if(c.value==='branch'){ addResult('Complaint Wrong Transaction – chef –  عدم الالتزام بكومنت'); return; }
          const qPay = radioQuestion({
            title:'هل طريقة الدفع',
            name:'wtCPay',
            options:[
              {value:'online', label:'دفع مسبق "Online Payment"'},
              {value:'cash',   label:'كاش - فيزا'}
            ]
          });
          questionsEl.appendChild(qPay);
          qPay.querySelectorAll('input[name="wtCPay"]').forEach(p=>{
            p.onchange=()=>{
              pruneNextSiblings(qPay,'q-block'); resetRequired();
              state.wt.pay = (p.value==='online')?'دفع مسبق':'كاش/فيزا'; renderMiniSummary();

              function replacementSteps(target){
                addResult('عمل طلب جديد بالمنتج.');
                addResult('ترحيل موعد التوصيل فترة واحدة.');
                addResult("إضافة تعليق 'خاص بشكوى'.");
                addResult(`عمل تيكت شكوي بالتصنيف ويتم أضافة PDF بالشكوي ${target}–عدم الالتزام بكومنت`);
              }
              function askKind(kindName, handlers){
                const qKind = radioQuestion({
                  title:'هل المنتج',
                  name: kindName,
                  options:[
                    {value:'fish', label:'سمك'},
                    {value:'meat', label:'لحوم / دواجن – جبن بالوزن'},
                    {value:'other',label:'منتجات أخري'}
                  ]
                });
                questionsEl.appendChild(qKind);
                qKind.querySelectorAll(`input[name="${kindName}"]`).forEach(k=>{
                  k.onchange=()=>{
                    pruneNextSiblings(qKind,'q-block'); resetRequired();
                    state.wt.kind = (k.value==='fish')?'سمك':(k.value==='meat'?'لحوم/دواجن/جبن بالوزن':'منتجات أخرى'); renderMiniSummary();
                    handlers[k.value]();
                  };
                });
              }
              function askWithCustomer(nameWhen, onYes, onNo){
                const qWith = radioQuestion({
                  title:'المنتج متواجد مع العميل؟',
                  name: nameWhen,
                  options:[ {value:'yes',label:'نعم'}, {value:'no',label:'لا'} ]
                });
                questionsEl.appendChild(qWith);
                qWith.querySelectorAll(`input[name="${nameWhen}"]`).forEach(w=>{
                  w.onchange=()=>{
                    pruneNextSiblings(qWith,'q-block'); resetRequired();
                    (w.value==='yes'?onYes:onNo)();
                  };
                });
              }
              function askRefundReplace(nameRR, onRefund, onReplace){
                const qRR = radioQuestion({
                  title:'هل تريد استرجاع أم استبدال المنتج؟',
                  name: nameRR,
                  options:[ {value:'refund',label:'استرجاع فقط'}, {value:'replace',label:'استبدال'} ]
                });
                questionsEl.appendChild(qRR);
                qRR.querySelectorAll(`input[name="${nameRR}"]`).forEach(rr=>{
                  rr.onchange=()=>{
                    pruneNextSiblings(qRR,'q-block'); resetRequired();
                    (rr.value==='refund'?onRefund:onReplace)();
                  };
                });
              }

              if(p.value==='online'){
                askKind('wtCKindOnline', {
                  fish: ()=>{
                    askWithCustomer('wtCFishWithCustOnline',
                      ()=>{ addResult('Complaint Wrong Transaction – chef –  عدم الالتزام بكومنت'); },
                      ()=>{ addResult('Complaint Wrong Transaction – chef –  عدم الالتزام بكومنت'); }
                    );
                  },
                  meat: ()=>{
                    askRefundReplace('wtCMeatRROnline',
                      ()=>{ addResult('Complaint Wrong Transaction – Chef – عدم الالتزام بكومنت'); },
                      ()=>{ replacementSteps('Complaint Wrong Transaction – Chef '); }
                    );
                  },
                  other: ()=>{
                    askRefundReplace('wtCOtherRROnline',
                      ()=>{ addResult('Complaint Wrong Transaction – Picker– عدم الالتزام بكومنت'); },
                      ()=>{ replacementSteps('Complaint Wrong Transaction – Picker '); }
                    );
                  }
                });
              }else{
                const qCh = radioQuestion({
                  title:'هل الطلب من خلال التطبيق أم OTA؟',
                  name:'wtCChannel',
                  options:[ {value:'app',label:'التطبيق'}, {value:'ota',label:'OTA'} ]
                });
                questionsEl.appendChild(qCh);
                qCh.querySelectorAll('input[name="wtCChannel"]').forEach(ch=>{
                  ch.onchange=()=>{
                    pruneNextSiblings(qCh,'q-block'); resetRequired();
                    if(ch.value==='app'){
                      askKind('wtCKindCashApp', {
                        fish: ()=>{
                          askWithCustomer('wtCFishWithCustCashApp',
                            ()=>{ addResult('Complaint Wrong Transaction – chef –  عدم الالتزام بكومنت'); },
                            ()=>{ addResult('Complaint Wrong Transaction – chef –  عدم الالتزام بكومنت'); }
                          );
                        },
                        meat: ()=>{
                          askRefundReplace('wtCMeatRRCashApp',
                            ()=>{ addResult('Complaint Wrong Transaction – Chef – عدم الالتزام بكومنت'); },
                            ()=>{ replacementSteps('Complaint Wrong Transaction – Chef '); }
                          );
                        },
                        other: ()=>{
                          askRefundReplace('wtCOtherRRCashApp',
                            ()=>{ addResult('Complaint Wrong Transaction – Picker– عدم الالتزام بكومنت'); },
                            ()=>{ replacementSteps('Complaint Wrong Transaction – Picker '); }
                          );
                        }
                      });
                    }else{
                      const qOTA = radioQuestion({
                        title:'هل الكومنت متواجد علي المنتج علي OTA؟',
                        name:'wtCOTACmt',
                        options:[ {value:'yes',label:'نعم'},{value:'no',label:'لا'} ]
                      });
                      questionsEl.appendChild(qOTA);
                      qOTA.querySelectorAll('input[name="wtCOTACmt"]').forEach(o=>{
                        o.onchange=()=>{
                          pruneNextSiblings(qOTA,'q-block'); resetRequired();
                          if(o.value==='no'){
                            askKind('wtCKindCashOTA_no', {
                              fish: ()=>{
                                askWithCustomer('wtCFishWithCustCashOTANo',
                                  ()=>{ addResult('Complaint Wrong Transaction – CC–  عدم الالتزام بكومنت'); },
                                  ()=>{ addResult('Complaint Wrong Transaction – CC–  عدم الالتزام بكومنت'); }
                                );
                              },
                              meat: ()=>{
                                askRefundReplace('wtCMeatRRCashOTANo',
                                  ()=>{ addResult('Complaint Wrong Transaction – CC– عدم الالتزام بكومنت'); },
                                  ()=>{ replacementSteps('Complaint Wrong Transaction – CC–'); }
                                );
                              },
                              other: ()=>{
                                const qInv = radioQuestion({
                                  title:'هل تم المحاسبة في الفاتورة على الكمية كاملة؟',
                                  name:'wtCOTAOthersInvNo',
                                  options:[ {value:'yes',label:'نعم'}, {value:'no',label:'لا'} ]
                                });
                                questionsEl.appendChild(qInv);
                                qInv.querySelectorAll('input[name="wtCOTAOthersInvNo"]').forEach(inv=>{
                                  inv.onchange=()=>{
                                    pruneNextSiblings(qInv,'q-block'); resetRequired();
                                    askRefundReplace('wtCOtherRRCashOTANo',
                                      ()=>{ addResult('Complaint Wrong Transaction – CC– عدم الالتزام بكومنت'); },
                                      ()=>{
                                        addResult('عمل طلب جديد بباقي الكمية.');
                                        addResult('ترحيل موعد التوصيل فترة واحدة.');
                                        addResult("إضافة تعليق 'خاص بشكوى'.");
                                        addResult('عمل تيكت شكوي بالتصنيف ويتم أضافة PDF بالشكوي Complaint Wrong Transaction – CC–عدم الالتزام بكومنت');
                                      }
                                    );
                                  };
                                });
                              }
                            });
                          }else{
                            askKind('wtCKindCashOTA_yes', {
                              fish: ()=>{
                                askWithCustomer('wtCFishWithCustCashOTAYes',
                                  ()=>{ addResult('Complaint Wrong Transaction – chef –  عدم الالتزام بكومنت'); },
                                  ()=>{ addResult('Complaint Wrong Transaction – chef –  عدم الالتزام بكومنت'); }
                                );
                              },
                              meat: ()=>{
                                askRefundReplace('wtCMeatRRCashOTAYes',
                                  ()=>{ addResult('Complaint Wrong Transaction – Chef – عدم الالتزام بكومنت'); },
                                  ()=>{ replacementSteps('Complaint Wrong Transaction – Chef '); }
                                );
                              },
                              other: ()=>{
                                const qInv2 = radioQuestion({
                                  title:'هل تم المحاسبة في الفاتورة على الكمية كاملة؟',
                                  name:'wtCOTAOthersInvYes',
                                  options:[ {value:'yes',label:'نعم'}, {value:'no',label:'لا'} ]
                                });
                                questionsEl.appendChild(qInv2);
                                qInv2.querySelectorAll('input[name="wtCOTAOthersInvYes"]').forEach(inv2=>{
                                  inv2.onchange=()=>{
                                    pruneNextSiblings(qInv2,'q-block'); resetRequired();
                                    askRefundReplace('wtCOtherRRCashOTAYes',
                                      ()=>{ addResult('Complaint Wrong Transaction – Picker –عدم الالتزام بكومنت'); },
                                      ()=>{
                                        addResult('عمل طلب جديد بباقي الكمية.');
                                        addResult('ترحيل موعد التوصيل فترة واحدة.');
                                        addResult("إضافة تعليق 'خاص بشكوى'.");
                                        addResult('عمل تيكت شكوي بالتصنيف ويتم أضافة PDF بالشكوي Complaint Wrong Transaction – Picker –عدم الالتزام بكومنت');
                                      }
                                    );
                                  };
                                });
                              }
                            });
                          }
                        };
                      });
                    }
                  };
                });
              }
            };
          });
        };
      });
    };
  });
}

/* =========================
   إنهاء الشكوى + Reset
   ========================= */
function clearComplaintInputs(){
  const el = document.getElementById('otherNotes');
  if(el){ el.value=''; el.classList.remove('invalid'); }
  if(otaEl){ otaEl.value=''; otaEl.classList.remove('invalid'); }
}
function resetAll(){
  state.type=null;
  resetStatePart('pq'); resetStatePart('mi'); resetStatePart('wt'); resetStatePart('replacement');
  clear(questionsEl); resetRequired();

  document.querySelectorAll('input[name="ctype"]').forEach(r=>{ r.checked = false; });
  document.querySelectorAll('.case.active').forEach(x=>x.classList.remove('active'));

  if(qaCard) show(qaCard,false);
  const summaryCard = document.getElementById('summaryCard');
  if(summaryCard) show(summaryCard,false);

  const bar = document.querySelector('#qaProgress .bar');
  if(bar) bar.style.width='0%';

  renderColdNoteTopForPQ(false);

  clearComplaintInputs();
  renderMiniSummary();
}

/* التحكم العام في اختيار نوع الشكوى */
function startComplaintType(type){
  clear(questionsEl); resetRequired();
  resetStatePart('pq'); resetStatePart('mi'); resetStatePart('wt'); resetStatePart('replacement');

  if(type==='pq') buildPQ();
  else if(type==='missing') buildMissing();
  else if(type==='wt') buildWT();
  else if(type==='replacement') buildReplacement();

  const questionsTitle = document.getElementById('questions-heading');
  if (questionsTitle.getBoundingClientRect().top > window.innerHeight - 125) {
    questionsTitle.scrollIntoView({block:'start'});
  }
}
document.querySelectorAll('input[name="ctype"]').forEach(input=>{
  input.addEventListener('change', ()=>startComplaintType(input.value));
  input.addEventListener('click', ()=>{
    if(input.checked && input.value === state.type && !questionsEl.childElementCount){
      startComplaintType(input.value);
    }
  });
});

/* =========================
   أزرار الخلاصة
   ========================= */
function updateCopyState(){ if(!btnCopy) return; btnCopy.disabled = false; }
btnEnd && btnEnd.addEventListener('click', ()=>{
  if(confirm('هل أنت متأكد أنك تريد إنهاء الشكوى؟')) resetAll();
});

btnCopy && btnCopy.addEventListener('click', async()=>{
  if(!FIELDS.otaName()){
    showToast('برجاء كتابة اسم المنتج حتى يتم النسخ', 'error');
    markInvalidEl(otaEl);
    otaEl?.focus();
    return;
  }
  try{
    const text = buildCopyText();
    await navigator.clipboard.writeText(text);
    showToast('تم نسخ الخلاصة بنجاح ✅', 'success');
  }catch{ showToast('تعذّر نسخ الخلاصة.', 'error'); }
});

btnSave && btnSave.addEventListener('click', ()=>{
  if(!confirm('هل تريد حفظ المسودة كمسودة؟')) return;
  saveCurrentDraft();
});

/* حالة التذكرة وألوان الواجهة والتقدم في الأسئلة */
const workspace = document.querySelector('.workspace');
const flowSteps = document.querySelectorAll('[data-flow]');
const flowStatus = document.getElementById('flowStatus');

function updateFlowStage(stage){
  if(workspace.dataset.stage === stage) return;
  workspace.dataset.stage = stage;
  flowSteps.forEach(step => {
    if(step.dataset.flow === stage) step.setAttribute('aria-current', 'step');
    else step.removeAttribute('aria-current');
  });
  flowStatus.textContent = stage === 'ready' ? 'الإجراءات المطلوبة جاهزة في الخلاصة.' : '';
}

(function setupTheme(){
  const picker = document.querySelector('.theme-picker');
  const swatches = [...picker.querySelectorAll('[data-swatch]')];
  function applyTheme(brand){
    document.body.dataset.brand = brand;
    swatches.forEach(swatch => swatch.setAttribute('aria-pressed', String(swatch.dataset.swatch === brand)));
  }
  applyTheme(localStorage.getItem('brand') || 'green');
  swatches.forEach(swatch => swatch.addEventListener('click', () => {
    const brand = swatch.dataset.swatch;
    applyTheme(brand);
    if(brand === 'green') localStorage.removeItem('brand');
    else localStorage.setItem('brand', brand);
    picker.open = false;
    picker.querySelector('summary').focus();
  }));
})();

(function setupQuestionProgress(){
  const bar = document.querySelector('#qaProgress .bar');
  function updateProgress(){
    const blocks = [...questionsEl.querySelectorAll('.q-block')].filter(block =>
      block.querySelector('input, textarea, select')
    );
    const answered = blocks.filter(block =>
      block.querySelector('input:checked, select option:checked') ||
      [...block.querySelectorAll('input[type="text"], textarea')].some(input => input.value.trim())
    ).length;
    const percent = workspace.dataset.stage === 'ready' ? 100 :
      blocks.length ? Math.round((answered / blocks.length) * 100) : 0;
    bar.style.width = percent + '%';
  }
  new MutationObserver(updateProgress).observe(questionsEl, {childList:true, subtree:true});
  new MutationObserver(updateProgress).observe(workspace, {attributes:true, attributeFilter:['data-stage']});
  questionsEl.addEventListener('change', updateProgress);
  questionsEl.addEventListener('input', updateProgress);
})();

/* =========================
   Drafts: حفظ/عرض/بحث/حذف
   ========================= */
function readDrafts(){ try{ return JSON.parse(localStorage.getItem(DRAFTS_KEY) || '[]'); } catch{ return []; } }
function writeDrafts(list){ try{ localStorage.setItem(DRAFTS_KEY, JSON.stringify(list)); }catch{} }
function formatTS(ts){
  try{ return new Date(ts).toLocaleString('en-GB', { dateStyle:'short', timeStyle:'short' }); }
  catch{ return ts; }
}
function currentResultsArray(){
  return [...(requiredEl?.querySelectorAll('.result')||[])].map(el=>el.textContent.trim()).filter(Boolean);
}
function saveCurrentDraft(){
  const data = {
    id: 'DR_'+Date.now(),
    ts: Date.now(),
    customer: '',
    fields: {
      otaName: FIELDS.otaName(),
      otherNotes: FIELDS.otherNotes(),
    },
    type: state.type,
    state: JSON.parse(JSON.stringify(state)),
    required: currentResultsArray(),
    brand: document.body.getAttribute('data-brand') || ''
  };
  const list = readDrafts(); list.push(data); writeDrafts(list);
  renderDrafts(); showToast('تم حفظ المسودة ✅', 'success');
}
function openDraftInNewTab(id){
  try{
    const url = new URL(window.location.href);
    url.searchParams.set('draft', id);
    window.open(url.toString(), '_blank');
  }catch{}
}
function deleteDraft(id){
  if(!confirm('هل تريد حذف هذه المسودة؟')) return;
  writeDrafts(readDrafts().filter(d=>d.id!==id));
  renderDrafts(draftsSearch?.value?.trim()||'');
}
function renderDrafts(filter=''){
  if(!draftsListEl) return;
  const search = filter.toLowerCase();
  const list = readDrafts().sort((a, b) => b.ts - a.ts).filter(draft =>
    [draft.customer, draft.fields?.otaName, draft.fields?.otherNotes]
      .some(value => String(value ?? '').toLowerCase().includes(search))
  );
  draftsListEl.innerHTML = '';
  if(!list.length){
    const li = document.createElement('div');
    li.className='draft-empty';
    li.textContent = search ? 'لا توجد مسودات مطابقة للبحث.' : 'لا توجد مسودات بعد.';
    draftsListEl.appendChild(li);
    return;
  }
  list.forEach(d=>{
    const li = document.createElement('li');
    li.className='draft-item';
    li.innerHTML = `
      <div class="draft-top">
        <button class="draft-link" type="button">${esc(d.fields?.otaName || d.customer || 'مسودة بدون اسم')}</button>
        <span class="draft-meta" dir="ltr">${esc(formatTS(d.ts))}</span>
      </div>
      <div class="draft-actions">
        <button class="draft-del" type="button">حذف</button>
      </div>`;
    li.querySelector('.draft-link').addEventListener('click', ()=>openDraftInNewTab(d.id));
    li.querySelector('.draft-del').addEventListener('click', ()=>deleteDraft(d.id));
    draftsListEl.appendChild(li);
  });
}
document.getElementById('draftsOpen').addEventListener('click', () => draftsSidebar.showModal());
draftsToggle.addEventListener('click', () => draftsSidebar.close());
draftsSearch && draftsSearch.addEventListener('input', ()=> renderDrafts(draftsSearch.value.trim()));

/* تحميل مسودة من ?draft= */
function loadDraftByIdFromURL(){
  try{
    const id = new URLSearchParams(window.location.search).get('draft'); if(!id) return;
    const d = readDrafts().find(x=>x.id===id);
    if(!d){ showToast('لم يتم العثور على هذه المسودة.', 'error'); return; }

    resetAll();
    const notesEl = document.getElementById('otherNotes');
    if(notesEl) notesEl.value = d.fields?.otherNotes ?? '';
    if(otaEl) otaEl.value = d.fields?.otaName ?? '';

    state.type = (d.type==='delay') ? null : (d.type || null);
    document.querySelectorAll('input[name="ctype"]').forEach(input => {
      input.checked = input.value === state.type;
    });
    if(d.state){
      state.pq = d.state.pq || state.pq;
      state.mi = d.state.mi || state.mi;
      state.wt = d.state.wt || state.wt;
      state.replacement = d.state.replacement || state.replacement;
    }

    resetRequired();
    (d.required||[]).forEach(txt=> addResult(txt));
    renderMiniSummary();
    showToast('تم فتح المسودة — يمكنك المتابعة أو التعديل.', 'success');
  }catch{}
}

/* ===== تحديث الخلاصة مباشرة ===== */
(function hookLiveInputs(){
  const notesEl = document.getElementById('otherNotes');
  if(notesEl){
    const handler = ()=>{ renderMiniSummary(); };
    notesEl.addEventListener('input', handler);
    notesEl.addEventListener('change', handler);
  }
  if(otaEl){
    const handler = ()=>{ markInvalidEl(otaEl, !FIELDS.otaName()); renderMiniSummary(); };
    otaEl.addEventListener('input', handler);
    otaEl.addEventListener('change', handler);
    updateCopyState();
  }
})();

/* تهيئة */
renderDrafts();
loadDraftByIdFromURL();
