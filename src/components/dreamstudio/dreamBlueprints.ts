import type {Language} from '../../types';
import type {
  DreamBoardItem,
  DreamCategoryId,
  DreamIconId,
  DreamPhase,
  DreamThemeId,
} from './dreamTypes';
import {PHASE_DEFAULTS} from './dreamTypes';

export interface DreamBlueprint {
  id: string;
  category: DreamCategoryId;
  theme: DreamThemeId;
  icon: DreamIconId;
  titleAr: string;
  titleEn: string;
  whyAr: string;
  whyEn: string;
  phases: [
    {ar: string[]; en: string[]},
    {ar: string[]; en: string[]},
    {ar: string[]; en: string[]},
    {ar: string[]; en: string[]},
  ];
}

export const DREAM_CATEGORIES: Array<{
  id: DreamCategoryId;
  labelAr: string;
  labelEn: string;
}> = [
  {
    id: 'home_life',
    labelAr: 'الحياة اليومية وتنظيم المنزل',
    labelEn: 'Everyday Home & Lifestyle',
  },
  {
    id: 'digital_creativity',
    labelAr: 'المشاريع الرقمية والإبداع',
    labelEn: 'Digital Projects & Creativity',
  },
  {
    id: 'study_skills',
    labelAr: 'الدراسة وتطوير المهارات',
    labelEn: 'Study & Personal Skills',
  },
  {
    id: 'career_time',
    labelAr: 'العمل وتنظيم الوقت',
    labelEn: 'Career & Time Management',
  },
  {
    id: 'wellness_habits',
    labelAr: 'العادات الإيجابية وتطوير الذات',
    labelEn: 'Wellness & Daily Habits',
  },
];

