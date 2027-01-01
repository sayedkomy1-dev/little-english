# Little English — عالم الإنجليزية للأطفال
## V1.1.0

- **Import a book.** Parent panel -> «من كتاب»: paste text or open `.txt`, `.docx` or a text-based
  `.pdf`, review the words and sentences it proposes, edit them, and save them as a unit. Everything
  happens on the device; scanned PDFs are refused with a plain message.

## V1.0.0
النسخة الحالية: **V1.0.0** (31 ديسمبر 2026) — نسخة القبول. الصوت يعمل عبر Cloudflare Workers AI
(Deepgram Aura) على الخطة المجانية بلا بطاقة بنكية، مع عدّاد حصة يومي وتحويل تلقائي إلى صوت الجهاز
عند نفادها. مسار Google مبني ومربوط لكن Google ترفضه لحساب المالك (403 ACCESS_DENIED) فيبقى خيارًا
غير افتراضي. اجتازت النسخة فحص القبول على الموقع الحقيقي: الترقية من نسخة قديمة دون فقدان بيانات
الطفل، العمل دون إنترنت، والخصوصية (لا يخرج من الجهاز شيء غير طلبات الصوت نفسها)، وتجميد التوثيق.
الحالة الكاملة في [CURRENT_STATE.md](CURRENT_STATE.md)، ونتائج الاختبارات في
[TEST-RESULTS.md](TEST-RESULTS.md)، وما يخرج من الجهاز في [SECURITY.md](SECURITY.md)، والنشر
والرجوع في [DEPLOYMENT.md](DEPLOYMENT.md)، والنسخ الاحتياطي في [BACKUP-RECOVERY.md](BACKUP-RECOVERY.md)،
ونقطة الاستكمال في [HANDOVER.md](HANDOVER.md)، وسجل الإصدارات في [CHANGELOG.md](CHANGELOG.md).
بدون خادم دفع أو اشتراك أو بطاقة بنكية.

### التشغيل على GitHub Pages (من غير PowerShell)
1. أنشئ مستودعًا جديدًا باسم `little-english` (مستودع عام إذا كنت تستخدم GitHub Free).
2. افتح المستودع في GitHub Desktop واختر Repository → Show in Explorer.
3. فك ضغط الحزمة وانسخ **محتوياتها** إلى جذر المستودع، بحيث يكون index.html مباشرة بجانب style.css وapp.js وليس داخل مجلد آخر.
4. اسم الـ Commit: `Little English v0.1.0 - Foundation MVP`
5. Commit ثم Push origin. في GitHub افتح Settings → Pages → Deploy from a branch → main / (root) → Save.
6. افتح رابط Pages الذي يعرضه GitHub بعد اكتمال النشر. على Android استخدم Chrome → إضافة إلى الشاشة الرئيسية / تثبيت التطبيق حسب توفرها، وعلى iOS استخدم Safari → مشاركة → إضافة إلى الشاشة الرئيسية.