export const DREAM_BLUEPRINTS: DreamBlueprint[] = [
  // Category 1: Everyday Home & Lifestyle (5)
  {
    id: 'home_declutter',
    category: 'home_life',
    theme: 'emerald',
    icon: 'home',
    titleAr: 'ترتيب وتنظيم المنزل بالكامل',
    titleEn: 'Organize & Declutter Your Home',
    whyAr: 'مساحة هادئة ومرتبة تمنحني راحة بال يومية وتوفر وقت البحث عن الأشياء.',
    whyEn: 'A calm, clutter-free home gives me daily peace of mind and saves hours every week.',
    phases: [
      {
        ar: ['اختيار غرفة واحدة للبدء بها', 'تجهيز 3 صناديق: احتفظ، تبرع، تخلص', 'تحديد 20 دقيقة يومياً للفرز'],
        en: ['Pick one room to start with', 'Prepare 3 boxes: Keep, Donate, Discard', 'Set aside 20 focused minutes daily'],
      },
      {
        ar: ['ترتيب الخزانة وإزالة القطع غير المستخدمة', 'تنظيم أدراج المطبخ أو المكتب', 'إعادة كل غرض إلى مكانه المخصص'],
        en: ['Sort closets and remove unused items', 'Organize kitchen or desk drawers', 'Assign a fixed spot for everyday items'],
      },
      {
        ar: ['تطبيق قاعدة "شيء يدخل = شيء يخرج"', 'تخصيص 10 دقائق للترتيب قبل النوم', 'ملصقات واضحة لصناديق التخزين'],
        en: ['Follow the one-in, one-out habit', 'Do a 10-minute evening reset', 'Label storage bins clearly'],
      },
      {
        ar: ['الاستمتاع بمنزل مرتب ومريح', 'الاحتفال بجلسة قهوة هادئة في المكان الجديد'],
        en: ['Enjoy a clean, spacious home', 'Celebrate with a relaxing break in your fresh space'],
      },
    ],
  },
  {
    id: 'home_craft_cooking',
    category: 'home_life',
    theme: 'gold',
    icon: 'sparkles',
    titleAr: 'بدء هواية حرفية أو طبخ منزلي',
    titleEn: 'Start a Small Home Craft/Cooking Hobby',
    whyAr: 'أريد الاستمتاع بوقت إبداعي بعيداً عن الشاشات وصناعة شيء بيدي.',
    whyEn: 'I want joyful screen-free creative time making something tactile with my own hands.',
    phases: [
      {
        ar: ['اختيار هواية واحدة: طبخ، خياطة، رسم، أو صناعة يدوية', 'جمع الأدوات الأساسية البسيطة فقط', 'حفظ 3 أفكار سهلة للبداية'],
        en: ['Pick one hobby: baking, crafts, sketching, or DIY', 'Gather only basic starter supplies', 'Save 3 beginner-friendly ideas'],
      },
      {
        ar: ['تخصيص ساعة واحدة في عطلة الأسبوع للتجربة', 'إنجاز أول وصفة أو قطعة تجريبية', 'تدوين الملاحظات عمّا نجح وما يحتاج تحسيناً'],
        en: ['Reserve one weekend hour to experiment', 'Complete your first simple recipe or piece', 'Jot down what worked well'],
      },
      {
        ar: ['تجربة تقنية جديدة كل أسبوعين', 'مشاركة النتيجة مع العائلة أو الأصدقاء', 'ترتيب ركن صغير مخصص لأدوات الهواية'],
        en: ['Try one new technique every two weeks', 'Share your creations with family or friends', 'Organize a neat corner for your supplies'],
      },
      {
        ar: ['إتمام 5 مشاريع صغيرة بكل فخر', 'توثيق رحلتك الإبداعية بصور جميلة'],
        en: ['Finish 5 small creations proudly', 'Save photos of your creative progress'],
      },
    ],
  },
  {
    id: 'home_budget_saving',
    category: 'home_life',
    theme: 'sky',
    icon: 'target',
    titleAr: 'عادة التخطيط للميزانية والادخار المنزلي',
    titleEn: 'Smart Home Budgeting & Saving Habit',
    whyAr: 'أهدف لمتابعة مصاريفي اليومية بهدوء وبناء عادة ادخار شخصية منظمة.',
    whyEn: 'I want clear awareness of everyday spending and a calm personal saving routine.',
    phases: [
      {
        ar: ['تسجيل جميع المصاريف الثابتة الشهرية في ورقة واحدة', 'تحديد هدف ادخار شخصي واضح وبسيط', 'اختيار يوم أسبوعي لمراجعة الفواتير'],
        en: ['List fixed monthly household bills on one page', 'Pick a clear personal savings target', 'Choose one weekly day to review receipts'],
      },
      {
        ar: ['تتبع المصاريف اليومية لمدة 14 يوماً', 'ملاحظة المصاريف المتكررة التي يمكن تقليلها', 'إعداد قائمة تسوق قبل الذهاب للمتجر'],
        en: ['Track daily expenses for 14 days', 'Spot small recurring habits you can trim', 'Shop with a prepared checklist'],
      },
      {
        ar: ['تجربة قاعدة الـ 48 ساعة قبل أي شراء غير ضروري', 'تحويل مبلغ الادخار في بداية كل شهر', 'مراجعة التقدم في نهاية كل شهر'],
        en: ['Wait 48 hours before impulse purchases', 'Set aside your target saving first each month', 'Review monthly progress calmly'],
      },
      {
        ar: ['تحقيق أول هدف ادخار منزلي بنجاح', 'الحفاظ على استقرار الميزانية الشهرية'],
        en: ['Reach your first personal saving milestone', 'Maintain a calm monthly spending rhythm'],
      },
    ],
  },
  {
    id: 'home_family_event',
    category: 'home_life',
    theme: 'rose',
    icon: 'heart',
    titleAr: 'تنظيم مناسبة عائلية مميزة',
    titleEn: 'Plan a Memorable Family Event',
    whyAr: 'أريد جمع الأحباب في أجواء دافئة ومرتبة دون توتر اللحظات الأخيرة.',
    whyEn: 'I want to bring loved ones together warmly without last-minute stress.',
    phases: [
      {
        ar: ['تحديد الموعد المناسب وقائمة المدعوين', 'اختيار فكرة المناسبة والمكان', 'وضع قائمة المهام والمستلزمات'],
        en: ['Confirm the date and guest list', 'Pick the theme and location', 'Draft a simple checklist of supplies'],
      },
      {
        ar: ['إرسال الدعوات مبكراً', 'تخطيط قائمة الطعام أو الضيافة', 'تأكيد الترتيبات الصوتية أو الزينة'],
        en: ['Send invitations early', 'Plan the menu or refreshments', 'Confirm decorations or seating layout'],
      },
      {
        ar: ['تجهيز المستلزمات قبل الموعد بيومين', 'تحضير قائمة موسيقى أو ألعاب عائلية خفيفة', 'تجهيز المكان بهدوء صباح المناسبة'],
        en: ['Gather supplies two days ahead', 'Prepare light family games or playlist', 'Set up the space calmly on event morning'],
      },
      {
        ar: ['الاستمتاع باللقاء والتقاط صور تذكارية', 'إرسال رسالة شكر دافئة للحضور'],
        en: ['Enjoy the gathering and capture photos', 'Send warm thank-you notes afterward'],
      },
    ],
  },
  {
    id: 'home_workspace',
    category: 'home_life',
    theme: 'violet',
    icon: 'laptop',
    titleAr: 'بناء ركن عمل هادئ في المنزل',
    titleEn: 'Build a Peaceful Home Workspace',
    whyAr: 'زاوية مريحة ومنظمة تساعدني على التركيز والإنجاز بدون تشتت.',
    whyEn: 'A dedicated, comfortable corner helps me focus deeply without distractions.',
    phases: [
      {
        ar: ['اختيار زاوية بعيدة عن الضوضاء وقريبة من ضوء طبيعي', 'إزالة أي أغراض غير متعلقة بالعمل أو الدراسة', 'قياس المساحة المناسبة للطاولة والكرسي'],
        en: ['Pick a quiet corner near natural light', 'Clear unrelated items from the area', 'Measure space for a desk and comfortable chair'],
      },
      {
        ar: ['ترتيب الأسلاك والشواحن بشكل مخفي', 'وضع إضاءة مكتبية مريحة للعين', 'تجهيز منظم بسيط للأقلام والدفاتر'],
        en: ['Tidy up cables and chargers neatly', 'Add eye-friendly desk lighting', 'Set up a simple organizer for notebooks'],
      },
      {
        ar: ['إضافة نبتة صغيرة أو لمسة ملهمة', 'اعتماد قاعدة إغلاق المكتب في نهاية اليوم', 'تجربة ساعة عمل مركزة في الركن الجديد'],
        en: ['Add a small plant or inspiring detail', 'Reset the desk cleanly every evening', 'Test a focused 60-minute work session'],
      },
      {
        ar: ['التمتع ببيئة إنتاجية هادئة كل يوم', 'مضاعفة التركيز وتقليل التعب اليومي'],
        en: ['Enjoy a peaceful daily productivity zone', 'Work with better posture and focus'],
      },
    ],
  },

  // Category 2: Digital Projects & Creativity (5)
  {
    id: 'digital_website_blog',
    category: 'digital_creativity',
    theme: 'sky',
    icon: 'laptop',
    titleAr: 'إطلاق موقع بسيط أو مدونة شخصية',
    titleEn: 'Launch a Simple Website or Blog',
    whyAr: 'أريد مساحة رقمية خاصة بي أشارك فيها أفكاري ومقالاتي مع العالم.',
    whyEn: 'I want my own digital home to share ideas, stories, and useful guides.',
    phases: [
      {
        ar: ['تحديد موضوع الموقع والجمهور المستهدف', 'كتابة مسودة الصفحة الرئيسية وصفحة "عني"', 'اختيار اسم نطاق وألوان هادئة'],
        en: ['Define the site topic and audience', 'Draft the Home and About pages', 'Pick a domain name and clean color palette'],
      },
      {
        ar: ['بناء هيكل الصفحات الأساسية أو تثبيت القالب', 'كتابة وتنسيق أول مقال أو صفحة تعريفية', 'إضافة صور نظيفة وتجربة العرض على الجوال'],
        en: ['Set up core page layout or template', 'Write and format your first post', 'Verify mobile readability cleanly'],
      },
      {
        ar: ['نشر الموقع ومراجعة جميع الروابط', 'نشر 3 مقالات متتالية بجدول ثابت', 'إضافة زر تواصل أو نشرة بريدية بسيطة'],
        en: ['Publish live and test every link', 'Publish 3 articles on a steady schedule', 'Add a simple contact form or email signup'],
      },
      {
        ar: ['مشاركة رابط موقعك مع مجتمعك', 'الاحتفال بأول 100 قارئ لمقالاتك'],
        en: ['Share your site link with your circle', 'Celebrate your first 100 readers'],
      },
    ],
  },
  {
    id: 'digital_portfolio',
    category: 'digital_creativity',
    theme: 'gold',
    icon: 'briefcase',
    titleAr: 'بناء معرض أعمال إلكتروني (Portfolio)',
    titleEn: 'Start an Online Portfolio',
    whyAr: 'عرض أعمالي ومشاريعي بشكل احترافي يفتح لي فرصاً وتعاوناً جديداً.',
    whyEn: 'Showcasing my best projects cleanly opens doors to new collaborations and clients.',
    phases: [
      {
        ar: ['اختيار أفضل 3 إلى 5 نماذج من أعمالي', 'كتابة قصة قصيرة لكل مشروع (التحدي + النتيجة)', 'تجهيز نبذة تعريفية احترافية'],
        en: ['Select your best 3 to 5 work samples', 'Write a short story for each project', 'Draft a crisp personal bio'],
      },
      {
        ar: ['تصميم صفحة عرض منظمة وسهلة التصفح', 'إضافة صور عالية الجودة للأعمال', 'وضع بيانات التواصل الواضحة في الأسفل'],
        en: ['Assemble a clean, scannable layout', 'Add crisp project visuals or screenshots', 'Include clear contact details'],
      },
      {
        ar: ['طلب رأي صديق أو زميل حول وضوح المعرض', 'تحديث مشروع جديد كل شهر', 'ربط المعرض بحساباتك المهنية'],
        en: ['Ask a peer to review clarity', 'Add one fresh case study monthly', 'Link your portfolio to your social profiles'],
      },
      {
        ar: ['إطلاق معرض الأعمال بثقة أمام الجميع', 'استقبال أول رسالة تعاون من المعرض'],
        en: ['Share your polished portfolio publicly', 'Receive your first inquiry through it'],
      },
    ],
  },
  {
    id: 'digital_video_story',
    category: 'digital_creativity',
    theme: 'rose',
    icon: 'sparkles',
    titleAr: 'صناعة المحتوى وسرد القصص بالفيديو',
    titleEn: 'Content Creation & Video Storytelling',
    whyAr: 'أريد تحويل أفكاري إلى فيديوهات قصيرة ملهمة ومفيدة للناس.',
    whyEn: 'I want to turn ideas into engaging, helpful short videos people enjoy.',
    phases: [
      {
        ar: ['تحديد 3 محاور أساسية لمحتواك', 'كتابة 5 أفكار جذابة للبداية (Hook)', 'تجهيز إضاءة طبيعية وميكروفون هاتف واضح'],
        en: ['Choose 3 core content pillars', 'Write 5 catchy opening hooks', 'Set up clean window lighting and phone audio'],
      },
      {
        ar: ['تصوير أول فيديو قصير في أقل من 60 ثانية', 'تعلّم قص الأجزاء الصامتة وإضافة نصوص واضحة', 'نشر الفيديو الأول وتخطي رهبة البداية'],
        en: ['Film your first 60-second video', 'Trim pauses and add readable captions', 'Publish video #1 to break the ice'],
      },
      {
        ar: ['الالتزام بنشر فيديو واحد أو اثنين أسبوعياً', 'قراءة التعليقات وتحسين الإلقاء تدريجياً', 'إنشاء سلسلة حلقات مترابطة'],
        en: ['Post 1 to 2 videos consistently weekly', 'Learn from viewer questions and refine pacing', 'Launch a recurring mini-series'],
      },
      {
        ar: ['إتمام نشر أول 10 فيديوهات متكاملة', 'بناء جمهور مخلص يتفاعل مع محتواك'],
        en: ['Complete your first 10 published videos', 'Build a warm community around your stories'],
      },
    ],
  },
  {
    id: 'digital_photo_edit',
    category: 'digital_creativity',
    theme: 'violet',
    icon: 'compass',
    titleAr: 'تعلّم التصوير الفوتوغرافي والتحرير',
    titleEn: 'Learn Photography & Editing',
    whyAr: 'التصوير يعلمني رؤية الجمال في التفاصيل اليومية وتوثيق اللحظات.',
    whyEn: 'Photography helps me notice everyday beauty and preserve meaningful moments.',
    phases: [
      {
        ar: ['فهم قاعدة الأثلاث وتوزيع الإضاءة الطبيعية', 'اختيار هاتفك أو كاميرتك وضبط الدقة', 'جمع 10 صور ملهمة للتعلم منها'],
        en: ['Learn the rule of thirds and natural light', 'Dial in camera/phone settings cleanly', 'Collect 10 inspiring reference shots'],
      },
      {
        ar: ['القيام بجولة تصوير لمدة 30 دقيقة في الهواء الطلق', 'تطبيق 3 زوايا مختلفة لنفس الموضوع', 'تعلّم تعديل الإضاءة والتباين بلطف'],
        en: ['Take a 30-minute outdoor photo walk', 'Shoot one subject from 3 different angles', 'Practice subtle exposure & color edits'],
      },
      {
        ar: ['تحدي التقاط صورة جميلة يومياً لمدة أسبوعين', 'إنشاء ألبوم منظم لأفضل لقطاتك', 'تجربة التصوير الليلي أو البورتريه'],
        en: ['Do a 14-day daily photo challenge', 'Curate your favorite shots into an album', 'Experiment with portraits or golden hour'],
      },
      {
        ar: ['طباعة أو عرض أفضل 5 صور التقطتَها', 'ملاحظة التطور الكبير في عينك الفنية'],
        en: ['Print or showcase your top 5 photos', 'Celebrate your sharpened visual eye'],
      },
    ],
  },
  {
    id: 'digital_write_book',
    category: 'digital_creativity',
    theme: 'gold',
    icon: 'book',
    titleAr: 'كتابة وتنظيم كتابك الأول',
    titleEn: 'Write & Organize Your First Book',
    whyAr: 'تدوين قصصي أو معرفتي في كتاب هو حلم إبداعي يدوم أثره.',
    whyEn: 'Turning my stories or knowledge into a structured book leaves a lasting mark.',
    phases: [
      {
        ar: ['تلخيص فكرة الكتاب في جملة واحدة واضحة', 'رسم هيكل الفصول (8 إلى 12 فصلاً)', 'تحديد هدف يومي بسيط: 300 كلمة فقط'],
        en: ['Summarize your book idea in one clear sentence', 'Outline 8 to 12 chapter titles', 'Set a humble daily target: 300 words'],
      },
      {
        ar: ['كتابة مسودة الفصل الأول بدون توقف للتدقيق', 'تخصيص نفس التوقيت يومياً للكتابة', 'تجاوز حاجز الصفحة البيضاء بالاستمرار'],
        en: ['Draft Chapter 1 without editing as you write', 'Write at the same time each day', 'Keep momentum without perfectionism'],
      },
      {
        ar: ['إتمام نصف الفصول ومراجعة تسلسل الأفكار', 'تخصيص أسبوع لقراءة المسودة وتنقيحها', 'استشارة قارئ موثوق لأخذ انطباعه'],
        en: ['Reach the halfway chapter mark', 'Revise flow and clarity across chapters', 'Get honest feedback from a trusted reader'],
      },
      {
        ar: ['إنهاء المراجعة النهائية وتصميم الغلاف', 'إتمام كتابك الأول بنسخته الكاملة!'],
        en: ['Complete final polish and cover layout', 'Hold or publish your finished first book!'],
      },
    ],
  },

  // Category 3: Study & Personal Skills (5)
  {
    id: 'study_new_language',
    category: 'study_skills',
    theme: 'sky',
    icon: 'book',
    titleAr: 'إتقان لغة جديدة بخطوات ممتعة',
    titleEn: 'Master a New Language',
    whyAr: 'اللغة الجديدة تفتح لي ثقافات وفرصاً وتجعل تواصلي عالمياً.',
    whyEn: 'A new language connects me to new cultures, books, and people worldwide.',
    phases: [
      {
        ar: ['حفظ أهم 100 كلمة وجملة يومية متكررة', 'ضبط 15 دقيقة يومياً في أكاديمية اللغات', 'تعلّم نطق الحروف والأصوات الأساسية'],
        en: ['Learn the top 100 everyday words & phrases', 'Set a 15-minute daily Language Academy habit', 'Practice basic pronunciation aloud'],
      },
      {
        ar: ['الاستماع لمقطع صوتي قصير باللغة يومياً', 'تكوين 5 جمل بسيطة عن يومك بصوت مسموع', 'تطبيق ألعاب المطابقة والتركيب لتثبيت المفردات'],
        en: ['Listen to short audio clips daily', 'Speak 5 simple sentences about your day', 'Use flashcards and sentence builders daily'],
      },
      {
        ar: ['مشاهدة محتوى ممتع مع ترجمة نصية', 'التدرب على حوارات المواقف اليومية (المقهى، العمل)', 'مراجعة الأخطاء الشائعة أسبوعياً'],
        en: ['Watch short shows with target subtitles', 'Practice everyday dialogue scenarios', 'Review tricky phrases once a week'],
      },
      {
        ar: ['إجراء أول محادثة حقيقية لمدة 5 دقائق بثقة', 'الانتقال بسلاسة إلى المستوى التالي'],
        en: ['Hold your first 5-minute conversation confidently', 'Celebrate stepping up to the next level'],
      },
    ],
  },
  {
    id: 'study_coding_ai',
    category: 'study_skills',
    theme: 'violet',
    icon: 'laptop',
    titleAr: 'تعلّم أساسيات البرمجة وأدوات الذكاء',
    titleEn: 'Learn Basic Coding & AI Tools',
    whyAr: 'فهم البرمجة والذكاء الاصطناعي يمنحني قدرة على بناء مشاريع ذكية وحل المشكلات.',
    whyEn: 'Understanding code and AI lets me automate boring work and build real tools.',
    phases: [
      {
        ar: ['فهم مبادئ الويب البسيطة (HTML وCSS)', 'تعلّم كيفية كتابة أوامر ذكاء اصطناعي دقيقة', 'اختيار مسار تعليمي مجاني واحد والالتزام به'],
        en: ['Learn basic web structure (HTML & CSS)', 'Practice writing clear structured prompts', 'Pick one beginner course and stick to it'],
      },
      {
        ar: ['كتابة أول صفحة ويب صغيرة بيدك', 'تعلّم أساسيات المتغيرات والشروط في JavaScript أو Python', 'تجربة حل 3 تحديات برمجية بسيطة'],
        en: ['Build your first tiny static web page', 'Learn variables and loops in JS or Python', 'Solve 3 bite-sized coding exercises'],
      },
      {
        ar: ['بناء مشروع صغير عملي (مثل حاسبة أو قائمة مهام)', 'استخدام مساعد البرمجة لفهم الأخطاء وإصلاحها', 'قراءة كود بسيط لمشاريع أخرى للتعلم'],
        en: ['Build a mini project like a to-do app', 'Use code assistants to understand bugs', 'Read clean beginner code examples'],
      },
      {
        ar: ['نشر أول مشروع برمجي بسيط وتجربته', 'إضافة هذه المهارة بثقة إلى ملفك المهني'],
        en: ['Share your first working mini app', 'Add your new digital skill to your profile'],
      },
    ],
  },
  {
    id: 'study_exams',
    category: 'study_skills',
    theme: 'emerald',
    icon: 'book',
    titleAr: 'التفوق في الاختبارات الدراسية والجامعية',
    titleEn: 'Ace School or University Exams',
    whyAr: 'المذاكرة المنظمة تقلل التوتر قبل الامتحان وتحقق أفضل النتائج.',
    whyEn: 'Structured studying eliminates last-minute panic and boosts confidence.',
    phases: [
      {
        ar: ['حصر جميع المواد والدروس وتقسيمها على الأيام المتبقية', 'تجهيز جدول مراجعة واقعي بفترات راحة', 'تجميع الملخصات والنماذج السابقة'],
        en: ['List every topic and map across remaining days', 'Create a realistic schedule with short breaks', 'Gather past quizzes and core summaries'],
      },
      {
        ar: ['تطبيق تقنية البومودورو (25 دقيقة تركيز + 5 راحة)', 'تلخيص كل فصل في بطاقات استذكار سريعة', 'إبعاد الهاتف أثناء جلسة المذاكرة'],
        en: ['Study in 25-minute focus blocks with breaks', 'Turn each chapter into concise flashcards', 'Keep your phone in another room'],
      },
      {
        ar: ['اختبار نفسك بحل أسئلة حقيقية بدون النظر للكتاب', 'التركيز الإضافي على النقاط الصعبة فقط', 'شرح المعلومة لنفسك أو لصديق بصوت عالٍ'],
        en: ['Quiz yourself without looking at notes', 'Spend extra time only on weak spots', 'Teach key concepts aloud to reinforce memory'],
      },
      {
        ar: ['النوم الجيد ليلة الاختبار والمراجعة الخفيفة صباحاً', 'دخول قاعة الامتحان بهدوء وثقة كاملة'],
        en: ['Get a full night’s rest before exam day', 'Walk into your exam calm and prepared'],
      },
    ],
  },
  {
    id: 'study_public_speaking',
    category: 'study_skills',
    theme: 'gold',
    icon: 'sparkles',
    titleAr: 'تطوير مهارات الإلقاء والتواصل',
    titleEn: 'Improve Public Speaking & Communication',
    whyAr: 'التحدث بوضوح وثقة أمام الآخرين يقوي حضوري الشخصي والمهني.',
    whyEn: 'Speaking clearly and calmly helps me share ideas with real impact.',
    phases: [
      {
        ar: ['تحضير حديث قصير من دقيقتين حول موضوع تحبه', 'تعلّم قاعدة: فكرة رئيسية واحدة + 3 أمثلة', 'الانتباه لسرعة التنفس ونبرة الصوت الهادئة'],
        en: ['Prepare a 2-minute talk on a topic you love', 'Use the structure: 1 main point + 3 examples', 'Practice slow breathing and calm pacing'],
      },
      {
        ar: ['تسجيل نفسك بالصوت أو الفيديو لمدة دقيقتين وملاحظة النبرة', 'التدرب على التواصل البصري وتقليل الكلمات الحشوية', 'إلقاء الفكرة أمام صديق أو فرد من العائلة'],
        en: ['Record a 2-minute practice run to review pacing', 'Trim filler words and pause purposefully', 'Practice in front of one supportive friend'],
      },
      {
        ar: ['المشاركة بمداخلة قصيرة في اجتماع أو نقاش', 'تعلّم سرد قصة قصيرة في بداية أي عرض', 'جمع ملاحظات إيجابية لتعزيز الثقة'],
        en: ['Speak up with a concise point in a meeting', 'Open your talk with a short relatable story', 'Note what resonated well with listeners'],
      },
      {
        ar: ['تقديم عرض كامل من 5–10 دقائق بثقة', 'الشعور بالارتياح والفخر عند التحدث أمام الآخرين'],
        en: ['Deliver a full 5–10 minute presentation smoothly', 'Feel proud and calm speaking before an audience'],
      },
    ],
  },
  {
    id: 'study_driving_prep',
    category: 'study_skills',
    theme: 'sky',
    icon: 'compass',
    titleAr: 'الاستعداد لاختبار القيادة النظري والعملي',
    titleEn: 'Prepare for Driving Theory & Practice',
    whyAr: 'التحضير الهادئ والمنظم يمنحني الثقة والتركيز لإتمام رخصة القيادة بنجاح.',
    whyEn: 'Calm, structured preparation builds steady confidence for theory and road tests.',
    phases: [
      {
        ar: ['مراجعة إشارات المرور وقواعد الأولوية الأساسية', 'تخصيص 20 دقيقة يومياً لاختبارات المحاكاة النظرية', 'ترتيب جدول الحصص العملية مع المدرب'],
        en: ['Review core traffic signs and right-of-way rules', 'Spend 20 minutes daily on theory practice quizzes', 'Schedule steady practical driving lessons'],
      },
      {
        ar: ['حفظ نقاط فحص السيارة والمرايا قبل الانطلاق', 'التدرب على التوقف الهادئ والالتفاف المنظم', 'مراجعة الأسئلة التي تخطئ فيها في النظري'],
        en: ['Memorize pre-drive mirror and safety checks', 'Practice smooth braking and clean turns', 'Review missed theory questions systematically'],
      },
      {
        ar: ['إجراء 3 اختبارات نظرية تجريبية بدرجة نجاح كاملة', 'التدرب على الركن المتوازي والرجوع للخلف بهدوء', 'التركيز على المسح البصري المستمر للمرايا'],
        en: ['Pass 3 consecutive mock theory exams', 'Practice calm parallel parking and reversing', 'Build automatic mirror-signal-check habits'],
      },
      {
        ar: ['الوصول لموعد الاختبار قبل الوقت بنصف ساعة', 'إتمام الاختبار بتركيز وهدوء تام'],
        en: ['Arrive 30 minutes early feeling calm and rested', 'Complete your test smoothly with confidence'],
      },
    ],
  },

  // Category 4: Career & Time Management (5)
  {
    id: 'career_cv_interviews',
    category: 'career_time',
    theme: 'gold',
    icon: 'briefcase',
    titleAr: 'إعداد السيرة الذاتية ومقابلات العمل',
    titleEn: 'Prepare CV & Job Interviews',
    whyAr: 'ملف مهني واضح وتحضير ذكي للمقابلة يعكسان قيمتي وخبرتي الحقيقية.',
    whyEn: 'A clear CV and calm interview prep showcase my true skills with confidence.',
    phases: [
      {
        ar: ['حصر أبرز 5 إنجازات ومهارات في مسيرتي', 'تنظيم السيرة الذاتية في صفحة أو صفحتين واضحتين', 'تحديث الملف المهني وصورة رسمية نظيفة'],
        en: ['List your top 5 achievements and core skills', 'Format a clean 1–2 page CV', 'Refresh your professional profile cleanly'],
      },
      {
        ar: ['تخصيص السيرة لكل وظيفة عبر إبراز الكلمات المفتاحية', 'تحضير إجابة واضحة لسؤال "تحدث عن نفسك" في 60 ثانية', 'تجهيز 3 قصص مواقف نجاح بطريقة STAR'],
        en: ['Tailor keywords for each target role', 'Craft a crisp 60-second self-introduction', 'Prepare 3 STAR-method accomplishment stories'],
      },
      {
        ar: ['إجراء مقابلة تجريبية مع صديق أو أمام المرآة', 'تجهيز 3 أسئلة ذكية لطرحها على لجنة المقابلة', 'التقديم المنظم على فرص مختارة أسبوعياً'],
        en: ['Run a mock interview with a friend', 'Prepare 3 thoughtful questions for interviewers', 'Apply thoughtfully to selected roles weekly'],
      },
      {
        ar: ['خوض المقابلة بثقة وإرسال رسالة شكر بعد اللقاء', 'استلام عروض مميزة واختيار الأنسب'],
        en: ['Complete interviews calmly and send follow-up notes', 'Celebrate stepping into your next role'],
      },
    ],
  },
  {
    id: 'career_morning_routine',
    category: 'career_time',
    theme: 'emerald',
    icon: 'sparkles',
    titleAr: 'بناء روتين صباحي مثمر وهادئ',
    titleEn: 'Build a Productive Morning Routine',
    whyAr: 'أول ساعة في يومي تحدد طاقتي وتركيزي لبقية اليوم كله.',
    whyEn: 'My first hour of the morning sets the tone and energy for the entire day.',
    phases: [
      {
        ar: ['تحديد وقت استيقاظ ثابت وتجهيز الملابس ليلاً', 'الابتعاد عن تصفح الهاتف في أول 20 دقيقة', 'شرب كوب ماء وتمدد خفيف للنشاط'],
        en: ['Pick a steady wake-up time and prep clothes at night', 'Avoid scrolling phone for the first 20 minutes', 'Drink water and stretch gently'],
      },
      {
        ar: ['كتابة أهم 3 أولويات فقط لليوم في ورقة', 'تخصيص 15 دقيقة لقراءة هادئة أو تخطيط', 'البدء بأصعب مهمة لمدة 30 دقيقة صباحاً'],
        en: ['Write down just your top 3 priorities for today', 'Spend 15 minutes reading or planning calmly', 'Tackle your most important task first'],
      },
      {
        ar: ['الالتزام بالروتين 5 أيام متواصلة', 'ملاحظة تحسن المزاج وإنجاز المهام مبكراً', 'تعديل الخطوات لتكون سهلة وممتعة'],
        en: ['Keep the routine for 5 consecutive days', 'Notice calmer mornings and earlier focus', 'Adjust steps so they feel effortless'],
      },
      {
        ar: ['إكمال 21 يوماً من الروتين الصباحي الثابت', 'الشعور بالتحكم والانسيابية في يومك'],
        en: ['Complete 21 days of your morning rhythm', 'Enjoy calm control over every workday'],
      },
    ],
  },
  {
    id: 'career_beat_procrastination',
    category: 'career_time',
    theme: 'violet',
    icon: 'target',
    titleAr: 'التغلب على التسويف وإدارة الوقت',
    titleEn: 'Beat Procrastination & Manage Time',
    whyAr: 'إنجاز المهام في وقتها يمنحني حرية حقيقية للاستمتاع بوقتي بدون ذنب.',
    whyEn: 'Finishing tasks on time gives me genuine guilt-free space to relax.',
    phases: [
      {
        ar: ['تفريغ كل المهام المؤجلة في قائمة واحدة واضحة', 'تقسيم أي مهمة مخيفة إلى خطوة مدتها 5 دقائق فقط', 'تحديد أوقات ذروة تركيزك في اليوم'],
        en: ['Dump every overdue task onto one clean list', 'Shrink scary tasks into a 5-minute starter step', 'Identify your peak daily focus hours'],
      },
      {
        ar: ['تطبيق قاعدة الدقيقتين للمهام الصغيرة الفورية', 'استخدام مؤقت 25 دقيقة للعمل بلا مقاطعات', 'إغلاق الإشعارات والتنبيهات غير المهمة'],
        en: ['Do 2-minute mini-tasks immediately', 'Work in distraction-free 25-minute sprints', 'Mute non-urgent notifications during focus blocks'],
      },
      {
        ar: ['مكافأة نفسك باستراحة قصيرة بعد كل 3 جلسات تركيز', 'مراجعة ما أنجزتَ في نهاية كل أسبوع', 'القول "لا" بلطف للمقاطعات غير الضرورية'],
        en: ['Reward yourself after every 3 focus sprints', 'Review completed wins every Friday/weekend', 'Protect calendar blocks gently'],
      },
      {
        ar: ['إنهاء مشروع أو مهام طال تأجيلها', 'ترسيخ عادة البدء الفوري بثقة'],
        en: ['Clear your long-delayed backlog completely', 'Build a calm bias toward starting now'],
      },
    ],
  },
  {
    id: 'career_dream_vacation',
    category: 'career_time',
    theme: 'sky',
    icon: 'compass',
    titleAr: 'التخطيط لرحلة أحلامك خطوة بخطوة',
    titleEn: 'Plan a Dream Vacation',
    whyAr: 'التخطيط الذكي للرحلة يجعل كل يوم فيها مليئاً بالذكريات الجميلة بدون فوضى.',
    whyEn: 'Smart trip planning turns travel days into smooth, unforgettable memories.',
    phases: [
      {
        ar: ['تحديد نوع الرحلة (طبيعة، استرخاء، ثقافة) والمدة المناسبة', 'اختيار التوقيت المناسب ووضع ميزانية شخصية تقديرية', 'تجميع قائمة الأماكن والأنشطة المفضلة'],
        en: ['Choose trip vibe (nature, chill, culture) & duration', 'Pick ideal dates and set a personal trip budget', 'Save a shortlist of places and activities'],
      },
      {
        ar: ['التأكد من صلاحية الوثائق والحجوزات الأساسية', 'ترتيب جدول يومي مرن بدون تكديس المواعيد', 'تحديد المواصلات المحلية السهلة'],
        en: ['Check travel documents and book core stays', 'Draft a balanced day-by-day itinerary', 'Note easy local transit options'],
      },
      {
        ar: ['تجهيز قائمة الحقائب والاحتياجات قبل السفر بأسبوع', 'تأكيد الحجوزات وتحميل الخرائط دون اتصال', 'ترك مساحة حرة في الجدول للاكتشاف العفوي'],
        en: ['Prepare a packing checklist one week ahead', 'Confirm bookings and save offline maps', 'Leave open hours for spontaneous exploring'],
      },
      {
        ar: ['الانطلاق في الرحلة والاستمتاع بكل لحظة', 'حفظ أجمل الصور والذكريات في ألبوم خاص'],
        en: ['Enjoy a smooth, joyful vacation', 'Organize your favorite photos into a memory album'],
      },
    ],
  },
  {
    id: 'career_leadership_teamwork',
    category: 'career_time',
    theme: 'rose',
    icon: 'heart',
    titleAr: 'تطوير مهارات القيادة والعمل الجماعي',
    titleEn: 'Develop Leadership & Teamwork Skills',
    whyAr: 'القيادة الإيجابية والعمل بروح الفريق يصنعان إنجازات لا يستطيع فرد واحد تحقيقها.',
    whyEn: 'Encouraging leadership and strong teamwork create results nobody achieves alone.',
    phases: [
      {
        ar: ['تحديد نقاط قوتي في التواصل مع الفريق', 'ممارسة الاستماع الفعال دون مقاطعة في النقاشات', 'فهم أهداف كل عضو في الفريق'],
        en: ['Identify my natural strengths in group settings', 'Practice active listening without interrupting', 'Understand each teammate’s goals and strengths'],
      },
      {
        ar: ['التطوع لتنسيق مهمة أو مبادرة جماعية صغيرة', 'توضيح الأدوار والمواعيد بلطف ووضوح للجميع', 'تقديم تقدير صادق لجهود الآخرين'],
        en: ['Volunteer to coordinate a small team task', 'Set clear expectations and timelines kindly', 'Give specific appreciation to teammates'],
      },
      {
        ar: ['حل الخلافات البسيطة بالتركيز على الحلول المشتركة', 'طلب آراء الزملاء لتحسين أسلوب التعاون', 'مشاركة النجاح ونسب الفضل للفريق'],
        en: ['Resolve misunderstandings with a solution focus', 'Ask peers for constructive feedback', 'Share credit generously across the team'],
      },
      {
        ar: ['قيادة مشروع جماعي ناجح بروح تعاونية عالية', 'بناء سمعة إيجابية كقائد وشريك موثوق'],
        en: ['Lead a collaborative group milestone smoothly', 'Earn lasting trust as a supportive teammate'],
      },
    ],
  },

  // Category 5: Wellness & Daily Habits (5)
  {
    id: 'wellness_daily_walking',
    category: 'wellness_habits',
    theme: 'emerald',
    icon: 'heart',
    titleAr: 'عادة المشي اليومي والحركة النشطة',
    titleEn: 'Active Daily Walking & Movement Habit',
    whyAr: 'الحركة اليومية في الهواء الطلق تجدد نشاطي الذهني ومزاجي.',
    whyEn: 'Daily walking outdoors refreshes my mind, mood, and everyday vitality.',
    phases: [
      {
        ar: ['تجهيز حذاء مريح للمشي في مكان واضح', 'البدء بهدف بسيط جداً: 10–15 دقيقة مشي يومياً', 'اختيار مسار قريب وآمن وممتع'],
        en: ['Keep comfortable walking shoes by the door', 'Start small: 10–15 minutes of daily walking', 'Pick a pleasant, safe neighborhood loop'],
      },
      {
        ar: ['الربط بين المشي وعادة ممتعة (بودكاست أو صوت الطبيعة)', 'زيادة المدة تدريجياً إلى 25–30 دقيقة', 'تتبع أيام الالتزام المتواصل'],
        en: ['Pair walks with a podcast or fresh air quiet time', 'Gradually build up to 25–30 minutes', 'Check off each active day on your tracker'],
      },
      {
        ar: ['الاستمرار طوال أسبوعين حتى في الأيام المزدحمة بـ 10 دقائق', 'تجربة المشي صباحاً أو وقت الغروب', 'دعوة صديق أو فرد من العائلة للمشي معك'],
        en: ['Keep a minimum 10-min walk even on busy days', 'Try morning or sunset walks', 'Invite a friend or family member along'],
      },
      {
        ar: ['إتمام 30 يوماً من النشاط والحركة اليومية', 'تحول المشي إلى متعة يومية تلقائية'],
        en: ['Reach 30 days of consistent movement', 'Enjoy walking as an effortless daily joy'],
      },
    ],
  },
  {
    id: 'wellness_read_24_books',
    category: 'wellness_habits',
    theme: 'gold',
    icon: 'book',
    titleAr: 'قراءة 24 كتاباً خلال العام (كتاب كل أسبوعين)',
    titleEn: 'Read 24 Books This Year',
    whyAr: 'القراءة توسّع أفقي وتمنحني هدوءاً معرفياً كل يوم.',
    whyEn: 'Consistent reading broadens my mind and gives me a peaceful daily ritual.',
    phases: [
      {
        ar: ['اختيار قائمة مبدئية من 6 كتب ممتعة ومتنوعة', 'البدء بكتاب خفيف وشيق لكسر الجمود', 'وضع الكتاب بجانب السرير أو في الحقيبة'],
        en: ['Pick a starter list of 6 engaging books', 'Start with an easy, exciting page-turner', 'Keep your book visible by your bed or bag'],
      },
      {
        ar: ['قراءة 15 صفحة يومياً قبل النوم أو مع قهوة الصباح', 'إنهاء أول كتابين خلال الشهر الأول', 'تدوين اقتباس واحد أعجبك من كل كتاب'],
        en: ['Read 15 pages daily with coffee or before sleep', 'Finish your first 2 books this month', 'Write down 1 favorite takeaway per book'],
      },
      {
        ar: ['التبديل بين الكتب الورقية والصوتية عند السفر', 'الاحتفاء بالوصول إلى الكتاب رقم 12 في منتصف الطريق', 'مشاركة ترشيح كتاب مميز مع صديق'],
        en: ['Mix print and audiobooks on commutes', 'Celebrate reaching Book #12 at halfway', 'Recommend a great read to a friend'],
      },
      {
        ar: ['إتمام الكتاب رقم 24 في القائمة!', 'الاحتفال بحصيلة معرفية غنية غيرت تفكيرك'],
        en: ['Finish Book #24 of your reading journey!', 'Celebrate a year rich with new ideas'],
      },
    ],
  },
  {
    id: 'wellness_digital_detox',
    category: 'wellness_habits',
    theme: 'violet',
    icon: 'sparkles',
    titleAr: 'تقليل الشاشات وتحسين روتين النوم',
    titleEn: 'Digital Detox & Better Sleep Routine',
    whyAr: 'تقليل التصفح العشوائي يمنحني وقتاً حقيقياً ونوماً هادئاً مريحاً.',
    whyEn: 'Stepping back from endless scrolling gives me calm evenings and deeper rest.',
    phases: [
      {
        ar: ['إيقاف إشعارات التطبيقات غير الضرورية', 'تحديد ساعة هادئة بدون شاشات قبل النوم بـ 45 دقيقة', 'وضع شاحن الهاتف بعيداً عن السرير'],
        en: ['Turn off non-essential app notifications', 'Set a 45-minute screen-free wind-down before bed', 'Charge your phone away from your bed'],
      },
      {
        ar: ['استبدال التصفح الليلي بقراءة خفيفة أو شاي أعشاب دافئ', 'خفت إضاءة الغرفة قبل موعد النوم', 'تثبيت موعد نوم واستيقاظ متقارب'],
        en: ['Swap late scrolling for light reading or tea', 'Dim room lights in the evening', 'Keep a consistent bedtime and wake window'],
      },
      {
        ar: ['تطبيق نصف يوم بدون شبكات تواصل في عطلة الأسبوع', 'ملاحظة هدوء الذهن وصفاء التركيز صباحاً', 'إلغاء متابعة الحسابات التي تسبب التوتر'],
        en: ['Try a half-day social media break on weekends', 'Notice calmer mornings and sharper focus', 'Unfollow feeds that drain your mood'],
      },
      {
        ar: ['استقرار روتين نوم مريح ومنعش يومياً', 'استعادة ساعتين إضافيتين من يومك لحياتك الواقعية'],
        en: ['Enjoy restful evenings as your new normal', 'Reclaim 2+ hours a day for real life'],
      },
    ],
  },
  {
    id: 'wellness_gratitude_mindfulness',
    category: 'wellness_habits',
    theme: 'rose',
    icon: 'heart',
    titleAr: 'ممارسة الامتنان والهدوء الذهني',
    titleEn: 'Practice Gratitude & Mindfulness',
    whyAr: 'التركيز على النعم الصغيرة اليومية يملأ يومي بالرضا والسكينة.',
    whyEn: 'Noticing everyday blessings fills my routine with calm and gratitude.',
    phases: [
      {
        ar: ['تخصيص دفتر صغير أو ملاحظة للامتنان اليومي', 'أخذ 3 دقائق للتنفس العميق الهادئ كل صباح', 'كتابة 3 نعم بسيطة حصلت معك اليوم'],
        en: ['Set up a small gratitude notebook or note', 'Take 3 calm minutes of slow breathing daily', 'Write down 3 simple good things each day'],
      },
      {
        ar: ['تقديم كلمة شكر أو ابتسامة صادقة لشخص يومياً', 'الانتباه للحظة الحاضرة أثناء الأكل أو المشي', 'تدوين مواقف إيجابية صغيرة رغم ضغط العمل'],
        en: ['Thank someone genuinely every day', 'Eat or walk slowly without multitasking', 'Spot bright spots even on busy days'],
      },
      {
        ar: ['قراءة سطور الامتنان السابقة عند الشعور بالملل', 'تخصيص 10 دقائق هدوء أسبوعية للتأمل في الإنجازات', 'ترسيخ عادة التفكير المتوازن والهادئ'],
        en: ['Re-read past gratitude notes for a lift', 'Take a quiet 10-minute weekly reflection', 'Build a calm, grounded perspective'],
      },
      {
        ar: ['إتمام شهر كامل من تدوين الامتنان والهدوء', 'الشعور بسلام داخلي ورضا أكبر في كل يوم'],
        en: ['Complete 30 days of gratitude journaling', 'Carry deeper everyday calm and appreciation'],
      },
    ],
  },
  {
    id: 'custom_blank_dream',
    category: 'wellness_habits',
    theme: 'sky',
    icon: 'target',
    titleAr: 'حلم مخصص من الصفر (قالب فارغ مرن)',
    titleEn: 'Custom Blank Dream (Flexible Builder)',
    whyAr: 'هذا مشروعي الخاص الذي أصممه خطوة بخطوة على طريقتي.',
    whyEn: 'This is my own custom dream designed step-by-step my way.',
    phases: [
      {
        ar: ['حدد هدفك الأول بوضوح في هذه المرحلة'],
        en: ['Write your first planning step here'],
      },
      {
        ar: ['أضف أول خطوة عملية للتنفيذ'],
        en: ['Add your first practical action step'],
      },
      {
        ar: ['أضف خطوات المتابعة والتطوير'],
        en: ['Add steps to keep momentum going'],
      },
      {
        ar: ['حدد شكل الإنجاز النهائي والاحتفال به!'],
        en: ['Define how you will celebrate achieving it!'],
      },
    ],
  },
];