لا تفتح index.html مباشرة بالنقر المزدوج (file://) لأن وحدات JavaScript وService Worker يحتاجان خادم ويب. للتجربة المحلية يمكن استخدام خادم HTTP محلي إذا رغبت؛ التشغيل الفعلي الأفضل HTTPS.

### الاستخدام
- من الترس أجب عن مسألة الحساب البسيطة أو PIN إن تم ضبطه.
- أضف وحدة ثم اختر الكلمات أو الجمل أو القراءة. في الكلمات والجمل استخدم سطرًا لكل عنصر.
- أمثلة: `Cat = قطة = 🐱` أو `Dog` (القاموس الصغير يقترح معنى ورمزًا لبعض الكلمات المعروفة فقط). المعنى والرمز اختياريان، ولا توجد ترجمة آلية عامة.
- اضغط بطاقة الكلمة أو الجملة لفتحها ونطقها، ثم اختر السرعة والتكرار والنطق/التهجئة/الجملة أو الكلمة.
- النطق من محرك الجهاز. التهجئة تستخدم أسماء الحروف لا أصوات phonics.
- الألعاب: اختيار المعنى، الاستماع واختيار الكلمة، ترتيب الحروف، الإملاء. تتولد من كلمات الوحدة المختارة. تحتاج ألعاب الاختيار إلى بديل واحد على الأقل.
- المراجعة مبنية على أربع مهارات منفصلة وموعد مراجعة لكل مهارة. النجوم للتشجيع؛ لا تقيس النطق.
- التسجيل الصوتي مؤقت على الجهاز، يُلغى عند مغادرة الشاشة، ومدته القصوى دقيقة، ولا يرسل إلى خادم من التطبيق.
- النسخ الاحتياطي JSON غير مشفر (يتضمن PIN إن وجد)، احفظه بمكان آمن. الاستعادة تستبدل البيانات بعد تأكيدك. لا ترفع الملف للمستودع العام.

### نقاط مهمة
- المحتوى محلي في IndexedDB (مع fallback عند تعذر فتحها). لن تظهر إضافة الكمبيوتر على الهاتف تلقائيًا. استخدم تصدير واستيراد JSON لنقل البيانات، أو أضف المحتوى من نفس الجهاز.
- لا تستخدم عدة تبويبات للتعديل في نفس الوقت؛ لا توجد معالجة تضارب الكتابة بين التبويبات بعد.
- العمل دون إنترنت مصمم للواجهة بعد تحميلها وتفعيل Service Worker؛ النطق المحلي ليس مضمونًا على كل الأجهزة. يحتاج الميكروفون HTTPS وإذنًا.
- PIN حماية من تعديل الطفل بالخطأ وليس مصادقة أمنية.
- النصوص تُعرض بعد ترميز HTML؛ القاموس مبدئي والرموز Emoji وليست مكتبة صور شاملة.
- لا توجد أصوات phonics مسجلة أو تقييم آلي للنطق أو مزامنة أو ذكاء اصطناعي أو ملفات أطفال متعددة حتى الآن. لا يوجد جمع بيانات أو إعلانات من التطبيق؛ قد تعتمد خدمة النطق الخاصة بالجهاز على الشبكة.
- عند التحديث، غيّر اسم CACHE في sw.js وحافظ على مخطط البيانات؛ يتم تفعيل النسخة الجديدة بعد إغلاق التبويبات القديمة.

### الملفات
`index.html` الواجهة، `style.css` التصميم المتجاوب، `app.js` الشاشات وإدارة التفاعل، `core.js` المحتوى والمنطق التعليمي، `storage.js` التخزين، `audio.js` محرك النطق، `sw.js` العمل دون اتصال، `manifest.webmanifest` التثبيت، `tests/` الاختبارات.

### الاختبارات
`npm test` (Node 22؛ لا يحتاج npm install). راجع TEST-RESULTS.txt. اختبار المتصفح الاختياري يحتاج Python وPlaywright وChromium (`pip install playwright` ثم `playwright install chromium` ثم `python tests/browser_smoke.py`). يمكن تحديد مسار Chromium عبر CHROMIUM_PATH. الاختبار يحاكي النطق ولا يقيس جودة الصوت الحقيقي.

اختبار قبول على جهاز الطفل: إضافة وحدة وكلمات وجملة وقطعة، تغيير اللهجة والسرعة، النطق والتهجئة، قطع التشغيل عند التنقل، تجربة لعبة، إعادة فتح الموقع والتحقق من البيانات، تصدير واستعادة نسخة، ثم تشغيل وضع الطيران وتجربة إعادة الفتح، واختبار النطق والتسجيل حسب الجهاز.


## Voice — V0.6.0

The default voice is Cloudflare Workers AI (Deepgram Aura) through the Worker `little-english-voice`.
It runs on the Workers Free plan: no card, no billing. The free allowance is 10,000 Neurons a day,
which the app spends as characters (Aura 2: about 3,600 a day, Aura: about 7,300) and shows in the
parent panel. When the allowance is spent the app continues on the device voice silently.

Google Gemini 3.8 Flash TTS stays wired behind the same Worker as an optional provider; the Google key
is only ever a Worker secret. Setup steps are in [cloudflare-worker/README.md](cloudflare-worker/README.md).
The older Cloud Run / Chirp deployment is legacy and is not used.

See [ROADMAP.md](ROADMAP.md) for what comes next, [ARCHITECTURE.md](ARCHITECTURE.md) for how it fits
together, and [AGENTS.md](AGENTS.md) for the rules any future agent must follow.