export function instantiateDreamFromBlueprint(
  blueprint: DreamBlueprint,
  lang: Language,
  overrides?: {
    title?: string;
    targetDate?: string;
    theme?: DreamThemeId;
    icon?: DreamIconId;
    whyStarted?: string;
  }
): DreamBoardItem {
  const now = Date.now();
  const makeSteps = (texts: string[], pIdx: number) =>
    texts.map((text, sIdx) => ({
      id: `step_${now}_${pIdx}_${sIdx}_${Math.random().toString(36).slice(2, 6)}`,
      text,
      done: false,
    }));

  const phases: [DreamPhase, DreamPhase, DreamPhase, DreamPhase] = [0, 1, 2, 3].map(
    (idx) => {
      const i = idx as 0 | 1 | 2 | 3;
      return {
        phaseIndex: i,
        titleAr: PHASE_DEFAULTS[i].titleAr,
        titleEn: PHASE_DEFAULTS[i].titleEn,
        steps: makeSteps(blueprint.phases[i][lang], i),
      };
    }
  ) as [DreamPhase, DreamPhase, DreamPhase, DreamPhase];

  return {
    id: `dream_${now}_${Math.random().toString(36).slice(2, 7)}`,
    title:
      overrides?.title?.trim() ||
      (lang === 'ar' ? blueprint.titleAr : blueprint.titleEn),
    targetDate: overrides?.targetDate?.trim() || '',
    theme: overrides?.theme || blueprint.theme,
    icon: overrides?.icon || blueprint.icon,
    whyStarted:
      overrides?.whyStarted?.trim() ||
      (lang === 'ar' ? blueprint.whyAr : blueprint.whyEn),
    category: blueprint.category,
    phases,
    checkInStreak: 0,
    lastCheckInDate: null,
    createdAt: now,
  };
}
